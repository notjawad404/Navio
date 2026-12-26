import { useState } from 'react'
import { searchPlaces } from '../lib/placeSearch'

const MIN_LENGTH = 2

/** Finds the typed place on the map; onPick gets { name, address, lat, lng }. */
export default function PinPicker({ place, near, pinned, onPick }) {
  const [results, setResults]     = useState(null)
  const [searching, setSearching] = useState(false)
  const [error, setError]         = useState('')

  const search = async () => {
    setError('')
    setResults(null)
    setSearching(true)
    try {
      setResults(await searchPlaces(place, near))
    } catch (err) {
      setError(err.message)
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={search}
          disabled={searching || place.length < MIN_LENGTH}
          className="cursor-pointer rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-gray-600 transition-colors hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-default disabled:text-gray-300"
        >
          {searching ? 'Searching…' : 'Find on map'}
        </button>
        <span className="text-[12.5px] text-gray-500">{pinned || 'No map pin yet'}</span>
      </div>

      {results?.length === 0 && (
        <p className="mt-2 text-[12.5px] text-gray-500">Nothing found. Try the full name, or add the city.</p>
      )}
      {results?.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
          {results.map(result => (
            <li key={`${result.lat},${result.lng},${result.name}`}>
              <button
                type="button"
                onClick={() => { onPick(result); setResults(null) }}
                className="w-full cursor-pointer px-3 py-2 text-left transition-colors hover:bg-indigo-50"
              >
                <span className="block text-[13.5px] font-medium text-gray-900">{result.name}</span>
                {result.address && <span className="block text-[12.5px] text-gray-500">{result.address}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-2 text-[12.5px] text-red-600">{error}</p>}
    </div>
  )
}
