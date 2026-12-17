/*
  The dark bar on top of a map: title, "LIVE" time, filter pills and Refresh.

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
  const time = updatedAt
    ? updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div className="map-bar">
      <h2 className="map-bar__title">{title}</h2>
      {time && <span className="pill pill--red map-bar__live">Live · {time}</span>}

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
        <button type="button" className="button button--highlight button--small map-bar__refresh" onClick={onRefresh} disabled={busy}>
          {busy ? 'Refreshing…' : 'Refresh'}
        </button>
      )}
    </div>
  )
}
