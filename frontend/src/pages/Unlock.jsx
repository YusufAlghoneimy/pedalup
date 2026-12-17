import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import client, { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { bikeCode } from '../components/map/campus.js'
import Ticket from '../components/ticket/Ticket.jsx'
import Stamp from '../components/ticket/Stamp.jsx'
import { ticketDate } from '../components/ticket/ticketDate.js'
import './Unlock.css'

// US-006 (scan the bike's QR code to unlock it) and US-007 (type the code when the camera fails).
// Find the bike by its code, show it on a ticket, then "Unlock bike" starts the ride and
// opens My ride. Opened as /unlock/:bikeId (from the Bikes page) it checks the code is that bike's.
const OFFLINE = 'You need the internet to unlock a bike.'
const READER_ID = 'unlock-qr-reader'
const STAMP_MS = 1400 // let the "Unlocked" stamp land before going to the ride

// How a status reads in a sentence: "B007 is in the workshop right now."
const STATUS_PHRASE = {
  in_use: 'out on a ride',
  maintenance: 'in the workshop',
  out_of_service: 'out of service',
}

export default function Unlock() {
  const { user } = useAuth()
  if (user.role === 'admin') {
    return (
      <section className="card unlock-note">
        <h1>No rides on admin accounts</h1>
        <p className="muted">Bikes are unlocked with a rider account.</p>
      </section>
    )
  }
  return <RiderUnlockFor />
}

// A new bike in the address starts the page over
function RiderUnlockFor() {
  const { bikeId } = useParams()
  return <RiderUnlock key={bikeId ?? 'any'} />
}

function RiderUnlock() {
  const { bikeId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const wanted = bikeId ? bikeCode(bikeId) : ''

  const [onRide, setOnRide] = useState(false)
  const [stationName, setStationName] = useState(() => new Map())
  const [code, setCode] = useState('')
  const [finding, setFinding] = useState(false)
  const [findError, setFindError] = useState('')
  const [wrongBike, setWrongBike] = useState(null) // a bike that is not the one in the address
  const [bike, setBike] = useState(location.state?.bike ?? null) // a bike found on the last page

  // Already on a ride? Then say so first. Station names for the ticket.
  useEffect(() => {
    let active = true
    client.get('/rentals/active').then(({ data }) => active && setOnRide(Boolean(data))).catch(() => {})
    client.get('/stations')
      .then(({ data }) => active && setStationName(new Map(data.map((s) => [s.station_id, s.station_name]))))
      .catch(() => {})
    return () => { active = false }
  }, [])

  async function findBike(text) {
    const qr = text.trim()
    setFindError('')
    setWrongBike(null)
    if (!qr) {
      setFindError('Type the code printed under the QR code, for example QR-B002.')
      return
    }
    if (!navigator.onLine) {
      setFindError(OFFLINE)
      return
    }
    setFinding(true)
    try {
      const data = await scan(qr)
      if (bikeId && String(data.bike_id) !== String(bikeId)) {
        setWrongBike({ ...data, scanned: data.qr_code })
      } else {
        setBike({ ...data, scanned: data.qr_code })
      }
    } catch (err) {
      if (err.response?.status === 404) setFindError('No bike has this code. Check it and try again.')
      else setFindError(errorMessage(err))
    } finally {
      setFinding(false)
    }
  }

  function startOver() {
    setBike(null)
    setWrongBike(null)
    setFindError('')
    setCode('')
  }

  if (onRide && !bike) {
    return (
      <section className="unlock">
        <h1>You’re already on a ride</h1>
        <p className="muted">End it before you unlock another bike.</p>
        <div>
          <Link to="/ride" className="button">Go to my ride</Link>
        </div>
      </section>
    )
  }

  if (bike) {
    return (
      <ConfirmBike
        bike={bike}
        stationName={stationName}
        onBack={startOver}
        onUnlocked={(rental) => navigate('/ride', { state: { rental } })}
      />
    )
  }

  return (
    <section className="unlock">
      <h1>
        {wanted ? <>Unlock <span className="headline-band">{wanted}</span></> : 'Unlock a bike'}
      </h1>

      <div className="unlock__ways">
        <Scanner onCode={findBike} disabled={finding} />

        <form
          className="card unlock-way unlock-type"
          onSubmit={(event) => {
            event.preventDefault()
            findBike(code)
          }}
        >
          <h2>Type the code</h2>
          <label className="field">
            Bike code
            <input
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="QR-B002"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
            />
          </label>
          <div>
            <button type="submit" className="button" disabled={finding}>
              {finding ? 'Finding bike…' : 'Find bike'}
            </button>
          </div>
        </form>
      </div>

      {findError && <p role="alert" className="error">{findError}</p>}
      {wrongBike && (
        <div role="alert" className="card card--flat unlock-wrong">
          <p>This code is for {bikeCode(wrongBike.bike_id)}, not {wanted}.</p>
          <button type="button" className="button button--ghost button--small" onClick={() => navigate(`/unlock/${wrongBike.bike_id}`, { state: { bike: wrongBike } })}>
            Unlock {bikeCode(wrongBike.bike_id)} instead
          </button>
        </div>
      )}
    </section>
  )
}

// ---------- The camera ----------

// Turns the camera on with a button (it is never switched on by itself) and reads
// one QR code. When the camera is refused or missing, it says to type the code.
function Scanner({ onCode, disabled }) {
  const scannerRef = useRef(null)
  const [state, setState] = useState('off') // off | starting | on | failed
  const onCodeRef = useRef(onCode)
  useEffect(() => {
    onCodeRef.current = onCode
  }, [onCode])

  async function stop() {
    const scanner = scannerRef.current
    scannerRef.current = null
    if (scanner) {
      try {
        if (scanner.isScanning) await scanner.stop()
        scanner.clear()
      } catch {
        // the camera is already off
      }
    }
  }

  async function start() {
    if (!navigator.onLine) {
      setState('offline')
      return
    }
    setState('starting')
    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      const scanner = new Html5Qrcode(READER_ID, { verbose: false })
      scannerRef.current = scanner
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => { const side = Math.floor(Math.min(w, h) * 0.7); return { width: side, height: side } } },
        (text) => {
          stop().then(() => setState('off'))
          onCodeRef.current(text)
        },
        () => {}, // no code in this frame yet
      )
      setState('on')
    } catch {
      await stop()
      setState('failed')
    }
  }

  // Switch the camera off when the page closes
  useEffect(() => () => { stop() }, [])

  return (
    <div className="card unlock-way unlock-scan">
      <h2>Scan the QR code</h2>
      <div className={`unlock-scan__view unlock-scan__view--${state}`}>
        <div id={READER_ID} className="unlock-scan__reader" />
        {state !== 'on' && (
          <p className="unlock-scan__hint">
            {state === 'starting' && 'Starting the camera…'}
            {state === 'off' && 'Point the camera at the QR code on the bike.'}
            {state === 'failed' && 'The camera isn’t available. Type the code from the bike instead.'}
            {state === 'offline' && OFFLINE}
          </p>
        )}
      </div>
      <div>
        {state === 'on' ? (
          <button type="button" className="button button--ghost" onClick={() => stop().then(() => setState('off'))}>
            Stop camera
          </button>
        ) : (
          <button type="button" className="button button--dark" onClick={start} disabled={disabled || state === 'starting'}>
            {state === 'failed' ? 'Try the camera again' : 'Start camera'}
          </button>
        )}
      </div>
    </div>
  )
}

// ---------- The bike, ready to unlock ----------

function ConfirmBike({ bike, stationName, onBack, onUnlocked }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rideLink, setRideLink] = useState(false)
  const [unlocked, setUnlocked] = useState(null)
  const code = bikeCode(bike.bike_id)
  const free = bike.bike_status === 'available'

  // Which station the bike stands at, from its dock
  const [station, setStation] = useState('')
  useEffect(() => {
    let active = true
    if (!bike.dock_id) return undefined
    client.get('/bikes', { params: { dock_id: bike.dock_id } })
      .then(({ data }) => {
        const stationId = data.find((row) => row.bike_id === bike.bike_id)?.station_id
        if (active && stationId) setStation(stationName.get(stationId) ?? '')
      })
      .catch(() => {})
    return () => { active = false }
  }, [bike.bike_id, bike.dock_id, stationName])

  // After the stamp lands, go to the ride
  const onUnlockedRef = useRef(onUnlocked)
  useEffect(() => {
    onUnlockedRef.current = onUnlocked
  }, [onUnlocked])
  useEffect(() => {
    if (!unlocked) return undefined
    const timer = setTimeout(() => onUnlockedRef.current(unlocked.rental), STAMP_MS)
    return () => clearTimeout(timer)
  }, [unlocked])

  async function unlock() {
    setError('')
    setRideLink(false)
    if (!navigator.onLine) {
      setError(OFFLINE)
      return
    }
    setBusy(true)
    try {
      const { data } = await client.post(`/bikes/${bike.bike_id}/unlock`, { qr_payload: bike.scanned })
      setUnlocked({ rental: data.rental, date: ticketDate(new Date()) })
    } catch (err) {
      setBusy(false)
      setError(unlockMessage(err, code))
      if (/active rental/i.test(err.response?.data?.error ?? '')) setRideLink(true)
    }
  }

  return (
    <section className="unlock">
      <h1>
        {free ? <>Ready to unlock <span className="headline-band">{code}</span></> : `${code} can’t be unlocked`}
      </h1>

      <Ticket
        className="unlock-ticket"
        stub={
          <p className="unlock-ticket__stub">
            <span className="unlock-ticket__stub-label">Code</span>
            <span className="number">{bike.scanned}</span>
          </p>
        }
      >
        <p className="unlock-ticket__label">Bike</p>
        <p className="unlock-ticket__code number">{code}</p>
        <dl className="unlock-ticket__facts">
          <div><dt>At</dt><dd>{station || (bike.dock_id ? '…' : 'Not at a station')}</dd></div>
          <div><dt>Status</dt><dd>{free ? 'Free to hire' : `It’s ${STATUS_PHRASE[bike.bike_status] ?? bike.bike_status}`}</dd></div>
        </dl>
        {unlocked && <Stamp word="Unlocked" date={unlocked.date} />}
      </Ticket>

      {error && (
        <p role="alert" className="error">
          {error} {rideLink && <Link to="/ride">Go to my ride</Link>}
        </p>
      )}

      <div className="unlock__actions">
        {free && (
          <button type="button" className="button unlock__go" onClick={unlock} disabled={busy} data-sound="none">
            {unlocked ? 'Unlocked' : busy ? 'Unlocking…' : 'Unlock bike'}
          </button>
        )}
        {!unlocked && (
          <button type="button" className="button button--ghost" onClick={onBack} disabled={busy}>
            {free ? 'Scan a different bike' : 'Find another bike'}
          </button>
        )}
      </div>
    </section>
  )
}

// Finds the bike for a code. A typed "qr-b002" is also tried as "QR-B002".
async function scan(qr) {
  try {
    return (await client.get(`/bikes/scan/${encodeURIComponent(qr)}`)).data
  } catch (err) {
    if (err.response?.status !== 404 || qr === qr.toUpperCase()) throw err
    return (await client.get(`/bikes/scan/${encodeURIComponent(qr.toUpperCase())}`)).data
  }
}

// The API's 4xx answers as plain sentences
function unlockMessage(err, code) {
  if (!err.response) return errorMessage(err)
  const status = err.response.status
  const text = err.response.data?.error ?? ''
  if (status === 400) return 'This code doesn’t match the bike. Scan the bike again.'
  if (status === 403) return 'Your account is blocked, so you can’t unlock bikes.'
  if (status === 404) return 'No bike has this code.'
  if (/active rental/i.test(text)) return 'You’re already on a ride.'
  const busy = text.match(/^Bike is (\w+)$/)
  if (busy) return `${code} is ${STATUS_PHRASE[busy[1]] ?? busy[1]} right now.`
  return errorMessage(err)
}
