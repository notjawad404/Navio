import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ versionKey: false })
export class PlanUsage {
  // "<userId>:<YYYY-MM-DD>", so each user has one counter per day
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ type: Number, default: 0 })
  count: number;

  @Prop({ type: Date, required: true, expires: 0 })
  expiresAt: Date;
}

export const PlanUsageSchema = SchemaFactory.createForClass(PlanUsage);
