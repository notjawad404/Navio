const DAY_MS = 24 * 60 * 60 * 1000

// Trip dates are plain "YYYY-MM-DD" days, so everything is worked out in UTC
export const addDays = (date, days) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

export function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-')
}

const format = (date, options) =>
  new Date(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options })

/** "Sat 3 Apr" */
export const formatDay = date => {
  const weekday = format(date, { weekday: 'short' })
  return `${weekday} ${format(date, { day: 'numeric', month: 'short' })}`
}

/** "3 Apr – 5 Apr 2027" */
export function formatRange(startDate, days) {
  const full = { day: 'numeric', month: 'short', year: 'numeric' }
  if (days === 1) return format(startDate, full)

  const end      = addDays(startDate, days - 1)
  const sameYear = startDate.slice(0, 4) === end.slice(0, 4)
  return `${format(startDate, sameYear ? { day: 'numeric', month: 'short' } : full)} – ${format(end, full)}`
}

export const dateOfDay = (startDate, day) => (startDate ? formatDay(addDays(startDate, day - 1)) : '')
