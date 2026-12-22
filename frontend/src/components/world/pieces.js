// The hand-drawn pieces shared by the picture behind Login (AuthArt.jsx) and the street
// behind the app (world/World.jsx): lines, plants, the monorail's cars, the cat, the moon.
// All drawn with Rough.js through the doodle kit (doodle/kit.js).
import { createKit } from '../doodle/kit.js'
import { play } from '../doodle/frames.js'

const NS = 'http://www.w3.org/2000/svg'
const BOIL = 3 // drawings that take turns, for a slow hand-drawn wobble
const SCENE_FPS = 3

// ---------- drawing helpers ----------

// The control points of a smooth line through points (Catmull-Rom)
export function bezier(pts, i) {
  const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2
  return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]
}

// A smooth line through points, as an SVG path
export function smooth(pts) {
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`
  let d = `M ${f(pts[0])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [, c1, c2, p2] = bezier(pts, i)
    d += ` C ${f(c1)} ${f(c2)} ${f(p2)}`
  }
  return d
}

// The same line as many points, each with its distance along the line
export function sample(pts, per = 30) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [p1, c1, c2, p2] = bezier(pts, i)
    for (let k = i ? 1 : 0; k <= per; k++) {
      const t = k / per, u = 1 - t
      out.push([
        u * u * u * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p2[0],
        u * u * u * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p2[1],
      ])
    }
  }
  let len = 0
  out.forEach((p, i) => { if (i) len += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); p[2] = len })
  return out
}

// Point and heading at distance s along a sampled line (heading: the way it runs, as an
// angle for a picture that faces left)
export function along(sm, s) {
  let i = 1
  while (i < sm.length - 1 && sm[i][2] < s) i++
  const a = sm[i - 1], b = sm[i]
  const t = Math.max(0, Math.min(1, (s - a[2]) / (b[2] - a[2] || 1)))
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(a[1] - b[1], a[0] - b[0]) }
}

// y of a sampled line at x
export function yAt(sm, x) {
  let best = sm[0]
  for (const p of sm) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p
  return best[1]
}

// A rough path, with this frame's own wobble
export const rp = (D, d, e = {}) => D.put(D.rc.path(d, { stroke: D.C.ink, strokeWidth: 3, roughness: 1.2, bowing: 1, seed: D.seed(), ...e }))

// Draws a picture BOIL times into one group; the first copy draws itself in (when animate
// is on), then the copies take turns. Returns a cleanup.
export function boil(target, draw, { animate, delay = 200, gap = 6, fps = SCENE_FPS, seed = 1, frames = BOIL }) {
  const holder = document.createElementNS(NS, 'g')
  target.append(holder)
  for (let f = 0; f < frames; f++) {
    const g = document.createElementNS(NS, 'g')
    holder.append(g)
    const D = createKit(g, { animate: animate && f === 0, delay, gap, firstSeed: seed + f * 997 })
    let s = (seed + f * 997) * 31
    D.seed = () => (s += 13)
    draw(D, f)
  }
  let last = 0
  if (animate) holder.firstChild.querySelectorAll('.doodle__piece').forEach((n) => { last = Math.max(last, parseFloat(n.style.getPropertyValue('--at')) || 0) })
  if (frames < 2) return () => {}
  const timer = setTimeout(() => play(holder, fps), animate ? last + 600 : 0)
  return () => clearTimeout(timer)
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// A seeded random: the same picture every time it is drawn
export function seeded(n) {
  let s = n
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280)
}

export function giu(D, x, y, size) {
  const { C } = D
  const word = D.text(x, y, '', { size, anchor: 'middle', font: 'display' })
  for (const [ch, col] of [['G', C.ink], ['I', C.red], ['U', C.mustard]]) {
    const t = document.createElementNS(NS, 'tspan')
    t.setAttribute('fill', col)
    if (col === C.mustard) { t.setAttribute('stroke', C.ink); t.setAttribute('stroke-width', '1'); t.setAttribute('paint-order', 'stroke') }
    t.textContent = ch
    word.append(t)
  }
  return word
}

// ---------- plants, all drawn by hand ----------

// Greens for the plants: a fresh one where the light falls, a deeper one, and shade
export const LEAF = '#a5c463', LEAF2 = '#76a046', LEAF3 = '#4f7a35', BARK = '#9a7651', GROUND_SHADE = 'rgba(58, 82, 30, 0.2)'
export const PETALS = { pink: '#e48aa4', yellow: '#f1c232', white: '#fffdf6', red: '#d9483b', orange: '#ee8a3c', blue: '#7fa7dc' }

// A scalloped outline round (cx, cy): an ellipse whose edge is made of small bumps, like a
// leafy crown or bush seen from the side. flat: nothing below this y (the ground).
export function scallop(cx, cy, rx, ry, bumps, rnd, flat = Infinity) {
  const pts = []
  const n = bumps * 5
  const phase = rnd() * Math.PI
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const k = 0.9 + 0.13 * Math.abs(Math.sin((bumps * a) / 2 + phase)) + (rnd() - 0.5) * 0.03
    pts.push([cx + Math.cos(a) * rx * k, Math.min(flat, cy + Math.sin(a) * ry * k)])
  }
  return pts
}
export const closed = (pts) => smooth([...pts, pts[1]]) + ' Z'

// A soft shadow on the ground under a plant
export function groundShadow(D, x, y, w) {
  D.ellipse(x, y, w, w * 0.16, { fill: GROUND_SHADE, fillStyle: 'solid', stroke: 'none' })
}

// A round leafy bush, with flowers on it if petal is given. (x, y): its foot; s: its size
// (1: about 50 tall).
export function bushPlant(D, x, y, s, rnd, petal) {
  groundShadow(D, x, y, 84 * s)
  const body = scallop(x, y - 24 * s, 40 * s, 27 * s, 7, rnd, y - 1)
  rp(D, closed(body), { fill: LEAF2, fillStyle: 'solid', stroke: 'none' })
  rp(D, closed(scallop(x - 9 * s, y - 32 * s, 25 * s, 15 * s, 5, rnd)), { fill: LEAF, fillStyle: 'solid', stroke: 'none' })
  rp(D, closed(body), { strokeWidth: 2.4 })
  // a few leaf marks inside
  for (let i = 0; i < 4; i++) {
    const lx = x + (rnd() - 0.5) * 50 * s, ly = y - (10 + rnd() * 28) * s
    D.path([[lx - 4 * s, ly - 3 * s], [lx, ly], [lx + 4 * s, ly - 3 * s]], { stroke: LEAF3, strokeWidth: 1.6, roughness: 0.6 })
  }
  if (!petal) return
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.05 + rnd() * 0.9), r = 0.35 + rnd() * 0.55
    flowerHead(D, x + Math.cos(a) * 34 * s * r, y - 24 * s + Math.sin(a) * 22 * s * r, 4.2 * s, petal)
  }
}

// One small flower: five petals round a yellow middle
export function flowerHead(D, x, y, r, petal) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    D.circle(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 1.3, { fill: petal, fillStyle: 'solid', roughness: 0.6, ...(r < 3.4 ? { stroke: 'none' } : { strokeWidth: 1 }) })
  }
  D.circle(x, y, r * 0.9, { fill: petal === PETALS.yellow ? D.C.red : D.C.mustard, fillStyle: 'solid', roughness: 0.5, ...(r < 3.4 ? { stroke: 'none' } : { strokeWidth: 1 }) })
}

// A fern: fronds fanning out from one root, each with its little leaves
export function fern(D, x, y, s, rnd) {
  groundShadow(D, x, y, 60 * s)
  const fronds = 5
  for (let f = 0; f < fronds; f++) {
    const a = Math.PI * (1.12 + (f / (fronds - 1)) * 0.76) + (rnd() - 0.5) * 0.1
    const len = (42 + rnd() * 10) * s * (f === 2 ? 1.1 : 0.9)
    const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len * 0.9]
    const mid = [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.55 - 8 * s]
    D.curve([[x, y], mid, tip], { stroke: LEAF3, strokeWidth: 2.2 })
    for (let t = 0.2; t < 0.95; t += 0.13) {
      const px = x + (tip[0] - x) * t, py = y + (tip[1] - y) * t - Math.sin(t * Math.PI) * 6 * s
      const l = (1 - t) * 11 * s + 3 * s
      const n = [Math.cos(a + Math.PI / 2), Math.sin(a + Math.PI / 2)]
      for (const side of [-1, 1]) {
        const ex = px + n[0] * l * side + Math.cos(a) * l * 0.6, ey = py + n[1] * l * side + Math.sin(a) * l * 0.6
        rp(D, `M ${px} ${py} Q ${(px + ex) / 2 + n[0] * 2 * side} ${(py + ey) / 2 - 2} ${ex} ${ey}`, { stroke: LEAF2, strokeWidth: 2.4, roughness: 0.5 })
      }
    }
  }
}

// Tulips: a few stems with long leaves and a cup-shaped flower each
export function tulips(D, x, y, s, rnd, petal) {
  groundShadow(D, x, y, 46 * s)
  const leaf = (bx, dir, h) => rp(D, `M ${bx} ${y} Q ${bx + dir * 14 * s} ${y - h * 0.5} ${bx + dir * 6 * s} ${y - h} Q ${bx + dir * 3 * s} ${y - h * 0.5} ${bx} ${y} Z`,
    { fill: LEAF2, fillStyle: 'solid', strokeWidth: 1.6 })
  leaf(x - 4 * s, -1, 28 * s); leaf(x + 4 * s, 1, 24 * s)
  for (let i = 0; i < 3; i++) {
    const sx = x + (i - 1) * 9 * s, h = (36 + rnd() * 12 + (i === 1 ? 8 : 0)) * s, hx = sx + (i - 1) * 4 * s
    D.curve([[sx, y], [sx + (i - 1) * 2 * s, y - h * 0.5], [hx, y - h]], { stroke: LEAF3, strokeWidth: 2 })
    const w = 7 * s, top = y - h - 12 * s
    rp(D, `M ${hx - w} ${top + 2 * s} L ${hx - w * 0.4} ${top + 5 * s} L ${hx} ${top} L ${hx + w * 0.4} ${top + 5 * s} L ${hx + w} ${top + 2 * s} Q ${hx + w} ${y - h + 2 * s} ${hx} ${y - h + 2 * s} Q ${hx - w} ${y - h + 2 * s} ${hx - w} ${top + 2 * s} Z`,
      { fill: petal, fillStyle: 'solid', strokeWidth: 1.8 })
  }
}

// A clump of long pointed leaves, like a young agave or a lily before it flowers
export function grassClump(D, x, y, s, rnd) {
  groundShadow(D, x, y, 56 * s)
  const n = 7
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), a = Math.PI * (1.1 + t * 0.8)
    const len = (30 + (1 - Math.abs(t - 0.5) * 2) * 18 + rnd() * 6) * s
    const tip = [x + Math.cos(a) * len * 1.1, y + Math.sin(a) * len]
    const w = 4.5 * s, n2 = [Math.sin(a) * w, -Math.cos(a) * w]
    rp(D, `M ${x - n2[0]} ${y - n2[1]} Q ${(x + tip[0]) / 2 - n2[0]} ${(y + tip[1]) / 2 - n2[1] - 4 * s} ${tip[0]} ${tip[1]} Q ${(x + tip[0]) / 2 + n2[0]} ${(y + tip[1]) / 2 + n2[1]} ${x + n2[0]} ${y + n2[1]} Z`,
      { fill: i % 2 ? LEAF : LEAF2, fillStyle: 'solid', strokeWidth: 1.6 })
  }
}

// A few little wild flowers in the grass
export function wildflowers(D, x, y, s, rnd, petal) {
  for (let i = 0; i < 6; i++) {
    const fx = x + (rnd() - 0.5) * 70 * s, fy = y - rnd() * 10 * s
    D.line(fx, fy, fx + (rnd() - 0.5) * 3, fy - 7 * s, { stroke: LEAF3, strokeWidth: 1.4 })
    flowerHead(D, fx, fy - 8 * s, 2.4 * s, petal)
  }
}

// A leafy tree: a trunk forking into branches, and a crown of leafy clusters, darker at the
// back, lit on top. (0, 0): its foot; s: its size (1: about 230 tall). Drawn round its foot,
// for a sprite that sways.
export function leafyTree(D, s, rnd) {
  const { C } = D
  groundShadow(D, 0, 0, 120 * s)
  rp(D, `M ${-11 * s} 0 Q ${-6 * s} ${-60 * s} ${-14 * s} ${-110 * s} L ${-4 * s} ${-112 * s} Q ${2 * s} ${-80 * s} ${6 * s} ${-112 * s} L ${16 * s} ${-108 * s} Q ${6 * s} ${-60 * s} ${12 * s} 0 Z`,
    { fill: BARK, fillStyle: 'solid', strokeWidth: 2.4 })
  D.line(-4 * s, -40 * s, -2 * s, -80 * s, { stroke: C.ink, strokeWidth: 1.2 })
  const clusters = [[-48, -150, 46, 36], [42, -152, 48, 38], [-4, -196, 58, 42], [-30, -118, 40, 28], [30, -118, 42, 28]]
  clusters.forEach(([cx, cy, rx, ry], i) => {
    const pts = scallop(cx * s, cy * s, rx * s, ry * s, 6, rnd)
    rp(D, closed(pts), { fill: i < 3 ? LEAF3 : LEAF2, fillStyle: 'solid', stroke: 'none' })
    rp(D, closed(scallop((cx - 8) * s, (cy - 9) * s, rx * 0.62 * s, ry * 0.55 * s, 4, rnd)), { fill: i < 3 ? LEAF2 : LEAF, fillStyle: 'solid', stroke: 'none' })
    rp(D, closed(pts), { strokeWidth: 2.4 })
  })
  for (let i = 0; i < 7; i++) {
    const lx = (rnd() - 0.5) * 120 * s, ly = (-110 - rnd() * 100) * s
    D.path([[lx - 4 * s, ly - 3 * s], [lx, ly], [lx + 4 * s, ly - 3 * s]], { stroke: LEAF3, strokeWidth: 1.5, roughness: 0.6 })
  }
}

// An acacia, as they grow in Egypt: a thin trunk forking low, and a wide flat crown
export function acacia(D, x, y, s, rnd) {
  groundShadow(D, x, y, 150 * s)
  const trunk = { fill: BARK, fillStyle: 'solid', strokeWidth: 2.2 }
  rp(D, `M ${x - 5 * s} ${y} Q ${x - 2 * s} ${y - 40 * s} ${x - 30 * s} ${y - 80 * s} L ${x - 24 * s} ${y - 84 * s} Q ${x + 2 * s} ${y - 52 * s} ${x + 4 * s} ${y - 40 * s} Q ${x + 14 * s} ${y - 62 * s} ${x + 36 * s} ${y - 80 * s} L ${x + 40 * s} ${y - 76 * s} Q ${x + 12 * s} ${y - 46 * s} ${x + 6 * s} ${y} Z`, trunk)
  const olive = '#94a25a', olive2 = '#b3bd76'
  for (const [cx, cy, rx, ry, f] of [[-14, -92, 70, 14, olive], [24, -88, 58, 12, olive], [0, -100, 50, 11, olive2]]) {
    const pts = scallop(x + cx * s, y + cy * s, rx * s, ry * s, 9, rnd)
    rp(D, closed(pts), { fill: f, fillStyle: 'solid', strokeWidth: 2 })
  }
}

export const CAR = 170, CAR_H = 64, CAR_GAP = 12

// One car, drawn round (0, 0) = the middle of its floor, facing left
export function drawCar(D, kind) {
  const { C } = D
  const H = CAR_H, x0 = -CAR / 2, x1 = CAR / 2
  const head = kind === 'head', tail = kind === 'tail'
  const leftEnd = head
    ? `L ${x0 + 52} ${-H} Q ${x0 + 8} ${-H + 2} ${x0 - 8} ${-H * 0.4} Q ${x0 - 10} -4 ${x0 + 8} 0`
    : `L ${x0 + 10} ${-H} Q ${x0} ${-H} ${x0} ${-H + 10} L ${x0} 0`
  const rightEnd = tail
    ? `L ${x1 - 8} 0 Q ${x1 + 10} -4 ${x1 + 8} ${-H * 0.4} Q ${x1 - 8} ${-H + 2} ${x1 - 52} ${-H}`
    : `L ${x1} 0 L ${x1} ${-H + 10} Q ${x1} ${-H} ${x1 - 10} ${-H}`
  const body = `M ${head ? x0 + 8 : x0} 0 ${rightEnd} ${leftEnd} Z`
  rp(D, body, { stroke: 'none', fill: C.paper, fillStyle: 'solid' })
  rp(D, body, { fill: C.red, fillStyle: 'hachure', hachureGap: 4.5, fillWeight: 1.7, hachureAngle: -50, strokeWidth: 3.2 })
  // the windows and two doors
  const from = head ? x0 + 46 : x0 + 12, to = tail ? x1 - 46 : x1 - 12
  // the doors keep clear of the windscreen at a nose
  const doors = head ? [x0 + CAR * 0.47, x0 + CAR * 0.8] : tail ? [x0 + CAR * 0.2, x0 + CAR * 0.53] : [x0 + CAR * 0.3, x0 + CAR * 0.7]
  for (let x = from; x < to - 18; x += 28) {
    if (doors.some((d) => Math.abs(x + 10 - d) < 22)) continue
    D.rect(x, -H + 12, 20, 20, { fill: C.sky, fillStyle: 'solid', strokeWidth: 2.2 })
  }
  for (const d of doors) {
    D.rect(d - 13, -H + 10, 26, H - 14, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4 })
    D.line(d, -H + 12, d, -6, { strokeWidth: 1.6 })
    D.rect(d - 9, -H + 15, 6, 14, { fill: C.sky, fillStyle: 'solid', strokeWidth: 1.4 })
    D.rect(d + 3, -H + 15, 6, 14, { fill: C.sky, fillStyle: 'solid', strokeWidth: 1.4 })
  }
  // the yellow stripe, and the skirt that wraps round the beam
  D.line(from - 6, -16, to + 6, -16, { stroke: C.mustard, strokeWidth: 5 })
  D.rect(x0 + 10, -6, CAR - 20, 14, { fill: C.ink, fillStyle: 'hachure', hachureGap: 3.5, strokeWidth: 2 })
  // a windscreen and a lamp at each nose
  if (head) {
    rp(D, `M ${x0 + 44} ${-H + 8} Q ${x0 + 12} ${-H + 10} ${x0 + 2} ${-H * 0.55} L ${x0 + 44} ${-H * 0.55} Z`, { fill: C.sky, fillStyle: 'solid', strokeWidth: 2.4 })
    D.circle(x0 + 2, -14, 9, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2 })
  }
  if (tail) {
    rp(D, `M ${x1 - 44} ${-H + 8} Q ${x1 - 12} ${-H + 10} ${x1 - 2} ${-H * 0.55} L ${x1 - 44} ${-H * 0.55} Z`, { fill: C.sky, fillStyle: 'solid', strokeWidth: 2.4 })
    D.circle(x1 - 2, -14, 8, { fill: C.red, fillStyle: 'solid', strokeWidth: 2 })
  }
  // a box on the roof, and the bellows to the next car
  D.rect(-24, -H - 8, 48, 9, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.2 })
  if (!tail) D.rect(x1, -H + 12, CAR_GAP, H - 24, { fill: C.ink, fillStyle: 'hachure', hachureGap: 3, strokeWidth: 1.8 })
}

// A bird in flight, its wings up (f 0) or down (f 1)
export function flyer(D, x, y, s, f) {
  if (f === 0) D.bird(x, y, s)
  else D.path([[x - 16 * s, y + 3 * s], [x - 6 * s, y - 1 * s], [x, y - 4 * s], [x + 6 * s, y - 1 * s], [x + 16 * s, y + 3 * s]], { strokeWidth: 3 })
}

// A sparrow sitting, facing left. (0, 0): its feet.
export function sparrow(D) {
  const { C } = D
  D.line(-1, 0, -2, -5, { strokeWidth: 1.6 }); D.line(3, 0, 2, -5, { strokeWidth: 1.6 })
  D.line(7, -9, 15, -6, { strokeWidth: 3 })
  D.ellipse(1, -10, 18, 11, { fill: C.muted, fillStyle: 'solid', strokeWidth: 2.2 })
  D.circle(-7, -15, 10, { fill: C.muted, fillStyle: 'solid', strokeWidth: 2.2 })
  D.line(-12, -15, -16, -14, { strokeWidth: 2.2 })
  D.circle(-8, -16, 1.6, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1 })
}

// A leaf, small, for falling
export function leafBit(D) {
  rp(D, 'M -6 0 Q 0 -7 7 -2 Q 1 5 -6 0 Z', { fill: LEAF2, fillStyle: 'solid', strokeWidth: 1.6 })
}

// The station cat, a ginger tabby, lying loaf-shaped on the roof, facing left.
// (0, 0): under its middle.
export const FUR = '#f0c07a', FUR_DARK = '#c9843f', NOSE = '#e7a3a0'
export function catBody(D) {
  const fur = { fill: FUR, fillStyle: 'solid', strokeWidth: 2.4 }
  rp(D, 'M -21 0 C -26 -13 -17 -24 -2 -25 C 15 -26 27 -18 28 -8 C 29 -2 26 0 22 0 Z', fur)
  for (const [x, y] of [[-2, -24], [6, -24], [13, -21], [19, -16]]) D.curve([[x, y], [x + 2, y + 4], [x + 1, y + 8]], { stroke: FUR_DARK, strokeWidth: 2.4, roughness: 0.5 })
  // her front paws
  D.ellipse(-19, -1, 9, 5, { fill: FUR, fillStyle: 'solid', strokeWidth: 1.8 })
  D.ellipse(-12, 0, 9, 5, { fill: FUR, fillStyle: 'solid', strokeWidth: 1.8 })
}
// Her tail, one piece: out from her back end and curled up at the tip, drawn as a filled
// band with an outline along both sides (none across its root, which tucks into her body)
export function catTail(D) {
  const P0 = [20, -4], P1 = [34, -1], P2 = [42, -12], P3 = [35, -21]
  const at = (t) => {
    const u = 1 - t
    return [0, 1].map((i) => u * u * u * P0[i] + 3 * u * u * t * P1[i] + 3 * u * t * t * P2[i] + t * t * t * P3[i])
  }
  const mid = []
  for (let i = 0; i <= 16; i++) mid.push(at(i / 16))
  mid.push([31, -22])
  const sides = [[], []]
  mid.forEach((p, i) => {
    const q = mid[Math.min(mid.length - 1, i + 1)], o = mid[Math.max(0, i - 1)]
    const dx = q[0] - o[0], dy = q[1] - o[1], len = Math.hypot(dx, dy) || 1
    const w = 3.4 - (i / mid.length) * 1.3
    sides[0].push([p[0] - (dy / len) * w, p[1] + (dx / len) * w])
    sides[1].push([p[0] + (dy / len) * w, p[1] - (dx / len) * w])
  })
  const tip = mid[mid.length - 1]
  const outline = [...sides[0], tip, ...sides[1].slice().reverse()]
  D.poly(outline, { fill: FUR, fillStyle: 'solid', stroke: 'none' })
  D.path([...sides[0], tip, ...sides[1].slice().reverse()], { strokeWidth: 2.2, roughness: 0.5 })
  // a darker ring or two on it, like a tabby's
  for (const t of [0.45, 0.7]) {
    const i = Math.round(t * 16)
    D.line(sides[0][i][0], sides[0][i][1], sides[1][i][0], sides[1][i][1], { stroke: FUR_DARK, strokeWidth: 2, roughness: 0.4 })
  }
}
export function catEars(D, x, y) {
  const fur = { fill: FUR, fillStyle: 'solid', strokeWidth: 2.2 }
  rp(D, `M ${x - 10} ${y - 5} L ${x - 9} ${y - 16} L ${x - 3} ${y - 9} Z`, fur)
  rp(D, `M ${x + 2} ${y - 9} L ${x + 8} ${y - 16} L ${x + 9} ${y - 5} Z`, fur)
  D.line(x - 8, y - 8, x - 8, y - 12, { stroke: NOSE, strokeWidth: 2, roughness: 0.3 })
  D.line(x + 7, y - 8, x + 7, y - 12, { stroke: NOSE, strokeWidth: 2, roughness: 0.3 })
}
export function catFace(D, x, y, awake) {
  const { C } = D
  D.ellipse(x, y, 24, 19, { fill: FUR, fillStyle: 'solid', strokeWidth: 2.2 })
  D.line(x - 2, y - 9, x - 1, y - 5, { stroke: FUR_DARK, strokeWidth: 1.8 }); D.line(x + 3, y - 9, x + 3, y - 5, { stroke: FUR_DARK, strokeWidth: 1.8 })
  if (awake) {
    for (const ex of [x - 5, x + 4]) {
      D.ellipse(ex, y - 1, 6, 5, { fill: '#cfe07a', fillStyle: 'solid', strokeWidth: 1.2 })
      D.ellipse(ex - 1, y - 1, 2.4, 4, { fill: C.ink, fillStyle: 'solid', strokeWidth: 0.8 })
    }
  } else {
    D.path([[x - 8, y - 1], [x - 5, y + 1], [x - 2, y - 1]], { strokeWidth: 1.6 })
    D.path([[x + 1, y - 1], [x + 4, y + 1], [x + 7, y - 1]], { strokeWidth: 1.6 })
  }
  D.path([[x - 2, y + 4], [x, y + 6], [x + 2, y + 4]], { stroke: NOSE, strokeWidth: 2.2, roughness: 0.3 })
  for (const dy of [4, 7]) { D.line(x - 9, y + dy, x - 16, y + dy - 1, { strokeWidth: 1 }); D.line(x + 9, y + dy, x + 16, y + dy - 1, { strokeWidth: 1 }) }
}
export function catHeadDown(D) { catEars(D, -20, -12); catFace(D, -20, -8, false) }
export function catHeadUp(D) {
  rp(D, 'M -22 -10 Q -24 -24 -14 -28 L -6 -16 Z', { fill: FUR, fillStyle: 'solid', strokeWidth: 2 })
  catEars(D, -19, -34); catFace(D, -19, -30, true)
}

// The moon, round and pale with a few craters
export function moon(D) {
  const { C } = D
  D.circle(0, 0, 120, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
  D.circle(-18, -14, 22, { stroke: C.muted, strokeWidth: 1.6 }); D.circle(22, 16, 16, { stroke: C.muted, strokeWidth: 1.6 }); D.circle(-6, 30, 10, { stroke: C.muted, strokeWidth: 1.4 })
}
export function twinkle(D) {
  rp(D, 'M 0 -9 Q 1 -1 9 0 Q 1 1 0 9 Q -1 1 -9 0 Q -1 -1 0 -9 Z', { fill: D.C.paper, fillStyle: 'solid', strokeWidth: 1.4, stroke: D.C.paper })
}
