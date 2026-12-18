import { useEffect } from 'react'
import { play } from '../../sound/sound.js'
import './moments.css'

// When the jaws meet the ticket (keep in step with moments.css)
const HIT_MS = 380
// The snip in punch.mp3 is 82 ms into the file
const SOUND_LEAD_MS = 82

// A conductor's ticket punch comes in from the ticket's right edge with the paper
// between its jaws: the cutter above the paper, the die under it. It snaps shut,
// leaves a hole and the little paper disc falls away (Unlock).
// Put it inside the ticket's main part (position: relative). The hole is made
// EDGE px in from that box's right side.
// buzz: one short phone buzz on the bite. Phones without vibration just skip it.
const EDGE = 58

export default function Punch({ buzz = false }) {
  useEffect(() => play('punch', (HIT_MS - SOUND_LEAD_MS) / 1000), [])

  useEffect(() => {
    if (!buzz) return undefined
    const timer = setTimeout(() => navigator.vibrate?.(50), HIT_MS)
    return () => clearTimeout(timer)
  }, [buzz])

  return (
    <div className="punch-moment" style={{ left: `calc(100% - ${EDGE}px)` }} role="status" aria-label="Ticket punched">
      {/* The lower arm is under the paper: only the part past the ticket's edge shows */}
      <div className="punch-under" style={{ left: `${EDGE + 3}px` }}>
        <svg className="ticket-punch" viewBox="0 0 226 120" aria-hidden="true" focusable="false" style={{ left: `${-EDGE - 3 - 16}px` }}>
          <g stroke="var(--color-ink)" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
            <g className="ticket-punch__lower">
              <path d="M126 62 L214 92 Q220 100 210 106 L118 74 Z" fill="var(--color-highlight)" />
              <path d="M8 63 L124 60 L120 74 L8 72 Z" fill="var(--color-ink)" />
            </g>
          </g>
        </svg>
      </div>

      <span className="punch-hole" />
      <span className="punch-chad" />

      {/* The upper arm and the pivot are over the paper */}
      <svg className="ticket-punch ticket-punch--over" viewBox="0 0 226 120" aria-hidden="true" focusable="false">
        <g stroke="var(--color-ink)" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          <g className="ticket-punch__upper">
            <path d="M126 60 L214 30 Q220 22 210 16 L118 48 Z" fill="var(--color-highlight)" />
            <path d="M14 52 L120 48 L124 60 L14 59 Z" fill="var(--color-ink)" />
            {/* the round cutter that goes through the paper */}
            <rect x="9" y="45" width="18" height="15" rx="3" fill="var(--color-accent)" />
          </g>
          <circle cx="121" cy="61" r="8" fill="var(--color-surface-2)" />
        </g>
      </svg>
    </div>
  )
}
