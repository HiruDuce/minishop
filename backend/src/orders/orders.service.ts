import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../core/prisma.service';
import { AddressesService } from '../addresses/addresses.service';
import { MailService } from '../mail/mail.service';
import { orderBy, pageArgs, pageResult } from '../core/paginate';
import { IUser } from '../decorator/customize';
import {
  canTransition,
  ORDER_STATUS_LABELS,
  ORDER_TRANSITIONS,
} from './order-status';
import {
  CreateOrderDto,
  QueryMyOrderDto,
  QueryOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private prisma: PrismaService,
    private addressesService: AddressesService,
    private configService: ConfigService,
    private mailService: MailService,
  ) { }

  async create(dto: CreateOrderDto, key: string | undefined, user: IUser) {
    if (!key || !/^[\w-]{8,100}$/.test(key)) {
      throw new BadRequestException('Thiếu hoặc sai header Idempotency-Key');
    }

    const productIds = dto.items.map((i) => i.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new BadRequestException('Mỗi sản phẩm chỉ được xuất hiện một lần');
    }

    const existing = await this.prisma.order.findUnique({
      where: {
        userId_idempotencyKey: { userId: user.id, idempotencyKey: key },
      },
    });
    if (existing) {
      return this.findMyOrder(existing.id, user.id);
    }

    const address = await this.addressesService.findOwned(
      dto.addressId,
      user.id,
    );

    const expireMinutes = Number(
      this.configService.get('ORDER_EXPIRE_MINUTES') || 15,
    );
    const expiresAt = new Date(Date.now() + expireMinutes * 60 * 1000);

    let order;
    try {
      order = await this.prisma.$transaction(
        async (tx) => {
          const products = await tx.product.findMany({
            where: {
              id: { in: productIds },
              isActive: true,
              deletedAt: null,
            },
          });

          if (products.length !== productIds.length) {
            throw new BadRequestException(
              'Sản phẩm không tồn tại hoặc đã ngừng bán',
            );
          }

          const productMap = new Map(products.map((p) => [p.id, p]));

          // Sắp xếp productId tăng dần để tránh deadlock khi có nhiều request đồng thời
          const sortedItems = [...dto.items].sort(
            (a, b) => a.productId - b.productId,
          );
          for (const item of sortedItems) {
            const res = await tx.product.updateMany({
              where: { id: item.productId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (res.count === 0) {
              const p = productMap.get(item.productId);
              throw new BadRequestException(
                `Sản phẩm "${p?.name ?? item.productId}" không đủ hàng`,
              );
            }
          }

          const totalAmount = dto.items.reduce((sum, item) => {
            const p = productMap.get(item.productId)!;
            return sum + p.price * item.quantity;
          }, 0);

          const created = await tx.order.create({
            data: {
              userId: user.id,
              status: OrderStatus.PENDING,
              totalAmount,
              shippingName: address.receiverName,
              shippingPhone: address.phone,
              shippingAddress: `${address.line}, ${address.city}`,
              idempotencyKey: key,
              expiresAt,
              items: {
                create: dto.items.map((item) => {
                  const p = productMap.get(item.productId)!;
                  return {
                    productId: item.productId,
                    productName: p.name,
                    unitPrice: p.price,
                    quantity: item.quantity,
                  };
                }),
              },
              history: {
                create: {
                  fromStatus: null,
                  toStatus: OrderStatus.PENDING,
                  changedBy: user.email,
                },
              },
            },
            include: { items: true },
          });

          // Cùng transaction với đơn: đơn có thì 2 việc này chắc chắn có, relay sẽ đẩy sang BullMQ
          await tx.outbox.createMany({
            data: [
              {
                name: 'expire',
                payload: { orderId: created.id },
                runAt: expiresAt,
              },
              {
                name: 'notify',
                payload: { orderId: created.id, status: OrderStatus.PENDING },
              },
            ],
          });
          return created;
        },
        { maxWait: 5000, timeout: 10000 },
      );
    } catch (err: any) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        const parallelOrder = await this.prisma.order.findUnique({
          where: {
            userId_idempotencyKey: { userId: user.id, idempotencyKey: key },
          },
        });
        if (parallelOrder) {
          return this.findMyOrder(parallelOrder.id, user.id);
        }
      }
      throw err;
    }

    return order;
  }

  async changeStatus(
    orderId: number,
    to: OrderStatus,
    actor: IUser | null,
    opts: { userId?: number; onlyFrom?: OrderStatus; note?: string } = {},
  ) {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        ...(opts.userId && { userId: opts.userId }),
      },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    if (opts.onlyFrom && order.status !== opts.onlyFrom) {
      const nhan = ORDER_STATUS_LABELS[opts.onlyFrom];
      throw new BadRequestException(
        `Chỉ thao tác được với đơn đang ở trạng thái ${nhan}`,
      );
    }

    if (!canTransition(order.status, to)) {
      const nhanCu = ORDER_STATUS_LABELS[order.status];
      const nhanMoi = ORDER_STATUS_LABELS[to];
      throw new BadRequestException(
        `Không thể chuyển đơn từ ${nhanCu} sang ${nhanMoi}`,
      );
    }

    if (to === OrderStatus.PAID && order.expiresAt <= new Date()) {
      throw new BadRequestException('Đơn hàng đã hết hạn thanh toán');
    }

    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: orderId, status: order.status },
        data: {
          status: to,
          ...(to === OrderStatus.PAID && { paidAt: new Date() }),
        },
      });

      if (count === 0) {
        throw new ConflictException(
          'Đơn hàng vừa được cập nhật bởi thao tác khác, vui lòng tải lại',
        );
      }

      if (to === OrderStatus.CANCELLED) {
        const sortedItems = [...order.items].sort(
          (a, b) => a.productId - b.productId,
        );
        for (const item of sortedItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus: to,
          changedBy: actor?.email ?? null,
          note: opts.note,
        },
      });

      await tx.outbox.create({
        data: { name: 'notify', payload: { orderId, status: to } },
      });
    });

    return this.findMyOrder(orderId, order.userId);
  }

  pay(id: number, user: IUser) {
    return this.changeStatus(id, OrderStatus.PAID, user, {
      userId: user.id,
      onlyFrom: OrderStatus.PENDING,
    });
  }

  cancel(id: number, user: IUser) {
    return this.changeStatus(id, OrderStatus.CANCELLED, user, {
      userId: user.id,
      onlyFrom: OrderStatus.PENDING,
      note: 'Khách hủy đơn',
    });
  }

  updateStatus(id: number, dto: UpdateOrderStatusDto, actor: IUser) {
    return this.changeStatus(id, dto.status, actor, { note: dto.note });
  }

  async findAll(q: QueryOrderDto) {
    const where: Prisma.OrderWhereInput = {
      status: q.status,
      userId: q.userId,
    };
    const [total, result] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        ...pageArgs(q),
        orderBy: orderBy(q.sort, ['createdAt', 'totalAmount']),
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);
    return pageResult(q, total, result);
  }

  async findOneAdmin(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        history: { orderBy: { createdAt: 'asc' } },
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    return {
      ...order,
      allowedNext: ORDER_TRANSITIONS[order.status],
    };
  }

  async findMine(q: QueryMyOrderDto, user: IUser) {
    const where: Prisma.OrderWhereInput = {
      userId: user.id,
      status: q.status,
    };
    const [total, result] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        ...pageArgs(q),
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      }),
    ]);
    return pageResult(q, total, result);
  }

  async findMyOrder(id: number, userId: number) {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      include: {
        items: true,
        history: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    return order;
  }

  // Chạy trong job 'notify' (orders.processor.ts). Lỗi thì ném ra để BullMQ thử lại.
  // status lấy từ payload chứ không đọc order.status: relay đẩy trễ vài giây thì mail vẫn đúng trạng thái lúc đổi
  async notify(orderId: number, status: OrderStatus) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { name: true, email: true } },
        items: true,
      },
    });
    if (!order) return;
    const statusLabel = ORDER_STATUS_LABELS[status];
    const totalText = order.totalAmount.toLocaleString('vi-VN') + ' đ';
    const expiresAtText =
      status === OrderStatus.PENDING
        ? new Date(order.expiresAt).toLocaleString('vi-VN')
        : undefined;

    const context = {
      customerName: order.user.name,
      orderId: order.id,
      statusLabel,
      totalText,
      expiresAtText,
      items: order.items.map((item) => ({
        productName: item.productName,
        quantity: item.quantity,
        lineTotalText:
          (item.unitPrice * item.quantity).toLocaleString('vi-VN') + ' đ',
      })),
    };

    await this.mailService.deliver(
      order.user.email,
      `[MiniShop] Đơn #${order.id}: ${statusLabel}`,
      'order-status',
      context,
    );
  }
}
