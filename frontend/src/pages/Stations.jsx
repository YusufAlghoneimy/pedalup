import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client.js'
import usePolling from '../hooks/usePolling.js'
import CampusMap from '../components/map/CampusMap.jsx'
import MapBar from '../components/map/MapBar.jsx'
import { stationLevel, toLngLat } from '../components/map/campus.js'
import './Stations.css'
import LoadingRows from '../components/LoadingRows.jsx'
import { AnimatePresence, motion } from 'motion/react'
import { ROW_MOTION } from '../motion/rows.js'
import Annotate from '../components/Annotate.jsx'

// US-004 (find stations) and US-012 (free bikes and free docks at each station).
// The campus map with every station, and a list beside it that stays in step with the pins.
const loadStations = () => client.get('/stations').then((res) => res.data)

export default function Stations() {
  const { data, error, loading, updatedAt, refresh } = usePolling(loadStations, 30000)
  const stations = useMemo(() => data ?? [], [data])
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [focusId, setFocusId] = useState(null) // the station the map flies to
  const rowRefs = useRef(new Map())

  const shown = useMemo(() => {
    const words = search.trim().toLowerCase()
    return words ? stations.filter((s) => s.station_name.toLowerCase().includes(words)) : stations
  }, [stations, search])

  const selected = useMemo(() => (selectedId ? { type: 'station', id: selectedId } : null), [selectedId])
  // As text, so the map only flies when the station changes, not on every refresh
  const focusKey = toLngLat(stations.find((s) => s.station_id === focusId))?.join(',') ?? ''
  const focus = useMemo(() => (focusKey ? focusKey.split(',').map(Number) : null), [focusKey])

  // Keep the selected row in view (a pin click can select a row further down)
  useEffect(() => {
    if (selectedId) rowRefs.current.get(selectedId)?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  function pick(id) {
    setSelectedId(id)
    setFocusId(id)
  }

  // The station with the most free bikes (the headline's) gets a hand-drawn circle
  const mostId = stations.length
    ? stations.reduce((best, s) => (Number(s.free_bikes) > Number(best.free_bikes) ? s : best)).station_id
    : null
  const hasMost = stations.some((s) => Number(s.free_bikes) > 0)

  return (
    <section className="stations screen">
      <Headline stations={stations} />

      <div className="stations__layout split">
        <div className="stations__map split__map">
          <MapBar title="Stations" updatedAt={updatedAt} onRefresh={refresh} busy={loading} />
          <CampusMap
            stations={stations}
            selected={selected}
            onSelect={({ type, id }) => type === 'station' && pick(id)}
            focus={focus}
            height="560px"
            className="stations__campus-map"
          />
        </div>

        <div className="stations__panel split__side">
          <label className="field stations__search">
            Search stations
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Station name"
              autoComplete="off"
            />
          </label>

          {error && <p role="alert" className="error">{error}</p>}
          {loading && !data && !error && <LoadingRows rows={4} label="Loading stations…" />}
          {data && stations.length === 0 && <p className="muted">No stations yet.</p>}
          {stations.length > 0 && shown.length === 0 && (
            <p className="muted">No station matches “{search.trim()}”.</p>
          )}

          {shown.length > 0 && (
            <ul className="station-list">
              <AnimatePresence mode="popLayout" initial={false}>
                {shown.map((station) => (
                  <motion.li
                    {...ROW_MOTION}
                    key={station.station_id}
                    ref={(el) => {
                      if (el) rowRefs.current.set(station.station_id, el)
                      else rowRefs.current.delete(station.station_id)
                    }}
                  >
                    <StationRow
                      station={station}
                      selected={station.station_id === selectedId}
                      most={hasMost && station.station_id === mostId}
                      onPick={() => pick(station.station_id)}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

// One plain sentence: where most of the bikes are, or that there are none
function Headline({ stations }) {
  if (stations.length === 0) return <h1>Stations</h1>
  const most = stations.reduce((best, s) => (Number(s.free_bikes) > Number(best.free_bikes) ? s : best))
  if (!(Number(most.free_bikes) > 0)) return <h1>No free bikes at any station</h1>
  return (
    <h1>
      <span className="headline-band">{most.station_name}</span> has the most free bikes
    </h1>
  )
}

const LEVEL_WORD = { empty: 'No bikes', low: 'Low' }

function StationRow({ station, selected, most, onPick }) {
  const level = stationLevel(station)
  const free = Number(station.free_bikes) || 0
  const docks = Number(station.docks_available) || 0
  const total = Number(station.total_docks) || 0
  const share = total ? Math.min(100, Math.round((free / total) * 100)) : 0

  return (
    <div className={`station-row station-row--${level}${selected ? ' station-row--selected' : ''}`}>
      <button type="button" className="station-row__pick" onClick={onPick} aria-pressed={selected} data-sound="none">
        <span className="station-row__top">
          <span className="station-row__name">{station.station_name}</span>
          {LEVEL_WORD[level] && <span className={`pill${level === 'low' ? ' pill--red pill--shake' : ''} station-row__level`}>{LEVEL_WORD[level]}</span>}
        </span>
        <span className="station-row__count">
          {most
            ? <Annotate type="circle" padding={[2, 8]} delay={650}><span className="number">{free}</span></Annotate>
            : <span className="number">{free}</span>}
          <span className="station-row__unit">{free === 1 ? 'free bike' : 'free bikes'}</span>
        </span>
        <span className="station-row__bar" role="img" aria-label={`${free} of ${total} docks hold a free bike`}>
          <span className="station-row__fill" style={{ width: `${share}%` }} />
        </span>
      </button>
      <div className="station-row__foot">
        <span className="station-row__docks">
          {docks} {docks === 1 ? 'free dock' : 'free docks'} of {total}
        </span>
        <Link to={`/bikes?station=${station.station_id}`} className="button button--ghost button--small">
          See bikes here
        </Link>
      </div>
    </div>
  )
}
