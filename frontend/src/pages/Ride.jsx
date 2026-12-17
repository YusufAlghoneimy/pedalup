import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import client, { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import usePolling from '../hooks/usePolling.js'
import CampusMap from '../components/map/CampusMap.jsx'
import MapBar from '../components/map/MapBar.jsx'
import { bikeCode, toLngLat } from '../components/map/campus.js'
import Ticket from '../components/ticket/Ticket.jsx'
import Stamp from '../components/ticket/Stamp.jsx'
import { ticketDate } from '../components/ticket/ticketDate.js'
import './Ride.css'

// US-008 (track my ride) and US-011 (end the ride and see the summary).
// Riders see their ride that is still going: a running meter, the bike moving on the
// map and the stations to return it to. Ending the ride shows what it came to.
export default function Ride() {
  const { user } = useAuth()
  if (user.role === 'admin') return <AdminNote />
  return <RiderRide />
}

function AdminNote() {
  return (
    <section className="card ride-note">
      <h1>No rides on admin accounts</h1>
      <p className="muted">Rides are taken with a rider account.</p>
    </section>
  )
}

function RiderRide() {
  const [ride, setRide] = useState(undefined) // undefined = loading, null = no ride
  const [error, setError] = useState('')
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    let active = true
    client.get('/rentals/active')
      .then(({ data }) => active && setRide(data))
      .catch((err) => active && setError(errorMessage(err)))
    return () => { active = false }
  }, [])

  async function tryAgain() {
    setError('')
    setRide(undefined)
    try {
      const { data } = await client.get('/rentals/active')
      setRide(data)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (summary) return <RideSummary summary={summary} />

  if (error) {
    return (
      <section className="ride">
        <h1>Your ride</h1>
        <p role="alert" className="error">{error}</p>
        <div>
          <button type="button" className="button" onClick={tryAgain}>Try again</button>
        </div>
      </section>
    )
  }

  if (ride === undefined) {
    return (
      <section className="ride" aria-busy="true">
        <h1>Your ride</h1>
        <p className="muted">Loading your ride…</p>
      </section>
    )
  }

  if (ride === null) {
    return (
      <section className="ride">
        <h1>You’re not on a ride</h1>
        <div>
          <Link to="/stations" className="button">Find a bike</Link>
        </div>
      </section>
    )
  }

  return <ActiveRide ride={ride} onEnded={setSummary} />
}

// ---------- The ride that is still going ----------

const loadStations = () => client.get('/stations').then((res) => res.data)
const hasFreeDock = (station) => Number(station.docks_available) > 0

function ActiveRide({ ride, onEnded }) {
  const loadLocation = useCallback(
    () => client.get(`/bikes/${ride.bike_id}/location`).then((res) => res.data),
    [ride.bike_id],
  )
  const bike = usePolling(loadLocation, 5000) // the bike's GPS, every 5 seconds
  const stationsFeed = usePolling(loadStations, 30000)

  const location = bike.data
  const bikes = useMemo(() => (toLngLat(location) ? [location] : []), [location])
  const stations = useMemo(() => stationsFeed.data ?? [], [stationsFeed.data])

  // "31.70,30.00": where the bike is now, as text so it only changes when the bike moves
  const hereKey = toLngLat(location)?.join(',') ?? ''
  const here = useMemo(() => (hereKey ? hereKey.split(',').map(Number) : null), [hereKey])

  // Nearest station first, measured from where the bike is now
  const byDistance = useMemo(() => {
    const rows = stations.map((station) => ({
      station,
      metres: here && toLngLat(station) ? metresBetween(here, toLngLat(station)) : null,
    }))
    if (here) rows.sort((a, b) => (a.metres ?? Infinity) - (b.metres ?? Infinity))
    return rows
  }, [stations, here])

  // Add up the distance ridden from the bike's GPS points while this page is open
  const trackKey = `pedalup_ride_track_${ride.session_id}`
  useEffect(() => {
    if (here) addToTrack(trackKey, here)
  }, [here, trackKey])

  const [picked, setPicked] = useState(null)
  const [ending, setEnding] = useState(false)
  const [endError, setEndError] = useState('')
  const [alreadyEnded, setAlreadyEnded] = useState(false)

  // The rider's own pick, or else the nearest station with a free dock
  const pickedStation = stations.find((s) => s.station_id === picked && hasFreeDock(s))
  const returnStation = pickedStation ?? byDistance.find(({ station }) => hasFreeDock(station))?.station ?? null
  const returnId = returnStation?.station_id ?? null
  const selected = useMemo(() => (returnId ? { type: 'station', id: returnId } : null), [returnId])

  // Pressing a station's pin on the map picks it as the return station too
  const onSelect = useCallback(({ type, item }) => {
    if (type === 'station' && hasFreeDock(item)) {
      setPicked(item.station_id)
      setEndError('')
    }
  }, [])

  async function handleEnd(event) {
    event.preventDefault()
    if (!returnStation) return
    setEnding(true)
    setEndError('')
    try {
      const body = { end_station_id: returnStation.station_id }
      // Send the GPS distance when it is longer than the straight line between the two
      // stations (the API's own estimate). It is shorter when the page was opened late.
      const ridden = readTrack(trackKey).metres / 1000
      const startStation = stations.find((s) => s.station_id === ride.start_station_id)
      const direct = startStation ? metresBetween(toLngLat(startStation), toLngLat(returnStation)) / 1000 : 0
      if (ridden > direct) body.distance_km = Number(ridden.toFixed(3))

      const { data } = await client.post(`/rentals/${ride.session_id}/end`, body)
      sessionStorage.removeItem(trackKey)
      onEnded({ ...data.rental, start_station: ride.start_station, end_station: returnStation.station_name })
    } catch (err) {
      const message = errorMessage(err)
      setEndError(message)
      if (err.response?.status === 409) {
        if (message === 'This ride has already ended') setAlreadyEnded(true)
        else stationsFeed.refresh() // the station filled up: show the new dock counts
      }
      setEnding(false)
    }
  }

  const noFreeDock = stations.length > 0 && !stations.some(hasFreeDock)

  return (
    <div className="ride">
      <h1>Riding <span className="headline-band">{bikeCode(ride.bike_id)}</span></h1>

      <div className="ride__layout">
        <div className="ride__map">
          {bike.error && <p role="alert" className="error">{bike.error}</p>}
          <MapBar title="Your ride" updatedAt={bike.updatedAt} onRefresh={bike.refresh} busy={bike.loading} />
          <CampusMap
            stations={stations}
            bikes={bikes}
            selected={selected}
            onSelect={onSelect}
            focus={here}
            focusZoom={16.4}
            height="560px"
            className="ride__campus-map"
          />
        </div>

        <aside className="ride__panel">
          <RideMeter startTime={ride.start_time} startStation={ride.start_station} />

          <form className="card ride-return" onSubmit={handleEnd}>
            <h2>Return to</h2>
            {stationsFeed.error && <p role="alert" className="error">{stationsFeed.error}</p>}
            {!stationsFeed.data && !stationsFeed.error && <p className="muted">Loading stations…</p>}
            {stationsFeed.data && stations.length === 0 && <p>No stations to return to yet.</p>}
            {noFreeDock && <p>Every station is full right now.</p>}

            {stations.length > 0 && (
              <fieldset className="ride-return__list" disabled={ending || alreadyEnded}>
                <legend className="visually-hidden">Return station</legend>
                {byDistance.map(({ station, metres }) => {
                  const full = !hasFreeDock(station)
                  const docks = Number(station.docks_available) || 0
                  return (
                    <label key={station.station_id} className={`ride-station${full ? ' ride-station--full' : ''}`}>
                      <input
                        type="radio"
                        name="return-station"
                        value={station.station_id}
                        checked={returnId === station.station_id}
                        disabled={full}
                        onChange={() => { setPicked(station.station_id); setEndError('') }}
                      />
                      <span className="ride-station__name">{station.station_name}</span>
                      <span className="ride-station__meta">
                        {metres != null && `${formatDistance(metres)} · `}
                        {full ? 'Full' : `${docks} free dock${docks === 1 ? '' : 's'}`}
                      </span>
                    </label>
                  )
                })}
              </fieldset>
            )}

            {endError && <p role="alert" className="error">{endError}</p>}
            {alreadyEnded
              ? <Link to="/history" className="button button--dark">See your rides</Link>
              : (
                // Silent click: the "Returned" stamp on the summary makes the sound
                <button type="submit" className="button ride-return__end" disabled={!returnStation || ending} data-sound="none">
                  {ending ? 'Ending ride…' : 'End ride'}
                </button>
              )}
          </form>
        </aside>
      </div>
    </div>
  )
}

// The ride meter: time since the ride started, counted on screen once a second (no API calls).
// It is its own component, so the ticking only redraws the meter, not the map.
function RideMeter({ startTime, startStation }) {
  const startMs = new Date(startTime).getTime()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const seconds = Math.max(0, Math.floor((now - startMs) / 1000))
  const time = new Date(startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <section className="ride-meter" aria-label="Ride time">
      <h2 className="ride-meter__label">Ride time</h2>
      <p className="ride-meter__time number" role="timer">{formatClock(seconds)}</p>
      <p className="ride-meter__from">From {startStation} at {time}</p>
    </section>
  )
}

// ---------- After the ride ----------

function RideSummary({ summary }) {
  const co2 = Number(summary.co2_saved_g) || 0
  const co2InKg = co2 >= 1000 // show grams as kg from 1000 g

  const stats = [
    { label: 'Ride time', value: formatNumber(summary.duration_minutes, 0), unit: 'min' },
    { label: 'Distance', value: formatNumber(summary.distance_km, 2), unit: 'km' },
    { label: 'CO₂ saved', value: co2InKg ? formatNumber(co2 / 1000, 2) : formatNumber(co2, 0), unit: co2InKg ? 'kg' : 'g' },
    { label: 'Calories', value: formatNumber(summary.calories_burned, 0), unit: 'kcal' },
  ]
  const clock = (value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="ride ride-summary">
      <h1>Bike returned to <span className="headline-band">{summary.end_station}</span></h1>

      <div className="ride-summary__stats">
        {stats.map(({ label, value, unit }) => (
          <section key={label} className="card ride-stat">
            <h2 className="ride-stat__label">{label}</h2>
            <p className="ride-stat__value">
              <span className="number">{value}</span>
              <span className="ride-stat__unit">{unit}</span>
            </p>
          </section>
        ))}
      </div>

      <Ticket
        className="ride-ticket"
        stub={
          <div className="ride-ticket__bike">
            <span className="ride-ticket__stub-label">Bike</span>
            <span className="number ticket__stub-number">{bikeCode(summary.bike_id)}</span>
          </div>
        }
      >
        <h2>Ride ticket</h2>
        <dl className="ride-ticket__trip">
          <div><dt>From</dt><dd>{summary.start_station} <span className="muted">{clock(summary.start_time)}</span></dd></div>
          <div><dt>To</dt><dd>{summary.end_station} <span className="muted">{clock(summary.end_time)}</span></dd></div>
        </dl>
        <Stamp word="Returned" date={ticketDate(new Date(summary.end_time))} />
      </Ticket>

      <div>
        <Link to="/stations" className="button">Back to stations</Link>
      </div>
    </div>
  )
}

// ---------- Small helpers ----------

// 75 -> "01:15", 3725 -> "1:02:05"
function formatClock(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const two = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`
}

const formatNumber = (value, digits) =>
  Number(value || 0).toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })

// 350 -> "350 m", 1240 -> "1.2 km"
function formatDistance(metres) {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`
  return `${(metres / 1000).toFixed(1)} km`
}

// The ride's track in this browser tab: { metres, last: [lng, lat] }.
// sessionStorage keeps it through a reload of the page.
function readTrack(key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (saved && Number.isFinite(saved.metres)) return saved
  } catch {
    // a broken value counts as no track
  }
  return { metres: 0, last: null }
}

// GPS wobbles a few metres even when the bike stands still, so steps under 10 m are not counted
const MIN_STEP_METRES = 10

function addToTrack(key, point) {
  const track = readTrack(key)
  if (track.last) {
    const step = metresBetween(track.last, point)
    if (step < MIN_STEP_METRES) return
    track.metres += step
  }
  track.last = point
  sessionStorage.setItem(key, JSON.stringify(track))
}

// Straight-line distance between two [lng, lat] points, in metres
function metresBetween(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180
  const dLat = rad(b[1] - a[1])
  const dLng = rad(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}
