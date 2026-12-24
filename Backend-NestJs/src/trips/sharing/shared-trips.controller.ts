import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../../auth/auth-user.js';
import { CurrentUser } from '../../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard.js';
import { SharingService } from './sharing.service.js';

@Controller('shared')
export class SharedTripsController {
  constructor(private readonly sharing: SharingService) {}

  @Get(':token')
  view(@Param('token') token: string) {
    return this.sharing.view(token);
  }

  @Post(':token/copy')
  @UseGuards(JwtAuthGuard)
  copy(@CurrentUser() user: AuthUser, @Param('token') token: string) {
    return this.sharing.copy(user.id, token);
  }
}
