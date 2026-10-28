import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import Redis from 'ioredis';
import { PrismaService } from '../core/prisma.service';
import { REDIS } from '../core/redis.provider';
import { orderBy, pageArgs, pageResult } from '../core/paginate';
import {
  CreateProductDto,
  QueryManageProductDto,
  QueryProductDto,
  UpdateProductDto,
} from './dto/product.dto';

const CACHE_TTL = 30;
const category = { select: { id: true, name: true } };
const contains = (v?: string) =>
  v ? { contains: v, mode: 'insensitive' as const } : undefined;

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    @Inject(REDIS) private redis: Redis,
  ) {}

  async findPublic(q: QueryProductDto) {
    const key = `products:public:${JSON.stringify(q)}`;
    const cached = await this.redis.get(key).catch(() => null);
    if (cached) return JSON.parse(cached);

    const where: Prisma.ProductWhereInput = {
      isActive: true,
      deletedAt: null,
      name: contains(q.name),
      categoryId: q.categoryId,
      price:
        q.minPrice !== undefined || q.maxPrice !== undefined
          ? { gte: q.minPrice, lte: q.maxPrice }
          : undefined,
    };
    const [total, result] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        ...pageArgs(q),
        orderBy: orderBy(q.sort, ['price', 'createdAt', 'name']),
        include: { category },
      }),
    ]);
    const page = pageResult(q, total, result);
    // ponytail: không xóa cache khi sửa sản phẩm/trừ kho → số tồn hiển thị trễ tối đa 30s; đặt hàng luôn kiểm kho thật trong DB.
    await this.redis
      .set(key, JSON.stringify(page), 'EX', CACHE_TTL)
      .catch(() => null);
    return page;
  }

  async findOnePublic(id: number) {
    const product = await this.prisma.product.findFirst({
      where: { id, isActive: true, deletedAt: null },
      include: { category },
    });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return product;
  }

  async findManage(q: QueryManageProductDto) {
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      name: contains(q.name),
      categoryId: q.categoryId,
      isActive: q.isActive,
    };
    const [total, result] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        ...pageArgs(q),
        orderBy: orderBy(q.sort, ['price', 'createdAt', 'name', 'stock']),
        include: { category },
      }),
    ]);
    return pageResult(q, total, result);
  }

  // categoryId không tồn tại → P2003 → 400 qua PrismaExceptionFilter
  create(dto: CreateProductDto) {
    return this.prisma.product.create({ data: dto });
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findAlive(id);
    return this.prisma.product.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findAlive(id);
    return this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  private async findAlive(id: number) {
    const product = await this.prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return product;
  }
}
