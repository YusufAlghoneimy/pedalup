import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../../api/client.js'
import usePolling from '../../hooks/usePolling.js'
import CampusMap from '../../components/map/CampusMap.jsx'
import MapBar from '../../components/map/MapBar.jsx'
import { BIKE_STATUS_PILL, BIKE_STATUS_LABEL, bikeCode, stationLevel, toLngLat } from '../../components/map/campus.js'
import { WORKSHOP, bikePlace, countWords, reportAbout, shortTime } from './adminHelpers.js'
import CountUp from '../../components/CountUp.jsx'
import './AdminStats.css'
import LoadingRows from '../../components/LoadingRows.jsx'
import { SketchFill } from '../../components/Sketch.jsx'
import Annotate from '../../components/Annotate.jsx'
import Tally from '../../components/deco/Tally.jsx'
import Icon from '../../components/icons/Icon.jsx'

// The admin's Overview (US-022, US-023, US-026, US-027): what needs attention, the live map,
// three "Needs your attention" lists and rides per day. Everything reloads every 30 seconds.

async function loadOverview() {
  const [stats, stations, bikes, reports] = await Promise.all([
    client.get('/admin/stats'),
    client.get('/stations'),
    client.get('/bikes'),
    client.get('/reports', { params: { status: 'open' } }),
  ])
  return { stats: stats.data, stations: stations.data, bikes: bikes.data, reports: reports.data }
}

const FILTERS = {
  all: () => true,
  free: (bike) => bike.bike_status === 'available',
  riding: (bike) => bike.bike_status === 'in_use',
  workshop: (bike) => WORKSHOP.includes(bike.bike_status),
}

export default function AdminStats() {
  const { data, error, loading, updatedAt, refresh } = usePolling(loadOverview, 30000)
  const [filter, setFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [focus, setFocus] = useState(null)
  const mapRef = useRef(null)

  const stations = useMemo(() => data?.stations ?? [], [data])
  const bikes = useMemo(() => data?.bikes ?? [], [data])
  const reports = useMemo(() => data?.reports ?? [], [data])
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.station_id, s])), [stations])
  // Docked bikes are counted on their station's pin; only loose bikes get a pin of their own
  const looseBikes = useMemo(
    () => bikes.filter((bike) => !bike.dock_id && toLngLat(bike) && FILTERS[filter](bike)),
    [bikes, filter],
  )

  const low = stations.filter((s) => stationLevel(s) !== 'ok')
  const repairs = bikes.filter((b) => WORKSHOP.includes(b.bike_status))
  const count = (key) => bikes.filter(FILTERS[key]).length

  // "Show on map": pick the pin, fly to it and bring the map into view.
  // A docked bike has no pin of its own, so its station is shown instead.
  function showOnMap(target) {
    let pick = target
    if (target.type === 'bike') {
      const bike = bikes.find((b) => b.bike_id === target.id)
      if (bike?.station_id) pick = { type: 'station', id: bike.station_id }
      else setFilter('all')
    }
    const item = pick.type === 'station' ? stationsById.get(pick.id) : bikes.find((b) => b.bike_id === pick.id)
    setSelected(pick)
    if (item && toLngLat(item)) setFocus(toLngLat(item))
    mapRef.current?.scrollIntoView({ block: 'nearest' })
  }

  if (!data) {
    return (
      <section className="overview">
        <h1>Overview</h1>
        {error ? <p role="alert" className="error">{error}</p> : <LoadingRows rows={4} tiles label="Loading the overview…" />}
      </section>
    )
  }

  const { stats } = data
  const numbers = [
    { label: 'Free to hire', value: count('free'), icon: 'bike' },
    { label: 'On a ride', value: count('riding'), icon: 'watch' },
    { label: 'In the workshop', value: repairs.length, icon: 'wrench' },
    { label: 'Open reports', value: reports.length, icon: 'bell' },
  ]

  return (
    <section className="overview screen">
      <h1><Headline low={low} reports={reports.length} repairs={repairs.length} /></h1>
      {error && <p role="alert" className="error">{error}</p>}

      <div className="overview__numbers">
        {numbers.map((n) => (
          <div key={n.label} className="card overview-number">
            {/* the icon keeps moving while there is something to it (bikes out, reports open) */}
            <Icon name={n.icon} size={30} className="overview-number__icon" />
            <p className="overview-number__label">{n.label}</p>
            <p className="overview-number__value number"><CountUp value={n.value} sparks /></p>
            <Tally value={n.value} />
          </div>
        ))}
      </div>

      <div className="overview__split split">
        <div className="overview__map split__map" ref={mapRef}>
          <MapBar
            updatedAt={updatedAt}
            filters={[
              { key: 'all', label: 'All bikes', count: bikes.length },
              { key: 'free', label: 'Free to hire', count: count('free') },
              { key: 'riding', label: 'On a ride', count: count('riding') },
              { key: 'workshop', label: 'In the workshop', count: repairs.length },
            ]}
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
            focus={focus}
            height="520px"
            className="overview__campus-map"
          />
        </div>

        <div className="overview__side split__side">
          <Details selected={selected} stationsById={stationsById} bikes={bikes} />

          <h2 className="overview__heading">Needs your attention</h2>
          <div className="attention">
            <AttentionList tone="red" title="Low bikes" items={low} empty="Every station has bikes.">
              {(station) => (
                <li key={station.station_id}>
                  <p className="attention__name">{station.station_name}</p>
                  <p className="attention__fact">
                    {station.free_bikes === 0 ? 'No free bikes' : countWords(station.free_bikes, 'free bike')} of {station.total_docks} docks
                  </p>
                  <ShowButton onClick={() => showOnMap({ type: 'station', id: station.station_id })} />
                </li>
              )}
            </AttentionList>

            <AttentionList tone="mustard" title="Damage reports" items={reports} empty="No open reports.">
              {(report) => (
                <li key={report.complaint_id}>
                  <p className="attention__name"><span className="number">{report.reference_number}</span> {reportAbout(report)}</p>
                  <p className="attention__fact">{report.description}</p>
                  <p className="attention__when muted">{shortTime(report.time_stamp)}</p>
                  <ShowButton
                    onClick={() => showOnMap(report.bike_id ? { type: 'bike', id: report.bike_id } : { type: 'station', id: report.station_id })}
                  />
                </li>
              )}
            </AttentionList>

            <AttentionList tone="ink" title="Repairs" items={repairs} empty="No bikes in the workshop.">
              {(bike) => (
                <li key={bike.bike_id}>
                  <p className="attention__name"><span className="number">{bikeCode(bike.bike_id)}</span> {BIKE_STATUS_LABEL[bike.bike_status]}</p>
                  <p className="attention__fact">{bikePlace(bike, stationsById)}</p>
                  <ShowButton onClick={() => showOnMap({ type: 'bike', id: bike.bike_id })} />
                </li>
              )}
            </AttentionList>
          </div>

          <RidesChart days={stats.rides_per_day ?? []} />
        </div>
      </div>
    </section>
  )
}

// The one line at the top: the most pressing thing, in plain words
function Headline({ low, reports, repairs }) {
  if (low.length === 1) {
    const station = low[0]
    return station.free_bikes === 0
      ? <><span className="headline-band">{station.station_name}</span> has no bikes</>
      : <><span className="headline-band">{station.station_name}</span> is running low on bikes</>
  }
  if (low.length > 1) return <><span className="headline-band">{countWords(low.length, 'station')}</span> are running low on bikes</>
  if (reports > 0) return <><span className="headline-band">{countWords(reports, 'damage report')}</span> {reports === 1 ? 'is' : 'are'} open</>
  if (repairs > 0) return <><span className="headline-band">{countWords(repairs, 'bike')}</span> {repairs === 1 ? 'is' : 'are'} in the workshop</>
  return <>Every station has <span className="headline-band">bikes</span></>
}

function ShowButton({ onClick }) {
  return (
    <button type="button" className="button button--ghost button--small attention__show" onClick={onClick} data-sound="none">
      Show on map
    </button>
  )
}

// A hand-drawn circle around a list's count when something needs doing, in a colour
// that shows on the list's header
const CIRCLE = { red: '--color-accent-ink', mustard: '--color-accent', ink: '--color-highlight' }

function AttentionList({ tone, title, items, empty, children }) {
  return (
    <div className={`attention__list attention__list--${tone}`}>
      <h3 className="attention__title">
        {title}{' '}
        {items.length > 0
          ? <Annotate type="circle" color={CIRCLE[tone]} padding={[2, 7]} strokeWidth={2.2} delay={700}><span className="number">{items.length}</span></Annotate>
          : <span className="number">{items.length}</span>}
      </h3>
      {items.length === 0 ? <p className="attention__empty muted">{empty}</p> : <ul>{items.map(children)}</ul>}
    </div>
  )
}

// The panel beside the map before a pin is picked: the whole campus at a glance
function CampusSummary({ stationsById, bikes }) {
  const stations = [...stationsById.values()]
  const free = stations.reduce((sum, s) => sum + (Number(s.free_bikes) || 0), 0)
  const docks = stations.reduce((sum, s) => sum + (Number(s.docks_available) || 0), 0)
  const allDocks = stations.reduce((sum, s) => sum + (Number(s.total_docks) || 0), 0)
  const status = (key) => bikes.filter((b) => b.bike_status === key).length
  const rows = [
    ['Stations', stations.length],
    ['Free docks', `${docks} of ${allDocks}`],
    ['On a ride', status('in_use')],
    ['In the workshop', status('maintenance')],
    ['Out of service', status('out_of_service')],
  ]
  // The fullest station, so the panel says something useful at once
  const fullest = stations.reduce((best, s) => (!best || Number(s.free_bikes) > Number(best.free_bikes) ? s : best), null)
  return (
    <aside className="card card--flat overview-details">
      <p className="overview-details__kind">Campus right now</p>
      <p className="overview-details__big">
        <span className="number"><CountUp value={free} /></span> of {bikes.length} bikes free to hire
      </p>
      <dl className="overview-summary">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="number">{value}</dd>
          </div>
        ))}
      </dl>
      {fullest && Number(fullest.free_bikes) > 0 && (
        <p className="overview-summary__note">
          Most bikes: <strong>{fullest.station_name}</strong> ({fullest.free_bikes})
        </p>
      )}
      <p className="map-hint overview-summary__hint">
        <Icon name="pin" size={38} />
        <span>pick a pin on the map to see one station or bike up close</span>
      </p>
    </aside>
  )
}

// The panel beside the map: what the picked pin is
function Details({ selected, stationsById, bikes }) {
  if (!selected) return <CampusSummary stationsById={stationsById} bikes={bikes} />

  if (selected.type === 'station') {
    const station = stationsById.get(selected.id)
    if (!station) return null
    const here = bikes.filter((b) => b.station_id === station.station_id)
    return (
      <aside className="card card--flat overview-details">
        <p className="overview-details__kind">Station</p>
        <h3 className="overview-details__name">{station.station_name}</h3>
        <p className="overview-details__big"><span className="number">{station.free_bikes}</span> free {station.free_bikes === 1 ? 'bike' : 'bikes'}</p>
        <p>{station.docks_available} free {station.docks_available === 1 ? 'dock' : 'docks'} of {station.total_docks}</p>
        {here.length > 0 ? (
          <ul className="overview-details__bikes">
            {here.map((bike) => (
              <li key={bike.bike_id}>
                <span className="number">{bikeCode(bike.bike_id)}</span> {BIKE_STATUS_LABEL[bike.bike_status]}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No bikes in its docks.</p>
        )}
      </aside>
    )
  }

  const bike = bikes.find((b) => b.bike_id === selected.id)
  if (!bike) return null
  return (
    <aside className="card card--flat overview-details">
      <p className="overview-details__kind">Bike</p>
      <h3 className="overview-details__name number">{bikeCode(bike.bike_id)}</h3>
      <p><span className={BIKE_STATUS_PILL[bike.bike_status] || 'pill'}>{BIKE_STATUS_LABEL[bike.bike_status]}</span></p>
      <p>{bike.station_id ? `At ${bikePlace(bike, stationsById)}` : `Last GPS ${shortTime(bike.last_location_at) || 'not known'}`}</p>
      <Link className="button button--ghost button--small" to={`/admin/bikes?bike=${bike.bike_id}`}>Manage this bike</Link>
    </aside>
  )
}

// Seven ink bars, today last, with the number on top. No chart library.
function RidesChart({ days }) {
  if (days.length === 0) return null
  const most = Math.max(1, ...days.map((d) => d.rides))
  const total = days.reduce((sum, d) => sum + d.rides, 0)
  return (
    <div className="card rides-chart">
      <h2 className="rides-chart__title">Rides, last 7 days <span className="number">{total}</span></h2>
      <ol className="rides-chart__bars">
        {days.map((d, i) => {
          const date = new Date(`${d.day}T12:00:00`)
          const label = i === days.length - 1 ? 'Today' : date.toLocaleDateString([], { weekday: 'short' })
          return (
            <li key={d.day} className="rides-chart__day" aria-label={`${label}: ${d.rides} ${d.rides === 1 ? 'ride' : 'rides'}`}>
              <span className="rides-chart__track">
                <span className="rides-chart__count number">{d.rides}</span>
                <span className="rides-chart__bar" style={{ height: `${(d.rides / most) * 100}%` }}>
                  {d.rides > 0 && <SketchFill fill={i === days.length - 1 ? '--color-accent' : '--color-ink'} seed={i + 3} />}
                </span>
              </span>
              <span className="rides-chart__label">{label}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
