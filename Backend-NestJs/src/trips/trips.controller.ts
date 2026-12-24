import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiPlanService } from './ai-plan/ai-plan.service.js';
import { CreateTripDto, UpdateTripDto } from './trip.dto.js';
import { TripsService } from './trips.service.js';

@Controller('trips')
@UseGuards(JwtAuthGuard)
export class TripsController {
  constructor(
    private readonly trips: TripsService,
    private readonly aiPlan: AiPlanService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.trips.findAll(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTripDto) {
    return this.trips.create(user.id, dto);
  }

  @Get(':tripId')
  findOne(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.trips.findOwned(user.id, tripId);
  }

  @Put(':tripId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Body() dto: UpdateTripDto,
  ) {
    return this.trips.update(user.id, tripId, dto);
  }

  @Delete(':tripId')
  remove(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.trips.remove(user.id, tripId);
  }

  @Post(':tripId/ai-plan')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async generate(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
  ) {
    await this.trips.findOwned(user.id, tripId);
    return this.aiPlan.start(user.id, tripId);
  }

  @Get(':tripId/share')
  async share(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    await this.trips.findOwned(user.id, tripId);
    return {
      tripId,
      shareUrl: `${this.config.getOrThrow<string>('FRONTEND_URL')}/share/${tripId}`,
    };
  }
}
