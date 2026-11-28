import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../core/prisma.service';
import { pageArgs, pageResult } from '../core/paginate';
import { CreateRoleDto, QueryRoleDto, UpdateRoleDto } from './dto/role.dto';

export const ADMIN_ROLE = 'ADMIN';
export const STAFF_ROLE = 'STAFF';
export const CUSTOMER_ROLE = 'CUSTOMER';

@Injectable()
export class RolesService {
  constructor(private prisma: PrismaService) {}

  create({ permissionIds, ...data }: CreateRoleDto) {
    return this.prisma.role.create({
      data: {
        ...data,
        permissions: { connect: (permissionIds ?? []).map((id) => ({ id })) },
      },
      include: { permissions: true },
    });
  }

  async findAll(q: QueryRoleDto) {
    const [total, result] = await this.prisma.$transaction([
      this.prisma.role.count(),
      this.prisma.role.findMany({
        ...pageArgs(q),
        orderBy: { id: 'asc' },
        include: { permissions: true },
      }),
    ]);
    return pageResult(q, total, result);
  }

  // P2025 → 404 qua PrismaExceptionFilter
  findOne(id: number) {
    return this.prisma.role.findUniqueOrThrow({
      where: { id },
      include: { permissions: true },
    });
  }

  findByName(name: string) {
    return this.prisma.role.findFirst({ where: { name, isActive: true } });
  }

  async findPermissions(roleId: number) {
    const role = await this.prisma.role.findFirst({
      where: { id: roleId, isActive: true },
      select: {
        permissions: { select: { method: true, apiPath: true, module: true } },
      },
    });
    return role?.permissions ?? [];
  }

  async update(id: number, { permissionIds, ...data }: UpdateRoleDto) {
    const role = await this.findOne(id);
    if (
      role.name === ADMIN_ROLE &&
      ((data.name !== undefined && data.name !== ADMIN_ROLE) ||
        data.isActive === false)
    )
      throw new BadRequestException('Không được đổi tên hoặc tắt role ADMIN');
    return this.prisma.role.update({
      where: { id },
      data: {
        ...data,
        ...(permissionIds && {
          permissions: { set: permissionIds.map((pid) => ({ id: pid })) },
        }),
      },
      include: { permissions: true },
    });
  }

  async remove(id: number) {
    const role = await this.findOne(id);
    if (role.name === ADMIN_ROLE)
      throw new BadRequestException('Không được xóa role ADMIN');
    // role đang có user → P2003 → 400 qua PrismaExceptionFilter
    return this.prisma.role.delete({ where: { id } });
  }
}
