import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { HttpException, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { OrderStatus } from '@prisma/client';
import { OrdersService } from './orders.service';

@Processor('orders')
export class OrdersProcessor extends WorkerHost {
  private readonly logger = new Logger(OrdersProcessor.name);

  constructor(private ordersService: OrdersService) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name === 'notify') {
      await this.ordersService.notify(job.data.orderId, job.data.status);
      return;
    }
    if (job.name === 'expire') {
      const { orderId } = job.data;
      try {
        await this.ordersService.changeStatus(
          orderId,
          OrderStatus.CANCELLED,
          null,
          {
            onlyFrom: OrderStatus.PENDING,
            note: 'Hết hạn thanh toán',
          },
        );
        this.logger.log(
          `Đã tự động hủy đơn hàng #${orderId} do hết hạn thanh toán`,
        );
      } catch (err: any) {
        if (err instanceof HttpException) {
          // Đơn đã thanh toán, đã hủy trước đó hoặc gặp xung đột (409)
          this.logger.debug(`Bỏ qua hủy đơn hàng #${orderId}: ${err.message}`);
          return;
        }
        throw err;
      }
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    this.logger.warn(
      `Job ${job.name} (order #${job.data?.orderId}) thất bại: ${err.message}`,
    );
  }
}
