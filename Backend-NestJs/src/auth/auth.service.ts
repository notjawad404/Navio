import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { assertAvatar } from '../users/avatar.js';
import { UsersService } from '../users/users.service.js';
import type { CodePurpose } from './auth-code.schema.js';
import {
  type AuthUser,
  SESSION_COOKIE,
  SESSION_MAX_AGE_MS,
} from './auth-user.js';
import type {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './auth.dto.js';
import { CodesService } from './codes.service.js';
import { MailService } from './mail.service.js';
import { hashPassword, verifyPassword } from './password.js';

// Compared against when the email is unknown, so both cases take as long
const DUMMY_HASH = hashPassword('not-a-real-password-1!');

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly users: UsersService,
    private readonly codes: CodesService,
    private readonly mail: MailService,
  ) {}

  async register(dto: RegisterDto, file?: Express.Multer.File) {
    if (file) assertAvatar(file);

    const id = await this.users.createUnverified(
      dto.name,
      dto.email,
      await hashPassword(dto.password),
    );
    if (file) await this.users.setAvatar(id, file);

    await this.sendCode(dto.email, 'verify');
    return { email: dto.email };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    await this.consumeCode(dto, 'verify');
    // Anyone can sign up with this email, so only the password sent with the code counts
    await this.users.setPasswordByEmail(
      dto.email,
      await hashPassword(dto.password),
    );
  }

  async resendVerification(email: string) {
    const user = await this.users.findByEmail(email);
    if (user && !user.emailVerified) await this.sendCode(email, 'verify');
  }

  async login(dto: LoginDto): Promise<AuthUser> {
    const user = await this.users.findByEmail(dto.email);
    const valid = await verifyPassword(
      dto.password,
      user?.passwordHash ?? (await DUMMY_HASH),
    );

    if (!user?.passwordHash || !valid) {
      throw new UnauthorizedException('Incorrect email or password');
    }

    if (!user.emailVerified) {
      await this.sendCode(dto.email, 'verify');
      throw new ForbiddenException({
        message: 'Please verify your email. We sent you a new code.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    return { id: user.id, email: user.email };
  }

  async forgotPassword(email: string) {
    const user = await this.users.findByEmail(email);
    if (user?.emailVerified) await this.sendCode(email, 'reset');
  }

  async resetPassword(dto: ResetPasswordDto) {
    await this.consumeCode(dto, 'reset');
    await this.users.setPasswordByEmail(
      dto.email,
      await hashPassword(dto.password),
    );
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findByIdWithPassword(userId);

    if (user.passwordHash) {
      const valid =
        dto.currentPassword &&
        (await verifyPassword(dto.currentPassword, user.passwordHash));
      if (!valid) {
        throw new BadRequestException('Current password is incorrect');
      }
    }

    await this.users.setPassword(userId, await hashPassword(dto.newPassword));
  }

  async setSessionCookie(res: Response, user: AuthUser) {
    const v = await this.users.getSessionVersion(user.id);
    const token = this.jwt.sign({ sub: user.id, email: user.email, v });
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: this.config.get('COOKIE_SECURE') === 'true',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_MS,
    });
  }

  clearSessionCookie(res: Response) {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  private async sendCode(email: string, purpose: CodePurpose) {
    const code = await this.codes.issue(email, purpose);
    await this.mail.sendCode(email, purpose, code);
  }

  private async consumeCode(dto: VerifyEmailDto, purpose: CodePurpose) {
    if (!(await this.codes.consume(dto.email, purpose, dto.code))) {
      throw new BadRequestException('Invalid or expired code');
    }
  }
}
