import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { getQueueToken } from '@nestjs/bullmq';
import { PrismaService } from '../core/prisma.service';
import { OrdersService } from './orders.service';
import { OrdersProcessor } from './orders.processor';
import { AddressesService } from '../addresses/addresses.service';
import { MailService } from '../mail/mail.service';
import { IUser } from '../decorator/customize';

describe('OrdersService & OrdersProcessor DB Integration', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let ordersService: OrdersService;
  let ordersProcessor: OrdersProcessor;

  let dummyUser: IUser;
  let addressId: number;
  let productId: number;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [() => ({ ORDER_EXPIRE_MINUTES: 15 })],
        }),
      ],
      providers: [
        PrismaService,
        OrdersService,
        OrdersProcessor,
        AddressesService,
        {
          provide: getQueueToken('orders'),
          useValue: { add: jest.fn().mockResolvedValue({}) },
        },
        {
          provide: MailService,
          useValue: { send: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    prisma = moduleRef.get<PrismaService>(PrismaService);
    ordersService = moduleRef.get<OrdersService>(OrdersService);
    ordersProcessor = moduleRef.get<OrdersProcessor>(OrdersProcessor);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await moduleRef.close();
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe(`
      TRUNCATE TABLE
        "outbox",
        "order_status_history",
        "order_items",
        "orders",
        "addresses",
        "products",
        "categories",
        "users",
        "roles",
        "permissions",
        "_PermissionToRole"
      RESTART IDENTITY CASCADE;
    `);

    const role = await prisma.role.create({
      data: { name: 'CUSTOMER' },
    });

    const user = await prisma.user.create({
      data: {
        name: 'Test Customer',
        email: 'customer@minishop.local',
        password: 'hashedpassword',
        roleId: role.id,
      },
    });

    dummyUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: { id: role.id, name: role.name },
    };

    const category = await prisma.category.create({
      data: { name: 'Thời trang' },
    });

    const product = await prisma.product.create({
      data: {
        name: 'Sản phẩm thử nghiệm',
        description: 'Mô tả',
        price: 100000,
        stock: 5,
        imageUrl: '/images/product/test.png',
        categoryId: category.id,
      },
    });
    productId = product.id;

    const address = await prisma.address.create({
      data: {
        userId: user.id,
        receiverName: 'Người nhận',
        phone: '0901234567',
        line: '123 Đường ABC',
        city: 'TP. HCM',
      },
    });
    addressId = address.id;
  });

  it('1. 10 đơn khác key cùng mua 1 cái khi kho còn 5 -> đúng 5 thành công, 5 bị 400; stock = 0; có đúng 5 đơn', async () => {
    const promises = Array.from({ length: 10 }, (_, i) =>
      ordersService.create(
        {
          addressId,
          items: [{ productId, quantity: 1 }],
        },
        `key-test1-${i}`,
        dummyUser,
      ),
    );

    const results = await Promise.allSettled(promises);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter(
      (r) => r.status === 'rejected',
    ) as PromiseRejectedResult[];

    expect(fulfilled.length).toBe(5);
    expect(rejected.length).toBe(5);
    for (const r of rejected) {
      expect(r.reason?.status).toBe(400);
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    expect(product?.stock).toBe(0);

    const count = await prisma.order.count();
    expect(count).toBe(5);
  });

  it('2. 5 request cùng một key -> cả 5 trả cùng một order.id; chỉ 1 đơn; stock = 4', async () => {
    const promises = Array.from({ length: 5 }, () =>
      ordersService.create(
        {
          addressId,
          items: [{ productId, quantity: 1 }],
        },
        'key-same-key-12345',
        dummyUser,
      ),
    );

    const results = await Promise.allSettled(promises);
    const fulfilled = results.filter(
      (r) => r.status === 'fulfilled',
    ) as PromiseFulfilledResult<any>[];

    expect(fulfilled.length).toBe(5);
    const firstOrderId = fulfilled[0].value.id;
    for (const r of fulfilled) {
      expect(r.value.id).toBe(firstOrderId);
    }

    const orderCount = await prisma.order.count();
    expect(orderCount).toBe(1);

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    expect(product?.stock).toBe(4);
  });

  it('3. Hủy đơn PENDING (mua 2) -> stock từ 3 về 5; history có 2 dòng', async () => {
    const order = await ordersService.create(
      {
        addressId,
        items: [{ productId, quantity: 2 }],
      },
      'key-cancel-12345',
      dummyUser,
    );

    let product = await prisma.product.findUnique({
      where: { id: productId },
    });
    expect(product?.stock).toBe(3);

    await ordersService.cancel(order.id, dummyUser);

    product = await prisma.product.findUnique({
      where: { id: productId },
    });
    expect(product?.stock).toBe(5);

    const history = await prisma.orderStatusHistory.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(history.length).toBe(2);
    expect(history[0].fromStatus).toBeNull();
    expect(history[0].toStatus).toBe('PENDING');
    expect(history[1].fromStatus).toBe('PENDING');
    expect(history[1].toStatus).toBe('CANCELLED');
    expect(history[1].changedBy).toBe(dummyUser.email);
  });

  it('4. Đã thanh toán thì job hết hạn không hủy: tạo -> pay -> processor.process({ name: expire }) không ném lỗi; đơn vẫn PAID; stock = 4', async () => {
    const order = await ordersService.create(
      {
        addressId,
        items: [{ productId, quantity: 1 }],
      },
      'key-pay-then-expire',
      dummyUser,
    );

    await ordersService.pay(order.id, dummyUser);

    await expect(
      ordersProcessor.process({
        name: 'expire',
        data: { orderId: order.id },
      } as any),
    ).resolves.not.toThrow();

    const currentOrder = await prisma.order.findUnique({
      where: { id: order.id },
    });
    expect(currentOrder?.status).toBe('PAID');

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    expect(product?.stock).toBe(4);
  });

  it('5. Thanh toán và hết hạn cùng lúc -> đúng 1 bên thành công; trạng thái cuối là PAID hoặc CANCELLED; nếu CANCELLED thì stock = 5, nếu PAID thì stock = 4; history có đúng 2 dòng', async () => {
    const order = await ordersService.create(
      {
        addressId,
        items: [{ productId, quantity: 1 }],
      },
      'key-concurrent-pay-expire',
      dummyUser,
    );

    await Promise.allSettled([
      ordersService.pay(order.id, dummyUser),
      ordersProcessor.process({
        name: 'expire',
        data: { orderId: order.id },
      } as any),
    ]);

    const finalOrder = await prisma.order.findUnique({
      where: { id: order.id },
    });
    expect(['PAID', 'CANCELLED']).toContain(finalOrder?.status);

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (finalOrder?.status === 'PAID') {
      expect(product?.stock).toBe(4);
    } else {
      expect(product?.stock).toBe(5);
    }

    const history = await prisma.orderStatusHistory.findMany({
      where: { orderId: order.id },
    });
    expect(history.length).toBe(2);
  });

  it('6. Outbox: tạo đơn ghi expire (runAt = expiresAt) + notify PENDING; hủy ghi thêm notify CANCELLED; tất cả chưa gửi', async () => {
    const order = await ordersService.create(
      { addressId, items: [{ productId, quantity: 1 }] },
      'key-outbox-12345',
      dummyUser,
    );
    await ordersService.cancel(order.id, dummyUser);

    const rows = await prisma.outbox.findMany({ orderBy: { id: 'asc' } });
    expect(rows.map((r) => [r.name, r.payload])).toEqual([
      ['expire', { orderId: order.id }],
      ['notify', { orderId: order.id, status: 'PENDING' }],
      ['notify', { orderId: order.id, status: 'CANCELLED' }],
    ]);
    expect(rows[0].runAt).toEqual(order.expiresAt);
    expect(rows.every((r) => r.sentAt === null)).toBe(true);
  });
});
