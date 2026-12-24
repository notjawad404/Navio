import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class User {
  @Prop({
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  })
  email: string;

  @Prop({ type: Boolean, default: false })
  emailVerified: boolean;

  @Prop({ type: String })
  name?: string;

  @Prop({ type: String })
  picture?: string;

  @Prop({ type: String, select: false })
  passwordHash?: string;

  @Prop({ type: String, unique: true, sparse: true })
  googleId?: string;

  @Prop({ type: Buffer, select: false })
  avatar?: Buffer;

  @Prop({ type: String, select: false })
  avatarType?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
