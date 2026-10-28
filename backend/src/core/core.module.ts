import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { REDIS, redisProvider } from './redis.provider';

@Global()
@Module({
  providers: [PrismaService, redisProvider],
  exports: [PrismaService, REDIS],
})
export class CoreModule {}
