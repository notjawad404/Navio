import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { cleanJson } from '../common/clean-json.js';

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  toJSON: cleanJson,
})
export class Review {
  @Prop({ type: String, required: true, unique: true })
  reviewId: string;

  @Prop({ type: String, required: true, index: true })
  tripId: string;

  @Prop({ type: String, required: true })
  userId: string;

  @Prop({ type: Number, required: true })
  rating: number;

  @Prop({ type: String, default: '' })
  comment: string;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
