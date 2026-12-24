import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { TripsService } from '../trips/trips.service.js';
import type { CreatePlaceDto } from './place.dto.js';
import { Place } from './place.schema.js';

@Injectable()
export class PlacesService {
  constructor(
    @InjectModel(Place.name) private readonly places: Model<Place>,
    private readonly trips: TripsService,
  ) {}

  async add(userId: string, tripId: string, dto: CreatePlaceDto) {
    await this.trips.findOwned(userId, tripId);
    return this.places.create({ ...dto, tripId, placeId: randomUUID() });
  }
}
