import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AddressesModule } from '../addresses/addresses.module';
import { MailModule } from '../mail/mail.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { OrdersProcessor } from './orders.processor';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'orders' }),
    AddressesModule,
    MailModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService, OrdersProcessor],
  exports: [OrdersService],
})
export class OrdersModule {}
