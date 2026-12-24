import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export type CodePurpose = 'verify' | 'reset';

@Schema()
export class AuthCode {
  @Prop({ type: String, required: true })
  email: string;

  @Prop({ type: String, required: true, enum: ['verify', 'reset'] })
  purpose: CodePurpose;

  @Prop({ type: String, required: true })
  codeHash: string;

  @Prop({ type: Number, default: 0 })
  attempts: number;

  @Prop({ type: Date, required: true, expires: 0 })
  expiresAt: Date;
}

export const AuthCodeSchema = SchemaFactory.createForClass(AuthCode);
AuthCodeSchema.index({ email: 1, purpose: 1 }, { unique: true });
