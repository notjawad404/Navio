import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, type UpdateQuery } from 'mongoose';
import { Trip } from '../trip.schema.js';
import { buildDayPrompt, parseDay, planDays } from './day-prompt.js';
import { buildPrompt, parsePlan, PLAN_SCHEMA } from './plan-prompt.js';
import { PlanUsageService } from './plan-usage.service.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

// Tried in order: the first is the primary, the rest are fallbacks
const MODELS = [
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash-lite',
];

const GENERATION_BUDGET_MS = 8 * 60 * 1000;
const MODEL_TIMEOUT_MS = 3 * 60 * 1000;
// Past this, a "generating" status is assumed to belong to a worker that died
const STALE_AFTER_MS = 10 * 60 * 1000;

@Injectable()
export class AiPlanService implements OnModuleInit {
  private readonly logger = new Logger(AiPlanService.name);

  constructor(
    @InjectModel(Trip.name) private readonly trips: Model<Trip>,
    private readonly config: ConfigService,
    private readonly usage: PlanUsageService,
  ) {}

  // Assumes a single API instance: plans die with the process, so "generating" at boot means interrupted
  async onModuleInit() {
    await this.trips.updateMany(
      { aiPlanStatus: 'generating' },
      {
        $set: {
          aiPlanStatus: 'failed',
          aiPlanError: 'Generation was interrupted. Please try again.',
        },
        $unset: { aiPlanDay: 1 },
      },
    );
  }

  async start(userId: string, tripId: string) {
    const usageId = await this.claim(userId, tripId);
    if (usageId) {
      void this.generate(tripId, usageId, buildPrompt, (raw) => {
        const plan = parsePlan(raw);
        return plan && { $set: { aiPlan: plan } };
      });
    } else {
      this.logger.log(`Plan already generating for trip: ${tripId}`);
    }

    return { tripId, status: 'generating' };
  }

  async startDay(
    userId: string,
    trip: Trip,
    day: number,
    instructions?: string,
  ) {
    const { tripId } = trip;
    const index = planDays(trip.aiPlan).findIndex((d) => d.day === day);
    if (index === -1) {
      throw new NotFoundException('This trip has no itinerary for that day');
    }

    const usageId = await this.claim(userId, tripId, day);
    if (usageId) {
      void this.generate(
        tripId,
        usageId,
        (current) => buildDayPrompt(current, day, instructions),
        (raw) => {
          const newDay = parseDay(raw, day);
          return (
            newDay && {
              $set: { [`aiPlan.days.${index}`]: newDay },
              $pull: { visited: { $regex: `^${day}:` } },
            }
          );
        },
      );
    } else if (!(await this.trips.exists({ tripId, aiPlanDay: day }))) {
      throw new ConflictException(
        'Another part of this itinerary is being generated. Please wait for it to finish.',
      );
    }

    return { tripId, status: 'generating' };
  }

  // Returns the usage id to charge, or null when the trip is already generating
  private async claim(userId: string, tripId: string, day?: number) {
    const now = Date.now();
    const notGenerating = {
      tripId,
      $or: [
        { aiPlanStatus: { $ne: 'generating' } },
        { aiPlanStartedAt: { $lt: new Date(now - STALE_AFTER_MS) } },
      ],
    };
    if (!(await this.trips.exists(notGenerating))) return null;

    const usageId = await this.usage.take(userId);
    const started = {
      aiPlanStatus: 'generating',
      aiPlanStartedAt: new Date(now),
    };

    // Conditional so a double-click can't start two workers for the same trip
    const claimed = await this.trips.findOneAndUpdate(
      notGenerating,
      day === undefined
        ? { $set: started, $unset: { aiPlanError: 1, aiPlanDay: 1 } }
        : { $set: { ...started, aiPlanDay: day }, $unset: { aiPlanError: 1 } },
    );
    if (claimed) return usageId;

    await this.usage.giveBack(usageId);
    return null;
  }

  private async generate(
    tripId: string,
    usageId: string,
    toPrompt: (trip: Trip) => string,
    toUpdate: (raw: string) => UpdateQuery<Trip> | null,
  ) {
    try {
      const trip = await this.trips.findOne({ tripId }).lean();
      if (!trip) return;

      this.logger.log(`Generating plan for trip: ${tripId}, ${trip.days} days`);

      const raw = await this.callGemini(toPrompt(trip));
      if (!raw) {
        await this.usage.giveBack(usageId);
        await this.markFailed(
          tripId,
          "We couldn't generate your itinerary right now. Please try again in a moment.",
        );
        return;
      }

      const update = toUpdate(raw);
      if (!update) {
        this.logger.error(
          `Unparseable plan (${raw.length} chars) for trip: ${tripId}`,
        );
        await this.markFailed(
          tripId,
          'AI returned an incomplete itinerary. Please try again.',
        );
        return;
      }

      // No upsert, so a trip deleted meanwhile isn't recreated
      await this.trips.updateOne(
        { tripId },
        {
          ...update,
          $set: { ...update.$set, aiPlanStatus: 'ready' },
          $unset: { aiPlanError: 1, aiPlanDay: 1 },
        },
      );
      this.logger.log(`Plan saved for trip: ${tripId}`);
    } catch (err) {
      this.logger.error(`Worker error for trip: ${tripId}`, err);
      await this.markFailed(
        tripId,
        'Something went wrong while generating your itinerary. Please try again.',
      ).catch((e: unknown) =>
        this.logger.error(`Could not mark trip failed: ${tripId}`, e),
      );
    }
  }

  private markFailed(tripId: string, message: string) {
    return this.trips
      .updateOne(
        { tripId },
        {
          $set: { aiPlanStatus: 'failed', aiPlanError: message },
          $unset: { aiPlanDay: 1 },
        },
      )
      .exec();
  }

  private async callGemini(prompt: string): Promise<string | null> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.error('GEMINI_API_KEY is not set');
      return null;
    }

    const deadline = Date.now() + GENERATION_BUDGET_MS;

    for (const model of MODELS) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;

      try {
        const signal = AbortSignal.timeout(
          Math.min(remaining, MODEL_TIMEOUT_MS),
        );
        const text = await this.tryModel(model, prompt, apiKey, signal);
        this.logger.log(`Winner: ${model}`);
        return text;
      } catch (err) {
        const reason =
          err instanceof Error && err.name === 'TimeoutError'
            ? 'timed out'
            : String(err);
        this.logger.warn(`[${model}] failed: ${reason}`);
      }
    }

    return null;
  }

  private async tryModel(
    model: string,
    prompt: string,
    apiKey: string,
    signal: AbortSignal,
  ): Promise<string> {
    const res = await fetch(`${BASE_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: PLAN_SCHEMA,
          // Thinking tokens count toward this cap, and 14-day plans need the room
          maxOutputTokens: 65536,
        },
      }),
    });

    const data: any = await res.json();
    if (!res.ok) {
      throw new Error(
        `${res.status} ${data.error?.status}: ${data.error?.message}`,
      );
    }

    const candidate = data.candidates?.[0];
    // Truncated output is unparseable JSON, so fall back to the next model
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new Error('response truncated');
    }

    const parts: { text?: string; thought?: boolean }[] =
      candidate?.content?.parts ?? [];
    const text = parts.find((p) => !p.thought)?.text ?? parts[0]?.text;
    if (!text) throw new Error('empty response');

    return text;
  }
}
