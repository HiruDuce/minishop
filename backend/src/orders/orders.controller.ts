import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseIntPipe,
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
import { CreateOrderDto, QueryMyOrderDto } from './dto/order.dto';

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
}
