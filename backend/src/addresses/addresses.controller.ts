import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  type IUser,
  ResponseMessage,
  SkipPermission,
  User,
} from '../decorator/customize';
import { AddressesService } from './addresses.service';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';

@ApiTags('addresses')
@SkipPermission()
@Controller('addresses')
export class AddressesController {
  constructor(private readonly service: AddressesService) {}

  @Get()
  @ResponseMessage('Lấy danh sách địa chỉ')
  findMine(@User() user: IUser) {
    return this.service.findMine(user.id);
  }

  @Post()
  @ResponseMessage('Thêm địa chỉ')
  create(@Body() dto: CreateAddressDto, @User() user: IUser) {
    return this.service.create(dto, user.id);
  }

  @Patch(':id')
  @ResponseMessage('Cập nhật địa chỉ')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAddressDto,
    @User() user: IUser,
  ) {
    return this.service.update(id, dto, user.id);
  }

  @Delete(':id')
  @ResponseMessage('Xóa địa chỉ')
  remove(@Param('id', ParseIntPipe) id: number, @User() user: IUser) {
    return this.service.remove(id, user.id);
  }
}
