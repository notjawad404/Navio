import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes, randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { Trip } from '../trip.schema.js';
import { TripsService } from '../trips.service.js';

const TOKEN_BYTES = 24;

@Injectable()
export class SharingService {
  constructor(
    @InjectModel(Trip.name) private readonly model: Model<Trip>,
    private readonly trips: TripsService,
  ) {}

  async share(userId: string, tripId: string) {
    const trip = await this.trips.findOwned(userId, tripId);
    if (!trip.aiPlan) {
      throw new ConflictException('Generate an itinerary before sharing');
    }

    // Conditional, so parallel requests end up with the same link
    await this.model.updateOne(
      { tripId, shareToken: { $exists: false } },
      { $set: { shareToken: randomBytes(TOKEN_BYTES).toString('base64url') } },
    );
    const { shareToken } = await this.trips.findById(tripId);
    return { shareToken };
  }

  async stopSharing(userId: string, tripId: string) {
    await this.trips.findOwned(userId, tripId);
    await this.model.updateOne({ tripId }, { $unset: { shareToken: 1 } });
  }

  // Listed one by one, so new trip fields stay private; notes can hold personal details
  async view(shareToken: string) {
    const trip = await this.model.findOne({ shareToken }).lean();
    if (!trip) throw new NotFoundException('Shared trip not found');

    const { name, destination, days, budget, travelStyle, interests, aiPlan } =
      trip;
    return { name, destination, days, budget, travelStyle, interests, aiPlan };
  }

  async copy(userId: string, shareToken: string) {
    return this.model.create({
      ...(await this.view(shareToken)),
      tripId: randomUUID(),
      userId,
      aiPlanStatus: 'ready',
    });
  }
}
