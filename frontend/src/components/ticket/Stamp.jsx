import { useEffect } from 'react'
import { play } from '../../sound/sound.js'
import './ticket.css'

// When the stamper's rubber touches the ticket (keep in step with ticket.css)
const HIT_MS = 360

// A rubber stamper comes down on the ticket, thuds, lifts away and leaves the red
// "Admitted" mark (Login and Register). It only runs after the rider's own action.
export default function Stamp({ word = 'Admitted', date }) {
  useEffect(() => {
    // The one sound of the stamp, on the touch. Cancelled if the stamp goes away
    // first (React runs this twice in dev mode, so only one copy may play).
    return play('stamp', HIT_MS / 1000)
  }, [])

  return (
    <div className="stamp-moment">
      <div className="stamp" role="status">
        <span className="stamp__word">{word}</span>
        {date && <span className="stamp__date number">{date}</span>}
      </div>
      <Stamper />
    </div>
  )
}

// Side view of a rubber stamper: mustard knob and handle, ink block, red rubber
function Stamper() {
  return (
    <svg className="stamper" viewBox="0 0 200 172" aria-hidden="true" focusable="false">
      <g stroke="var(--color-ink)" strokeWidth="6" strokeLinejoin="round">
        <ellipse cx="100" cy="34" rx="44" ry="28" fill="var(--color-highlight)" />
        <rect x="80" y="58" width="40" height="56" fill="var(--color-highlight)" />
        <rect x="6" y="112" width="188" height="38" rx="6" fill="var(--color-ink)" />
        <rect x="14" y="150" width="172" height="16" fill="var(--color-accent)" />
      </g>
    </svg>
  )
}
