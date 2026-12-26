import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import type { CreateTripDto, UpdateTripDto } from './trip.dto.js';
import { Trip } from './trip.schema.js';

@Injectable()
export class TripsService {
  constructor(@InjectModel(Trip.name) private readonly trips: Model<Trip>) {}

  findAll(userId: string) {
    return this.trips.find({ userId }).sort({ createdAt: -1 }).exec();
  }

  create(userId: string, dto: CreateTripDto) {
    return this.trips.create({ ...dto, tripId: randomUUID(), userId });
  }

  async findById(tripId: string) {
    const trip = await this.trips.findOne({ tripId });
    if (!trip) throw new NotFoundException('Trip not found');
    return trip;
  }

  async findOwned(userId: string, tripId: string) {
    const trip = await this.findById(tripId);
    if (trip.userId !== userId) throw new ForbiddenException('Forbidden');
    return trip;
  }

  async update(userId: string, tripId: string, dto: UpdateTripDto) {
    const trip = await this.findOwned(userId, tripId);
    // DTO instances carry omitted fields as undefined, which would unset them
    const changes = Object.entries(dto).filter(([, v]) => v !== undefined);
    trip.set(Object.fromEntries(changes));
    return trip.save();
  }

  async remove(userId: string, tripId: string) {
    await this.findOwned(userId, tripId);
    await this.trips.deleteOne({ tripId });
    return { message: 'Trip deleted' };
  }
}
