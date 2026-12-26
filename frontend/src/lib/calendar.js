import { addDays } from './dates'
import { normalizeDay, toMinutes } from './itinerary'

const MAX_LINE_BYTES = 75
const NOON = 12 * 60
const DAWN = 5 * 60

const escapeText = text => String(text).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

// Long lines continue on the next one after a space, never inside a character
function fold(line) {
  const encoder = new TextEncoder()
  let folded = ''
  let bytes  = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > MAX_LINE_BYTES) {
      folded += '\r\n '
      bytes = 1
    }
    folded += char
    bytes += size
  }
  return folded
}

const icsDate = date => date.replaceAll('-', '')

// No time zone, so a stop stays at its local time wherever the calendar is opened
const icsTime = (date, minutes) =>
  `${icsDate(date)}T${String(Math.floor(minutes / 60)).padStart(2, '0')}${String(minutes % 60).padStart(2, '0')}00`

function eventTimes(date, start, end) {
  if (start === null) return [`DTSTART;VALUE=DATE:${icsDate(date)}`]
  const lines = [`DTSTART:${icsTime(date, start)}`]
  if (end !== null && end !== start) lines.push(`DTEND:${icsTime(end < start ? addDays(date, 1) : date, end)}`)
  return lines
}

function dayEvents(trip, day, stamp) {
  const date = addDays(trip.startDate, day.day - 1)
  let evening = false

  return normalizeDay(day).slots.flatMap(slot => slot.places).flatMap((place, i) => {
    const start = toMinutes(place.startTime)
    // A 00:45 stop after a 23:00 one belongs to the next date
    const afterDark = evening && start !== null && start < DAWN
    evening ||= start >= NOON
    const about = [place.activity, place.description].filter(Boolean).join('\n')

    return [
      'BEGIN:VEVENT',
      `UID:${trip.tripId}-${day.day}-${i + 1}@navio`,
      `DTSTAMP:${stamp}`,
      ...eventTimes(afterDark ? addDays(date, 1) : date, start, toMinutes(place.endTime)),
      `SUMMARY:${escapeText(place.place)}`,
      `LOCATION:${escapeText(`${place.place}, ${trip.destination}`)}`,
      about && `DESCRIPTION:${escapeText(about)}`,
      place.lat != null && place.lng != null && `GEO:${place.lat};${place.lng}`,
      'END:VEVENT',
    ].filter(Boolean)
  })
}

/** The trip as an iCalendar file. It needs a start date. */
export function tripCalendar(trip) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Navio//Trip//EN',
    'CALSCALE:GREGORIAN',
    ...trip.aiPlan.days.flatMap(day => dayEvents(trip, day, stamp)),
    'END:VCALENDAR',
  ].map(line => `${fold(line)}\r\n`).join('')
}
