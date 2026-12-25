import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Place, PlaceSchema } from '../places/place.schema.js';
import { Review, ReviewSchema } from '../reviews/review.schema.js';
import { AiPlanService } from './ai-plan/ai-plan.service.js';
import { PlanUsage, PlanUsageSchema } from './ai-plan/plan-usage.schema.js';
import { PlanUsageService } from './ai-plan/plan-usage.service.js';
import { ItineraryService } from './itinerary/itinerary.service.js';
import { SharedTripsController } from './sharing/shared-trips.controller.js';
import { SharingService } from './sharing/sharing.service.js';
import { Trip, TripSchema } from './trip.schema.js';
import { TripsController } from './trips.controller.js';
import { TripsService } from './trips.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Trip.name, schema: TripSchema },
      { name: Place.name, schema: PlaceSchema },
      { name: Review.name, schema: ReviewSchema },
      { name: PlanUsage.name, schema: PlanUsageSchema },
    ]),
  ],
  controllers: [TripsController, SharedTripsController],
  providers: [
    TripsService,
    AiPlanService,
    PlanUsageService,
    SharingService,
    ItineraryService,
  ],
  exports: [TripsService],
})
export class TripsModule {}
