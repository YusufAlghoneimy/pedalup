// Facts about the GIU campus map that every page shares.
// MapLibre works in [longitude, latitude] order, the opposite of the database.

export const GIU_CENTER = [31.699032, 30.003229] // [lng, lat], middle of the campus

// The first camera view: tilted so the 3D buildings show
export const CAMPUS_VIEW = { center: GIU_CENTER, zoom: 16.2, pitch: 50, bearing: -18 }

// People can't scroll the map far away from campus
export const CAMPUS_BOUNDS = [
  [31.6860, 29.9940], // south-west corner [lng, lat]
  [31.7120, 30.0120], // north-east corner [lng, lat]
]

// The API sends coordinates as text ("30.003000"), so turn them into numbers.
// Returns null when the row has no position (a bike that never sent GPS).
export function toLngLat(row) {
  const lat = Number(row?.latitude)
  const lng = Number(row?.longitude)
  if (row?.latitude == null || row?.longitude == null || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return [lng, lat]
}

// A station is "low" when it has this many free bikes or fewer (but more than 0)
export const LOW_BIKES = 1

// 'empty' (no free bikes), 'low' or 'ok'. Uses free_bikes from GET /api/stations.
export function stationLevel(station) {
  const free = Number(station.free_bikes) || 0
  if (free === 0) return 'empty'
  if (free <= LOW_BIKES) return 'low'
  return 'ok'
}

// Bike 6 -> "B006", the name printed on the bike
export function bikeCode(bikeId) {
  return `B${String(bikeId).padStart(3, '0')}`
}

// Plain words for each bike_status the API can send
export const BIKE_STATUS_LABEL = {
  available: 'Free to hire',
  in_use: 'Riding',
  maintenance: 'In the workshop',
  out_of_service: 'Out of service',
}
