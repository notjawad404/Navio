import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { PlaceSearchDto } from './place-search.dto.js';
import { PlaceSearchService } from './place-search.service.js';

@Controller('place-search')
@UseGuards(JwtAuthGuard)
export class PlaceSearchController {
  constructor(private readonly places: PlaceSearchService) {}

  @Get()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  search(@Query() query: PlaceSearchDto) {
    return this.places.search(query);
  }
}
