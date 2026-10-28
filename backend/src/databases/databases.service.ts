import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../core/prisma.service';
import { ADMIN_ROLE, CUSTOMER_ROLE, STAFF_ROLE } from '../roles/roles.service';
import { INIT_CATEGORIES, INIT_PERMISSIONS, INIT_PRODUCTS } from './seed-data';

@Injectable()
export class DatabasesService implements OnModuleInit {
  private readonly logger = new Logger(DatabasesService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  async onModuleInit() {
    if (this.config.get('SHOULD_INIT') !== 'true') return;
    if ((await this.prisma.permission.count()) > 0) return;

    await this.prisma.permission.createMany({
      data: INIT_PERMISSIONS.map(({ seedRoles, ...p }) => p),
    });
    const perms = await this.prisma.permission.findMany();
    this.logger.log(`Đã seed ${perms.length} permissions`);

    const connect = (ids: number[]) => ({ connect: ids.map((id) => ({ id })) });
    const staffKeys = new Set(
      INIT_PERMISSIONS.filter((p) => p.seedRoles.includes('STAFF')).map(
        (p) => `${p.method} ${p.apiPath}`,
      ),
    );
    const staffIds = perms
      .filter((p) => staffKeys.has(`${p.method} ${p.apiPath}`))
      .map((p) => p.id);
    const [admin, staff, customer] = await Promise.all([
      this.prisma.role.create({
        data: {
          name: ADMIN_ROLE,
          description: 'Quản trị viên',
          permissions: connect(perms.map((p) => p.id)),
        },
      }),
      this.prisma.role.create({
        data: {
          name: STAFF_ROLE,
          description: 'Nhân viên',
          permissions: connect(staffIds),
        },
      }),
      this.prisma.role.create({
        data: { name: CUSTOMER_ROLE, description: 'Khách hàng' },
      }),
    ]);
    this.logger.log('Đã seed 3 roles');

    const password = await bcrypt.hash(
      this.config.getOrThrow<string>('ADMIN_PASSWORD'),
      10,
    );
    await this.prisma.user.createMany({
      data: [
        {
          name: 'Admin',
          email: this.config.getOrThrow<string>('ADMIN_EMAIL').toLowerCase(),
          password,
          roleId: admin.id,
        },
        {
          name: 'Staff',
          email: 'staff@minishop.local',
          password,
          roleId: staff.id,
        },
        {
          name: 'Customer',
          email: 'customer@minishop.local',
          password,
          roleId: customer.id,
        },
      ],
    });
    this.logger.log('Đã seed 3 users');

    await this.prisma.category.createMany({
      data: INIT_CATEGORIES.map((name) => ({ name })),
    });
    const cats = new Map(
      (await this.prisma.category.findMany()).map((c) => [c.name, c.id]),
    );
    this.logger.log(`Đã seed ${cats.size} categories`);

    await this.prisma.product.createMany({
      data: INIT_PRODUCTS.map(({ categoryName, ...p }) => ({
        ...p,
        categoryId: cats.get(categoryName)!,
      })),
    });
    this.logger.log(`Đã seed ${INIT_PRODUCTS.length} products`);

    const customerUser = await this.prisma.user.findUniqueOrThrow({
      where: { email: 'customer@minishop.local' },
    });
    await this.prisma.address.create({
      data: {
        userId: customerUser.id,
        receiverName: 'Nguyễn Văn A',
        phone: '0901234567',
        line: '123 Nguyễn Huệ, Quận 1',
        city: 'TP. Hồ Chí Minh',
      },
    });
    this.logger.log('Đã seed địa chỉ mẫu');
  }
}
