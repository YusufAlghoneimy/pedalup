import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import client, { errorMessage } from '../api/client.js'
import usePolling from '../hooks/usePolling.js'
import { useAuth } from '../context/AuthContext.jsx'
import { bikeCode } from '../components/map/campus.js'
import Ticket from '../components/ticket/Ticket.jsx'
import Stamp from '../components/ticket/Stamp.jsx'
import { ticketDate } from '../components/ticket/ticketDate.js'
import './Report.css'
import Select from '../components/Select.jsx'
import SteadyText from '../components/SteadyText.jsx'

// US-018: report a damaged bike or station. POST /api/reports gives a CMP-0005 style number.
// History links here as /report?bike=3&ride=7, so the bike is already picked.

const OFFLINE = 'You need the internet to send a report.'

async function loadPlaces() {
  const [bikes, stations] = await Promise.all([client.get('/bikes'), client.get('/stations')])
  return { bikes: bikes.data, stations: stations.data }
}

export default function Report() {
  const { user } = useAuth()
  if (user?.role === 'admin') {
    return (
      <section className="report">
        <h1>Reports come from riders</h1>
        <p><Link className="button button--dark" to="/admin/reports">See the reports</Link></p>
      </section>
    )
  }
  return <RiderReport />
}

function RiderReport() {
  const [params] = useSearchParams()
  const { data, error: loadError, loading, refresh } = usePolling(loadPlaces, 0)
  const [kind, setKind] = useState(params.get('station') ? 'station' : 'bike')
  const [bikeId, setBikeId] = useState(params.get('bike') ?? '')
  const [stationId, setStationId] = useState(params.get('station') ?? '')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(null)

  const bikes = data?.bikes ?? []
  const stations = data?.stations ?? []
  const stationName = (id) => stations.find((s) => s.station_id === Number(id))?.station_name

  async function send(event) {
    event.preventDefault()
    setError('')
    const picked = kind === 'bike' ? bikeId : stationId
    if (!picked) return setError(kind === 'bike' ? 'Pick the bike that is damaged.' : 'Pick the station that is damaged.')
    if (!description.trim()) return setError('Say what is wrong, so the bike team knows what to bring.')
    if (!navigator.onLine) return setError(OFFLINE)

    const body = { description: description.trim() }
    if (kind === 'bike') {
      body.bike_id = Number(bikeId)
      // The ride from History, but only if it was on this bike
      if (params.get('ride') && params.get('bike') === bikeId) body.session_id = Number(params.get('ride'))
    } else {
      body.station_id = Number(stationId)
    }

    setBusy(true)
    try {
      const { data: report } = await client.post('/reports', body)
      setSent({ report, about: kind === 'bike' ? bikeCode(bikeId) : stationName(stationId), date: ticketDate(new Date()) })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function startAgain() {
    setSent(null)
    setDescription('')
    setError('')
  }

  if (sent) {
    return (
      <section className="report">
        <h1>Report <span className="headline-band">{sent.report.reference_number}</span> sent</h1>
        <Ticket
          className="report-ticket"
          stub={<p className="report-ticket__stub">We’ve passed this to the bike team. Quote this number if you ask about it.</p>}
        >
          <p className="report-ticket__label">Report</p>
          <p className="report-ticket__ref number">{sent.report.reference_number}</p>
          <dl className="report-ticket__facts">
            <div><dt>About</dt><dd>{sent.about}</dd></div>
          </dl>
          <Stamp word="Filed" date={sent.date} deep />
        </Ticket>
        <div className="report__actions">
          <button type="button" className="button button--dark" onClick={startAgain}>Report something else</button>
          <Link className="button button--ghost" to="/stations">Back to stations</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="report">
      <h1>Report <span className="headline-band">damage</span></h1>

      <form className="card report__form" onSubmit={send} noValidate>
        <fieldset className="report__kind">
          <legend>What is damaged?</legend>
          {['bike', 'station'].map((value) => (
            <button
              key={value}
              type="button"
              className={`pill report__kind-pill${kind === value ? ' report__kind-pill--active' : ''}`}
              aria-pressed={kind === value}
              data-sound="none"
              onClick={() => { setKind(value); setError('') }}
            >
              {value === 'bike' ? 'A bike' : 'A station'}
            </button>
          ))}
        </fieldset>

        {loadError && (
          <p role="alert" className="error">
            {loadError}{' '}
            <button type="button" className="button button--ghost button--small" onClick={refresh}>Try again</button>
          </p>
        )}

        {kind === 'bike' ? (
          <div className="field">
            <span>Bike</span>
            <Select
              label="Bike"
              value={bikeId}
              onChange={setBikeId}
              disabled={loading && !data}
              placeholder={loading && !data ? 'Loading bikes…' : 'Pick a bike'}
              options={bikes.map((bike) => ({
                value: String(bike.bike_id),
                label: `${bikeCode(bike.bike_id)}${bike.station_id ? ` at ${stationName(bike.station_id)}` : ''}`,
              }))}
            />
          </div>
        ) : (
          <div className="field">
            <span>Station</span>
            <Select
              label="Station"
              value={stationId}
              onChange={setStationId}
              disabled={loading && !data}
              placeholder={loading && !data ? 'Loading stations…' : 'Pick a station'}
              options={stations.map((station) => ({ value: String(station.station_id), label: station.station_name }))}
            />
          </div>
        )}

        <label className="field">
          What’s wrong?
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={kind === 'bike' ? 'The front brake is loose' : 'Dock 2 won’t lock'}
            maxLength={1000}
            required
          />
        </label>

        {error && <p role="alert" className="error">{error}</p>}

        <button type="submit" className="button report__send" disabled={busy} data-sound="none">
          <SteadyText options={['Send report', 'Sending…']} show={busy ? 1 : 0} />
        </button>
      </form>
    </section>
  )
}
