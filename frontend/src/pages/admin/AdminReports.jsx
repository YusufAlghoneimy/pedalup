import { useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../../api/client.js'
import usePolling from '../../hooks/usePolling.js'
import { countWords, reportAbout, shortTime } from './adminHelpers.js'
import './admin.css'
import './AdminReports.css'
import LoadingRows from '../../components/LoadingRows.jsx'
import StickyNote from '../../components/deco/StickyNote.jsx'
import Icon from '../../components/icons/Icon.jsx'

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
  const [now] = useState(() => Date.now()) // for "waiting 2 days"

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

      <ReportFacts reports={data} now={now} />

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
                <p className="admin-reports__text">
                  <span>{report.description}</span>
                  <ReportNote report={report} now={now} />
                </p>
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

// A handwritten word or two about where a report is, with a moving icon
const NOTE = { open: 'bell', in_progress: 'look', resolved: 'tick', closed: 'moon' }
function ReportNote({ report, now }) {
  const days = Math.floor((now - new Date(report.time_stamp).getTime()) / 86400000)
  const words = {
    open: days < 1 ? 'new today' : `waiting ${days} ${days === 1 ? 'day' : 'days'}`,
    in_progress: 'being looked at',
    resolved: 'fixed',
    closed: 'closed',
  }[report.status]
  if (!words) return null
  return (
    <span className={`row-note${report.status === 'open' && days >= 2 ? ' row-note--red' : ''}`} aria-hidden="true">
      <Icon name={NOTE[report.status]} size={28} />
      {words}
    </span>
  )
}

// Three notes above the list, worked out from the reports themselves
function ReportFacts({ reports, now }) {
  if (reports.length === 0) return null
  const open = reports.filter((r) => r.status === 'open')
  // what has the most open reports
  const tally = new Map()
  for (const r of open) { const key = reportAbout(r); tally.set(key, (tally.get(key) ?? 0) + 1) }
  const [worst, worstCount] = [...tally.entries()].sort((a, b) => b[1] - a[1])[0] ?? ['nothing', 0]
  const oldest = open.slice().sort((a, b) => new Date(a.time_stamp) - new Date(b.time_stamp))[0]
  const oldestDays = oldest ? Math.floor((now - new Date(oldest.time_stamp).getTime()) / 86400000) : 0
  const done = reports.filter((r) => r.status === 'resolved' || r.status === 'closed').length
  return (
    <div className="admin-reports__facts">
      <StickyNote tilt={-1.5} notes={[{ icon: 'bell', title: 'Most reported', text: worstCount ? `${worst}, ${worstCount} open ${worstCount === 1 ? 'report' : 'reports'}` : 'nothing is open right now' }]} />
      <StickyNote tilt={1.2} tone="pink" notes={[{ icon: 'watch', title: 'Waiting longest', text: oldest ? `${oldest.reference_number}, ${oldestDays < 1 ? 'since today' : `${oldestDays} ${oldestDays === 1 ? 'day' : 'days'}`}` : 'no report is waiting' }]} />
      <StickyNote tilt={-1} tone="paper" notes={[{ icon: 'tick', title: 'Sorted', text: `${done} of ${reports.length} ${reports.length === 1 ? 'report' : 'reports'} fixed or closed` }]} />
    </div>
  )
}
