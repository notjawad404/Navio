import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PlanUsage } from './plan-usage.schema.js';

const DEFAULT_PLANS_PER_DAY = 10;
const KEEP_MS = 2 * 24 * 60 * 60 * 1000;

@Injectable()
export class PlanUsageService {
  private readonly limit: number;

  constructor(
    @InjectModel(PlanUsage.name) private readonly usage: Model<PlanUsage>,
    config: ConfigService,
  ) {
    this.limit = Number(
      config.get<string>('AI_PLANS_PER_DAY') || DEFAULT_PLANS_PER_DAY,
    );
  }

  // Returns the id of the counter that was charged, for giveBack()
  async take(userId: string): Promise<string> {
    const now = new Date();
    const _id = `${userId}:${now.toISOString().slice(0, 10)}`;

    await this.usage.updateOne(
      { _id },
      { $setOnInsert: { expiresAt: new Date(now.getTime() + KEEP_MS) } },
      { upsert: true },
    );
    // Checked and counted in one step, so parallel requests can't pass the limit
    const { modifiedCount } = await this.usage.updateOne(
      { _id, count: { $lt: this.limit } },
      { $inc: { count: 1 } },
    );
    if (!modifiedCount) {
      throw new HttpException(
        `You've reached the limit of ${this.limit} AI plans per day. It resets at midnight UTC.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return _id;
  }

  async giveBack(id: string) {
    await this.usage.updateOne(
      { _id: id, count: { $gt: 0 } },
      { $inc: { count: -1 } },
    );
  }
}
