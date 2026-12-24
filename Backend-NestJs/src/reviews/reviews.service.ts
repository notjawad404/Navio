import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { TripsService } from '../trips/trips.service.js';
import type { CreateReviewDto } from './review.dto.js';
import { Review } from './review.schema.js';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviews: Model<Review>,
    private readonly trips: TripsService,
  ) {}

  // Any signed-in user may review an existing trip, not only its owner
  async add(userId: string, tripId: string, dto: CreateReviewDto) {
    await this.trips.findById(tripId);
    return this.reviews.create({
      ...dto,
      tripId,
      userId,
      reviewId: randomUUID(),
    });
  }
}
