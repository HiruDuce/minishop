import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  type IUser,
  ResponseMessage,
  SkipPermission,
  User,
} from '../decorator/customize';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  QueryMyOrderDto,
  QueryOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @SkipPermission()
  @Post()
  @ResponseMessage('Đặt hàng thành công')
  create(
    @Headers('idempotency-key') key: string | undefined,
    @Body() dto: CreateOrderDto,
    @User() user: IUser,
  ) {
    return this.service.create(dto, key, user);
  }

  // Khai báo 'me' và 'me/:id' TRƯỚC ':id' để không bị match nhầm vào ':id'
  @SkipPermission()
  @Get('me')
  @ResponseMessage('Lấy danh sách đơn hàng của tôi')
  findMine(@Query() q: QueryMyOrderDto, @User() user: IUser) {
    return this.service.findMine(q, user);
  }

  @SkipPermission()
  @Get('me/:id')
  @ResponseMessage('Lấy chi tiết đơn hàng của tôi')
  findMyOrder(@Param('id', ParseIntPipe) id: number, @User() user: IUser) {
    return this.service.findMyOrder(id, user.id);
  }

  @SkipPermission()
  @Post(':id/pay')
  @ResponseMessage('Thanh toán đơn hàng thành công')
  pay(@Param('id', ParseIntPipe) id: number, @User() user: IUser) {
    return this.service.pay(id, user);
  }

  @SkipPermission()
  @Post(':id/cancel')
  @ResponseMessage('Hủy đơn hàng thành công')
  cancel(@Param('id', ParseIntPipe) id: number, @User() user: IUser) {
    return this.service.cancel(id, user);
  }

  @Get()
  @ResponseMessage('Lấy danh sách đơn hàng (quản trị)')
  findAll(@Query() q: QueryOrderDto) {
    return this.service.findAll(q);
  }

  @Get(':id')
  @ResponseMessage('Lấy chi tiết đơn hàng (quản trị)')
  findOneAdmin(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneAdmin(id);
  }

  @Patch(':id/status')
  @ResponseMessage('Cập nhật trạng thái đơn hàng')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
    @User() user: IUser,
  ) {
    return this.service.updateStatus(id, dto, user);
  }
}
