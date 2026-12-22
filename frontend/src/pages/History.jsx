import { Link } from 'react-router-dom'
import client from '../api/client.js'
import usePolling from '../hooks/usePolling.js'
import { useAuth } from '../context/AuthContext.jsx'
import { bikeCode } from '../components/map/campus.js'
import './History.css'
import LoadingRows from '../components/LoadingRows.jsx'
import Annotate from '../components/Annotate.jsx'
import EmptyScene from '../components/doodle/EmptyScene.jsx'
import PunchCard from '../components/deco/PunchCard.jsx'
import RouteLine from '../components/deco/RouteLine.jsx'

// US-021: the rider's own rides, newest first, from GET /api/rentals/history.
const loadRides = () => client.get('/rentals/history').then((res) => res.data)

export default function History() {
  const { user } = useAuth()
  if (user?.role === 'admin') {
    return (
      <section className="history">
        <h1>No rides on admin accounts</h1>
        <p className="muted">Ride history belongs to rider accounts.</p>
      </section>
    )
  }
  return <RiderHistory />
}

function RiderHistory() {
  // Loaded once when the page opens (no timer: past rides don't change while you look)
  const { data: rides, error, refresh } = usePolling(loadRides, 0)

  const finished = (rides ?? []).filter((ride) => ride.session_status === 'completed')
  const minutes = finished.reduce((sum, ride) => sum + (Number(ride.duration_minutes) || 0), 0)
  // The longest ride gets a hand-drawn circle around its distance (when there are two or more)
  const longestId = finished.length > 1
    ? finished.reduce((best, ride) => (Number(ride.distance_km) > Number(best.distance_km) ? ride : best)).session_id
    : null

  return (
    <section className="history">
      <h1>
        {finished.length > 0 ? (
          <>
            <span className="headline-band">{finished.length} {finished.length === 1 ? 'ride' : 'rides'}</span>{' '}
            and {minutes} minutes on a bike
          </>
        ) : rides?.some((ride) => ride.session_status === 'active') ? (
          'You’re on a ride now'
        ) : (
          'Your rides'
        )}
      </h1>

      {error && (
        <p role="alert" className="error">
          {error}{' '}
          <button type="button" className="button button--ghost button--small" onClick={refresh}>Try again</button>
        </p>
      )}
      {!rides && !error && <LoadingRows rows={3} label="Loading your rides…" />}

      {rides?.length === 0 && (
        <div className="card card--flat history__empty">
          <EmptyScene scene="asleep" />
          <h2>No rides yet</h2>
          <Link className="button" to="/stations">Find a bike</Link>
        </div>
      )}

      {rides?.length > 0 && (
        <div className="history__split">
          <ul className="ride-list">
            {rides.map((ride) => <RideRow key={ride.session_id} ride={ride} longest={ride.session_id === longestId} />)}
          </ul>
          <PunchCard rides={finished.length} />
        </div>
      )}
    </section>
  )
}

function RideRow({ ride, longest = false }) {
  const start = new Date(ride.start_time)
  const active = ride.session_status === 'active'
  const cancelled = ride.session_status === 'cancelled'
  const km = Number(ride.distance_km)

  return (
    <li className={`ride-row ride-row--${ride.session_status}`}>
      <p className="ride-row__when">
        <span className="ride-row__day">{start.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        <span className="muted">{start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
      </p>

      <div className="ride-row__what">
        <p className="ride-row__route">
          {ride.end_station ? `${ride.start_station} to ${ride.end_station}` : `From ${ride.start_station}`}
        </p>
        <p className="ride-row__meta">
          <span className="number">{bikeCode(ride.bike_id)}</span>
          {km > 0 && (longest
            ? <span><Annotate type="circle" padding={[4, 8]}>{km.toFixed(2)} km</Annotate> <span className="ride-row__longest">your longest</span></span>
            : <span>{km.toFixed(2)} km</span>)}
          {active && <span className="pill pill--red">On this ride now</span>}
          {cancelled && <span className="pill">Cancelled</span>}
        </p>
      </div>

      <RouteLine km={km} seed={ride.session_id} />

      <div className="ride-row__end">
        {active ? (
          <Link className="button button--small" to="/ride">Go to my ride</Link>
        ) : (
          <p className="ride-row__minutes">
            <span className="number">{ride.duration_minutes ?? 0}</span> min
          </p>
        )}
        {!active && (
          <Link className="ride-row__report" to={`/report?bike=${ride.bike_id}&ride=${ride.session_id}`}>
            Report a problem
          </Link>
        )}
      </div>
    </li>
  )
}
