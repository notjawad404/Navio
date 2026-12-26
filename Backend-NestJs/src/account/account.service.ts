import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthCode } from '../auth/auth-code.schema.js';
import { verifyPassword } from '../auth/password.js';
import { PlanUsage } from '../trips/ai-plan/plan-usage.schema.js';
import { Trip } from '../trips/trip.schema.js';
import { User } from '../users/user.schema.js';
import type { DeleteAccountDto } from './account.dto.js';

@Injectable()
export class AccountService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Trip.name) private readonly trips: Model<Trip>,
    @InjectModel(PlanUsage.name) private readonly usage: Model<PlanUsage>,
    @InjectModel(AuthCode.name) private readonly codes: Model<AuthCode>,
  ) {}

  async export(userId: string) {
    const user = await this.users
      .findById(userId)
      .select('+avatar +avatarType')
      .orFail(new NotFoundException('User not found'));
    const trips = await this.trips.find({ userId }).sort({ createdAt: -1 });

    return {
      exportedAt: new Date(),
      profile: {
        id: userId,
        name: user.name,
        email: user.email,
        createdAt: user.get('createdAt') as Date,
        photo: user.avatar
          ? `data:${user.avatarType};base64,${user.avatar.toString('base64')}`
          : user.picture,
      },
      trips,
    };
  }

  async remove(userId: string, dto: DeleteAccountDto) {
    const user = await this.users
      .findById(userId)
      .select('+passwordHash')
      .orFail(new NotFoundException('User not found'));

    if (user.passwordHash) {
      const valid =
        dto.password && (await verifyPassword(dto.password, user.passwordHash));
      if (!valid) throw new BadRequestException('Password is incorrect');
    } else if (dto.email !== user.email) {
      throw new BadRequestException('Email does not match this account');
    }

    await Promise.all([
      this.usage.deleteMany({ _id: { $regex: `^${userId}:` } }),
      this.codes.deleteMany({ email: user.email }),
    ]);
    // The account goes last, so a failed delete can be retried
    await this.trips.deleteMany({ userId });
    await this.users.deleteOne({ _id: userId });
  }
}
