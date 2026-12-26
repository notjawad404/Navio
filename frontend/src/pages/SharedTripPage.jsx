import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { sharedTripsService } from '../lib/trips'
import { countStops } from '../lib/itinerary'
import TripHero from '../components/TripHero'
import TripItinerary from '../components/TripItinerary'

// onSignIn is only passed to signed-out visitors
export default function SharedTripPage({ onSignIn }) {
  const { token }             = useParams()
  const navigate              = useNavigate()
  const [trip, setTrip]       = useState(null)
  const [error, setError]     = useState(null)
  const [saving, setSaving]   = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    let ignore = false
    sharedTripsService.get(token)
      .then(found => { if (!ignore) setTrip(found) })
      .catch(err => { if (!ignore) setError(err) })
    return () => { ignore = true }
  }, [token])

  const saveCopy = async () => {
    setSaveError('')
    setSaving(true)
    try {
      const copy = await sharedTripsService.copy(token)
      navigate(`/trips/${copy.tripId}`)
    } catch (err) {
      setSaveError(err.message)
      setSaving(false)
    }
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-gray-900">
          {error.status === 404 ? "This link isn't available" : 'Could not load this trip'}
        </h1>
        <p className="max-w-sm text-sm text-gray-500">
          {error.status === 404 ? 'The owner may have stopped sharing this trip, or the link is incomplete.' : error.message}
        </p>
        <Link to="/" className="text-sm text-indigo-600 hover:underline">Go to Navio</Link>
      </div>
    )
  }

  if (!trip) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-gray-400">Loading trip…</p>
      </div>
    )
  }

  const stops = countStops(trip.aiPlan.days)
  const stats = [
    { value: trip.days, label: trip.days === 1 ? 'Day' : 'Days' },
    { value: stops, label: stops === 1 ? 'Stop' : 'Stops' },
    trip.budget && { value: trip.budget, label: trip.travelStyle ? `Budget · ${trip.travelStyle}` : 'Budget' },
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-5">
      <meta name="robots" content="noindex" />
      <TripHero
        eyebrow="Shared itinerary"
        title={trip.name || trip.destination}
        summary={trip.aiPlan.summary}
        stats={stats}
        credit="Itinerary generated with Google Gemini."
      />

      <div className="print:hidden">
        <button
          type="button"
          onClick={onSignIn ?? saveCopy}
          disabled={saving}
          className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {onSignIn ? 'Sign in to save a copy' : saving ? 'Saving…' : 'Save a copy'}
        </button>
        {saveError && <p role="alert" className="mt-2 text-[13px] text-red-600">{saveError}</p>}
      </div>

      <TripItinerary readOnly plan={trip.aiPlan} interests={trip.interests} />
    </div>
  )
}
