import { useState } from 'react'
import PinPicker from './PinPicker'
import { endsBeforeStart, formatDuration } from '../lib/itineraryEdit'

const LABEL = 'text-[12.5px] font-medium text-gray-600'
const INPUT = 'mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13.5px] text-gray-900 outline-none focus:border-indigo-600'

// "9:00" is valid in a plan but not in a time input
const forInput = time => (time ? time.padStart(5, '0') : '')

export default function StopForm({ stop, near, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    place:       stop?.place ?? '',
    activity:    stop?.activity ?? '',
    description: stop?.description ?? '',
    startTime:   forInput(stop?.startTime),
    endTime:     forInput(stop?.endTime),
  })
  const [keepPin, setKeepPin] = useState(false)
  const [found, setFound]     = useState(null) // the search result picked as the new pin

  const set = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const place      = form.place.trim()
  const renamed    = stop?.lat != null && !found && place !== stop.place
  const hasPin     = stop?.lat != null && (!renamed || keepPin)
  const wrongOrder = endsBeforeStart(form)

  const submit = e => {
    e.preventDefault()
    if (!place || wrongOrder) return

    const timesChanged = form.startTime !== forInput(stop?.startTime) || form.endTime !== forInput(stop?.endTime)
    onSubmit({
      place,
      activity:    form.activity.trim(),
      description: form.description.trim(),
      ...(timesChanged && {
        startTime: form.startTime || undefined,
        endTime:   form.endTime || undefined,
        duration:  formatDuration(form),
      }),
      ...(renamed && !keepPin && { lat: undefined, lng: undefined }),
      ...(found && { lat: found.lat, lng: found.lng }),
    })
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px_120px]">
        <label className={LABEL}>
          Place
          <input name="place" value={form.place} onChange={set} required maxLength={200} autoFocus className={INPUT} />
        </label>
        <label className={LABEL}>
          Starts
          <input name="startTime" type="time" value={form.startTime} onChange={set} className={INPUT} />
        </label>
        <label className={LABEL}>
          Ends
          <input name="endTime" type="time" value={form.endTime} onChange={set} className={INPUT} />
        </label>
      </div>
      <label className={`mt-3 block ${LABEL}`}>
        What you&apos;ll do
        <input name="activity" value={form.activity} onChange={set} maxLength={2000} className={INPUT} />
      </label>
      <label className={`mt-3 block ${LABEL}`}>
        Details
        <textarea name="description" value={form.description} onChange={set} rows={2} maxLength={2000} className={INPUT} />
      </label>

      <PinPicker
        place={place}
        near={near}
        pinned={found ? `Pinned: ${[found.name, found.address].filter(Boolean).join(', ')}` : hasPin && 'On the map'}
        onPick={setFound}
      />

      {renamed && (
        <label className="mt-3 flex items-center gap-2 text-[13px] text-gray-600">
          <input type="checkbox" checked={keepPin} onChange={e => setKeepPin(e.target.checked)} />
          Keep the map pin (it&apos;s still the same place)
        </label>
      )}
      {wrongOrder && <p role="alert" className="mt-3 text-[13px] text-red-600">The end time must be after the start time.</p>}

      <div className="mt-4 flex gap-2.5">
        <button
          type="submit"
          disabled={!place || wrongOrder}
          className="cursor-pointer rounded-[11px] bg-indigo-600 px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {stop ? 'Update stop' : 'Add stop'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-[11px] border border-gray-200 bg-white px-4 py-2 text-[13.5px] font-medium text-gray-600 transition-colors hover:border-gray-300 hover:text-gray-900"
        >
          Close
        </button>
      </div>
    </form>
  )
}
