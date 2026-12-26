import StopForm from './StopForm'
import { getSlotMeta } from '../lib/itinerary'
import { addStop, deleteStop, moveToDay, overlaps, stopsOf, swapWithNext, updateStop } from '../lib/itineraryEdit'

const ACTION = 'cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-gray-600 transition-colors hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-default disabled:border-gray-100 disabled:text-gray-300'

export const NEW_STOP = 'new'

/** openStop is the id of the stop whose form is open, or NEW_STOP. */
export default function DayEditor({ days, day, openStop, onOpenStop, onChange }) {
  const number = day.day
  const stops  = stopsOf(day)
  const near   = [...stops, ...days.flatMap(stopsOf)].find(stop => stop.lat != null)
  const slotOf = stop => day.slots.find(slot => slot.places.includes(stop)).slot

  const apply = next => {
    onChange(next)
    onOpenStop(null)
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-5.5 pb-4 pt-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-indigo-600">
          Editing day {number} of {days.length}
        </p>
        <h2 className="mt-1.5 font-display text-2xl font-semibold leading-tight tracking-tight text-pretty text-gray-900">
          {day.theme}
        </h2>
      </div>

      {stops.length === 0 && (
        <p className="px-5.5 pt-6 text-center text-sm text-gray-400">No stops on this day.</p>
      )}

      <ol className="divide-y divide-gray-100 px-5.5">
        {stops.map((stop, i) => (
          <li key={stop.id} className="py-4">
            {openStop === stop.id ? (
              <StopForm
                stop={stop}
                near={near}
                onSubmit={changes => apply(updateStop(days, number, stop.id, changes))}
                onCancel={() => onOpenStop(null)}
              />
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold text-white"
                    style={{ backgroundColor: getSlotMeta(slotOf(stop)).hex }}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-base font-semibold tracking-tight text-gray-900">{stop.place}</p>
                    <p className="mt-0.5 text-[12.5px] text-gray-500 tabular-nums">
                      {[stop.startTime, stop.endTime].filter(Boolean).join(' – ') || 'No time set'}
                    </p>
                    {overlaps(stop, stops[i + 1]) && (
                      <p className="mt-1 text-[12.5px] text-amber-700">Overlaps with the next stop</p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-label={`Move ${stop.place} up`}
                    disabled={i === 0}
                    onClick={() => onChange(swapWithNext(days, number, i - 1))}
                    className={ACTION}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${stop.place} down`}
                    disabled={i === stops.length - 1}
                    onClick={() => onChange(swapWithNext(days, number, i))}
                    className={ACTION}
                  >
                    ↓
                  </button>
                  <button type="button" aria-label={`Edit ${stop.place}`} onClick={() => onOpenStop(stop.id)} className={ACTION}>
                    Edit
                  </button>
                  {days.length > 1 && (
                    <select
                      aria-label={`Move ${stop.place} to another day`}
                      value=""
                      onChange={e => onChange(moveToDay(days, number, Number(e.target.value), stop.id))}
                      className={ACTION}
                    >
                      <option value="" disabled>Move to…</option>
                      {days.filter(other => other.day !== number).map(other => (
                        <option key={other.day} value={other.day}>Day {other.day}</option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${stop.place}`}
                    onClick={() => onChange(deleteStop(days, number, stop.id))}
                    className={`${ACTION} hover:border-red-200 hover:text-red-600`}
                  >
                    Remove
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ol>

      <div className="border-t border-gray-100 px-5.5 py-4">
        {openStop === NEW_STOP ? (
          <StopForm
            near={near}
            onSubmit={stop => apply(addStop(days, number, stop))}
            onCancel={() => onOpenStop(null)}
          />
        ) : (
          <button type="button" onClick={() => onOpenStop(NEW_STOP)} className={ACTION}>
            Add a stop
          </button>
        )}
      </div>
    </section>
  )
}
