import { useState } from 'react'
import { tripsService } from '../lib/trips'

const COPIED_MS = 2000

const BUTTON = 'shrink-0 cursor-pointer rounded-xl px-4 py-2.5 text-[13.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'

export default function ShareTrip({ tripId, initialToken }) {
  const [token, setToken]   = useState(initialToken)
  const [busy, setBusy]     = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError]   = useState('')

  const link = `${window.location.origin}/share/${token}`

  const run = async action => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const share = () => run(async () => setToken((await tripsService.share(tripId)).shareToken))

  const stopSharing = () => run(async () => {
    await tripsService.stopSharing(tripId)
    setToken(undefined)
  })

  const copy = async () => {
    setError('')
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), COPIED_MS)
    } catch {
      setError('Could not copy. Select the link and copy it yourself.')
    }
  }

  return (
    <div className={token ? 'w-full' : ''}>
      {token ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              readOnly
              value={link}
              aria-label="Share link"
              onFocus={e => e.target.select()}
              className="min-w-0 flex-[1_1_240px] rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-[13.5px] text-gray-700 outline-none focus:border-indigo-600"
            />
            <button type="button" onClick={copy} className={`${BUTTON} bg-indigo-600 text-white hover:bg-indigo-700`}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <button type="button" onClick={stopSharing} disabled={busy} className={`${BUTTON} border border-gray-200 text-gray-600 hover:border-red-200 hover:text-red-600`}>
              Stop sharing
            </button>
          </div>
          <p className="mt-2.5 text-[12.5px] text-gray-500">
            Anyone with this link can view the itinerary. Your name, email, trip dates and notes are not shown.
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={share}
          disabled={busy}
          className={`${BUTTON} border border-gray-200 bg-white text-gray-700 hover:border-indigo-200 hover:text-indigo-600`}
        >
          {busy ? 'Creating link…' : 'Share trip'}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-[13px] text-red-600">{error}</p>}
    </div>
  )
}
