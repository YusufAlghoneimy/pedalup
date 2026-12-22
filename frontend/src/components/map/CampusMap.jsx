import { useEffect, useRef, useState } from 'react'
import { LngLatBounds, Map as MapLibreMap, NavigationControl, setWorkerUrl } from 'maplibre-gl'
// MapLibre draws the streets in a background worker. Vite moves MapLibre's code
// around, so MapLibre can't find that file by itself: we tell it where it is.
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { buildMapStyle, setBuildingMode } from './mapStyle.js'
import { drawMapImage, fontsReady, standLift, token } from './mapArt.js'
import { BIKE_STATUS_LABEL, CAMPUS_BOUNDS, CAMPUS_VIEW, bikeCode, stationLevel, toLngLat } from './campus.js'
import { startTraffic } from './traffic.js'
import './CampusMap.css'

setWorkerUrl(mapWorkerUrl)

/*
  The shared campus map. Every page with a map uses this one component.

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

  Drag with the right mouse button (or two fingers) to turn and tilt the map; "Tilt" does it
  in one go. Tilted, the buildings stand up in 3D and the station tokens stand on stems
  like real pins. "Campus" brings back the flat, north-up view of every pin.

  The pins are drawn by the map itself (not as page elements), so they move with the
  map smoothly. Station tokens show the number of free bikes: red when low, mustard when
  there are bikes, paper when there are none. A station's name sits beside its token and
  steps aside (hides) when it would cover another pin; zoom in to see it again.
  Bike tags show the bike code; their colour is the status. Pass only bikes that are NOT
  in a dock: docked bikes are counted on their station.
*/

const PIN_LAYERS = ['pin-names', 'pin-stations', 'pin-bikes', 'pin-name-selected']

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
  onReady,
  children,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const namesRef = useRef(new Map()) // station id -> name, for the name labels
  const pinsRef = useRef(new Map()) // "station-3" -> { type, id, item }
  const fittedRef = useRef(false) // the first view is framed around the pins once
  const onSelectRef = useRef(onSelect)
  const onMapClickRef = useRef(onMapClick)
  const [ready, setReady] = useState(false) // map style loaded and fonts ready
  const [problem, setProblem] = useState(() => (supportsWebGL() ? '' : 'This device cannot show the map.'))

  const onReadyRef = useRef(onReady)
  useEffect(() => {
    onSelectRef.current = onSelect
    onMapClickRef.current = onMapClick
    onReadyRef.current = onReady
  }, [onSelect, onMapClick, onReady])

  // Hand the map to the page once it is ready (for drawings on top of it), and take it
  // back when it goes
  useEffect(() => {
    if (!ready || !mapRef.current) return undefined
    onReadyRef.current?.(mapRef.current)
    return () => onReadyRef.current?.(null)
  }, [ready])

  // Create the map once
  useEffect(() => {
    if (!supportsWebGL()) return undefined
    let alive = true
    const map = new MapLibreMap({
      container: containerRef.current,
      style: buildMapStyle(),
      ...CAMPUS_VIEW,
      maxBounds: CAMPUS_BOUNDS,
      minZoom: 12.5,
      maxZoom: 18.8,
      maxPitch: 60,
      renderWorldCopies: false,
      attributionControl: false, // our own credit line is shown under the map
    })
    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    map.addControl(new ViewControl(
      () => frame(map, pinsRef.current, 700),
      () => map.easeTo(map.getPitch() > TILTED ? { pitch: 0, bearing: 0, duration: 700 } : { pitch: 55, bearing: -28, duration: 900 }),
    ), 'bottom-right')

    // Textures and pins are drawn the first time the map needs them (mapArt.js)
    map.setMissingStyleImageResolver((id) => addArt(map, id, namesRef.current))

    map.on('error', (event) => {
      console.error('Campus map:', event.error)
      if (!navigator.onLine) setProblem('You are offline, so the map can’t load.')
      else if (/worker/i.test(event.error?.message || '')) setProblem('The map could not start. Restart npm run dev and refresh.')
    })

    let stopTraffic = null
    // Tilted past TILTED degrees: 3D buildings and standing pins. Checked on every move, cheap.
    let tilted = false
    const checkTilt = () => {
      const now = map.getPitch() > TILTED
      if (now === tilted || !map.getLayer('pin-stations')) return
      tilted = now
      setPinMode(map, tilted)
      setBuildingMode(map, tilted)
    }
    map.on('pitch', checkTilt)

    map.on('load', () => {
      addPinLayers(map)
      checkTilt()
      fontsReady().then(() => alive && setReady(true))
      stopTraffic = startTraffic(map)
    })

    // One click handler: a pin if there is one under the pointer, else the map itself
    map.on('click', (event) => {
      const hit = map.getLayer('pin-bikes')
        ? map.queryRenderedFeatures(event.point, { layers: PIN_LAYERS })[0]
        : null
      if (hit) {
        const pin = pinsRef.current.get(hit.properties.key)
        if (pin) onSelectRef.current?.(pin)
        return
      }
      onMapClickRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat })
    })
    for (const layer of PIN_LAYERS) {
      map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = '' })
    }

    mapRef.current = map
    return () => {
      alive = false
      stopTraffic?.()
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Keep the pins in step with the data
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const names = namesRef.current
    const pins = new Map()
    const features = []

    for (const item of stations) {
      const lngLat = toLngLat(item)
      if (!lngLat) continue
      const id = String(item.station_id)
      const isSelected = selected?.type === 'station' && String(selected.id) === id
      const free = Number(item.free_bikes) || 0
      const key = `station-${id}`
      // A renamed station needs a new label image
      if (names.get(id) !== item.station_name) {
        names.set(id, item.station_name)
        for (const s of ['0', '1']) if (map.hasImage(`name:${id}:${s}`)) map.removeImage(`name:${id}:${s}`)
      }
      pins.set(key, { type: 'station', id: item.station_id, item })
      features.push(point(lngLat, {
        key,
        kind: 'station',
        selected: isSelected,
        token: `tok:${stationLevel(item)}:${free}:${isSelected ? 1 : 0}`,
        stand: `stand:${stationLevel(item)}:${free}:${isSelected ? 1 : 0}`,
        name: `name:${id}:${isSelected ? 1 : 0}`,
        order: isSelected ? 10 : free,
      }))
    }

    // Bikes standing at a station, or on top of each other, fan out round the spot so no
    // tag covers a station's number or another tag
    const spots = stations.map(toLngLat).filter(Boolean).map((at) => ({ at, taken: 1 }))
    for (const item of bikes) {
      const lngLat = toLngLat(item)
      if (!lngLat) continue
      let spot = spots.find((s) => Math.hypot(s.at[0] - lngLat[0], s.at[1] - lngLat[1]) < 0.0016)
      if (!spot) { spot = { at: lngLat, taken: 0 }; spots.push(spot) }
      const slot = Math.min(4, spot.taken++)
      const isSelected = selected?.type === 'bike' && String(selected.id) === String(item.bike_id)
      const key = `bike-${item.bike_id}`
      pins.set(key, { type: 'bike', id: item.bike_id, item })
      features.push(point(lngLat, {
        key,
        kind: 'bike',
        selected: isSelected,
        tag: `bike:${item.bike_status}:${bikeCode(item.bike_id)}:${isSelected ? 1 : 0}`,
        label: `Bike ${bikeCode(item.bike_id)}: ${BIKE_STATUS_LABEL[item.bike_status] || item.bike_status}`,
        order: isSelected ? 10 : 0,
        slot,
      }))
    }

    // Draw any pin picture the map does not have yet, before it needs it
    for (const { properties } of features) {
      for (const id of [properties.token, properties.stand, properties.name, properties.tag]) if (id) addArt(map, id, names)
    }

    pinsRef.current = pins
    map.getSource('pins')?.setData({ type: 'FeatureCollection', features })

    // The first time there are pins, frame them all in view
    if (!fittedRef.current && pins.size) {
      fittedRef.current = true
      frame(map, pins, 0)
    }
  }, [stations, bikes, selected, ready])

  // Fly to a point when "focus" changes
  const focusKey = focus ? focus.join(',') : ''
  useEffect(() => {
    if (!focusKey || !mapRef.current) return
    const [lng, lat] = focusKey.split(',').map(Number)
    mapRef.current.flyTo({ center: [lng, lat], zoom: focusZoom, speed: 1.1, curve: 1.3, essential: true })
  }, [focusKey, focusZoom])

  return (
    <div
      className={`campus-map${ready ? ' campus-map--ready' : ''}${onMapClick ? ' campus-map--pick' : ''} ${className}`}
      style={{ height }}
    >
      <div ref={containerRef} className="campus-map__canvas" role="region" aria-label="Campus map" />
      {children}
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

// Draws one texture or pin (mapArt.js) and gives it to the map, once
function addArt(map, id, names) {
  if (map.hasImage(id)) return
  const art = drawMapImage(id, names)
  if (art) map.addImage(id, art.image, { pixelRatio: art.pixelRatio })
}

function point(lngLat, properties) {
  return { type: 'Feature', geometry: { type: 'Point', coordinates: lngLat }, properties }
}

// Frames every pin in view (or the campus when there are none). duration 0 = jump.
function frame(map, pins, duration) {
  const points = [...pins.values()].map((pin) => toLngLat(pin.item)).filter(Boolean)
  if (!points.length) {
    map.easeTo({ ...CAMPUS_VIEW, duration })
    return
  }
  const bounds = points.reduce((box, lngLat) => box.extend(lngLat), new LngLatBounds(points[0], points[0]))
  // Room for the station names (right) and the buttons, smaller on a narrow phone map
  const width = map.getContainer().clientWidth
  const side = Math.round(Math.min(60, width * 0.1))
  const padding = { top: 60, bottom: 60, left: side, right: Math.round(Math.min(210, width * 0.3)) }
  const camera = map.cameraForBounds(bounds, { padding, maxZoom: 17, bearing: 0 })
  // Always back to flat and north-up
  if (camera) map.easeTo({ ...camera, bearing: 0, pitch: 0, duration })
}

const TILTED = 15 // degrees

// Flat map: round tokens lying on the map. Tilted: the same tokens standing on stems,
// with the names lifted to sit beside them.
function setPinMode(map, tilted) {
  const image = tilted ? 'stand' : 'token'
  map.setLayoutProperty('pin-stations', 'icon-image', ['get', image])
  map.setLayoutProperty('pin-stations', 'icon-anchor', tilted ? 'bottom' : 'center')
  // The standing token is a little wider (its shadow is on both sides), so the name moves out too
  map.setLayoutProperty('pin-names', 'icon-offset', tilted ? [30, -standLift(false)] : [25, 0])
  map.setLayoutProperty('pin-name-selected', 'icon-offset', tilted ? [34, -standLift(true)] : [29, 0])
  map.setLayoutProperty('pin-shadows', 'visibility', tilted ? 'visible' : 'none')
}

// The pin layers, from bottom to top. MapLibre places the top layers first, so station
// names give way to tokens and bike tags instead of covering them.
function addPinLayers(map) {
  // buffer 512: a long station name can reach into the next map tile without being cut off
  map.addSource('pins', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, buffer: 512 })
  const stations = ['==', ['get', 'kind'], 'station']
  // A small ink spot on the ground under each standing pin (tilted map only). It lies flat
  // on the map, so it squashes into an oval as the map tilts.
  map.addLayer({
    id: 'pin-shadows',
    type: 'circle',
    source: 'pins',
    filter: stations,
    layout: { visibility: 'none' },
    paint: {
      'circle-radius': 7,
      'circle-color': token('--color-ink', '#1f140c'),
      'circle-opacity': 0.35,
      'circle-blur': 0.4,
      'circle-pitch-alignment': 'map',
      'circle-pitch-scale': 'map',
    },
  })
  map.addLayer({
    id: 'pin-names',
    type: 'symbol',
    source: 'pins',
    minzoom: 13.5,
    filter: ['all', stations, ['!', ['get', 'selected']]],
    layout: {
      'icon-image': ['get', 'name'],
      'icon-anchor': 'left',
      'icon-offset': [25, 0], // clear of the token and its shadow, or it would collide with its own station
      'icon-padding': 2,
      'symbol-sort-key': ['-', 0, ['get', 'order']],
    },
  })
  map.addLayer({
    id: 'pin-stations',
    type: 'symbol',
    source: 'pins',
    filter: stations,
    layout: {
      'icon-image': ['get', 'token'],
      'icon-allow-overlap': true,
      'symbol-sort-key': ['get', 'order'],
      'symbol-z-order': 'source',
    },
  })
  map.addLayer({
    id: 'pin-bikes',
    type: 'symbol',
    source: 'pins',
    filter: ['==', ['get', 'kind'], 'bike'],
    layout: {
      'icon-image': ['get', 'tag'],
      'icon-anchor': 'bottom',
      // slot 0: on the spot itself; 1 to 4: up and left, up and right, above, below left
      'icon-offset': ['match', ['get', 'slot'], 1, ['literal', [-46, -10]], 2, ['literal', [44, -20]], 3, ['literal', [0, -52]], 4, ['literal', [-52, 40]], ['literal', [0, 0]]],
      'icon-allow-overlap': true,
      'symbol-sort-key': ['get', 'order'],
      'symbol-z-order': 'source',
    },
  })
  // The picked station's name always shows, on top
  map.addLayer({
    id: 'pin-name-selected',
    type: 'symbol',
    source: 'pins',
    filter: ['all', stations, ['get', 'selected']],
    layout: {
      'icon-image': ['get', 'name'],
      'icon-anchor': 'left',
      'icon-offset': [29, 0],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
}

// Two buttons in the bottom-right corner. "Tilt" leans the map into 3D (and back);
// "Campus" brings every pin back into view, flat and north-up.
class ViewControl {
  constructor(onCampus, onTilt) {
    this.onCampus = onCampus
    this.onTilt = onTilt
  }
  onAdd(map) {
    this.box = document.createElement('div')
    this.box.className = 'maplibregl-ctrl campus-map__home'
    const tilt = makeButton('Tilt', 'Lean the map into 3D', this.onTilt)
    const campus = makeButton('Campus', 'Show the whole campus', this.onCampus)
    // The tilt button says what it will do next
    this.sync = () => { tilt.textContent = map.getPitch() > TILTED ? 'Flat' : 'Tilt' }
    map.on('pitchend', this.sync)
    this.box.append(tilt, campus)
    return this.box
  }
  onRemove(map) {
    map.off('pitchend', this.sync)
    this.box.remove()
  }
}

function makeButton(text, title, onClick) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'button button--small button--ghost'
  button.textContent = text
  button.title = title
  button.addEventListener('click', onClick)
  return button
}

// The map needs WebGL; very old phones and some locked-down browsers lack it
function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}
