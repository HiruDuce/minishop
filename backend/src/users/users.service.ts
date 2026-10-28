import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../core/prisma.service';
import { pageArgs, pageResult } from '../core/paginate';
import { IUser } from '../decorator/customize';
import { CreateUserDto, QueryUserDto, UpdateUserDto } from './dto/user.dto';

const roleSelect = { select: { id: true, name: true } };

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    await this.assertRole(dto.roleId);
    return this.prisma.user.create({
      data: { ...dto, password: await bcrypt.hash(dto.password, 10) },
      include: { role: roleSelect },
    });
  }

  async findAll(q: QueryUserDto) {
    const contains = (v?: string) =>
      v ? { contains: v, mode: 'insensitive' as const } : undefined;
    const where: Prisma.UserWhereInput = {
      name: contains(q.name),
      email: contains(q.email),
      roleId: q.roleId,
    };
    const [total, result] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        ...pageArgs(q),
        orderBy: { id: 'asc' },
        include: { role: roleSelect },
      }),
    ]);
    return pageResult(q, total, result);
  }

  // P2025 → 404 qua PrismaExceptionFilter
  findOne(id: number) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id },
      include: { role: roleSelect },
    });
  }

  findByEmailWithPassword(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      omit: { password: false },
      include: { role: roleSelect },
    });
  }

  findByIdWithRefreshToken(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
      omit: { refreshToken: false },
      include: { role: roleSelect },
    });
  }

  setRefreshToken(id: number, hash: string | null) {
    return this.prisma.user.update({
      where: { id },
      data: { refreshToken: hash },
    });
  }

  async update(id: number, dto: UpdateUserDto, actor: IUser) {
    if (
      actor.id === id &&
      ((dto.roleId !== undefined && dto.roleId !== actor.role.id) ||
        dto.isActive === false)
    )
      throw new BadRequestException(
        'Không thể tự khóa hoặc đổi vai trò của chính mình',
      );
    if (dto.roleId !== undefined) await this.assertRole(dto.roleId);
    return this.prisma.user.update({
      where: { id },
      data: dto,
      include: { role: roleSelect },
    });
  }

  private async assertRole(roleId: number) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw new BadRequestException('Vai trò không tồn tại');
  }
}
