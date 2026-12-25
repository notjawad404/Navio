import { useEffect, useState } from 'react'
import { tripsService } from './trips'

const storageKey = tripId => `navio:visited:${tripId}`

export const stopKey = (day, place) => `${day}:${place.place}`

// Ticks used to be kept in the browser only
function loadLocal(tripId) {
  if (!tripId) return []
  try {
    return Object.keys(JSON.parse(localStorage.getItem(storageKey(tripId))) ?? {})
  } catch {
    return []
  }
}

export function clearVisited(tripId) {
  try {
    localStorage.removeItem(storageKey(tripId))
  } catch {
    // Blocked storage has nothing to clear
  }
}

export function useVisited(tripId, saved = []) {
  const [visited, setVisited] = useState(() => new Set([...saved, ...loadLocal(tripId)]))
  const [error, setError]     = useState('')

  useEffect(() => {
    const local = loadLocal(tripId)
    if (local.length === 0) return
    tripsService.setVisited(tripId, local, true)
      .then(() => clearVisited(tripId))
      .catch(() => {}) // Still in the browser, so the next visit tries again
  }, [tripId])

  const mark = (key, on) => setVisited(prev => {
    const next = new Set(prev)
    if (on) next.add(key)
    else next.delete(key)
    return next
  })

  const toggle = async key => {
    const on = !visited.has(key)
    setError('')
    mark(key, on)
    try {
      await tripsService.setVisited(tripId, [key], on)
    } catch (err) {
      mark(key, !on)
      setError(err.message)
    }
  }

  return { visited, toggle, replace: keys => setVisited(new Set(keys)), error }
}
