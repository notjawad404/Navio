import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

// Leaflet finishes a zoom on a timer, which fails if the map was removed meanwhile
const cancelZoom = e => { e.target._animatingZoom = false }

export default function MapLifecycle() {
  const map = useMap()

  useEffect(() => {
    map.on('unload', cancelZoom)
    // The card changes size between breakpoints, which Leaflet doesn't notice on its own
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [map])

  return null
}
