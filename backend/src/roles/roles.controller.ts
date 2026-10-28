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
import { ResponseMessage } from '../decorator/customize';
import { RolesService } from './roles.service';
import { CreateRoleDto, QueryRoleDto, UpdateRoleDto } from './dto/role.dto';

@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly service: RolesService) {}

  @Get()
  @ResponseMessage('Lấy danh sách vai trò')
  findAll(@Query() q: QueryRoleDto) {
    return this.service.findAll(q);
  }

  @Get(':id')
  @ResponseMessage('Lấy chi tiết vai trò')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @ResponseMessage('Tạo vai trò')
  create(@Body() dto: CreateRoleDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @ResponseMessage('Cập nhật vai trò')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRoleDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @ResponseMessage('Xóa vai trò')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
