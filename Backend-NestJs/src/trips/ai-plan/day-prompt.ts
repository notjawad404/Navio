import { addDays } from '../../common/dates.js';
import { buildPrompt, parsePlan, type PromptTrip } from './plan-prompt.js';

interface PlanDay {
  day: number;
  theme?: string;
  area?: string;
  slots?: { places?: { place?: string }[] }[];
}

export const planDays = (plan?: Record<string, unknown>) =>
  Array.isArray(plan?.days) ? (plan.days as PlanDay[]) : [];

const venues = (day?: PlanDay) =>
  (day?.slots ?? [])
    .flatMap((slot) => slot.places ?? [])
    .map(({ place }) => place)
    .filter(Boolean)
    .join(', ');

export function buildDayPrompt(
  trip: PromptTrip & { aiPlan?: Record<string, unknown> },
  day: number,
  instructions?: string,
) {
  const days = planDays(trip.aiPlan);
  const others = days
    .filter((other) => other.day !== day)
    .map(
      (d) => `- ${[d.theme, d.area].filter(Boolean).join(', ')}: ${venues(d)}`,
    )
    .join('\n');

  const startDate = trip.startDate && addDays(trip.startDate, day - 1);

  return `${buildPrompt({ ...trip, days: 1, startDate })}

This one-day plan replaces day ${day} of a ${trip.days}-day trip. Return only that day.
${others ? `The other days are already planned. Do not repeat any of their venues:\n${others}\n` : ''}The traveller wants something different from the current version of this day, so choose other venues than: ${venues(days.find((d) => d.day === day)) || 'none'}
${instructions ? `The traveller's request for this day, to be respected within the rules above: ${instructions}` : ''}`;
}

export function parseDay(raw: string, day: number) {
  const [found] = planDays(parsePlan(raw) ?? undefined);
  return venues(found) ? { ...found, day } : null;
}
