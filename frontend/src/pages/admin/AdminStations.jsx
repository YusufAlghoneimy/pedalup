import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import client, { errorMessage } from '../../api/client.js'
import usePolling from '../../hooks/usePolling.js'
import CampusMap from '../../components/map/CampusMap.jsx'
import { CAMPUS_BOUNDS, toLngLat } from '../../components/map/campus.js'
import { countWords } from './adminHelpers.js'
import './admin.css'
import Icon from '../../components/icons/Icon.jsx'
import './AdminStations.css'
import LoadingRows from '../../components/LoadingRows.jsx'
import Select from '../../components/Select.jsx'
import SteadyText from '../../components/SteadyText.jsx'
import { NewBurst } from '../../components/doodle/Bits.jsx'

// Manage stations (US-022, US-025): every station on the map and in a list,
// and a form to add one. Clicking the map puts the new station's pin there.

const loadStations = () => client.get('/stations').then((res) => res.data)

const EMPTY_FORM = { name: '', type: 'campus', lat: '', lng: '', docks: '6' }
const TYPE_LABEL = { campus: 'Campus', hub: 'Hub' }

function insideCampus(lng, lat) {
  const [[west, south], [east, north]] = CAMPUS_BOUNDS
  return lng >= west && lng <= east && lat >= south && lat <= north
}

export default function AdminStations() {
  const { data, error, refresh } = usePolling(loadStations, 30000)
  const [searchParams] = useSearchParams()
  const [selected, setSelected] = useState(() => {
    const id = Number(searchParams.get('station'))
    return id ? { type: 'station', id } : null
  })
  const [focus, setFocus] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [added, setAdded] = useState(null)
  const [busy, setBusy] = useState(false)
  const mapRef = useRef(null)

  const stations = useMemo(() => data ?? [], [data])
  const docks = stations.reduce((sum, s) => sum + Number(s.total_docks), 0)

  // The station being added shows as its own pin while the form is filled in
  const lat = Number(form.lat)
  const lng = Number(form.lng)
  const hasSpot = form.lat !== '' && form.lng !== '' && Number.isFinite(lat) && Number.isFinite(lng)
  const draft = hasSpot
    ? { station_id: 'new', station_name: form.name.trim() || 'New station', latitude: lat, longitude: lng, free_bikes: 0, total_docks: Number(form.docks) || 0 }
    : null
  const pins = draft ? [...stations, draft] : stations

  const set = (key) => (event) => {
    setForm((old) => ({ ...old, [key]: event.target.value }))
    setFormError('')
    setAdded(null)
  }

  function placeAt({ lng: newLng, lat: newLat }) {
    setForm((old) => ({ ...old, lng: newLng.toFixed(6), lat: newLat.toFixed(6) }))
    setSelected({ type: 'station', id: 'new' })
    setFormError('')
    setAdded(null)
  }

  function pick(station) {
    setSelected({ type: 'station', id: station.station_id })
    const spot = toLngLat(station)
    if (spot) setFocus(spot)
    mapRef.current?.scrollIntoView({ block: 'start' })
  }

  async function add(event) {
    event.preventDefault()
    const name = form.name.trim()
    const total = Number(form.docks)
    if (!name) return setFormError('Give the station a name, so riders can find it.')
    if (!hasSpot) return setFormError('Click the map where the station stands.')
    if (!insideCampus(lng, lat)) return setFormError('That spot is outside the GIU campus.')
    if (!Number.isInteger(total) || total < 1 || total > 40) return setFormError('A station has between 1 and 40 docks.')
    if (stations.some((s) => s.station_name.toLowerCase() === name.toLowerCase()))
      return setFormError(`There is already a station called ${name}.`)

    setBusy(true)
    try {
      const res = await client.post('/stations', {
        station_name: name, station_type: form.type, latitude: lat, longitude: lng, total_docks: total,
      })
      setAdded(res.data)
      setForm(EMPTY_FORM)
      await refresh()
      setSelected({ type: 'station', id: res.data.station_id })
    } catch (err) {
      setFormError(err.response?.status === 409 ? `There is already a station called ${name}.` : errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (!data) {
    return (
      <section className="admin-page">
        <h1>Stations</h1>
        {error ? <p role="alert" className="error">{error}</p> : <LoadingRows rows={5} label="Loading the stations…" />}
      </section>
    )
  }

  return (
    <section className="admin-page screen">
      <h1><span className="headline-band">{countWords(stations.length, 'station')}</span> and {docks} docks on campus</h1>
      {error && <p role="alert" className="error">{error}</p>}

      <div className="admin-split split" ref={mapRef}>
        <CampusMap
          stations={pins}
          selected={selected}
          onSelect={({ id }) => setSelected({ type: 'station', id })}
          onMapClick={placeAt}
          focus={focus}
          height="560px"
          className="admin-stations__map"
        />

        <div className="split__side">
          <aside className="card card--flat admin-panel">
            <h2>Add a station</h2>
            {added && (
              <p className="admin-ok" role="status">
                {added.station_name} is on the map with {countWords(Number(added.total_docks), 'empty dock').toLowerCase()}.
              </p>
            )}
            <form onSubmit={add} noValidate>
              <label className="field">
                Name
                <input value={form.name} onChange={set('name')} maxLength={100} />
              </label>
              <div className="field">
                <span>Type</span>
                <Select
                  label="Type"
                  value={form.type}
                  onChange={(value) => set('type')({ target: { value } })}
                  options={[{ value: 'campus', label: 'Campus' }, { value: 'hub', label: 'Hub' }]}
                />
              </div>
              <div className="admin-stations__spot">
                <p className="field admin-stations__spot-title">Where</p>
                <p className={`map-hint${hasSpot ? ' map-hint--done' : ''}`}>
                  <Icon name={hasSpot ? 'tick' : 'pin'} size={38} />
                  <span>{hasSpot ? 'pin placed! click the map again to move it' : 'click the map where the station stands, and a pin drops there'}</span>
                </p>
                <div className="admin-stations__coords">
                  <label className="field">
                    Latitude
                    <input inputMode="decimal" value={form.lat} onChange={set('lat')} />
                  </label>
                  <label className="field">
                    Longitude
                    <input inputMode="decimal" value={form.lng} onChange={set('lng')} />
                  </label>
                </div>
              </div>
              <label className="field">
                Docks
                <input type="number" min="1" max="40" value={form.docks} onChange={set('docks')} />
              </label>
              {formError && <p role="alert" className="error">{formError}</p>}
              <button type="submit" className="button button--dark" disabled={busy}>
                <SteadyText options={['Add station', 'Adding…']} show={busy ? 1 : 0} />
              </button>
            </form>
          </aside>

          <ul className="admin-list">
            {stations.map((station) => {
              const isPicked = selected?.type === 'station' && selected.id === station.station_id
              return (
                <li key={station.station_id}>
                  <button
                    type="button"
                    className={`admin-row admin-stations__row${isPicked ? ' admin-row--picked' : ''}`}
                    aria-pressed={isPicked}
                    data-sound="none"
                    onClick={() => pick(station)}
                  >
                    <span>
                      <span className="admin-row__name">{station.station_name}</span>{' '}
                      <span className="pill">{TYPE_LABEL[station.station_type] ?? station.station_type}</span>
                      {added?.station_id === station.station_id && <> <NewBurst /></>}
                    </span>
                    <span className="admin-row__fact">
                      <span className="number admin-stations__free">{station.free_bikes}</span> free {station.free_bikes === 1 ? 'bike' : 'bikes'}
                    </span>
                    <span className="admin-row__fact">{station.docks_available} of {station.total_docks} docks free</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
