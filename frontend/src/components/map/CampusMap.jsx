import { useEffect, useRef, useState } from 'react'
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl'
// MapLibre draws the streets in a background worker. Vite moves MapLibre's code
// around, so MapLibre can't find that file by itself: we tell it where it is.
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { buildMapStyle } from './mapStyle.js'
import { BIKE_STATUS_LABEL, CAMPUS_BOUNDS, CAMPUS_VIEW, bikeCode, stationLevel, toLngLat } from './campus.js'
import './CampusMap.css'

setWorkerUrl(mapWorkerUrl)

/*
  The shared 3D campus map. Every page with a map uses this one component.

  <CampusMap
    stations={stations}          // rows from GET /api/stations (optional)
    bikes={offDockBikes}         // rows from GET /api/bikes with no dock_id (optional)
    selected={{ type: 'station', id: 3 }}   // highlights one pin (optional)
    onSelect={({ type, id, item }) => ...}  // a pin was clicked (optional)
    onMapClick={({ lng, lat }) => ...}       // the map itself was clicked, not a pin (optional)
    focus={[31.7006, 30.0049]}   // fly here when it changes, [lng, lat] (optional)
    focusZoom={17.2}             // how close to fly in for focus (optional)
    height="520px"
  />

  Station pins show the number of free bikes: red when low, mustard when there
  are bikes, cream when there are none. Bike pins show the bike code and status.
  Pass only bikes that are NOT in a dock; docked bikes are counted on their station.
*/
export default function CampusMap({
  stations = [],
  bikes = [],
  selected = null,
  onSelect,
  onMapClick,
  focus = null,
  focusZoom = 17.2,
  height = '520px',
  className = '',
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(new Map()) // "station-1" -> its MapLibre Marker
  const onSelectRef = useRef(onSelect)
  const onMapClickRef = useRef(onMapClick)
  const [problem, setProblem] = useState(() => (supportsWebGL() ? '' : 'This device cannot show the 3D map.'))

  useEffect(() => {
    onSelectRef.current = onSelect
    onMapClickRef.current = onMapClick
  }, [onSelect, onMapClick])

  // Create the map once
  useEffect(() => {
    if (!supportsWebGL()) return undefined
    const map = new MapLibreMap({
      container: containerRef.current,
      style: buildMapStyle(),
      ...CAMPUS_VIEW,
      maxBounds: CAMPUS_BOUNDS,
      maxPitch: 65,
      attributionControl: false, // our own credit line is shown under the map
    })
    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    // A failed tile or worker should not crash the page, but it should not be silent either
    map.on('error', (event) => {
      console.error('Campus map:', event.error)
      if (!navigator.onLine) setProblem('You are offline, so the map can’t load.')
      else if (/worker/i.test(event.error?.message || '')) setProblem('The map could not start. Restart npm run dev and refresh.')
    })
    // A click on the map itself (pins stop their own clicks), e.g. to place a new station
    map.on('click', (event) => onMapClickRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat }))
    const markers = markersRef.current
    mapRef.current = map
    return () => {
      markers.forEach((marker) => marker.remove())
      markers.clear()
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Keep the pins in step with the data
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = markersRef.current
    const wanted = new Set()

    const pins = [
      ...stations.map((item) => ({ type: 'station', id: item.station_id, item })),
      ...bikes.map((item) => ({ type: 'bike', id: item.bike_id, item })),
    ]

    for (const pin of pins) {
      const lngLat = toLngLat(pin.item)
      if (!lngLat) continue
      const key = `${pin.type}-${pin.id}`
      wanted.add(key)
      const isSelected = selected?.type === pin.type && String(selected?.id) === String(pin.id)

      let marker = markers.get(key)
      if (!marker) {
        const element = document.createElement('button')
        element.type = 'button'
        element.dataset.sound = 'none' // map pins stay silent, like the rest of the dashboards
        element.addEventListener('click', (event) => {
          event.stopPropagation()
          onSelectRef.current?.(element.pinData)
        })
        marker = new Marker({ element, anchor: 'bottom' }).setLngLat(lngLat).addTo(map)
        markers.set(key, marker)
      }
      marker.setLngLat(lngLat)
      const element = marker.getElement()
      element.pinData = pin
      paintPin(element, pin, isSelected)
    }

    for (const [key, marker] of markers) {
      if (!wanted.has(key)) {
        marker.remove()
        markers.delete(key)
      }
    }
  }, [stations, bikes, selected])

  // Fly to a point when "focus" changes
  const focusKey = focus ? focus.join(',') : ''
  useEffect(() => {
    if (!focusKey || !mapRef.current) return
    const [lng, lat] = focusKey.split(',').map(Number)
    mapRef.current.flyTo({ center: [lng, lat], zoom: focusZoom, speed: 0.9 })
  }, [focusKey, focusZoom])

  return (
    <div className={`campus-map${onMapClick ? ' campus-map--pick' : ''} ${className}`} style={{ height }}>
      <div ref={containerRef} className="campus-map__canvas" />
      {problem && <p className="campus-map__problem" role="status">{problem}</p>}
      <p className="campus-map__credit">
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
        {' · '}
        <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>
        {' · '}
        <a href="https://maplibre.org" target="_blank" rel="noreferrer">MapLibre</a>
      </p>
    </div>
  )
}

// The 3D map needs WebGL; very old phones and some locked-down browsers lack it
function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

// Builds a pin's inside with plain DOM (MapLibre markers are DOM elements, not React).
// textContent is used everywhere, so names from the API can never inject HTML.
function paintPin(element, { type, item }, isSelected) {
  element.replaceChildren()
  const head = document.createElement('span')
  head.className = 'pin__head'

  if (type === 'station') {
    const level = stationLevel(item)
    setPinClasses(element, `pin pin--station pin--${level}${isSelected ? ' pin--selected' : ''}`)
    const free = Number(item.free_bikes) || 0
    element.setAttribute('aria-label', `${item.station_name}: ${free} free bike${free === 1 ? '' : 's'}`)
    const count = document.createElement('span')
    count.className = 'pin__count'
    count.textContent = String(free)
    const name = document.createElement('span')
    name.className = 'pin__name'
    name.textContent = item.station_name
    head.append(count, name)
  } else {
    const status = item.bike_status
    setPinClasses(element, `pin pin--bike pin--${status}${isSelected ? ' pin--selected' : ''}`)
    const label = BIKE_STATUS_LABEL[status] || status
    element.setAttribute('aria-label', `Bike ${bikeCode(item.bike_id)}: ${label}`)
    const code = document.createElement('span')
    code.className = 'pin__code'
    code.textContent = bikeCode(item.bike_id)
    const state = document.createElement('span')
    state.className = 'pin__state'
    state.textContent = label
    head.append(code, state)
  }

  const stem = document.createElement('span')
  stem.className = 'pin__stem'
  const shadow = document.createElement('span')
  shadow.className = 'pin__shadow'
  element.append(head, stem, shadow)
}

// Swaps our own pin classes but keeps MapLibre's marker classes on the element.
// MapLibre places each pin with those classes (position: absolute); without them
// every pin after the first was pushed down by the pins before it.
function setPinClasses(element, classes) {
  const ours = Array.from(element.classList).filter((name) => name === 'pin' || name.startsWith('pin--'))
  element.classList.remove(...ours)
  element.classList.add(...classes.split(' '))
}
