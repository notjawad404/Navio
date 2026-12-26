import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { Strategy } from 'passport-jwt';
import { UsersService } from '../users/users.service.js';
import { type AuthUser, SESSION_COOKIE } from './auth-user.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: (req: Request) => req.cookies?.[SESSION_COOKIE] ?? null,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      algorithms: ['HS256'],
    });
  }

  // Sessions signed before versions existed have no "v" and count as 0
  async validate(payload: {
    sub: string;
    email: string;
    v?: number;
  }): Promise<AuthUser> {
    const current = await this.users.getSessionVersion(payload.sub);
    if (current !== (payload.v ?? 0)) throw new UnauthorizedException();
    return { id: payload.sub, email: payload.email };
  }
}
