import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import client, { errorMessage } from '../../api/client.js'
import usePolling from '../../hooks/usePolling.js'
import { BIKE_STATUS_LABEL, bikeCode } from '../../components/map/campus.js'
import { bikePlace, countWords, numberWord, shortTime } from './adminHelpers.js'
import './admin.css'
import './AdminBikes.css'

// Manage bikes (US-023, US-026): the fleet with filters, adding a bike to a station,
// printing its QR code, and moving a bike between free to hire, the workshop and out of service.

const capitalWord = (n) => numberWord(n).replace(/^./, (c) => c.toUpperCase())

async function loadFleet() {
  const [bikes, stations] = await Promise.all([client.get('/bikes'), client.get('/stations')])
  return { bikes: bikes.data, stations: stations.data }
}

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'available', label: 'Free to hire' },
  { key: 'in_use', label: 'On a ride' },
  { key: 'maintenance', label: 'In the workshop' },
  { key: 'out_of_service', label: 'Out of service' },
]

// What each status button says, and what the bike is once it is pressed
const MOVES = {
  available: { button: 'Mark free to hire', done: 'is free to hire again' },
  maintenance: { button: 'Send to the workshop', done: 'is in the workshop' },
  out_of_service: { button: 'Take out of service', done: 'is out of service' },
}

function statusPill(status) {
  if (status === 'in_use') return 'pill pill--ink'
  if (status === 'available') return 'pill pill--mustard'
  return 'pill pill--pink'
}

export default function AdminBikes() {
  const { data, error, refresh } = usePolling(loadFleet, 30000)
  const [searchParams] = useSearchParams()
  const [filter, setFilter] = useState('all')
  const [pickedId, setPickedId] = useState(() => Number(searchParams.get('bike')) || null)
  const [note, setNote] = useState('')

  const bikes = useMemo(() => data?.bikes ?? [], [data])
  const stations = useMemo(() => data?.stations ?? [], [data])
  const stationsById = useMemo(() => new Map(stations.map((s) => [s.station_id, s])), [stations])
  const shown = filter === 'all' ? bikes : bikes.filter((b) => b.bike_status === filter)
  const picked = bikes.find((b) => b.bike_id === pickedId) ?? null
  const count = (key) => (key === 'all' ? bikes.length : bikes.filter((b) => b.bike_status === key).length)

  function pick(bikeId) {
    setPickedId(bikeId)
    setNote('')
    // On narrow screens the panel sits under the list, so bring it into view
    if (bikeId && window.matchMedia('(max-width: 1100px)').matches) {
      requestAnimationFrame(() => document.querySelector('.admin-bikes__panel')?.scrollIntoView({ block: 'start' }))
    }
  }

  async function added(bike) {
    await refresh()
    setFilter('all')
    setPickedId(bike.bike_id)
    setNote(`${bikeCode(bike.bike_id)} is in a dock and free to hire. Print its QR code and stick it on the frame.`)
  }

  if (!data) {
    return (
      <section className="admin-page">
        <h1>Bikes</h1>
        {error ? <p role="alert" className="error">{error}</p> : <p className="muted">Loading the bikes…</p>}
      </section>
    )
  }

  const free = count('available')
  return (
    <section className="admin-page">
      <h1>
        <span className="headline-band">{free === 0 ? 'None' : capitalWord(free)} of {numberWord(bikes.length)}</span> bikes are free to hire
      </h1>
      {error && <p role="alert" className="error">{error}</p>}

      <div className="admin-filters" role="group" aria-label="Show bikes">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`pill admin-filter${filter === f.key ? ' admin-filter--active' : ''}`}
            aria-pressed={filter === f.key}
            data-sound="none"
            onClick={() => setFilter(f.key)}
          >
            {f.label}<span className="number">{count(f.key)}</span>
          </button>
        ))}
      </div>

      <div className="admin-split">
        <div className="admin-bikes__list">
          {shown.length === 0 ? (
            <p className="card card--flat admin-empty muted">No bikes here right now.</p>
          ) : (
            <ul className="admin-list">
              {shown.map((bike) => {
                const isPicked = bike.bike_id === pickedId
                return (
                  <li key={bike.bike_id}>
                    <button
                      type="button"
                      className={`admin-row admin-bikes__row${isPicked ? ' admin-row--picked' : ''}`}
                      aria-pressed={isPicked}
                      data-sound="none"
                      onClick={() => pick(bike.bike_id)}
                    >
                      <span className="number admin-row__code">{bikeCode(bike.bike_id)}</span>
                      <span><span className={statusPill(bike.bike_status)}>{BIKE_STATUS_LABEL[bike.bike_status]}</span></span>
                      <span className="admin-row__fact">{bikePlace(bike, stationsById)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {picked ? (
          <BikePanel
            key={picked.bike_id}
            bike={picked}
            place={bikePlace(picked, stationsById)}
            note={note}
            onChanged={async (text) => { await refresh(); setNote(text) }}
            onClose={() => pick(null)}
          />
        ) : (
          <AddBike stations={stations} onAdded={added} />
        )}
      </div>
    </section>
  )
}

// The panel when no bike is picked: put a new bike into a free dock
function AddBike({ stations, onAdded }) {
  const [stationId, setStationId] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const withRoom = stations.filter((s) => s.docks_available > 0)

  async function add(event) {
    event.preventDefault()
    if (!stationId) return setFormError('Pick the station the new bike stands at.')
    setBusy(true)
    try {
      const res = await client.post('/bikes', { station_id: Number(stationId) })
      setStationId('')
      setFormError('')
      await onAdded(res.data.bike)
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="card card--flat admin-panel">
      <h2>Add a bike</h2>
      <form onSubmit={add} noValidate>
        <label className="field">
          Station
          <select value={stationId} onChange={(e) => { setStationId(e.target.value); setFormError('') }}>
            <option value="">Pick a station</option>
            {stations.map((s) => (
              <option key={s.station_id} value={s.station_id} disabled={s.docks_available === 0}>
                {s.station_name}: {s.docks_available === 0 ? 'no free docks' : countWords(s.docks_available, 'free dock').toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        {withRoom.length === 0 && <p className="muted">Every dock is taken. Add a station first.</p>}
        {formError && <p role="alert" className="error">{formError}</p>}
        <button type="submit" className="button button--dark" disabled={busy}>
          {busy ? 'Adding…' : 'Add bike'}
        </button>
      </form>
      <p className="muted admin-bikes__hint">Pick a bike in the list to print its QR code or change its status.</p>
    </aside>
  )
}

// The panel for one bike: its QR code and its status
function BikePanel({ bike, place, note, onChanged, onClose }) {
  const [busy, setBusy] = useState(false)
  const [moveError, setMoveError] = useState('')
  const code = bikeCode(bike.bike_id)

  async function move(status) {
    setBusy(true)
    setMoveError('')
    try {
      await client.patch(`/bikes/${bike.bike_id}/status`, { status })
      await onChanged(`${code} ${MOVES[status].done}.`)
    } catch (err) {
      const text = errorMessage(err)
      if (/on a ride/i.test(text)) setMoveError(`${code} is on a ride. Its status changes when the ride ends.`)
      else if (/not docked/i.test(text)) setMoveError(`${code} is not in a dock. Only a docked bike can be free to hire.`)
      else setMoveError(text)
    } finally {
      setBusy(false)
    }
  }

  const moves = Object.keys(MOVES).filter((status) => status !== bike.bike_status)
  return (
    <aside className="card card--flat admin-panel admin-bikes__panel">
      <div className="admin-bikes__head">
        <div>
          <p className="admin-panel__kind">Bike</p>
          <p className="number admin-bikes__code">{code}</p>
        </div>
        <button type="button" className="button button--ghost button--small" onClick={onClose} data-sound="none">
          Add a bike
        </button>
      </div>
      <p><span className={statusPill(bike.bike_status)}>{BIKE_STATUS_LABEL[bike.bike_status]}</span></p>
      <p>{bike.dock_id ? `In a dock at ${place}` : `Not at a station. Last GPS ${shortTime(bike.last_location_at) || 'not known'}`}</p>
      {note && <p className="admin-ok" role="status">{note}</p>}

      {bike.bike_status === 'in_use' ? (
        <p className="muted">{code} is on a ride. Its status changes when the rider ends the ride.</p>
      ) : (
        <div className="admin-panel__actions">
          {moves.map((status) =>
            status === 'available' && !bike.dock_id ? null : (
              <button key={status} type="button" className="button button--ghost button--small" disabled={busy} onClick={() => move(status)}>
                {MOVES[status].button}
              </button>
            ),
          )}
        </div>
      )}
      {!bike.dock_id && bike.bike_status !== 'in_use' && bike.bike_status !== 'available' && (
        <p className="muted">It can be free to hire again once it is back in a dock.</p>
      )}
      {moveError && <p role="alert" className="error">{moveError}</p>}

      <BikeQr bikeId={bike.bike_id} code={code} />
    </aside>
  )
}

// The bike's QR code, ready to print on a sheet of its own
function BikeQr({ bikeId, code }) {
  const { data, error } = usePolling(() => client.get(`/bikes/${bikeId}/qr`).then((res) => res.data), 0)
  if (error) return <p role="alert" className="error">{error}</p>
  if (!data) return <p className="muted">Loading the QR code…</p>
  return (
    <div className="admin-bikes__qr">
      <div className="qr-sheet">
        <img src={data.qrImage} alt={`QR code for ${code}`} width="200" height="200" />
        <p className="qr-sheet__brand">PedalUp</p>
        <p className="number qr-sheet__code">{code}</p>
        <p className="qr-sheet__how">Scan in the PedalUp app to unlock</p>
      </div>
      <button type="button" className="button button--highlight" onClick={() => window.print()}>
        Print QR code
      </button>
    </div>
  )
}
