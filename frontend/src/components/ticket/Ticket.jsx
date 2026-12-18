import { useLayoutEffect, useRef } from 'react'
import './ticket.css'

// A box-office ticket: a paper card, a row of punched holes with a notch on each side,
// and a small stub under it. Login, Register, Profile and a few others use it.
// children = the main part of the ticket, stub = the small part under the holes (optional).
// The two notches are real holes cut out of the paper and its shadow (ticket.css), so
// whatever is behind the ticket shows through them. The ticket tells its CSS where the
// tear line is (--tear-y).
export default function Ticket({ children, stub, className = '' }) {
  const ticket = useRef(null)
  const tear = useRef(null)
  useLayoutEffect(() => {
    const el = ticket.current
    const line = tear.current
    if (!el || !line) return undefined
    const place = () => el.style.setProperty('--tear-y', `${line.offsetTop + el.clientTop}px`)
    place()
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null
    watch?.observe(el)
    return () => watch?.disconnect()
  }, [stub])
  return (
    <div ref={ticket} className={`ticket${stub ? ' ticket--notched' : ''} ${className}`.trim()}>
      <div className="ticket__main">{children}</div>
      {stub && (
        <>
          <div ref={tear} className="ticket__tear" aria-hidden="true">
            <Notch side="left" />
            <Notch side="right" />
          </div>
          <div className="ticket__stub">{stub}</div>
        </>
      )}
    </div>
  )
}

// Keep in step with ticket.css (.ticket__notch, and the holes' radius 11px) and tokens.css
// (--border-width)
const R = 11 // radius of the bite
const B = 3 // the ticket's border
const C = R + B / 2 // the border runs along this circle

// The border round one bite. x = 0 is the ticket's outer edge; the hole itself is cut out
// by the ticket's mask, so this draws only the line round it, on the paper's side.
function Notch({ side }) {
  const left = side === 'left'
  const w = R + B
  return (
    <svg
      className={`ticket__notch ticket__notch--${side}`}
      width={w} height={2 * (R + B)}
      viewBox={`${left ? 0 : -w} ${-(R + B)} ${w} ${2 * (R + B)}`}
      focusable="false"
    >
      <circle cx="0" cy="0" r={C} fill="none" stroke="var(--color-ink)" strokeWidth={B} />
    </svg>
  )
}
