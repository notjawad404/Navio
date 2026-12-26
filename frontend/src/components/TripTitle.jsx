import { useState } from 'react'

const BUTTON = 'cursor-pointer rounded-xl px-4 py-2.5 text-[13.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

// Matches the limit in the API
const MAX_NAME = 140

export default function TripTitle({ title, onRename }) {
  const [name, setName]     = useState(null) // null while not renaming
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const close = () => {
    setName(null)
    setError('')
  }

  const save = async e => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onRename(name.trim())
      close()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (name !== null) {
    return (
      <form onSubmit={save} className="mt-1.5">
        <div className="flex flex-wrap gap-2.5">
          <input
            autoFocus
            aria-label="Trip name"
            value={name}
            maxLength={MAX_NAME}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Escape') close() }}
            className="min-w-0 flex-[1_1_240px] rounded-xl border border-gray-200 bg-white px-3.5 py-2 font-display text-xl font-semibold tracking-tight text-gray-900 outline-none focus:border-indigo-600"
          />
          <button type="submit" disabled={saving || !name.trim()} className={`${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`}>
            {saving ? 'Saving…' : 'Save name'}
          </button>
          <button type="button" onClick={close} className={`${BUTTON} border border-gray-200 bg-white text-gray-600 hover:border-gray-300`}>
            Keep old name
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-[13px] text-red-600">{error}</p>}
      </form>
    )
  }

  return (
    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
      <h1 className="font-display text-3xl font-semibold leading-[1.05] tracking-tight text-gray-900 sm:text-[38px]">
        {title}
      </h1>
      {onRename && (
        <button
          type="button"
          aria-label="Rename trip"
          onClick={() => setName(title)}
          className="cursor-pointer text-[13px] font-medium text-indigo-600 hover:text-indigo-700 print:hidden"
        >
          Rename
        </button>
      )}
    </div>
  )
}
