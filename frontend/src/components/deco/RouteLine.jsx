import Doodle from '../doodle/Doodle.jsx'
import './deco.css'

// A ride as a pen line from one station to the next: longer rides wander more. The little
// bike waits at the start and rides the line when you point at the row.
const W = 300, H = 46
function points(km, seed) {
  const bends = Math.max(2, Math.min(5, Math.round((km || 1) * 1.4)))
  const pts = [[16, 32]]
  for (let i = 1; i <= bends; i++) {
    const t = i / (bends + 1)
    pts.push([16 + t * (W - 40), 25 + (i % 2 ? -1 : 1) * (8 + ((seed * 7 + i * 5) % 6))])
  }
  pts.push([W - 24, 30])
  return pts
}
function smooth(pts) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]], mx = (a[0] + b[0]) / 2
    d += ` C ${mx} ${a[1]} ${mx} ${b[1]} ${b[0]} ${b[1]}`
  }
  return d
}

export default function RouteLine({ km, seed = 1 }) {
  const d = smooth(points(km, seed))
  return (
    <span className="route-line" aria-hidden="true">
      <Doodle width={W} height={H} deps={[d]} delay={250} gap={200} draw={(D) => {
        const { C } = D
        D.put(D.rc.path(d, { stroke: C.red, strokeWidth: 3, roughness: 0.9, seed }))
        D.circle(14, 32, 11, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.5 })
        D.line(W - 22, 32, W - 22, 5, { strokeWidth: 2.6 })
        D.poly([[W - 22, 5], [W - 4, 11], [W - 22, 18]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.2 })
      }} />
      <svg className="route-line__bike" viewBox={`0 0 ${W} ${H}`}>
        <g style={{ offsetPath: `path("${d}")` }}>
          <g fill="var(--color-surface-2)" stroke="var(--color-ink)" strokeWidth="1.8"><circle cx="-8" cy="-6" r="5.6" /><circle cx="8" cy="-6" r="5.6" /></g>
          <path d="M-8 -6 L-1 -6 L-3 -15 Z M-1 -6 L6 -15 L-3 -15 M6 -15 L8 -6" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M-6 -17.5 L0 -17.5 M6 -15 L5.4 -19 L9.4 -19.4" fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  )
}
