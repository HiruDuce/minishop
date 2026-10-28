import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { RolesService } from '../roles/roles.service';
import { IUser } from '../decorator/customize';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private rolesService: RolesService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: any): Promise<IUser> {
    // ponytail: 1 truy vấn quyền mỗi request; cache theo roleId nếu tải cao.
    return {
      id: Number(payload.sub),
      name: payload.name,
      email: payload.email,
      role: { id: payload.role.id, name: payload.role.name },
      permissions: await this.rolesService.findPermissions(payload.role.id),
    };
  }
}
