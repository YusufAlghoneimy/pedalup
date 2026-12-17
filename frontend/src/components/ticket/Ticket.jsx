import { useId } from 'react'
import './ticket.css'

// A box-office ticket: a paper card, a row of punched holes with a notch on each side,
// and a small stub under it. Login, Register and Profile use it.
// children = the main part of the ticket, stub = the small part under the holes (optional).
export default function Ticket({ children, stub, className = '' }) {
  return (
    <div className={`ticket ${className}`.trim()}>
      <div className="ticket__main">{children}</div>
      {stub && (
        <>
          <div className="ticket__tear" aria-hidden="true">
            <Notch side="left" />
            <Notch side="right" />
          </div>
          <div className="ticket__stub">{stub}</div>
        </>
      )}
    </div>
  )
}

// Keep in step with ticket.css (.ticket__notch top = -(R + B)) and tokens.css (--border-width, --shadow)
const R = 11 // radius of the bite
const B = 3 // the ticket's border
const S = 5 // the ticket's shadow offset (right and down)
const C = R + B / 2 // the border runs along this circle
const X = 2 // each notch reaches 2px past the edge (and the shadow), so no sliver shows at any zoom

// One half-circle bite into the ticket's edge. x = 0 is the ticket's outer edge.
// The border follows the bite and meets the straight edge exactly. On the right,
// the border and the shadow next to it form one dark edge, and the same circle
// is cut through all of it, so both bites look the same. The hole is one whole
// circle (no halves meeting), so no hairline shows at any zoom.
function Notch({ side }) {
  const id = useId()
  const left = side === 'left'
  const w = R + B + X + (left ? 0 : S)
  const x0 = left ? -X : -(R + B)
  return (
    <svg
      className={`ticket__notch ticket__notch--${side}`}
      width={w} height={2 * (R + B) + (left ? 0 : S)}
      viewBox={`${x0} ${-(R + B)} ${w} ${2 * (R + B) + (left ? 0 : S)}`}
      focusable="false"
    >
      <defs>
        <clipPath id={id + 'in'}>
          <rect x={left ? 0 : -(R + B)} y={-(R + B)} width={R + B} height={2 * (R + B)} />
        </clipPath>
      </defs>
      {/* The hole: one page-coloured circle, drawn whole, so there is no seam in it */}
      <circle cx="0" cy="0" r={R} fill="var(--color-bg)" />
      {/* The border around the hole, only on the ticket's side of the edge */}
      <circle
        cx="0" cy="0" r={C}
        fill="none" stroke="var(--color-ink)" strokeWidth={B}
        clipPath={`url(#${id}in)`}
      />
    </svg>
  )
}
