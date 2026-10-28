import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public, ResponseMessage } from '../decorator/customize';
import { ProductsService } from './products.service';
import {
  CreateProductDto,
  QueryManageProductDto,
  QueryProductDto,
  UpdateProductDto,
} from './dto/product.dto';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Public()
  @Get()
  @ResponseMessage('Lấy danh sách sản phẩm')
  findPublic(@Query() q: QueryProductDto) {
    return this.service.findPublic(q);
  }

  // phải khai báo trước ':id'
  @Get('manage')
  @ResponseMessage('Lấy danh sách sản phẩm (quản trị)')
  findManage(@Query() q: QueryManageProductDto) {
    return this.service.findManage(q);
  }

  @Public()
  @Get(':id')
  @ResponseMessage('Lấy chi tiết sản phẩm')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOnePublic(id);
  }

  @Post()
  @ResponseMessage('Tạo sản phẩm')
  create(@Body() dto: CreateProductDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @ResponseMessage('Cập nhật sản phẩm')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @ResponseMessage('Xóa sản phẩm')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
