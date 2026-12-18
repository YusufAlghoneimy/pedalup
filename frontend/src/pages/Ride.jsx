import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import client, { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import usePolling from '../hooks/usePolling.js'
import CampusMap from '../components/map/CampusMap.jsx'
import { CompassAndScale } from '../components/map/MapExtras.jsx'
import { createRideSketch, kalamReady } from '../components/map/rideSketch.js'
import MapBar from '../components/map/MapBar.jsx'
import { bikeCode, toLngLat } from '../components/map/campus.js'
import Receipt from '../components/moments/Receipt.jsx'
import TripSketch from '../components/TripSketch.jsx'
import { ticketDate } from '../components/ticket/ticketDate.js'
import CountUp from '../components/CountUp.jsx'
import './Ride.css'
import Annotate from '../components/Annotate.jsx'
import Icon from '../components/icons/Icon.jsx'
import Loading from '../components/Loading.jsx'
import useFitToScreen from '../hooks/useFitToScreen.js'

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
        <Loading>Loading your ride…</Loading>
      </section>
    )
  }

  if (ride === null) return <NotRiding />

  return <ActiveRide ride={ride} onEnded={setSummary} />
}

// ---------- No ride yet: where the free bikes are right now ----------

function NotRiding() {
  const { data, updatedAt, refresh, loading } = usePolling(loadStations)
  const [picked, setPicked] = useState(null)
  const stations = useMemo(() => data ?? [], [data])
  // Stations with free bikes first, the fullest at the top
  const withBikes = useMemo(
    () => stations.filter((s) => Number(s.free_bikes) > 0).sort((a, b) => b.free_bikes - a.free_bikes),
    [stations],
  )
  const total = withBikes.reduce((sum, s) => sum + Number(s.free_bikes), 0)
  const selected = picked ? { type: 'station', id: picked } : null
  const focusStation = stations.find((s) => s.station_id === picked)
  const focus = focusStation ? toLngLat(focusStation) : null

  return (
    <section className="ride ride--idle screen">
      <h1>
        {data
          ? <>Pick one of <span className="headline-band">{total} free {total === 1 ? 'bike' : 'bikes'}</span></>
          : 'You’re not on a ride'}
      </h1>
      <div className="ride__layout split">
        <div className="ride__map split__map">
          <MapBar title="Free bikes" updatedAt={updatedAt} onRefresh={refresh} busy={loading} />
          <CampusMap
            stations={stations}
            selected={selected}
            onSelect={({ type, id }) => type === 'station' && setPicked(id)}
            focus={focus}
            height="520px"
          />
        </div>
        <aside className="ride__panel split__side">
          <ul className="idle-list">
            {withBikes.map((station) => (
              <li key={station.station_id}>
                <button
                  type="button"
                  className={`idle-station${picked === station.station_id ? ' idle-station--picked' : ''}`}
                  onClick={() => setPicked(station.station_id)}
                >
                  <span className="idle-station__count number">{station.free_bikes}</span>
                  <span className="idle-station__name">{station.station_name}</span>
                </button>
                <Link className="button button--small button--go" to={`/bikes?station=${station.station_id}&status=available`}>
                  <Icon name="rush" size={30} className="go-rush" /><Icon name="lock" size={18} light /> Unlock here
                </Link>
              </li>
            ))}
            {data && withBikes.length === 0 && <li className="muted">No station has a free bike right now.</li>}
          </ul>
          <Link to="/unlock" className="button button--dark idle-scan">Scan a bike’s QR code</Link>
        </aside>
      </div>
    </section>
  )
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

  const [map, setMap] = useState(null) // the map, once it is ready (for the drawings on it)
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
  // The closest station with a free dock gets a hand-drawn underline
  const nearestRow = here ? byDistance.find(({ station }) => hasFreeDock(station)) : null
  const nearestId = nearestRow?.station.station_id ?? null

  // The hand-drawn route on the map: from the start station through your GPS points to now
  const startStation = stations.find((s) => s.station_id === ride.start_station_id)
  const startAt = startStation ? toLngLat(startStation) : null
  const destKey = returnStation ? `${Number(returnStation.longitude)},${Number(returnStation.latitude)}|${returnStation.station_name}` : ''
  useRideSketch(map, { start: startAt, startTime: ride.start_time, here, trackKey, destKey })

  // Picking a station to return to: show your bike and that station together
  const pickedKey = pickedStation ? `${Number(pickedStation.longitude)},${Number(pickedStation.latitude)}` : ''
  useEffect(() => {
    if (!map || !pickedKey || !here) return
    const [lng, lat] = pickedKey.split(',').map(Number)
    const w = map.getContainer().clientWidth
    const pad = Math.round(Math.min(120, w * 0.16))
    map.fitBounds([[Math.min(lng, here[0]), Math.min(lat, here[1])], [Math.max(lng, here[0]), Math.max(lat, here[1])]], { padding: { top: pad + 40, bottom: pad + 40, left: pad + 60, right: pad + 60 }, maxZoom: 16, duration: 700 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pickedKey])

  // Frame the start station and your bike together: at first, and again whenever the bike
  // rides out of view (so panning around yourself is not undone every 5 seconds)
  const framedRef = useRef(false)
  useEffect(() => {
    if (!map || !startAt || !here) return
    if (framedRef.current && map.getBounds().contains(here)) return
    framedRef.current = true
    const w = map.getContainer().clientWidth
    const pad = Math.round(Math.min(110, w * 0.16))
    const box = [[Math.min(startAt[0], here[0]), Math.min(startAt[1], here[1])], [Math.max(startAt[0], here[0]), Math.max(startAt[1], here[1])]]
    map.fitBounds(box, { padding: { top: pad + 40, bottom: pad + 30, left: pad + 60, right: pad + 60 }, maxZoom: 16, duration: 700 })
  }, [map, startAt, here])

  return (
    <div className="ride screen">
      <h1>Riding <span className="headline-band">{bikeCode(ride.bike_id)}</span></h1>

      <div className="ride__layout split">
        <div className="ride__map split__map">
          {bike.error && <p role="alert" className="error">{bike.error}</p>}
          <MapBar title="Your ride" updatedAt={bike.updatedAt} onRefresh={bike.refresh} busy={bike.loading} />
          <CampusMap
            stations={stations}
            bikes={bikes}
            selected={selected}
            onSelect={onSelect}
            height="560px"
            className="ride__campus-map"
            onReady={setMap}
          >
            <CompassAndScale map={map} />
          </CampusMap>
        </div>

        <aside className="ride__panel split__side">
          <RideMeter startTime={ride.start_time} startStation={ride.start_station} />

          <form className="card ride-return" onSubmit={handleEnd}>
            <h2>Return to</h2>
            {stationsFeed.error && <p role="alert" className="error">{stationsFeed.error}</p>}
            {!stationsFeed.data && !stationsFeed.error && <Loading>Loading stations…</Loading>}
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
                      <span className="ride-station__name">
                        {station.station_id === nearestId
                          ? <><Annotate type="underline" color="--color-accent" padding={1}>{station.station_name}</Annotate> <span className="ride-station__nearest">nearest</span></>
                          : station.station_name}
                      </span>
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
                // Silent click: the receipt printing on the summary makes the sound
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

// Draws the route, circles and notes onto the map (rideSketch.js) and keeps them in step
// with the bike. After a zoom or turn the notes are laid out again for the new view.
function useRideSketch(map, { start, startTime, here, trackKey, destKey }) {
  const sketchRef = useRef(null)
  const [sketchReady, setSketchReady] = useState(false)
  const startKey = start?.join(',') ?? ''
  const hereKey = here?.join(',') ?? ''
  useEffect(() => {
    if (!map) return undefined
    let sketch = null
    let alive = true
    kalamReady().then(() => {
      if (!alive) return
      sketch = createRideSketch(map)
      sketchRef.current = sketch
      setSketchReady(true)
    })
    return () => {
      alive = false
      sketch?.remove()
      sketchRef.current = null
      setSketchReady(false)
    }
  }, [map])
  useEffect(() => {
    const sketch = sketchRef.current
    if (!map || !sketch) return undefined
    const draw = () => {
      const track = readTrack(trackKey)
      sketch.update({
        start: startKey ? startKey.split(',').map(Number) : null,
        here: hereKey ? hereKey.split(',').map(Number) : null,
        startTime,
        points: track.points,
        km: track.metres / 1000,
        dest: destKey ? { at: destKey.split('|')[0].split(',').map(Number), name: destKey.split('|')[1] } : null,
      })
    }
    draw()
    map.on('zoomend', draw)
    map.on('rotateend', draw)
    map.on('pitchend', draw)
    return () => {
      map.off('zoomend', draw)
      map.off('rotateend', draw)
      map.off('pitchend', draw)
    }
  }, [map, sketchReady, startKey, hereKey, startTime, trackKey, destKey])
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
      <h2 className="ride-meter__label"><Icon name="watch" size={26} light /> Ride time</h2>
      <p className="ride-meter__time number" role="timer">{formatClock(seconds)}</p>
      <p className="ride-meter__from">From {startStation} at {time}</p>
    </section>
  )
}

// ---------- After the ride ----------

// Room kept free under the summary: the page's own bottom padding and a little more
const summaryMargin = () => (parseFloat(getComputedStyle(document.querySelector('.page') ?? document.body).paddingBottom) || 0) + 16

function RideSummary({ summary }) {
  const receiptRef = useRef(null)
  // On a laptop the whole summary fits the window at the browser's normal zoom
  const summaryRef = useRef(null)
  useFitToScreen(summaryRef, { media: '(min-width: 901px)', margin: summaryMargin })
  const co2 = Number(summary.co2_saved_g) || 0
  const co2InKg = co2 >= 1000 // show grams as kg from 1000 g

  const stats = [
    { label: 'Ride time', value: summary.duration_minutes, digits: 0, unit: 'min', icon: 'watch' },
    { label: 'Distance', value: summary.distance_km, digits: 2, unit: 'km', icon: 'route' },
    { label: 'CO₂ saved', value: co2InKg ? co2 / 1000 : co2, digits: co2InKg ? 2 : 0, unit: co2InKg ? 'kg' : 'g', icon: 'leaf' },
    { label: 'Calories', value: summary.calories_burned, digits: 0, unit: 'kcal', icon: 'flame' },
  ]
  const clock = (value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="ride ride-summary" ref={summaryRef}>
      <h1>Bike returned to <span className="headline-band">{summary.end_station}</span></h1>

      <div className="ride-summary__stats">
        {stats.map(({ label, value, digits, unit, icon }) => (
          <section key={label} className="card ride-stat">
            <Icon name={icon} size={30} className="ride-stat__icon" />
            <h2 className="ride-stat__label">{label}</h2>
            <p className="ride-stat__value">
              <span className="number"><CountUp value={value} digits={digits} sparks /></span>
              <span className="ride-stat__unit">{unit}</span>
            </p>
          </section>
        ))}
      </div>

      {/* The receipt prints out and is torn off: the moment that ends a ride. Next to it,
          the trip drawn by hand. */}
      <div className="ride-summary__paper">
      <div ref={receiptRef} className="ride-summary__receipt">
      <Receipt
        title="PedalUp ride"
        lines={[
          { label: 'Bike', value: bikeCode(summary.bike_id) },
          { label: 'From', value: `${summary.start_station} ${clock(summary.start_time)}` },
          { label: 'To', value: `${summary.end_station} ${clock(summary.end_time)}` },
          ...stats.map(({ label, value, digits, unit }) => ({ label, value: `${Number(value || 0).toFixed(digits)} ${unit}` })),
        ]}
        total={{ label: 'Returned', value: ticketDate(new Date(summary.end_time)) }}
        footer="Thanks for riding"
        code={`PU-${String(summary.session_id ?? summary.bike_id).padStart(6, '0')}`}
      />
      <div className="ride-summary__actions">
        <Link to="/stations" className="button">Back to stations</Link>
        <Link to="/history" className="button button--ghost">All my rides</Link>
      </div>
      </div>
      <TripSketch summary={summary} receiptRef={receiptRef} />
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

// 350 -> "350 m", 1240 -> "1.2 km"
function formatDistance(metres) {
  if (metres < 1000) return `${Math.round(metres / 10) * 10} m`
  return `${(metres / 1000).toFixed(1)} km`
}

// The ride's track in this browser tab: { metres, last: [lng, lat], points: [{ at, t }] }.
// points are the bike's GPS spots with the time it was there (the hand-drawn route on the
// map follows them). sessionStorage keeps the track through a reload of the page.
function readTrack(key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (saved && Number.isFinite(saved.metres)) return { points: [], ...saved }
  } catch {
    // a broken value counts as no track
  }
  return { metres: 0, last: null, points: [] }
}
const MAX_POINTS = 300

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
  track.points = [...track.points, { at: point, t: Date.now() }].slice(-MAX_POINTS)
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
