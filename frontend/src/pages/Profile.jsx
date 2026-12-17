import { useEffect, useState } from 'react'
import client, { errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import Ticket from '../components/ticket/Ticket.jsx'
import './Profile.css'

// The three totals from GET /api/users/me/stats
const STATS = [
  { key: 'total_km', label: 'Distance ridden', unit: 'km', digits: 1 },
  { key: 'co2_kg', label: 'CO₂ saved', unit: 'kg', digits: 2 },
  { key: 'kcal', label: 'Calories burned', unit: 'kcal', digits: 0 },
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

  // Load the profile and the totals separately, so one failing doesn't hide the other
  useEffect(() => {
    let active = true
    client.get('/users/me')
      .then(({ data }) => active && setProfile(data))
      .catch((err) => active && setProfileError(errorMessage(err)))
    client.get('/users/me/stats')
      .then(({ data }) => active && setStats(data))
      .catch((err) => active && setStatsError(errorMessage(err)))
    return () => { active = false }
  }, [])

  const km = stats ? formatNumber(stats.total_km, 1) : null
  let headline = 'Your profile'
  if (stats && Number(stats.total_km) > 0) headline = <><span className="headline-band">{km} km</span> ridden so far</>
  else if (stats) headline = 'No rides yet'

  return (
    <div className="profile">
      <h1>{headline}</h1>

      {statsError && <p role="alert" className="error">{statsError}</p>}
      <div className="profile__stats" aria-busy={!stats && !statsError}>
        {STATS.map(({ key, label, unit, digits }) => (
          <section key={key} className="card profile-stat">
            <h2 className="profile-stat__label">{label}</h2>
            <p className="profile-stat__value">
              <span className="number">{stats ? formatNumber(stats[key], digits) : '\u00a0'}</span>
              {stats && <span className="profile-stat__unit">{unit}</span>}
            </p>
          </section>
        ))}
      </div>

      {profileError
        ? <p role="alert" className="error">{profileError}</p>
        : <RiderPass profile={profile} onSaved={setProfile} />}
    </div>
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
            {copy === 'copied' ? 'Copied' : 'Copy code'}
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
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <span className="rider-pass__saved" role="status">{saved ? 'Saved' : ''}</span>
          </div>
        </fieldset>
      </form>
    </Ticket>
  )
}
