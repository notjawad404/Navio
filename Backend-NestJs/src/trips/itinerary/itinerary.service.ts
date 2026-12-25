import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Trip } from '../trip.schema.js';
import { TripsService } from '../trips.service.js';
import type { MarkVisitedDto, SaveItineraryDto } from './itinerary.dto.js';

@Injectable()
export class ItineraryService {
  constructor(
    @InjectModel(Trip.name) private readonly model: Model<Trip>,
    private readonly trips: TripsService,
  ) {}

  async save(userId: string, tripId: string, dto: SaveItineraryDto) {
    const trip = await this.trips.findOwned(userId, tripId);
    if (!trip.aiPlan) {
      throw new ConflictException('Generate an itinerary before editing it');
    }

    const current = (trip.aiPlan.days ?? []) as { day: number }[];
    const sameDays =
      dto.days.length === current.length &&
      dto.days.every(({ day }, i) => day === current[i].day);
    if (!sameDays) {
      throw new BadRequestException("The days don't match this trip");
    }

    // Omitted DTO fields are undefined, which MongoDB would store as null
    const days: unknown = JSON.parse(JSON.stringify(dto.days));
    const saved = await this.model.findOneAndUpdate(
      { tripId, aiPlanStatus: { $ne: 'generating' } },
      { $set: { 'aiPlan.days': days, visited: dto.visited } },
      { returnDocument: 'after' },
    );
    if (!saved) {
      throw new ConflictException('This itinerary is being generated');
    }
    return saved;
  }

  async markVisited(userId: string, tripId: string, dto: MarkVisitedDto) {
    await this.trips.findOwned(userId, tripId);
    // Atomic, so quick ticks in a row don't overwrite each other
    await this.model.updateOne(
      { tripId },
      dto.visited
        ? { $addToSet: { visited: { $each: dto.stops } } }
        : { $pull: { visited: { $in: dto.stops } } },
    );
    const { visited } = await this.trips.findById(tripId);
    return { visited };
  }
}
