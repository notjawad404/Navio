import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuthUser } from '../auth/auth-user.js';
import { AuthService } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { DeleteAccountDto } from './account.dto.js';
import { AccountService } from './account.service.js';

@Controller('account')
@Throttle({ default: { limit: 5, ttl: 60_000 } })
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(
    private readonly account: AccountService,
    private readonly auth: AuthService,
  ) {}

  @Get('export')
  @Header('Content-Disposition', 'attachment; filename="navio-data.json"')
  @Header('Cache-Control', 'no-store')
  export(@CurrentUser() user: AuthUser) {
    return this.account.export(user.id);
  }

  @Delete()
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.account.remove(user.id, dto);
    this.auth.clearSessionCookie(res);
  }
}
