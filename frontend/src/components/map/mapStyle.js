// The campus map's look. Street data comes from OpenFreeMap (free, no API key),
// and every colour is read from tokens.css, so the map matches the rest of the app.
// There are no text labels on purpose: our own pins name the places that matter.

const TILES_URL = 'https://tiles.openfreemap.org/planet'

// Reads a colour variable from tokens.css, e.g. token('--color-ink')
function token(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

export function buildMapStyle() {
  const ground = token('--color-map-ground', '#f2e5c9')
  const green = token('--color-map-green', '#e4dcb4')
  const water = token('--color-map-water', '#cbd3c4')
  const road = token('--color-map-road', '#fffdf6')
  const casing = token('--color-line-strong', '#d8c49c')
  const building = token('--color-map-building', '#e6d6b3')

  return {
    version: 8,
    sources: {
      openmaptiles: { type: 'vector', url: TILES_URL },
    },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': ground } },
      {
        id: 'green',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]],
        paint: { 'fill-color': green, 'fill-opacity': 0.8 },
      },
      {
        id: 'parks',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': green, 'fill-opacity': 0.8 },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': water },
      },
      {
        id: 'road-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['!=', ['get', 'class'], 'rail'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': casing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1.5, 17, 14],
        },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['!=', ['get', 'class'], 'rail'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': road,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.8, 17, 10],
        },
      },
      {
        id: 'buildings-3d',
        type: 'fill-extrusion',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14,
        paint: {
          'fill-extrusion-color': building,
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 8],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92,
        },
      },
    ],
  }
}
