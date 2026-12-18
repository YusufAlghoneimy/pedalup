import useOnline from '../../hooks/useOnline.js'
import SteadyText from '../SteadyText.jsx'
import Icon from '../icons/Icon.jsx'

/*
  The dark bar on top of a map: title, "LIVE" time, filter pills and Refresh.
  Offline it says "Saved copy" instead, because the data is the last copy the app saved.

  <MapBar
    updatedAt={updatedAt}                        // a Date, from usePolling
    filters={[{ key: 'all', label: 'All bikes', count: 8 }, ...]}   // optional
    activeFilter="all"
    onFilter={(key) => ...}
    onRefresh={refresh}                          // optional
    busy={loading}
  />
*/
export default function MapBar({
  title = 'Campus map',
  updatedAt = null,
  filters = [],
  activeFilter,
  onFilter,
  onRefresh,
  busy = false,
}) {
  const online = useOnline()
  const time = updatedAt
    ? updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div className="map-bar">
      <h2 className="map-bar__title">{title}</h2>
      {online && time && <span className="pill pill--red map-bar__live"><Icon name={isDay() ? 'sun' : 'moon'} size={16} /> Live · {time}</span>}
      {!online && <span className="pill pill--mustard map-bar__live">Saved copy</span>}

      {filters.length > 0 && (
        <div className="map-bar__filters" role="group" aria-label="Show on map">
          {filters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              className={`pill map-bar__filter${filter.key === activeFilter ? ' map-bar__filter--active' : ''}`}
              aria-pressed={filter.key === activeFilter}
              onClick={() => onFilter?.(filter.key)}
            >
              {filter.label}
              {filter.count != null && <span className="number">{filter.count}</span>}
            </button>
          ))}
        </div>
      )}

      {onRefresh && (
        // Both words sit in the same spot and only one shows, so the button keeps one width
        // and doesn't jump while it refreshes
        <button type="button" className="button button--highlight button--small map-bar__refresh" onClick={onRefresh} disabled={busy} aria-busy={busy}>
          <SteadyText options={['Refresh', 'Refreshing…']} show={busy ? 1 : 0} />
        </button>
      )}
    </div>
  )
}

// A sun by day, a moon at night, beside the Live time (by this device's clock)
const isDay = () => { const h = new Date().getHours(); return h >= 6 && h < 18 }
