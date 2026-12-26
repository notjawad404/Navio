import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthCode, AuthCodeSchema } from '../auth/auth-code.schema.js';
import { AuthModule } from '../auth/auth.module.js';
import { Place, PlaceSchema } from '../places/place.schema.js';
import { Review, ReviewSchema } from '../reviews/review.schema.js';
import {
  PlanUsage,
  PlanUsageSchema,
} from '../trips/ai-plan/plan-usage.schema.js';
import { Trip, TripSchema } from '../trips/trip.schema.js';
import { User, UserSchema } from '../users/user.schema.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Trip.name, schema: TripSchema },
      { name: Place.name, schema: PlaceSchema },
      { name: Review.name, schema: ReviewSchema },
      { name: PlanUsage.name, schema: PlanUsageSchema },
      { name: AuthCode.name, schema: AuthCodeSchema },
    ]),
  ],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
