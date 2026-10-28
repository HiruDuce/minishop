import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../core/prisma.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

// Luôn lọc theo userId: địa chỉ của người khác → 404
@Injectable()
export class AddressesService {
  constructor(private prisma: PrismaService) {}

  findMine(userId: number) {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
    });
  }

  create(dto: CreateAddressDto, userId: number) {
    return this.prisma.address.create({ data: { ...dto, userId } });
  }

  async findOwned(id: number, userId: number) {
    const address = await this.prisma.address.findFirst({
      where: { id, userId },
    });
    if (!address) throw new NotFoundException('Không tìm thấy địa chỉ');
    return address;
  }

  async update(id: number, dto: UpdateAddressDto, userId: number) {
    await this.findOwned(id, userId);
    return this.prisma.address.update({ where: { id }, data: dto });
  }

  async remove(id: number, userId: number) {
    await this.findOwned(id, userId);
    return this.prisma.address.delete({ where: { id } });
  }
}
