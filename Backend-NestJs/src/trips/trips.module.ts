import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiPlanService } from './ai-plan/ai-plan.service.js';
import { Trip, TripSchema } from './trip.schema.js';
import { TripsController } from './trips.controller.js';
import { TripsService } from './trips.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Trip.name, schema: TripSchema }]),
  ],
  controllers: [TripsController],
  providers: [TripsService, AiPlanService],
  exports: [TripsService],
})
export class TripsModule {}
