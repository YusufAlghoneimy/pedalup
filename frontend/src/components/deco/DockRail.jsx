import Doodle from '../doodle/Doodle.jsx'
import './deco.css'

/*
  A station's docks as a drawing: one dock post for each dock and a bike in every one that
  holds a free bike. The bikes roll in one after another; point at the station and their
  wheels turn.
    <DockRail total={5} free={2} low={false} label="2 of 5 docks hold a free bike" />
*/
const W = 380, H = 74, FLOOR = 64
const FRAMES = ['#a71d18', '#2f6b77', '#e9ac1c']

export default function DockRail({ total, free, low = false, label }) {
  if (!total) return null
  return (
    <span className="dock-rail" role="img" aria-label={label}>
      <Doodle width={W} height={H} animate={false} deps={[total, free, low]} draw={(D) => draw(D, total, free, low)} />
    </span>
  )
}

function draw(D, total, free, low) {
  const { C } = D
  const cell = (W - 12) / total
  const s = Math.min(0.235, (cell - 10) / 330)
  D.line(4, FLOOR + 2, W - 4, FLOOR + 1, { strokeWidth: 3, roughness: 0.8 })
  D.line(4, FLOOR + 7, W - 4, FLOOR + 7, { stroke: low ? C.red : C.mustard, strokeWidth: 3.4, roughness: 0.7 })
  for (let i = 0; i < total; i++) {
    const x0 = 8 + i * cell, taken = i < free
    // the post, its lamp red when a bike is locked in, pale when the dock waits for one
    D.rect(x0, FLOOR - 34, 9, 34, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2 })
    D.circle(x0 + 4.5, FLOOR - 27, 5, { fill: taken ? C.red : C.soft, fillStyle: 'solid', strokeWidth: 1.2, roughness: 0.4 })
    if (!taken) { D.curve([[x0 + 16, FLOOR - 1], [x0 + 18, FLOOR - 16], [x0 + 30, FLOOR - 16], [x0 + 32, FLOOR - 1]], { stroke: C.muted, strokeWidth: 2 }); continue }
    const x = x0 + 9 + (cell - 9) / 2
    const g = D.group(() => smallBike(D, x, FLOOR, s, FRAMES[i % 3]), { className: 'dock-rail__bike' })
    g.style.animationDelay = `${150 + i * 130}ms`
  }
}

// A side-on bike drawn for this small size: thin lines, wheels that can turn
function smallBike(D, x, y, s, colour) {
  const { C } = D
  const r = 62 * s, w1 = [x - 92 * s, y - r], w2 = [x + 92 * s, y - r]
  for (const w of [w1, w2]) {
    D.group(() => {
      D.circle(w[0], w[1], r * 2, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.5 })
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + 0.3; D.line(w[0] - Math.cos(a) * r * 0.85, w[1] - Math.sin(a) * r * 0.85, w[0] + Math.cos(a) * r * 0.85, w[1] + Math.sin(a) * r * 0.85, { strokeWidth: 1, roughness: 0.3 }) }
    }, { className: 'dock-rail__wheel', origin: w })
  }
  const bb = [x - 8 * s, y - r + 4 * s], seat = [x - 32 * s, y - r - 88 * s], head = [x + 66 * s, y - r - 84 * s]
  const f = { stroke: colour, strokeWidth: 3.2, roughness: 0.5 }
  D.path([w1, bb, seat, w1], f); D.path([bb, head, seat], f); D.line(...head, ...w2, f)
  D.line(seat[0] - 20 * s, seat[1] - 10 * s, seat[0] + 18 * s, seat[1] - 12 * s, { strokeWidth: 3.6, roughness: 0.3 })
  D.path([head, [head[0] - 4 * s, head[1] - 26 * s], [head[0] + 26 * s, head[1] - 30 * s]], { strokeWidth: 2.4, roughness: 0.3 })
}
