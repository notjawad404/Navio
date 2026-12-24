import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Trip } from '../trip.schema.js';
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
      },
    );
  }

  async start(userId: string, tripId: string) {
    const now = Date.now();
    const notGenerating = {
      tripId,
      $or: [
        { aiPlanStatus: { $ne: 'generating' } },
        { aiPlanStartedAt: { $lt: new Date(now - STALE_AFTER_MS) } },
      ],
    };

    if (await this.trips.exists(notGenerating)) {
      const usageId = await this.usage.take(userId);

      // Conditional so a double-click can't start two workers for the same trip
      const claimed = await this.trips.findOneAndUpdate(notGenerating, {
        $set: { aiPlanStatus: 'generating', aiPlanStartedAt: new Date(now) },
        $unset: { aiPlanError: 1 },
      });

      if (claimed) void this.generate(tripId, usageId);
      else await this.usage.giveBack(usageId);
    } else {
      this.logger.log(`Plan already generating for trip: ${tripId}`);
    }

    return { tripId, status: 'generating' };
  }

  private async generate(tripId: string, usageId: string) {
    try {
      const trip = await this.trips.findOne({ tripId }).lean();
      if (!trip) return;

      this.logger.log(`Generating plan for trip: ${tripId}, ${trip.days} days`);

      const raw = await this.callGemini(buildPrompt(trip));
      if (!raw) {
        await this.usage.giveBack(usageId);
        await this.markFailed(
          tripId,
          "We couldn't generate your itinerary right now. Please try again in a moment.",
        );
        return;
      }

      const plan = parsePlan(raw);
      if (!plan) {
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
          $set: { aiPlan: plan, aiPlanStatus: 'ready' },
          $unset: { aiPlanError: 1 },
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
        { $set: { aiPlanStatus: 'failed', aiPlanError: message } },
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
