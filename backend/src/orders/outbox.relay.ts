import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../core/prisma.service';

// Vài giây một lần: đọc dòng outbox chưa gửi → đẩy sang hàng đợi 'orders' → đánh dấu sentAt.
// Sập giữa "đẩy" và "đánh dấu" thì lần sau đẩy lại; jobId = outbox-<id> khiến BullMQ bỏ qua bản trùng.
// ponytail: chạy 2 bản backend thì 2 relay cùng đọc một dòng (jobId vẫn chặn trùng); khoá dòng bằng FOR UPDATE SKIP LOCKED khi lên nhiều bản.
// ponytail: dòng đã gửi không bao giờ bị xoá; thêm deleteMany sentAt < 7 ngày khi bảng lớn.
@Injectable()
export class OutboxRelay implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxRelay.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private prisma: PrismaService,
    @InjectQueue('orders') private ordersQueue: Queue,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), 2000);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  async tick() {
    if (this.running) return; // lượt trước chưa xong thì bỏ lượt này
    this.running = true;
    try {
      const rows = await this.prisma.outbox.findMany({
        where: { sentAt: null },
        orderBy: { id: 'asc' },
        take: 100,
      });
      for (const row of rows) {
        await this.ordersQueue.add(row.name, row.payload, {
          jobId: `outbox-${row.id}`,
          delay: Math.max(0, row.runAt.getTime() - Date.now()),
          attempts: 5,
          backoff: { type: 'exponential', delay: 5000 },
          removeOnComplete: { age: 24 * 3600 }, // giữ 1 ngày để jobId còn chặn được bản trùng
          removeOnFail: 1000,
        });
        await this.prisma.outbox.update({
          where: { id: row.id },
          data: { sentAt: new Date() },
        });
      }
    } catch (err: any) {
      // Redis/DB lỗi: dòng vẫn sentAt = null, lượt sau thử lại
      this.logger.error(`Relay outbox lỗi: ${err?.message}`);
    } finally {
      this.running = false;
    }
  }
}
