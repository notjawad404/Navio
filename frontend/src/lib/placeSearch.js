import { api } from './api'

export const searchPlaces = (text, near) => {
  const query = new URLSearchParams({ q: text, ...(near && { lat: near.lat, lng: near.lng }) })
  return api.get(`/place-search?${query}`)
}
