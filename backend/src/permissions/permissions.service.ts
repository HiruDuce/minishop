import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../core/prisma.service';
import { orderBy, pageArgs, pageResult } from '../core/paginate';
import {
  CreatePermissionDto,
  QueryPermissionDto,
  UpdatePermissionDto,
} from './dto/permission.dto';

@Injectable()
export class PermissionsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreatePermissionDto) {
    return this.prisma.permission.create({ data: dto });
  }

  async findAll(q: QueryPermissionDto) {
    const contains = (v?: string) =>
      v ? { contains: v, mode: 'insensitive' as const } : undefined;
    const where: Prisma.PermissionWhereInput = {
      name: contains(q.name),
      module: contains(q.module),
      method: contains(q.method),
      apiPath: contains(q.apiPath),
    };
    const [total, result] = await this.prisma.$transaction([
      this.prisma.permission.count({ where }),
      this.prisma.permission.findMany({
        where,
        ...pageArgs(q),
        orderBy: orderBy(q.sort, [
          'name',
          'module',
          'method',
          'apiPath',
          'createdAt',
        ]),
      }),
    ]);
    return pageResult(q, total, result);
  }

  // P2025 → 404 qua PrismaExceptionFilter
  findOne(id: number) {
    return this.prisma.permission.findUniqueOrThrow({ where: { id } });
  }

  update(id: number, dto: UpdatePermissionDto) {
    return this.prisma.permission.update({ where: { id }, data: dto });
  }

  remove(id: number) {
    return this.prisma.permission.delete({ where: { id } });
  }
}
