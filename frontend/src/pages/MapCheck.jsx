import { useMemo, useState } from 'react'
import client from '../api/client.js'
import usePolling from '../hooks/usePolling.js'
import CampusMap from '../components/map/CampusMap.jsx'
import MapBar from '../components/map/MapBar.jsx'
import { bikeCode, toLngLat } from '../components/map/campus.js'

/*
  TEMPORARY page at /map-check (any logged-in user, not in the sidebar).
  1. Lets the team check that every seeded station and bike sits on the right spot of campus.
  2. Shows how to use CampusMap, MapBar and usePolling together.
  Delete this file and its route in App.jsx before the final submission, with ai-notes/.
*/
async function loadMapData() {
  const [stations, bikes] = await Promise.all([client.get('/stations'), client.get('/bikes')])
  return { stations: stations.data, bikes: bikes.data }
}

const FILTERS = {
  all: () => true,
  riding: (bike) => bike.bike_status === 'in_use',
  workshop: (bike) => bike.bike_status === 'maintenance' || bike.bike_status === 'out_of_service',
}

export default function MapCheck() {
  const { data, error, loading, updatedAt, refresh } = usePolling(loadMapData, 30000)
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)

  const stations = useMemo(() => data?.stations ?? [], [data])
  const allBikes = useMemo(() => data?.bikes ?? [], [data])
  // Docked bikes are counted on their station's pin, so only loose bikes get their own pin
  const looseBikes = useMemo(
    () => allBikes.filter((bike) => !bike.dock_id && toLngLat(bike) && FILTERS[filter](bike)),
    [allBikes, filter],
  )

  const filters = [
    { key: 'all', label: 'All bikes', count: allBikes.length },
    { key: 'riding', label: 'On a ride', count: allBikes.filter(FILTERS.riding).length },
    { key: 'workshop', label: 'In the workshop', count: allBikes.filter(FILTERS.workshop).length },
  ]

  const picked = selected?.type === 'station'
    ? stations.find((s) => s.station_id === selected.id)
    : allBikes.find((b) => b.bike_id === selected?.id)

  return (
    <section>
      <p className="eyebrow">Temporary · Task 1</p>
      <h1>Map check</h1>
      {error && <p role="alert" className="error">{error}</p>}

      <MapBar
        updatedAt={updatedAt}
        filters={filters}
        activeFilter={filter}
        onFilter={setFilter}
        onRefresh={refresh}
        busy={loading}
      />
      <CampusMap
        stations={stations}
        bikes={looseBikes}
        selected={selected}
        onSelect={({ type, id }) => setSelected({ type, id })}
        height="560px"
      />

      {picked && (
        <div className="card card--flat map-check__details">
          <h2>{selected.type === 'station' ? picked.station_name : bikeCode(picked.bike_id)}</h2>
          <p className="muted">
            {picked.latitude}, {picked.longitude}
            {selected.type === 'station' && ` · ${picked.free_bikes} free bikes · ${picked.docks_available} free docks`}
          </p>
        </div>
      )}
    </section>
  )
}
