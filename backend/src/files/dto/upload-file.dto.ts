import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty } from 'class-validator';

export class UploadFileDto {
  @ApiProperty({ example: 'product', enum: ['product'] })
  @IsNotEmpty({ message: 'folder không được để trống' })
  @IsIn(['product'], { message: 'folder chỉ được phép là "product"' })
  folder: 'product';
}
