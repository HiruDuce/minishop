import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import * as bcrypt from 'bcryptjs';
import Redis from 'ioredis';
import { REDIS } from '../core/redis.provider';
import { UsersService } from '../users/users.service';

const MAX_FAILS = 5;
const LOCK_SECONDS = 15 * 60;

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(
    private usersService: UsersService,
    @Inject(REDIS) private redis: Redis,
  ) {
    super({ usernameField: 'email' });
  }

  async validate(email: string, password: string) {
    const key = `login-fail:${email.toLowerCase()}`;
    const fails = Number(await this.redis.get(key).catch(() => null));
    if (fails >= MAX_FAILS) {
      throw new HttpException(
        'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      await this.recordFail(key);
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }
    if (!user.isActive) throw new UnauthorizedException('Tài khoản đã bị khóa');

    await this.redis.del(key).catch(() => null);
    return user;
  }

  // ponytail: INCR và EXPIRE là 2 lệnh riêng; server sập giữa 2 lệnh thì key không có hạn → dùng MULTI nếu cần chặt chẽ.
  private async recordFail(key: string) {
    const count = await this.redis.incr(key).catch(() => null);
    if (count === 1)
      await this.redis.expire(key, LOCK_SECONDS).catch(() => null);
  }
}
