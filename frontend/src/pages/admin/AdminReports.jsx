import { useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../../api/client.js'
import usePolling from '../../hooks/usePolling.js'
import { countWords, reportAbout, shortTime } from './adminHelpers.js'
import './admin.css'
import './AdminReports.css'
import LoadingRows from '../../components/LoadingRows.jsx'

// Damage reports (US-027): every report riders sent, newest first, with a filter by status.
// The API has no way to change a report's status yet, so this page only lists them.

const loadReports = () => client.get('/reports').then((res) => res.data)

const STATUS = {
  open: { label: 'Open', pill: 'pill pill--red' },
  in_progress: { label: 'In progress', pill: 'pill pill--mustard' },
  resolved: { label: 'Resolved', pill: 'pill' },
  closed: { label: 'Closed', pill: 'pill' },
}
const FILTERS = ['all', 'open', 'in_progress', 'resolved', 'closed']

export default function AdminReports() {
  const { data, error, refresh } = usePolling(loadReports, 30000)
  const [filter, setFilter] = useState('all')

  if (!data) {
    return (
      <section className="admin-page">
        <h1>Damage reports</h1>
        {error ? (
          <p role="alert" className="error">
            {error}{' '}
            <button type="button" className="button button--ghost button--small" onClick={refresh}>Try again</button>
          </p>
        ) : (
          <LoadingRows rows={4} label="Loading the reports…" />
        )}
      </section>
    )
  }

  const count = (key) => (key === 'all' ? data.length : data.filter((r) => r.status === key).length)
  const shown = filter === 'all' ? data : data.filter((r) => r.status === filter)
  const open = count('open')

  return (
    <section className="admin-page">
      <h1>
        {open > 0
          ? <><span className="headline-band">{countWords(open, 'damage report')}</span> {open === 1 ? 'is' : 'are'} open</>
          : <>No damage reports are <span className="headline-band">open</span></>}
      </h1>
      {error && <p role="alert" className="error">{error}</p>}

      <div className="admin-filters" role="group" aria-label="Show reports">
        {FILTERS.map((key) => (
          <button
            key={key}
            type="button"
            className={`pill admin-filter${filter === key ? ' admin-filter--active' : ''}`}
            aria-pressed={filter === key}
            data-sound="none"
            onClick={() => setFilter(key)}
          >
            {key === 'all' ? 'All' : STATUS[key].label}<span className="number">{count(key)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="card card--flat admin-empty muted">
          {data.length === 0 ? 'No rider has sent a report yet.' : `No ${STATUS[filter].label.toLowerCase()} reports.`}
        </p>
      ) : (
        <ul className="admin-list">
          {shown.map((report) => (
            <li key={report.complaint_id} className="admin-row admin-reports__row">
              <div className="admin-reports__ref">
                <span className="number admin-reports__number">{report.reference_number}</span>
                <span className={STATUS[report.status]?.pill ?? 'pill'}>{STATUS[report.status]?.label ?? report.status}</span>
              </div>
              <div className="admin-reports__body">
                <p className="admin-row__name">
                  {report.bike_id
                    ? <Link to={`/admin/bikes?bike=${report.bike_id}`} data-sound="none">{reportAbout(report)}</Link>
                    : <Link to={`/admin/stations?station=${report.station_id}`} data-sound="none">{reportAbout(report)}</Link>}
                </p>
                <p className="admin-reports__text">{report.description}</p>
              </div>
              <div className="admin-reports__meta">
                <p>{shortTime(report.time_stamp)}</p>
                <p className="muted">{report.rider_email}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
