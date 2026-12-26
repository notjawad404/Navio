import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';
import { cleanJson } from '../common/clean-json.js';

@Schema({ timestamps: true, toJSON: cleanJson })
export class Trip {
  @Prop({ type: String, required: true, unique: true })
  tripId: string;

  @Prop({ type: String, required: true })
  userId: string;

  @Prop({ type: String })
  name?: string;

  @Prop({ type: String, required: true })
  destination: string;

  @Prop({ type: Number, required: true })
  days: number;

  @Prop({ type: String })
  startDate?: string | null;

  @Prop({ type: String })
  budget?: string;

  @Prop({ type: String })
  travelStyle?: string;

  @Prop({ type: [String], default: [] })
  interests: string[];

  @Prop({ type: String })
  notes?: string;

  @Prop({ type: String })
  status?: string;

  @Prop({ type: SchemaTypes.Mixed })
  aiPlan?: Record<string, unknown>;

  @Prop({ type: String, enum: ['generating', 'ready', 'failed'] })
  aiPlanStatus?: string;

  @Prop({ type: String })
  aiPlanError?: string;

  @Prop({ type: Date })
  aiPlanStartedAt?: Date;

  // Set while a single day is being regenerated
  @Prop({ type: Number })
  aiPlanDay?: number;

  @Prop({ type: String, unique: true, sparse: true })
  shareToken?: string;

  @Prop({ type: [String], default: [] })
  visited: string[];
}

export const TripSchema = SchemaFactory.createForClass(Trip);
TripSchema.index({ userId: 1, createdAt: -1 });
