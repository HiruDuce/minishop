import { PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../core/paginate';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsInt()
  @Min(0)
  @Max(1_000_000_000)
  price: number;

  @IsInt()
  @Min(0)
  stock: number;

  @Matches(/^\/images\/product\//, {
    message: 'imageUrl phải bắt đầu bằng /images/product/',
  })
  imageUrl: string;

  @IsInt()
  @Min(1)
  categoryId: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class QueryProductDto extends PaginationQueryDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) minPrice?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) maxPrice?: number;
}

export class QueryManageProductDto extends PaginationQueryDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) categoryId?: number;

  // lấy từ obj gốc: implicit conversion sẽ biến chuỗi 'false' thành true
  @IsOptional()
  @Transform(({ obj }) =>
    obj.isActive === 'true'
      ? true
      : obj.isActive === 'false'
        ? false
        : obj.isActive,
  )
  @IsBoolean()
  isActive?: boolean;
}
