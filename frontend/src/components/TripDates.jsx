import { useState } from 'react'
import { formatRange } from '../lib/dates'

const BUTTON = 'shrink-0 cursor-pointer rounded-xl px-4 py-2.5 text-[13.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'
const PLAIN  = `${BUTTON} border border-gray-200 bg-white text-gray-700 hover:border-indigo-200 hover:text-indigo-600`

export default function TripDates({ startDate, days, hasPlan, onSave }) {
  const [draft, setDraft]   = useState(null) // null while not editing
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const close = () => {
    setDraft(null)
    setError('')
  }

  const save = async date => {
    setError('')
    setSaving(true)
    try {
      await onSave(date)
      close()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (draft === null) {
    return (
      <button type="button" onClick={() => setDraft(startDate ?? '')} className={PLAIN}>
        {startDate ? `${formatRange(startDate, days)} · Change` : 'Add dates'}
      </button>
    )
  }

  return (
    <form
      onSubmit={e => { e.preventDefault(); save(draft) }}
      className="w-full rounded-2xl border border-gray-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-end gap-2.5">
        <label className="text-[12.5px] font-medium text-gray-600">
          First day of the trip
          <input
            type="date"
            required
            autoFocus
            value={draft}
            onChange={e => setDraft(e.target.value)}
            className="mt-1 block rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13.5px] text-gray-900 outline-none focus:border-indigo-600"
          />
        </label>
        <button type="submit" disabled={saving || !draft} className={`${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`}>
          {saving ? 'Saving…' : 'Save dates'}
        </button>
        {startDate && (
          <button type="button" disabled={saving} onClick={() => save(null)} className={PLAIN}>Remove dates</button>
        )}
        <button type="button" disabled={saving} onClick={close} className={PLAIN}>Cancel</button>
      </div>
      {hasPlan && (
        <p className="mt-2.5 text-[12.5px] text-gray-500">
          The itinerary stays as it is, so check opening days. Regenerating a day plans it for its new date.
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-[13px] text-red-600">{error}</p>}
    </form>
  )
}
