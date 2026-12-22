import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client, { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import Ticket from '../components/ticket/Ticket.jsx'
import CountUp from '../components/CountUp.jsx'
import './Profile.css'
import SteadyText from '../components/SteadyText.jsx'
import { toast } from 'sonner'
import { DrawnTick } from '../components/doodle/Bits.jsx'
import Icon from '../components/icons/Icon.jsx'
import Badges from '../components/deco/Badges.jsx'
import Odometer from '../components/deco/Odometer.jsx'
import StickyNote from '../components/deco/StickyNote.jsx'

// The three totals from GET /api/users/me/stats
const STATS = [
  { key: 'total_km', label: 'Distance ridden', unit: 'km', digits: 1, icon: 'route' },
  { key: 'co2_kg', label: 'CO₂ saved', unit: 'kg', digits: 2, icon: 'leaf' },
  { key: 'kcal', label: 'Calories burned', unit: 'kcal', digits: 0, icon: 'flame' },
]

const formatNumber = (value, digits) =>
  Number(value || 0).toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })

// US-021. Riders see their totals and their rider pass (name, phone, referral code).
// Admins have no rider profile, so they get a short note instead.
export default function Profile() {
  const { user } = useAuth()
  if (user.role === 'admin') return <AdminProfile email={user.email} />
  return <RiderProfile />
}

function AdminProfile({ email }) {
  return (
    <section className="card profile-admin">
      <h1>Admin account</h1>
      <p>{email}</p>
      <p className="muted">Admin accounts have no rider profile or ride totals.</p>
    </section>
  )
}

function RiderProfile() {
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState('')
  const [rides, setRides] = useState(null) // finished rides, newest first

  // Load the profile and the totals separately, so one failing doesn't hide the other
  useEffect(() => {
    let active = true
    client.get('/users/me')
      .then(({ data }) => active && setProfile(data))
      .catch((err) => active && setProfileError(errorMessage(err)))
    client.get('/users/me/stats')
      .then(({ data }) => active && setStats(data))
      .catch((err) => active && setStatsError(errorMessage(err)))
    client.get('/rentals/history')
      .then(({ data }) => active && setRides(data.filter((r) => r.session_status === 'completed')))
      .catch(() => active && setRides([]))
    return () => { active = false }
  }, [])

  const km = stats ? formatNumber(stats.total_km, 1) : null
  let headline = 'Your profile'
  if (stats && Number(stats.total_km) > 0) headline = <><span className="headline-band">{km} km</span> ridden so far</>
  else if (stats) headline = <><span className="headline-band">0 km</span> ridden so far</>

  return (
    <div className="profile">
      <h1>{headline}</h1>

      {statsError && <p role="alert" className="error">{statsError}</p>}
      <div className="profile__stats" aria-busy={!stats && !statsError}>
        {STATS.map(({ key, label, unit, digits, icon }) => (
          <section key={key} className="card profile-stat">
            <Icon name={icon} size={30} className="ride-stat__icon" />
            <h2 className="profile-stat__label">{label}</h2>
            <p className="profile-stat__value">
              {key === 'total_km' && stats
                ? <Odometer value={stats.total_km} digits={1} />
                : <span className="number">{stats ? <CountUp value={stats[key]} digits={digits} /> : '\u00a0'}</span>}
              {stats && <span className="profile-stat__unit">{unit}</span>}
            </p>
          </section>
        ))}
      </div>

      <div className="profile__lower">
        {profileError
          ? <p role="alert" className="error">{profileError}</p>
          : (
            <div className="profile__main">
              <RiderPass profile={profile} onSaved={setProfile} />
              <StickyNote
                tilt={-1.5}
                notes={[
                  { icon: 'ticket', title: 'Bring a friend', text: 'share your referral code from the rider pass' },
                  { icon: 'leaf', title: 'Every km counts', text: 'about 120 g of CO₂ stays out of the air' },
                  { icon: 'flame', title: 'Warm up', text: 'every km you ride burns about 30 kcal' },
                ]}
              />
            </div>
          )}
        <div className="profile__side">
          <RecentRides rides={rides} />
          {stats && rides && (
            <section className="card profile-medals">
              <h2>Your medals</h2>
              <Badges badges={medals(stats, rides)} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

// Medals earned by riding, worked out from the totals and the ride history
function medals(stats, rides) {
  const count = rides.length
  const km = Number(stats.total_km) || 0
  const co2 = (Number(stats.co2_kg) || 0)
  const kcal = Number(stats.kcal) || 0
  const hour = (r) => new Date(r.start_time).getHours()
  const places = new Set(rides.flatMap((r) => [r.start_station, r.end_station]).filter(Boolean))
  const left = (n, unit, digits = 0) => `${n.toFixed(digits)} ${unit} to go`
  return [
    { id: 'first', name: 'First ride', mark: '1', won: count >= 1, how: 'take your first ride' },
    { id: 'five', name: 'Five rides', mark: '5', colour: 'red', won: count >= 5, how: `${5 - count} ${5 - count === 1 ? 'ride' : 'rides'} to go` },
    { id: 'ten-km', name: '10 km club', mark: '10K', won: km >= 10, how: left(10 - km, 'km', 1) },
    { id: 'co2', name: 'Clean air', mark: 'CO₂', colour: 'green', won: co2 >= 1, how: left(1 - co2, 'kg CO₂', 2) },
    { id: 'kcal', name: 'Burner', mark: '500', colour: 'red', won: kcal >= 500, how: left(500 - kcal, 'kcal') },
    { id: 'early', name: 'Early bird', mark: 'AM', won: rides.some((r) => hour(r) < 9), how: 'ride before 9 am' },
    { id: 'night', name: 'Night owl', mark: 'PM', colour: 'red', won: rides.some((r) => hour(r) >= 20), how: 'ride after 8 pm' },
    { id: 'explorer', name: 'Explorer', mark: places.size >= 3 ? '3+' : String(places.size), colour: 'green', won: places.size >= 3, how: `visit ${3 - places.size} more ${3 - places.size === 1 ? 'station' : 'stations'}` },
  ]
}

// Beside the rider pass: the last three rides, with a link to the full history
function RecentRides({ rides: all }) {
  if (all === null) return null
  const rides = all.slice(0, 3)
  return (
    <section className="card recent-rides">
      <h2>Recent rides</h2>
      {rides.length === 0 ? (
        <>
          <p className="muted">Your rides will show here.</p>
          <Link className="button" to="/stations">Find a bike</Link>
        </>
      ) : (
        <>
          <ul>
            {rides.map((ride) => (
              <li key={ride.session_id}>
                <span className="recent-rides__route">{ride.start_station} to {ride.end_station}</span>
                <span className="recent-rides__when muted">
                  {new Date(ride.start_time).toLocaleDateString([], { day: 'numeric', month: 'short' })}
                </span>
                <span className="recent-rides__km number">
                  {ride.distance_km != null ? `${Number(ride.distance_km).toFixed(1)} km` : `${ride.duration_minutes ?? 0} min`}
                </span>
              </li>
            ))}
          </ul>
          <Link className="button button--ghost button--small" to="/history">All rides</Link>
        </>
      )}
    </section>
  )
}

// The rider's pass: a ticket with name and phone you can edit, and the referral code on the stub
function RiderPass({ profile, onSaved }) {
  const loading = !profile
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loadedFor, setLoadedFor] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [copy, setCopy] = useState('') // '', 'copied' or 'failed'

  // Fill the boxes once the profile arrives
  if (profile && loadedFor !== profile.rider_id) {
    setLoadedFor(profile.rider_id)
    setName(profile.full_name || '')
    setPhone(profile.phone || '')
  }

  // Only send what changed; the API takes { name, phone } and answers with full_name
  const changes = {}
  if (profile && name.trim() !== (profile.full_name || '')) changes.name = name.trim()
  if (profile && phone.trim() !== (profile.phone || '')) changes.phone = phone.trim()
  const hasChanges = Object.keys(changes).length > 0

  function edit(setter) {
    return (event) => {
      setter(event.target.value)
      setSaved(false)
      setError('')
    }
  }

  async function handleSave(event) {
    event.preventDefault()
    if (changes.name === '' || changes.phone === '') {
      setError(changes.name === '' ? 'Your name can’t be left empty.' : 'Your phone number can’t be left empty.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { data } = await client.patch('/users/me', changes)
      onSaved({ ...profile, ...data })
      setName(data.full_name || '')
      setPhone(data.phone || '')
      setSaved(true)
      toast('Rider pass updated', { description: [data.full_name, data.phone].filter(Boolean).join(' · ') })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(profile.referral_code)
      setCopy('copied')
      toast('Referral code copied', { description: profile.referral_code })
    } catch {
      setCopy('failed')
    }
  }

  return (
    <Ticket
      className="rider-pass"
      stub={
        <>
          <div className="rider-pass__code">
            <span className="rider-pass__code-label">Referral code</span>
            <span className="number ticket__stub-number rider-pass__code-value">
              {profile ? profile.referral_code : '\u00a0'}
            </span>
          </div>
          <button type="button" className="button button--ghost button--small" onClick={copyCode} disabled={loading}>
            <SteadyText options={['Copy code', 'Copied']} show={copy === 'copied' ? 1 : 0} />
          </button>
          {copy === 'failed' && <p className="field__hint rider-pass__copy-failed">Copying didn’t work. Select the code and copy it.</p>}
        </>
      }
    >
      <h2>Rider pass</h2>
      <p className="rider-pass__email">{profile ? profile.giu_email : '\u00a0'}</p>
      <form className="form rider-pass__form" onSubmit={handleSave}>
        <fieldset disabled={loading || saving}>
          <div className="field">
            <label htmlFor="profile-name">Full name</label>
            <input id="profile-name" autoComplete="name" maxLength={100} value={name} onChange={edit(setName)} />
          </div>
          <div className="field">
            <label htmlFor="profile-phone">Phone</label>
            <input id="profile-phone" type="tel" autoComplete="tel" maxLength={20} value={phone} onChange={edit(setPhone)} />
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="rider-pass__actions">
            <button type="submit" className="button" disabled={!hasChanges}>
              <SteadyText options={['Save changes', 'Saving…']} show={saving ? 1 : 0} />
            </button>
            <span className="rider-pass__saved" role="status">{saved && <><DrawnTick /> Saved</>}</span>
          </div>
        </fieldset>
      </form>
    </Ticket>
  )
}
