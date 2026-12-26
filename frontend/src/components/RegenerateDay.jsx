import { useState } from 'react'

const BUTTON = 'cursor-pointer rounded-[11px] px-4 py-2 text-[13.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50'

// Matches the limit in the API
const MAX_INSTRUCTIONS = 500

export default function RegenerateDay({ day, onSubmit, onClose }) {
  const [instructions, setInstructions] = useState('')
  const [starting, setStarting]         = useState(false)
  const [error, setError]               = useState('')

  const submit = async e => {
    e.preventDefault()
    setError('')
    setStarting(true)
    try {
      await onSubmit(instructions.trim())
    } catch (err) {
      setError(err.message)
      setStarting(false)
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-5">
      <h2 className="font-display text-lg font-semibold tracking-tight text-gray-900">Regenerate day {day}</h2>
      <p className="mt-1 text-[13px] text-gray-600">
        AI writes a new version of this day. Its current stops, your edits to them and their visited ticks are replaced.
        This counts as one of your AI plans for today.
      </p>
      <label className="mt-3.5 block text-[12.5px] font-medium text-gray-600">
        What would you like instead?
        <textarea
          autoFocus
          rows={2}
          value={instructions}
          maxLength={MAX_INSTRUCTIONS}
          onChange={e => setInstructions(e.target.value)}
          placeholder="Optional, e.g. more nature and a later start"
          className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[13.5px] text-gray-900 outline-none focus:border-indigo-600"
        />
      </label>
      {error && <p role="alert" className="mt-2 text-[13px] text-red-600">{error}</p>}
      <div className="mt-3.5 flex gap-2.5">
        <button type="submit" disabled={starting} className={`${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`}>
          {starting ? 'Starting…' : 'Regenerate'}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={starting}
          className={`${BUTTON} border border-gray-200 bg-white text-gray-600 hover:border-gray-300`}
        >
          Keep this day
        </button>
      </div>
    </form>
  )
}
