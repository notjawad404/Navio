const DAY_MS = 24 * 60 * 60 * 1000;

// Trip dates are plain "YYYY-MM-DD" days with no time zone; UTC keeps the arithmetic exact
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

export const describeDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
