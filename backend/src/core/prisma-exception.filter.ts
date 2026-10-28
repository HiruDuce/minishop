import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    switch (exception.code) {
      case 'P2002':
        return super.catch(
          new BadRequestException(
            'Dữ liệu bị trùng: ' + String(exception.meta?.target ?? ''),
          ),
          host,
        );
      case 'P2003':
        return super.catch(
          new BadRequestException(
            'Dữ liệu đang được sử dụng ở nơi khác hoặc tham chiếu không tồn tại',
          ),
          host,
        );
      case 'P2025':
        return super.catch(
          new NotFoundException('Không tìm thấy bản ghi'),
          host,
        );
      default:
        return super.catch(exception, host);
    }
  }
}
