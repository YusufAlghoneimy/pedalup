import { useCallback, useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import usePolling from '../hooks/usePolling.js'
import { BIKE_STATUS_LABEL, bikeCode } from '../components/map/campus.js'
import './Bikes.css'
import LoadingRows from '../components/LoadingRows.jsx'
import Select from '../components/Select.jsx'
import { AnimatePresence, motion } from 'motion/react'
import { ROW_MOTION } from '../motion/rows.js'
import Icon from '../components/icons/Icon.jsx'
import EmptyScene from '../components/doodle/EmptyScene.jsx'
import BikeNote from '../components/deco/BikeNote.jsx'

// US-005 (see bikes). Every bike with its status and station, filtered by station and
// by status. "Unlock" next to a free bike opens the Unlock page for that bike.
// The filters live in the address (?station=3&status=available), so the
// "See bikes here" link on the Stations page opens this page already filtered.
const STATUSES = ['available', 'in_use', 'maintenance', 'out_of_service']

// How the headline says each status: "2 bikes in the workshop"
const STATUS_PHRASE = {
  available: 'free to hire',
  in_use: 'out on a ride',
  maintenance: 'in the workshop',
  out_of_service: 'out of service',
}

// The counts beside the status filter: a moving icon and a handwritten word for each
const TALLY = {
  available: { icon: 'bike', word: 'ready to ride' },
  in_use: { icon: 'riding', word: 'out riding' },
  maintenance: { icon: 'wrench', word: 'being fixed' },
  out_of_service: { icon: 'moon', word: 'resting' },
}

const PILL = { available: 'pill--mustard', in_use: 'pill--ink', maintenance: 'pill--pink', out_of_service: 'pill--red' }

const loadStations = () => client.get('/stations').then((res) => res.data)

export default function Bikes() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const stationId = params.get('station') ?? ''
  const status = STATUSES.includes(params.get('status')) ? params.get('status') : ''

  const loadBikes = useCallback(() => {
    const query = {}
    if (stationId) query.station_id = stationId
    if (status) query.status = status
    // The answer remembers which filters it was loaded for, so the headline and the list
    // switch together once the new bikes arrive (no flash of "No bikes…" in between)
    return client.get('/bikes', { params: query }).then((res) => ({ bikes: res.data, stationId, status }))
  }, [stationId, status])

  const bikesFeed = usePolling(loadBikes, 30000)
  // Every bike (at the chosen station), for the counts beside the status filter
  const loadAll = useCallback(() => client.get('/bikes', { params: stationId ? { station_id: stationId } : {} }).then((res) => res.data), [stationId])
  const allFeed = usePolling(loadAll, 30000)
  const stationsFeed = usePolling(loadStations, 0) // names for the rows and the station filter

  // Load again straight away when a filter changes (the first load is usePolling's own)
  const { refresh } = bikesFeed
  const firstLoad = useRef(true)
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false
      return
    }
    refresh()
  }, [loadBikes, refresh])
  const { refresh: refreshAll } = allFeed
  useEffect(() => { refreshAll() }, [loadAll, refreshAll])

  const stations = useMemo(() => stationsFeed.data ?? [], [stationsFeed.data])
  const stationName = useMemo(
    () => new Map(stations.map((s) => [String(s.station_id), s.station_name])),
    [stations],
  )
  const bikes = useMemo(() => bikesFeed.data?.bikes ?? [], [bikesFeed.data])
  const loadedFor = bikesFeed.data ?? { stationId, status }

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const ready = bikesFeed.data !== null
  const canUnlock = user.role !== 'admin'

  return (
    <section className="bikes">
      <Headline
        bikes={bikes}
        status={loadedFor.status}
        station={loadedFor.stationId ? stationName.get(loadedFor.stationId) : ''}
        ready={ready}
      />

      <div className="bikes__filters card card--flat">
        <div className="field bikes__station">
          <span>Station</span>
          <Select
            label="Station"
            value={stationId}
            onChange={(value) => setFilter('station', value)}
            options={[
              { value: '', label: 'All stations' },
              ...stations.map((s) => ({ value: String(s.station_id), label: s.station_name })),
            ]}
          />
        </div>

        <div className="bikes__status" role="group" aria-label="Status">
          <span className="bikes__status-label">Status</span>
          <div className="bikes__status-pills">
            {['', ...STATUSES].map((key) => (
              <button
                key={key || 'all'}
                type="button"
                className={`pill bikes__pill${key === status ? ' bikes__pill--active' : ''}`}
                aria-pressed={key === status}
                onClick={() => setFilter('status', key)}
                data-sound="none"
              >
                {key ? BIKE_STATUS_LABEL[key] : 'All'}
              </button>
            ))}
          </div>
        </div>

        {/* How many bikes in each state, as moving icons; press one to show only those */}
        <ul className="bikes__tally" aria-label="Bikes by status">
          {STATUSES.map((key) => {
            const count = (allFeed.data ?? []).filter((b) => b.bike_status === key).length
            return (
              <li key={key}>
                <button
                  type="button"
                  className={`bikes__tally-item${key === status ? ' bikes__tally-item--on' : ''}`}
                  onClick={() => setFilter('status', key === status ? '' : key)}
                  data-sound="none"
                >
                  <Icon name={TALLY[key].icon} size={40} />
                  <span className="bikes__tally-count number">{allFeed.data ? count : '–'}</span>
                  <span className="bikes__tally-word">{TALLY[key].word}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {bikesFeed.error && <p role="alert" className="error">{bikesFeed.error}</p>}
      {!ready && !bikesFeed.error && <LoadingRows rows={5} label="Loading bikes…" />}
      {ready && bikes.length === 0 && (
        <div className="bikes__empty">
          <EmptyScene scene="gone" />
          <p className="muted">No bikes match these filters.</p>
        </div>
      )}

      {bikes.length > 0 && (
        <ul className="bike-list" aria-busy={bikesFeed.loading}>
          {/* Rows glide into their new places when a filter changes (Motion, MIT) */}
          <AnimatePresence mode="popLayout" initial={false}>
            {bikes.map((bike) => (
              <motion.li key={bike.bike_id} className={`bike-row bike-row--${bike.bike_status}`} {...ROW_MOTION}>
                <span className="bike-row__code number">{bikeCode(bike.bike_id)}</span>
                <span className={`pill ${PILL[bike.bike_status] ?? ''} bike-row__status`}>
                  {bike.bike_status === 'maintenance' && <Icon name="wrench" size={16} />}
                  {BIKE_STATUS_LABEL[bike.bike_status] ?? bike.bike_status}
                </span>
                <span className="bike-row__where">
                  <span>
                    {bike.station_id != null
                      ? stationName.get(String(bike.station_id)) ?? `Station ${bike.station_id}`
                      : 'Not at a station'}
                  </span>
                  <BikeNote status={bike.bike_status} id={bike.bike_id} />
                </span>
                {canUnlock && bike.bike_status === 'available' && (
                  <Link to={`/unlock/${bike.bike_id}`} className="button button--small button--go bike-row__unlock">
                    <Icon name="rush" size={30} className="go-rush" /><Icon name="lock" size={18} light /> Unlock
                  </Link>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  )
}

// "3 bikes free to hire at Campus", or "No bikes in the workshop"
function Headline({ bikes, status, station, ready }) {
  if (!ready) return <h1>Bikes</h1>
  const shown = status || 'available'
  const count = bikes.filter((bike) => bike.bike_status === shown).length
  const where = station ? ` at ${station}` : ''
  if (count === 0) return <h1>No bikes {STATUS_PHRASE[shown]}{where}</h1>
  return (
    <h1>
      <span className="headline-band">{count} {count === 1 ? 'bike' : 'bikes'}</span> {STATUS_PHRASE[shown]}{where}
    </h1>
  )
}
