import { PartialType, PickType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../core/paginate';

const lower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @Transform(lower)
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  password: string;

  @IsInt()
  @Min(1)
  roleId: number;
}

// Không cho sửa email, password ở API này
export class UpdateUserDto extends PartialType(
  PickType(CreateUserDto, ['name', 'roleId'] as const),
) {
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class QueryUserDto extends PaginationQueryDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsInt() @Min(1) roleId?: number;
}
