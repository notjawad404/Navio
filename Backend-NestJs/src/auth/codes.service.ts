import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomInt } from 'crypto';
import { Model } from 'mongoose';
import { AuthCode, type CodePurpose } from './auth-code.schema.js';

const CODE_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (code: string) => createHash('sha256').update(code).digest('hex');

@Injectable()
export class CodesService {
  constructor(
    @InjectModel(AuthCode.name) private readonly codes: Model<AuthCode>,
  ) {}

  async issue(email: string, purpose: CodePurpose) {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.codes.updateOne(
      { email, purpose },
      {
        $set: {
          codeHash: hash(code),
          attempts: 0,
          expiresAt: new Date(Date.now() + CODE_TTL_MS),
        },
      },
      { upsert: true },
    );
    return code;
  }

  async consume(email: string, purpose: CodePurpose, code: string) {
    // Counting the attempt before comparing keeps parallel guesses within the limit
    const entry = await this.codes.findOneAndUpdate(
      {
        email,
        purpose,
        attempts: { $lt: MAX_ATTEMPTS },
        expiresAt: { $gt: new Date() },
      },
      { $inc: { attempts: 1 } },
    );
    if (!entry || entry.codeHash !== hash(code)) return false;

    const { deletedCount } = await this.codes.deleteOne({
      _id: entry._id,
      codeHash: entry.codeHash,
    });
    return deletedCount === 1;
  }
}
