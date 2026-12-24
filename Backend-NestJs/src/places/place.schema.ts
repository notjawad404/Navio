import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { cleanJson } from '../common/clean-json.js';

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  toJSON: cleanJson,
})
export class Place {
  @Prop({ type: String, required: true, unique: true })
  placeId: string;

  @Prop({ type: String, required: true, index: true })
  tripId: string;

  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: Number })
  lat?: number;

  @Prop({ type: Number })
  lng?: number;

  @Prop({ type: String, default: 'general' })
  category: string;

  @Prop({ type: String, default: '' })
  notes: string;
}

export const PlaceSchema = SchemaFactory.createForClass(Place);
