import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'crypto';
import { Response, Request } from 'express';
import { IUser } from '../decorator/customize';
import { RolesService, CUSTOMER_ROLE } from '../roles/roles.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/auth.dto';

type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: { id: number; name: string };
};

const COOKIE_PATH = '/api/v1/auth';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private rolesService: RolesService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueTokens(user: AuthUser, res: Response) {
    const payload = {
      sub: String(user.id),
      email: user.email,
      name: user.name,
      role: { id: user.role.id, name: user.role.name },
    };
    const refreshExpire = Number(this.config.getOrThrow('JWT_REFRESH_EXPIRE'));
    const refreshToken = this.jwtService.sign(
      { ...payload, jti: randomUUID() },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: refreshExpire,
      },
    );
    await this.usersService.setRefreshToken(
      user.id,
      this.hashToken(refreshToken),
    );
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: this.config.get('NODE_ENV') === 'production',
      path: COOKIE_PATH,
      maxAge: refreshExpire * 1000,
    });
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions: await this.rolesService.findPermissions(user.role.id),
      },
    };
  }

  login(user: AuthUser, res: Response) {
    return this.issueTokens(user, res);
  }

  async register(dto: RegisterDto) {
    const role = await this.rolesService.findByName(CUSTOMER_ROLE);
    if (!role)
      throw new UnauthorizedException('Chưa cấu hình vai trò CUSTOMER');
    const user = await this.usersService.create({ ...dto, roleId: role.id });
    return { id: user.id, email: user.email };
  }

  async refresh(req: Request, res: Response) {
    const fail = (msg: string): never => {
      res.clearCookie('refresh_token', { path: COOKIE_PATH });
      throw new UnauthorizedException(msg);
    };
    const token = req.cookies?.['refresh_token'];
    if (!token) return fail('Không tìm thấy refresh token trong cookie');

    let payload: { sub: string };
    try {
      payload = this.jwtService.verify(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      return fail('Refresh token không hợp lệ hoặc đã hết hạn');
    }

    const user = await this.usersService.findByIdWithRefreshToken(
      Number(payload.sub),
    );
    if (!user || !user.isActive || user.refreshToken !== this.hashToken(token))
      return fail('Refresh token không khớp hoặc đã bị sử dụng');

    return this.issueTokens(user, res);
  }

  async logout(user: IUser, res: Response) {
    await this.usersService.setRefreshToken(user.id, null);
    res.clearCookie('refresh_token', { path: COOKIE_PATH });
    return { success: true };
  }
}
