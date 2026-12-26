import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { MAX_AVATAR_BYTES } from '../users/avatar.js';
import { UsersService } from '../users/users.service.js';
import type { AuthUser } from './auth-user.js';
import {
  ChangePasswordDto,
  EmailDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './auth.dto.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import { EmailThrottlerGuard } from './email-throttler.guard.js';
import { GoogleAuthGuard } from './google-auth.guard.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { OAuthRedirectFilter } from './oauth-redirect.filter.js';

const STRICT = { default: { limit: 5, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  // Multipart bodies aren't parsed when guards run, so only the per-IP limit applies here
  @Post('register')
  @Throttle(STRICT)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_AVATAR_BYTES } }),
  )
  register(
    @Body() dto: RegisterDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.auth.register(dto, file);
  }

  @Post('verify-email')
  @HttpCode(204)
  @Throttle(STRICT)
  @UseGuards(EmailThrottlerGuard)
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.auth.verifyEmail(dto);
  }

  @Post('resend-verification')
  @HttpCode(204)
  @Throttle(STRICT)
  @UseGuards(EmailThrottlerGuard)
  resendVerification(@Body() dto: EmailDto) {
    return this.auth.resendVerification(dto.email);
  }

  @Post('login')
  @HttpCode(200)
  @Throttle(STRICT)
  @UseGuards(EmailThrottlerGuard)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const user = await this.auth.login(dto);
    await this.auth.setSessionCookie(res, user);
    return this.users.getProfile(user.id);
  }

  @Post('forgot-password')
  @HttpCode(204)
  @Throttle(STRICT)
  @UseGuards(EmailThrottlerGuard)
  forgotPassword(@Body() dto: EmailDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Post('reset-password')
  @HttpCode(204)
  @Throttle(STRICT)
  @UseGuards(EmailThrottlerGuard)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Post('change-password')
  @HttpCode(204)
  @Throttle(STRICT)
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.changePassword(user.id, dto);
    // Every session just ended, so this device gets a new one
    await this.auth.setSessionCookie(res, user);
  }

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  @UseFilters(OAuthRedirectFilter)
  google() {
    // Passport redirects to Google
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  @UseFilters(OAuthRedirectFilter)
  async googleCallback(@CurrentUser() user: AuthUser, @Res() res: Response) {
    await this.auth.setSessionCookie(res, user);
    res.redirect(this.config.getOrThrow<string>('FRONTEND_URL'));
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.users.getProfile(user.id);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    this.auth.clearSessionCookie(res);
  }
}
