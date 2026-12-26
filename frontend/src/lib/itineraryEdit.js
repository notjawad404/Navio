import { normalizeDay, toMinutes } from './itinerary'
import { stopKey } from './visited'

const DAY_MINUTES = 24 * 60

// Earlier than this counts as the night before, so late bars stay at the end of the day
const DAY_STARTS_AT = 4 * 60

const SLOT_STARTS = [
  ['night',          21 * 60],
  ['evening',        18 * 60 + 30],
  ['late-afternoon', 16 * 60 + 30],
  ['afternoon',      14 * 60],
  ['midday',         11 * 60 + 30],
  ['morning',        8 * 60],
  ['early-morning',  0],
]

let lastId = 0

function toOrder(time) {
  const minutes = toMinutes(time)
  return minutes != null && minutes < DAY_STARTS_AT ? minutes + DAY_MINUTES : minutes
}

function toTime(order) {
  const minutes = order % DAY_MINUTES
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

const slotFor = order => SLOT_STARTS.find(([, start]) => order >= start)[0]

/** Minutes between two times; null when either is missing or they run backwards. */
function lengthOf({ startTime, endTime }) {
  const start = toOrder(startTime)
  const end   = toOrder(endTime)
  return start == null || end == null || end < start ? null : end - start
}

export function formatDuration(stop) {
  const length = lengthOf(stop)
  if (!length) return undefined
  const hours   = Math.floor(length / 60)
  const minutes = length % 60
  return [hours && `${hours}h`, minutes && `${minutes}m`].filter(Boolean).join(' ')
}

export const endsBeforeStart = stop =>
  Boolean(stop.startTime && stop.endTime) && !(lengthOf(stop) > 0)

export function overlaps(stop, next) {
  const end   = toOrder(stop.endTime)
  const start = toOrder(next?.startTime)
  return end != null && start != null && start < end
}

export const stopsOf = day => day.slots.flatMap(slot => slot.places)

const withoutTravel = stop => ({ ...stop, travelToNext: undefined })

const mapDay = (days, number, change) => days.map(day => (day.day === number ? change(day) : day))

// Puts a same-length list of stops back into the day's blocks
function replaceStops(day, stops) {
  let next = 0
  return { ...day, slots: day.slots.map(slot => ({ ...slot, places: slot.places.map(() => stops[next++]) })) }
}

function removeStop(day, id) {
  const stops = stopsOf(day)
  const index = stops.findIndex(stop => stop.id === id)
  const kept  = replaceStops(day, stops.map((stop, i) => (i === index - 1 ? withoutTravel(stop) : stop)))
  return {
    ...kept,
    slots: kept.slots
      .map(slot => ({ ...slot, places: slot.places.filter(stop => stop.id !== id) }))
      .filter(slot => slot.places.length > 0),
  }
}

function insertStop(day, added) {
  const stop  = withoutTravel(added)
  const order = toOrder(stop.startTime)
  const slots = day.slots.map(slot => ({ ...slot, places: [...slot.places] }))

  if (order == null) {
    if (slots.length === 0) return { ...day, slots: [{ slot: 'morning', places: [stop] }] }
    const { places } = slots[slots.length - 1]
    places.push(withoutTravel(places.pop()), stop)
    return { ...day, slots }
  }

  const isLater = other => toOrder(other.startTime) > order
  const at      = slots.findIndex(slot => slot.places.some(isLater))
  const index   = at === -1 ? 0 : slots[at].places.findIndex(isLater)

  if (index > 0) {
    const { places } = slots[at]
    places.splice(index - 1, 1, withoutTravel(places[index - 1]), stop)
    return { ...day, slots }
  }

  // Between two blocks: join the one for this time of day, or start a new one
  const nextAt = at === -1 ? slots.length : at
  const before = slots[nextAt - 1]
  const after  = slots[nextAt]
  const slot   = slotFor(order)

  if (before) before.places.push(withoutTravel(before.places.pop()))
  if (before?.slot === slot) before.places.push(stop)
  else if (after?.slot === slot) after.places.unshift(stop)
  else slots.splice(nextAt, 0, { slot, places: [stop] })

  return { ...day, slots }
}

/** Editable copy of a plan's days: every stop gets an id and carries its own visited tick. */
export function toDraft(days, visited) {
  return (days || []).map(day => {
    const { slots, ...rest } = normalizeDay(day)
    return {
      ...rest,
      slots: slots.map(({ slot, title, places }) => ({
        slot,
        title,
        places: places.map(place => ({ ...place, id: ++lastId, visited: visited.has(stopKey(day.day, place)) })),
      })),
    }
  })
}

export function fromDraft(days) {
  return {
    days: days.map(day => ({
      ...day,
      slots: day.slots.map(slot => ({
        ...slot,
        places: slot.places.map(stop => ({ ...stop, id: undefined, visited: undefined })),
      })),
    })),
    visited: [...new Set(days.flatMap(day =>
      stopsOf(day).filter(stop => stop.visited).map(stop => stopKey(day.day, stop)),
    ))],
  }
}

/** Swaps a stop with the one after it. The pair keeps its time window, each stop its length. */
export function swapWithNext(days, number, index) {
  return mapDay(days, number, day => {
    const stops = stopsOf(day)
    const first  = stops[index]
    const second = stops[index + 1]
    if (!first || !second) return day

    const firstLength  = lengthOf(first)
    const secondLength = lengthOf(second)
    const timed = firstLength != null && secondLength != null

    const secondTimes = timed
      ? { startTime: first.startTime, endTime: toTime(toOrder(first.startTime) + secondLength) }
      : { startTime: first.startTime, endTime: first.endTime, duration: first.duration }
    const firstTimes = timed
      ? { startTime: toTime(toOrder(second.endTime) - firstLength), endTime: second.endTime }
      : { startTime: second.startTime, endTime: second.endTime, duration: second.duration }

    if (index > 0) stops[index - 1] = withoutTravel(stops[index - 1])
    stops[index]     = { ...second, ...secondTimes, travelToNext: first.travelToNext }
    stops[index + 1] = withoutTravel({ ...first, ...firstTimes })
    return replaceStops(day, stops)
  })
}

export const deleteStop = (days, number, id) => mapDay(days, number, day => removeStop(day, id))

export const addStop = (days, number, stop) =>
  mapDay(days, number, day => insertStop(day, { ...stop, id: ++lastId, visited: false }))

export function moveToDay(days, from, to, id) {
  const stop = stopsOf(days.find(day => day.day === from)).find(s => s.id === id)
  return mapDay(deleteStop(days, from, id), to, day => insertStop(day, stop))
}

/** Changing the start time re-sorts the stop into the day; anything else leaves it in place. */
export function updateStop(days, number, id, changes) {
  return mapDay(days, number, day => {
    const stops   = stopsOf(day)
    const index   = stops.findIndex(stop => stop.id === id)
    const updated = { ...stops[index], ...changes }

    if (updated.startTime !== stops[index].startTime) return insertStop(removeStop(day, id), updated)

    // With another pin, or none, it's a different place, so the travel times around it no longer hold
    const { lat, lng } = stops[index]
    const moved = lat != null && (updated.lat !== lat || updated.lng !== lng)
    return replaceStops(day, stops.map((stop, i) => {
      if (i === index) return moved ? withoutTravel(updated) : updated
      return moved && i === index - 1 ? withoutTravel(stop) : stop
    }))
  })
}
