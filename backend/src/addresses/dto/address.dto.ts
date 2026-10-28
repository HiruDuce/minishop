import { PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class CreateAddressDto {
  @IsString()
  @IsNotEmpty()
  receiverName: string;

  @Matches(/^0\d{9}$/, {
    message: 'Số điện thoại phải có 10 số, bắt đầu bằng 0',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  line: string;

  @IsString()
  @IsNotEmpty()
  city: string;
}

export class UpdateAddressDto extends PartialType(CreateAddressDto) {}
