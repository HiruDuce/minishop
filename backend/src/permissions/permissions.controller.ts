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
import { PermissionsService } from './permissions.service';
import {
  CreatePermissionDto,
  QueryPermissionDto,
  UpdatePermissionDto,
} from './dto/permission.dto';

@ApiTags('permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly service: PermissionsService) {}

  @Get()
  @ResponseMessage('Lấy danh sách quyền')
  findAll(@Query() q: QueryPermissionDto) {
    return this.service.findAll(q);
  }

  @Get(':id')
  @ResponseMessage('Lấy chi tiết quyền')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @ResponseMessage('Tạo quyền')
  create(@Body() dto: CreatePermissionDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @ResponseMessage('Cập nhật quyền')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePermissionDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @ResponseMessage('Xóa quyền')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
