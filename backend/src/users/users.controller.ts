import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { type IUser, ResponseMessage, User } from '../decorator/customize';
import { UsersService } from './users.service';
import { CreateUserDto, QueryUserDto, UpdateUserDto } from './dto/user.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get()
  @ResponseMessage('Lấy danh sách người dùng')
  findAll(@Query() q: QueryUserDto) {
    return this.service.findAll(q);
  }

  @Get(':id')
  @ResponseMessage('Lấy chi tiết người dùng')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @ResponseMessage('Tạo người dùng')
  create(@Body() dto: CreateUserDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  @ResponseMessage('Cập nhật người dùng')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @User() actor: IUser,
  ) {
    return this.service.update(id, dto, actor);
  }
}
