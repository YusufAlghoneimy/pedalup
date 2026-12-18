// The campus map's look: a printed poster of the GIU campus, flat paper and ink. Street data comes from
// OpenFreeMap (free, no API key). Every colour is read from tokens.css, so the map
// matches the rest of the app.
// There are no text labels on purpose: our own pins name the places that matter.
// Buildings come twice: flat blocks for the top-down view and 3D blocks for the tilted
// view. CampusMap.jsx shows one set or the other (setBuildingMode below).

import { token } from './mapArt.js'

const TILES_URL = 'https://tiles.openfreemap.org/planet'

const MAJOR = ['motorway', 'trunk', 'primary', 'secondary']
const STREETS = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']
const LANES = ['minor', 'service'] // the small streets: one thin ink line, no white middle
const PATHS = ['path', 'track']

// A line width that grows with the zoom, from w13 at zoom 13 to w18 at zoom 18
const grow = (w13, w18) => ['interpolate', ['exponential', 1.6], ['zoom'], 13, w13, 18, w18]

export function buildMapStyle() {
  const ground = token('--color-map-ground', '#f2e5c9')
  const ink = token('--color-ink', '#1f140c')
  const road = token('--color-map-road', '#fffdf6')
  const major = token('--color-highlight', '#e9ac1c')
  const water = token('--color-map-water', '#cbd3c4')
  const green = token('--color-map-green', '#e4dcb4')
  const campus = token('--color-highlight-soft', '#f5d98b')
  const building = token('--color-map-building', '#e6d6b3')
  const buildingTop = token('--color-surface-2', '#fffdf6')

  const streets = ['in', ['get', 'class'], ['literal', STREETS]]
  const majorStreets = ['in', ['get', 'class'], ['literal', MAJOR]]
  // Roads still being built (a lot of them around the campus) are drawn faint
  const planned = ['in', ['get', 'class'], ['literal', [...STREETS, ...LANES].map((c) => `${c}_construction`)]]

  return {
    version: 8,
    sources: {
      openmaptiles: { type: 'vector', url: TILES_URL },
    },
    layers: [
      // Paper
      { id: 'paper', type: 'background', paint: { 'background-color': ground } },

      // The GIU campus (and other university ground): soft mustard with an ink edge
      {
        id: 'campus',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['university', 'college', 'school']]],
        paint: { 'fill-color': campus, 'fill-opacity': 0.45 },
      },
      {
        id: 'campus-edge',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['university', 'college', 'school']]],
        paint: { 'line-color': ink, 'line-width': 2, 'line-opacity': 0.55 },
      },

      // Grass and parks
      {
        id: 'grass',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]],
        paint: { 'fill-color': green, 'fill-opacity': 0.7 },
      },
      { id: 'parks', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', paint: { 'fill-color': green, 'fill-opacity': 0.7 } },

      // Sports pitches with an ink edge
      {
        id: 'pitches',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['==', ['get', 'class'], 'pitch'],
        paint: { 'fill-color': green, 'fill-opacity': 0.8 },
      },
      {
        id: 'pitch-edge',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['==', ['get', 'class'], 'pitch'],
        paint: { 'line-color': ink, 'line-width': 1.2, 'line-opacity': 0.6 },
      },

      // Water with an ink edge
      { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': water } },
      {
        id: 'water-edge',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'line-color': ink, 'line-width': 1.2, 'line-opacity': 0.7 },
      },

      // Roads still being built: one faint line
      {
        id: 'roads-planned',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: planned,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ink, 'line-width': grow(0.6, 2), 'line-opacity': 0.25 },
      },

      // Footpaths: a thin solid ink line
      {
        id: 'paths',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', PATHS]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ink, 'line-width': grow(0.6, 1.8), 'line-opacity': 0.5 },
      },

      // Small streets and car parks: one sharp ink line
      {
        id: 'lanes',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', LANES]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ink, 'line-width': grow(0.5, 2.6), 'line-opacity': 0.55 },
      },

      // Streets: an ink outline, then paper inside; the main roads are mustard
      {
        id: 'roads-outline',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: streets,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ink, 'line-width': grow(1.6, 15) },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['all', streets, ['!', majorStreets]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': road, 'line-width': grow(0.6, 11.5) },
      },
      {
        id: 'roads-main',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: majorStreets,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': major, 'line-width': grow(0.6, 11.5) },
      },

      // Buildings, top-down: a flat block with a crisp ink edge, exactly on its outline
      {
        id: 'buildings',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14,
        paint: { 'fill-color': buildingTop },
      },
      {
        id: 'building-edge',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14,
        layout: { 'line-join': 'miter' },
        paint: { 'line-color': ink, 'line-width': grow(0.8, 1.6) },
      },

      // Buildings, tilted: real 3D blocks at their real height (the Iconic Tower is the tall one)
      {
        id: 'buildings-3d',
        type: 'fill-extrusion',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 14,
        layout: { visibility: 'none' },
        paint: {
          'fill-extrusion-color': building,
          'fill-extrusion-height': ['max', ['coalesce', ['get', 'render_height'], 6], 4],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92,
          'fill-extrusion-vertical-gradient': true,
        },
      },
    ],
  }
}

// Top-down: flat blocks. Tilted: 3D blocks.
export function setBuildingMode(map, tilted) {
  const flat = tilted ? 'none' : 'visible'
  for (const id of ['buildings', 'building-edge']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', flat)
  if (map.getLayer('buildings-3d')) map.setLayoutProperty('buildings-3d', 'visibility', tilted ? 'visible' : 'none')
}
