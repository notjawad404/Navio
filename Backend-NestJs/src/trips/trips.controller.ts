import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AiPlanService } from './ai-plan/ai-plan.service.js';
import { MarkVisitedDto, SaveItineraryDto } from './itinerary/itinerary.dto.js';
import { ItineraryService } from './itinerary/itinerary.service.js';
import { SharingService } from './sharing/sharing.service.js';
import { CreateTripDto, RegenerateDayDto, UpdateTripDto } from './trip.dto.js';
import { TripsService } from './trips.service.js';

@Controller('trips')
@UseGuards(JwtAuthGuard)
export class TripsController {
  constructor(
    private readonly trips: TripsService,
    private readonly aiPlan: AiPlanService,
    private readonly sharing: SharingService,
    private readonly itinerary: ItineraryService,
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

  @Post(':tripId/ai-plan/days/:day')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async regenerateDay(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() dto: RegenerateDayDto,
  ) {
    const trip = await this.trips.findOwned(user.id, tripId);
    return this.aiPlan.startDay(user.id, trip, day, dto.instructions?.trim());
  }

  @Put(':tripId/itinerary')
  saveItinerary(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Body() dto: SaveItineraryDto,
  ) {
    return this.itinerary.save(user.id, tripId, dto);
  }

  @Put(':tripId/visited')
  markVisited(
    @CurrentUser() user: AuthUser,
    @Param('tripId') tripId: string,
    @Body() dto: MarkVisitedDto,
  ) {
    return this.itinerary.markVisited(user.id, tripId, dto);
  }

  @Post(':tripId/share')
  @HttpCode(HttpStatus.OK)
  share(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.sharing.share(user.id, tripId);
  }

  @Delete(':tripId/share')
  @HttpCode(HttpStatus.NO_CONTENT)
  stopSharing(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.sharing.stopSharing(user.id, tripId);
  }
}
