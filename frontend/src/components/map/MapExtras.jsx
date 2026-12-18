import { useEffect, useRef, useState } from 'react'
import { Marker } from 'maplibre-gl'
import Doodle from '../doodle/Doodle.jsx'
import './MapExtras.css'

// A hand-drawn compass and scale bar in the map's corner. The needle keeps pointing north
// as you turn the map, and the scale bar picks a round length for the zoom.
export function CompassAndScale({ map }) {
  const [view, setView] = useState({ bearing: 0, zoom: 15, lat: 30 })
  useEffect(() => {
    if (!map) return undefined
    const read = () => setView({ bearing: map.getBearing(), zoom: map.getZoom(), lat: map.getCenter().lat })
    read()
    map.on('move', read)
    return () => map.off('move', read)
  }, [map])
  if (!map) return null

  // Metres one screen pixel covers here (MapLibre's 512 px tiles)
  const perPixel = (40075016.686 * Math.cos((view.lat * Math.PI) / 180)) / (512 * 2 ** view.zoom)
  const nice = [20, 50, 100, 200, 500, 1000, 2000, 5000].find((m) => m / perPixel >= 70) ?? 5000
  const width = Math.round(nice / perPixel)

  return (
    <div className="map-extras" aria-hidden="true">
      <div className="map-extras__compass" style={{ transform: `rotate(${-view.bearing}deg)` }}>
        <Doodle width={80} height={92} draw={drawCompass} animate={false} />
      </div>
      <div className="map-extras__scale">
        <span className="map-extras__scale-label">{nice >= 1000 ? `${nice / 1000} km` : `${nice} m`}</span>
        <span className="map-extras__scale-bar" style={{ width }} />
      </div>
    </div>
  )
}

function drawCompass(D) {
  const { C } = D
  D.circle(40, 52, 64, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5 })
  D.poly([[40, 26], [48, 52], [32, 52]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2 })
  D.poly([[40, 78], [48, 52], [32, 52]], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2 })
  D.text(40, 16, 'N', { size: 16, anchor: 'middle', font: 'display' })
}

// Ink rings that ripple out from a point on the map, e.g. the nearest free station
export function Ripple({ map, at }) {
  const key = at ? at.join(',') : ''
  const markerRef = useRef(null)
  useEffect(() => {
    if (!map || !key) return undefined
    const element = document.createElement('div')
    element.className = 'map-ripple'
    element.innerHTML = '<span></span><span></span>'
    const marker = new Marker({ element }).setLngLat(key.split(',').map(Number)).addTo(map)
    markerRef.current = marker
    return () => marker.remove()
  }, [map, key])
  return null
}
