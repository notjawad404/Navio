import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import type { AuthUser } from '../auth/auth-user.js';
import { assertAvatar } from './avatar.js';
import { User } from './user.schema.js';

export interface GoogleProfile {
  googleId: string;
  email: string;
  name?: string;
  picture?: string;
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  findByEmail(email: string) {
    return this.users.findOne({ email }).select('+passwordHash');
  }

  findByIdWithPassword(id: string) {
    return this.users
      .findById(id)
      .select('+passwordHash')
      .orFail(new NotFoundException('User not found'));
  }

  async createUnverified(
    name: string,
    email: string,
    passwordHash: string,
  ): Promise<string> {
    const existing = await this.users.findOne({ email });

    if (existing && (existing.emailVerified || existing.googleId)) {
      throw new ConflictException(
        'An account with this email already exists. Sign in, or use "Forgot password" to set a password.',
      );
    }

    // An unfinished sign-up is replaced, so the person can start over
    if (existing) {
      await this.users.updateOne(
        { _id: existing._id },
        { $set: { name, passwordHash } },
      );
      return existing.id;
    }

    const user = await this.users.create({ email, name, passwordHash });
    return user.id;
  }

  async findOrCreateFromGoogle(profile: GoogleProfile): Promise<AuthUser> {
    const { googleId, email } = profile;
    const user =
      (await this.users.findOne({ googleId })) ??
      (await this.users.findOne({ email })) ??
      new this.users({ email });

    // Nobody proved they owned this email, so an unverified sign-up's password is dropped
    if (!user.emailVerified) user.set('passwordHash', undefined);

    user.googleId = googleId;
    user.emailVerified = true;
    user.name ||= profile.name;
    user.picture ||= profile.picture;
    await user.save();

    return { id: user.id, email: user.email };
  }

  setPassword(id: string, passwordHash: string) {
    return this.users
      .updateOne(
        { _id: id },
        { $set: { passwordHash }, $inc: { sessionVersion: 1 } },
      )
      .exec();
  }

  // Receiving an emailed code proves the person owns the email
  setPasswordByEmail(email: string, passwordHash: string) {
    return this.users
      .updateOne(
        { email },
        {
          $set: { passwordHash, emailVerified: true },
          $inc: { sessionVersion: 1 },
        },
      )
      .exec();
  }

  // null when the account no longer exists
  async getSessionVersion(id: string) {
    const user = await this.users.findById(id).select('sessionVersion').lean();
    return user && (user.sessionVersion ?? 0);
  }

  async getProfile(id: string) {
    const user = await this.findByIdWithPassword(id);
    return {
      id: user.id as string,
      name: user.name,
      email: user.email,
      picture: user.picture,
      hasPassword: Boolean(user.passwordHash),
    };
  }

  async updateName(id: string, name: string) {
    await this.users.updateOne({ _id: id }, { $set: { name } });
    return this.getProfile(id);
  }

  async setAvatar(id: string, file?: Express.Multer.File) {
    assertAvatar(file);
    const picture = `/api/users/${id}/avatar?v=${Date.now()}`;
    await this.users.updateOne(
      { _id: id },
      { $set: { avatar: file.buffer, avatarType: file.mimetype, picture } },
    );
    return { picture };
  }

  async getAvatar(id: string) {
    const user = isValidObjectId(id)
      ? await this.users.findById(id).select('+avatar +avatarType')
      : null;
    if (!user?.avatar || !user.avatarType) {
      throw new NotFoundException('No avatar');
    }
    return { data: user.avatar, type: user.avatarType };
  }
}
