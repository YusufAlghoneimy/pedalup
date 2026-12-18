import './LoadingRows.css'

// Line lengths for the placeholder rows, so they look like real rows of text
const WIDTHS = [64, 48, 72, 56, 40, 60]

// Grey placeholder rows while a list loads. They sit where the real rows will be,
// so the page does not jump when the data arrives. They do not move or shimmer.
// label is read out by screen readers ("Loading the bikes…").
export default function LoadingRows({ rows = 4, label = 'Loading…', tiles = false }) {
  if (tiles) {
    return (
      <div className="loading-tiles" role="status" aria-label={label}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="loading-tile" aria-hidden="true">
            <span className="loading-block loading-block--number" />
            <span className="loading-block loading-block--label" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="loading-rows" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="loading-row" aria-hidden="true">
          <span className="loading-block loading-block--code" />
          <span className="loading-block loading-block--line" style={{ width: `${WIDTHS[i % WIDTHS.length]}%` }} />
          <span className="loading-block loading-block--pill" />
        </div>
      ))}
    </div>
  )
}
