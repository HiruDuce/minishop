import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';
import { PaginationQueryDto } from '../../core/paginate';

const upper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

export class CreatePermissionDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsIn(['GET', 'POST', 'PATCH', 'DELETE'])
  method: string;

  @Matches(/^\/api\/v1\//, { message: 'apiPath phải bắt đầu bằng /api/v1/' })
  apiPath: string;

  @Transform(upper)
  @IsString()
  @IsNotEmpty()
  module: string;
}

export class UpdatePermissionDto extends PartialType(CreatePermissionDto) {}

export class QueryPermissionDto extends PaginationQueryDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() module?: string;
  @IsOptional() @IsString() method?: string;
  @IsOptional() @IsString() apiPath?: string;
}
