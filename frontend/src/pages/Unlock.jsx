import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import client, { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { bikeCode } from '../components/map/campus.js'
import Ticket from '../components/ticket/Ticket.jsx'
import Punch from '../components/moments/Punch.jsx'
import ScanSweep, { SWEEP_MS } from '../components/moments/ScanSweep.jsx'
import './Unlock.css'
import SteadyText from '../components/SteadyText.jsx'
import Annotate from '../components/Annotate.jsx'
import Icon from '../components/icons/Icon.jsx'
import StickyNote from '../components/deco/StickyNote.jsx'
import StepStrip from '../components/deco/StepStrip.jsx'
import Sprinkles from '../components/deco/Sprinkles.jsx'

// US-006 (scan the bike's QR code to unlock it) and US-007 (type the code when the camera fails).
// Find the bike by its code, show it on a ticket, then "Unlock bike" starts the ride and
// opens My ride. Opened as /unlock/:bikeId (from the Bikes page) it checks the code is that bike's.
const OFFLINE = 'You need the internet to unlock a bike.'
const READER_ID = 'unlock-qr-reader'
const PHOTO_READER_ID = 'unlock-qr-photo' // a hidden spot the photo reader needs
const STAMP_MS = 1300 // let the ticket punch bite before going to the ride

// How a status reads in a sentence: "B007 is in the workshop right now."
const STATUS_PHRASE = {
  in_use: 'out on a ride',
  maintenance: 'in the workshop',
  out_of_service: 'out of service',
}

// The notes and the strip that fill the page around the scanner and the ticket
const RIDE_STEPS = [
  { icon: 'lock', title: 'Unlock', text: 'scan the QR on the bike, or type its code' },
  { icon: 'bike', title: 'Ride', text: 'anywhere on campus, as long as you like' },
  { icon: 'pin', title: 'Drop it', text: 'at any station with a free dock' },
  { icon: 'receipt', title: 'Receipt', text: 'your time, km, CO₂ and calories' },
]
const RIDE_TIPS = [
  { icon: 'bell', title: 'Ring the bell', text: 'give it a ring before you set off' },
  { icon: 'heart', title: 'Ride kind', text: 'people walking on campus go first' },
  { icon: 'sun', title: 'Stay seen', text: 'keep to the bike lane, in the light' },
  { icon: 'route', title: 'Any station', text: 'drop it wherever there is a free dock' },
]
const CHECKS = [
  { icon: 'wrench', title: 'Squeeze the brakes', text: 'both should bite before the handle hits the bar' },
  { icon: 'bike', title: 'Spin the wheels', text: 'they should turn freely, tyres firm' },
  { icon: 'look', title: 'Something wrong?', text: 'pick another bike and report this one' },
]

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

      <div className="unlock__layout">
      <div className="unlock__ways">
        <Scanner onCode={findBike} disabled={finding} />

        <div className="unlock__side">
        <form
          className="card card--doodle unlock-way unlock-type"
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
        {!wanted && <FreeNow onPick={findBike} disabled={finding} />}
        </div>
      </div>
      <aside className="unlock__aside">
        <StickyNote notes={RIDE_TIPS} tilt={2} />
        <StickyNote notes={CHECKS} tone="paper" tilt={-2} />
      </aside>
      </div>
      <StepStrip title="How a ride goes" steps={RIDE_STEPS} />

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
  const [photoError, setPhotoError] = useState('')
  const [readingPhoto, setReadingPhoto] = useState(false)
  const [sweep, setSweep] = useState(0) // > 0 while the red line sweeps over a code just read
  const photoInputRef = useRef(null)
  const readRef = useRef(false) // the camera can report the same code a few times: use the first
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
    setPhotoError('')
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
          if (readRef.current) return
          readRef.current = true
          // The red line sweeps over the picture with a beep, then the bike opens
          setSweep(Date.now())
          setTimeout(() => {
            stop().then(() => setState('off'))
            setSweep(0)
            readRef.current = false
            onCodeRef.current(text)
          }, SWEEP_MS)
        },
        () => {}, // no code in this frame yet
      )
      setState('on')
    } catch {
      await stop()
      setState('failed')
    }
  }

  // US-007 extra: read the QR code from a photo (a saved picture, or a new one from the
  // phone's camera app). Useful when the live camera can't focus on the code.
  async function readPhoto(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same photo can be picked again
    if (!file) return
    setPhotoError('')
    if (!navigator.onLine) {
      setState('offline')
      return
    }
    await stop()
    setState('off')
    setReadingPhoto(true)
    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      const reader = new Html5Qrcode(PHOTO_READER_ID, { verbose: false })
      const text = await reader.scanFile(file, false)
      reader.clear()
      setSweep(Date.now())
      await new Promise((done) => setTimeout(done, SWEEP_MS))
      setSweep(0)
      onCodeRef.current(text)
    } catch {
      setPhotoError('No QR code found in this photo. Take it closer, with the whole code sharp and in frame.')
    } finally {
      setReadingPhoto(false)
    }
  }

  // Switch the camera off when the page closes
  useEffect(() => () => { stop() }, [])

  return (
    <div className="card unlock-way unlock-scan">
      <h2>Scan the QR code</h2>
      <div className={`unlock-scan__view unlock-scan__view--${state}`}>
        <div id={READER_ID} className="unlock-scan__reader" />
        {sweep > 0 && <ScanSweep key={sweep} />}
        {state !== 'on' && (
          <p className="unlock-scan__hint">
            {state === 'starting' && 'Starting the camera…'}
            {state === 'off' && 'Point the camera at the QR code on the bike.'}
            {state === 'failed' && 'The camera isn’t available. Type the code from the bike instead.'}
            {state === 'offline' && OFFLINE}
          </p>
        )}
      </div>
      <div className="unlock-scan__buttons">
        {state === 'on' ? (
          <button type="button" className="button button--ghost" onClick={() => stop().then(() => setState('off'))}>
            Stop camera
          </button>
        ) : (
          <button type="button" className="button button--dark" onClick={start} disabled={disabled || readingPhoto || state === 'starting'}>
            {state === 'failed' ? 'Try the camera again' : 'Start camera'}
          </button>
        )}
        <button
          type="button"
          className="button button--ghost"
          onClick={() => photoInputRef.current?.click()}
          disabled={disabled || readingPhoto}
        >
          {readingPhoto ? 'Reading the photo…' : 'Scan from a photo'}
        </button>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="unlock-scan__file"
          onChange={readPhoto}
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
      {photoError && <p role="alert" className="error unlock-scan__error">{photoError}</p>}
      <div id={PHOTO_READER_ID} hidden />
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

  // After the punch bites, go to the ride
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
      setUnlocked({ rental: data.rental })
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

      <div className="unlock__layout unlock__layout--ticket">
      <div className="unlock__main">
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
          <div><dt>Status</dt><dd>{free ? <Annotate type="underline" color="--color-highlight" strokeWidth={3} padding={1}>Free to hire</Annotate> : `It’s ${STATUS_PHRASE[bike.bike_status] ?? bike.bike_status}`}</dd></div>
        </dl>
        {unlocked && <Punch buzz />}
        <Sprinkles items={[
          { name: 'star', top: 18, right: 26, size: 34 },
          { name: 'sparkle', top: 62, right: 84, size: 22 },
          { name: 'heart', top: 104, right: 30, size: 30 },
        ]} />
        <span className="unlock-ticket__hello" aria-hidden="true">{free ? 'have a nice ride!' : 'sorry, not this one'}</span>
      </Ticket>

      {error && (
        <p role="alert" className="error">
          {error} {rideLink && <Link to="/ride">Go to my ride</Link>}
        </p>
      )}

      <div className="unlock__actions">
        {free && (
          <button type="button" className="button button--go unlock__go" onClick={unlock} disabled={busy} data-sound="none">
            <Icon name="rush" size={34} className="go-rush" /><Icon name="lock" size={20} light /> <SteadyText options={['Unlock bike', 'Unlocking…', 'Unlocked']} show={unlocked ? 2 : busy ? 1 : 0} />
          </button>
        )}
        {!unlocked && (
          <button type="button" className="button button--ghost" onClick={onBack} disabled={busy}>
            {free ? 'Scan a different bike' : 'Find another bike'}
          </button>
        )}
      </div>
      </div>
      <aside className="unlock__aside">
        <StickyNote notes={CHECKS} tone="paper" tilt={-2} />
        <StickyNote notes={RIDE_TIPS} tilt={2} />
      </aside>
      </div>
      <StepStrip title="How a ride goes" steps={RIDE_STEPS} />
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

// Beside the code box: the bikes free right now, so a rider standing at a station can
// pick theirs in one tap (it uses the code printed on that bike, like typing it).
function FreeNow({ onPick, disabled }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    let active = true
    Promise.all([client.get('/bikes'), client.get('/stations')])
      .then(([bikes, stations]) => {
        if (!active) return
        const names = new Map(stations.data.map((s) => [s.station_id, s.station_name]))
        setRows(bikes.data
          .filter((b) => b.bike_status === 'available')
          .slice(0, 4)
          .map((b) => ({ ...b, station: names.get(b.station_id) || 'On campus' })))
      })
      .catch(() => active && setRows([]))
    return () => { active = false }
  }, [])

  if (!rows?.length) return null
  return (
    <div className="card unlock-free">
      <h2>Free right now</h2>
      <ul>
        {rows.map((bike) => (
          <li key={bike.bike_id}>
            <span className="unlock-free__code number">{bikeCode(bike.bike_id)}</span>
            <span className="unlock-free__where">{bike.station}</span>
            <button type="button" className="button button--ghost button--small" disabled={disabled} onClick={() => onPick(bike.qr_code)}>
              Pick
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
