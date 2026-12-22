import { useEffect, useRef } from 'react'
import { createKit } from './doodle/kit.js'
import { play as playSound, startLoop } from '../sound/sound.js'
import { currentScene, nextScene } from './sceneTime.js'
import { smooth, sample, along, yAt, boil, seeded, giu, bushPlant, fern, tulips, grassClump, wildflowers, leafyTree, acacia, drawCar, flyer, sparrow, leafBit, catBody, catTail, catHeadDown, catHeadUp, moon, twinkle, rp, clamp, PETALS, CAR, CAR_H, CAR_GAP } from './world/pieces.js'
import './AuthArt.css'

// The picture behind the Login and Register ticket, all drawn by hand with Rough.js
// (doodle/kit.js), seen from low down so you look up at the campus: GIU's U-shaped
// building stands on top of a grassy hill on the left, behind a low plaza wall with an open
// iron gate. A footpath leaves the gate, runs down the hill and away out of the left side of
// the window. In the bottom right corner a bike station stands at ground level, with its
// canopy, kiosk, departure board, numbered P bays and docked bikes, and a red bike lane
// along its front. Up top a monorail on a curved track passes behind the ticket and above
// the building, leaves the window, and a few seconds later the next one comes.
//
// It follows the time of day on your computer's clock: morning, day, a golden evening, and
// at night a dark sky with the moon and stars, lit windows and a lit station.
//
// What lives in it: clouds drifting across, a flock of birds now and then, two sparrows on
// the track that fly off when a train comes, sprinklers ticking on the lawn, the trees
// swaying and dropping a leaf, the kiosk's map and the board counting down to the next
// train, a dock light blinking when a bike is returned, and a cat asleep on the station's
// roof that wakes when the train passes and looks over while you type your password.
// GIU's windows light up one by one as you type your e-mail. A wrong login flashes the
// dock lights red once; a good one turns them all green.
//
// Kept light so the page stays smooth: the still drawing is painted once, on its own
// layers; everything that moves is a small picture of its own, moved only by the graphics
// card (CSS transforms), so nothing big is ever drawn again. With Motion off it all holds
// still. You hear birds and a light breeze (crickets at night), the rails while a train
// passes, now and then its horn and a bike bell, all quietly and only with Sound on.
// Only on screens big enough for it.
export default function AuthArt() {
  const back = useRef(null), sun = useRef(null), sky = useRef(null), train = useRef(null), front = useRef(null)
  const life = useRef(null), glow = useRef(null), lights = useRef(null)
  useEffect(() => runScene({
    back: back.current, sun: sun.current, sky: sky.current, train: train.current, front: front.current,
    life: life.current, glow: glow.current, lights: lights.current,
  }), [])
  return (
    <div className="auth-art" aria-hidden="true">
      <div className="auth-art__skyfill auth-art__skyfill--evening" />
      <div className="auth-art__skyfill auth-art__skyfill--night" />
      <svg ref={back} className="doodle auth-art__layer" focusable="false" />
      <svg ref={front} className="doodle auth-art__layer" focusable="false" />
      <div ref={life} className="auth-art__layer" />
      <div className="auth-art__layer auth-art__tint" />
      <div ref={sun} className="auth-art__layer auth-art__heavens" />
      <div ref={train} className="auth-art__layer auth-art__train" />
      <div ref={sky} className="auth-art__layer" />
      <svg ref={glow} className="doodle auth-art__layer" focusable="false" />
      <div ref={lights} className="auth-art__layer" />
    </div>
  )
}

const NS = 'http://www.w3.org/2000/svg'
const BOIL = 3 // drawings of the sky that take turns
const SCENE_FPS = 3

// The scene is drawn on a 1600 x 1000 sheet. A wider window adds room on both sides, a
// narrower one adds sky on top. The ticket sits in the middle (about x 560 to 1040, and
// down to about y 900 with its buttons), so nothing that matters is drawn there.
function sheet(width, height) {
  const aspect = width / height
  const vw = aspect >= 1.6 ? 1000 * aspect : 1600
  const vh = aspect >= 1.6 ? 1000 : 1600 / aspect
  const ox = (vw - 1600) / 2
  return { vw, vh, left: -ox, right: 1600 + ox, top: 1000 - vh, scale: width / vw, width }
}

// ---------- the layout, shared by all the layers ----------

function trackPoints(left, right, drop = 0) {
  // one wide arc: high in the middle behind the ticket, lower and nearer on the right,
  // and on the left high above the roof of the building, which its pillars stand behind. drop lowers
  // the middle when the ticket sits low in the window, so the train always passes fully
  // behind it.
  return [
    [right + 520, 520], [right + 90, 440 + drop * 0.25], [1330, 372 + drop * 0.6], [1060, 300 + drop],
    [800, 262 + drop], [560, 252 + drop * 0.6], [330, 222 + drop * 0.25], [left + 80, 212 + drop * 0.1],
    [left - 200, 210], [left - 560, 210], [left - 1300, 210],
  ]
}

// Where the ground meets the sky: the top of the campus hill on the left, then the far
// plain, falling away to the right
function groundPoints(L) {
  const { left, right, bx, by, bs } = L
  const bR = bx + 500 * bs
  return [[left - 60, by - 16], [bx + 250 * bs, by - 24], [bR, by - 10], [bR + 120, by + 40], [Math.min(Math.max(bR + 300, 900), 1100), 570], [1150, 592], [right + 60, 606]]
}

function layout(at, ticket) {
  const { left, right, top, scale, width } = at
  // how far the middle of the track must come down for the train (about 80 tall, and tilted,
  // where it runs behind the ticket) to stay inside the ticket's top edge
  const drop = ticket ? Math.max(0, Math.min(260, ticket.top + 150 - 262)) : 0
  // the ticket sits in the middle of the window, about 460 px wide; under it its links and
  // buttons, down to clear
  const ticketLeft = left + (width / 2 - 230) / scale
  const ticketRight = left + (width / 2 + 230) / scale
  const clear = ticket ? ticket.bottom + 130 / scale : 780
  // GIU's building, high up on its hill on the left, so you look up at it: (bx, by) is the
  // back corner of the building at the ground, bs its size, in the middle of the room left
  // of the ticket
  const room = ticketLeft - 30 - left
  const bs = clamp(room / 560, 0.72, 0.92)
  const bx = left + Math.max(20, (room - 470 * bs) / 2), by = 405
  // a point on the building (X across, Y up, Z toward you), seen from low down: the ground
  // (Y 0) comes down toward you, but up at the roof the far edge drops a little behind the
  // near one, so you look up at the walls and never down onto the roof
  const P = (X, Y, Z) => [bx + bs * (X + 0.3 * Z), by + bs * (-Y + (0.15 - 0.00125 * Y) * Z)]
  const depth = (x) => 0.6 + 0.55 * clamp((x - left) / (right - left), 0, 1.1)
  // the hill: the plaza's front corners, then its right side falling away to the plain
  const f0 = P(-24, 0, 232), f1 = P(408, 0, 232)
  const hill = [f1, [f1[0] + 60 * bs, f1[1] + 40], [f1[0] + 100 * bs, f1[1] + 110], [f1[0] + 112 * bs, f1[1] + 175]]
  // the bike station, near you in the bottom right corner at ground level, never under the
  // ticket
  const a = Math.max(1050, right - 720, ticketRight + 55)
  const dock = { a, b: right + 30, FF: 830, FB: 760 }
  // the footpath: straight out of the gate and down the hill, then winding away along the
  // foot of the hill and out of the left side of the window
  const g0 = P(192, 0, 236)
  const [gx, gy] = g0
  const path = sample([g0, [gx, gy + 40], [gx + 10, gy + 110], [gx + 4, gy + 180], [gx - 90, gy + 245],
    [(left + gx) / 2 - 40, gy + 290], [left - 120, gy + 318]], 40)
  const straight = 40
  // the red bike road: a lane along the station's front kerb from the right edge, then
  // bending away down the slope and out of the bottom of the window
  const ry = dock.FF + 40
  const road = sample([[right + 160, ry - 7], [a + 200, ry - 2], [a + 10, ry + 2], [a - 70, ry + 40], [a - 120, ry + 120], [a - 150, 1090]], 40)
  const L = {
    left, right, top, bx, by, bs, P, depth, path, road, drop, ticketLeft, ticketRight, dock, clear,
    gate: g0, straight, f0, f1, hill, windows: [], lights: [],
    pathEnd: path[path.length - 1][2],
    roadEnd: road[road.length - 1][2],
    pathW: (y) => GATE_HALF * bs * (1 + 0.9 * clamp((y - g0[1]) / 450, 0, 1)),
    roadW: (y) => 24 + 12 * clamp((y - ry) / 160, 0, 1),
    track: sample(trackPoints(left, right, drop)),
  }
  L.ground = sample(groundPoints(L))
  // does a box on the sheet (x0, y0, x1, y1) stay clear of the ticket and what is under it
  // the links and buttons under the ticket are narrower than it, about 340 px wide
  const below = ticket ? ticket.bottom + 16 / scale : 640
  const linksLeft = left + (width / 2 - 170) / scale, linksRight = left + (width / 2 + 170) / scale
  L.free = ([x0, y0, x1, y1]) =>
    (x1 < ticketLeft - 20 || x0 > ticketRight + 20 || y1 < (ticket ? ticket.top : 140) - 10 || y0 > below) &&
    (x1 < linksLeft || x0 > linksRight || y0 > clear)
  return L
}

// ---------- back: the far ground, the track on its pillars ----------

// The sun, drawn round its middle; it peeks in from the top left corner, so only an arc of
// it shows (a sprite on the sky layer, so it can set and rise)
const SUN_R = 175
function drawSun(D) {
  const { C } = D
  const sx = 0, sy = 0, R = SUN_R
  D.circle(sx, sy, R * 2, { fill: C.sun, fillStyle: 'hachure', hachureGap: 8, fillWeight: 2.2, strokeWidth: 3.5 })
  for (let i = 0; i <= 8; i++) {
    const a = 0.08 + (i / 8) * (Math.PI / 2 - 0.16), r2 = i % 2 ? 46 : 70
    D.line(sx + Math.cos(a) * (R + 20), sy + Math.sin(a) * (R + 20), sx + Math.cos(a) * (R + r2), sy + Math.sin(a) * (R + r2), { strokeWidth: 3.5 })
  }
}

// Flat washes for the ground: the far plain palest, the hill a little deeper, the ground
// near you deepest; and a soft shade for the hatching where the light doesn't reach
const FAR = '#dde3b8', HILL = '#cbd59b', NEAR = '#bccb89', SIGN_BLUE = '#2f5f9e'
const wash = (fill) => ({ stroke: 'none', fill, fillStyle: 'solid' })

// The far plain and the track hold still; only the clouds and birds keep their wobble
function drawGround(D, L) {
  const { C } = D
  const { left, right, ground } = L
  D.poly([...ground.map((p) => [p[0], p[1]]), [right + 80, 1010], [left - 80, 1010]], wash(FAR))
  // a few faint furrows on the far plain, thin and pale because they are far away
  const rnd = seeded(5)
  for (let i = 0; i < 7; i++) {
    const x = L.f1[0] + 220 + rnd() * (right - L.f1[0] - 300), y = yAt(ground, x) + 18 + rnd() * 40
    if (x + 50 > L.dock.a - 60) continue // none behind the station: they would cross its signs
    D.line(x - 40, y, x + 40, y + 2, { stroke: C.muted, strokeWidth: 1.1, roughness: 0.8 })
  }
  rp(D, smooth(groundPoints(L)), { strokeWidth: 2, stroke: C.muted })
  drawFarTrees(D, L)
  drawTrack(D, L)
}

function drawTrack(D, L) {
  const { C } = D
  const { track, depth, ground, left, right } = L
  // pillars first: nearer ones bigger and further apart, each down to the ground (on the
  // left that is the top of the hill, and the building stands in front of them)
  for (let x = right - 40; x > left - 80;) {
    const k = depth(x)
    const yb = yAt(track, x) + 22 * k
    const yf = yAt(ground, x) + 4
    const w = 15 * k
    D.rect(x - w * 1.5, yb, w * 3, 10 * k, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5 * k })
    rp(D, `M ${x - w / 2} ${yb + 10 * k} L ${x - w * 0.7} ${yf} L ${x + w * 0.7} ${yf} L ${x + w / 2} ${yb + 10 * k} Z`, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5 * k })
    rp(D, `M ${x + w * 0.1} ${yb + 12 * k} L ${x + w * 0.15} ${yf - 2} L ${x + w * 0.6} ${yf - 2} L ${x + w * 0.45} ${yb + 12 * k} Z`, { stroke: 'none', fill: C.ink, fillStyle: 'hachure', hachureGap: 4.5 * k, fillWeight: 1.2 })
    D.line(x - w * 1.3, yf, x + w * 1.3, yf, { strokeWidth: 3 * k })
    x -= 230 * k
  }
  // the beam: a hatched band under the rail line, thicker where it is near
  const pts = track.filter((_, i) => i % 6 === 0)
  const lower = pts.map(([x, y]) => [x, y + 22 * depth(x)])
  const band = [...pts, ...lower.reverse()].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L ')
  rp(D, `M ${band} Z`, { stroke: 'none', fill: C.ink, fillStyle: 'hachure', hachureGap: 5, fillWeight: 1.3, hachureAngle: -60 })
  const ctrl = trackPoints(left, right, L.drop)
  rp(D, smooth(ctrl), { strokeWidth: 3.5 })
  rp(D, smooth(ctrl.map(([x, y]) => [x, y + 22 * depth(x)])), { strokeWidth: 3 })
  rp(D, smooth(ctrl.map(([x, y]) => [x, y + 7 * depth(x)])), { strokeWidth: 1.5, stroke: C.muted })
}

// ---------- front: the hill, GIU's building, the footpath, the bike road, trees, the station ----------

function drawFront(D, L) {
  // back to front: the near ground, the station, the hill with the building on it, the
  // trees beside the building, the paths, a few tufts, the sign
  drawNear(D, L)
  drawDock(D, L)
  drawHill(D, L)
  drawBuilding(D, L)
  drawLeftBank(D, L)
  drawPath(D, L)
  drawRoad(D, L)
  drawSign(D, L)
}

// The ground near you: a deeper wash from the foot of the hill on the left, sloping down
// behind the ticket to a soft edge in front of the bike station
function drawNear(D, L) {
  const { left, right } = L
  const foot = hillFoot(L)
  const B = foot[0]
  const edge = [[left - 80, foot[3][1]], foot[2], foot[1], [B[0] + 120, B[1] + 150], [left + (right - left) * 0.62, 905], [right + 80, 915]]
  rp(D, smooth(edge) + ` L ${right + 80} 1010 L ${left - 80} 1010 Z`, wash(NEAR))
}

// Where the foot of the hill runs, from the bottom of its right slope back across to the
// left edge of the window
function hillFoot(L) {
  const B = L.hill[L.hill.length - 1]
  return [B, [B[0] - 70, B[1] + 34], [L.left + (B[0] - L.left) * 0.45, B[1] + 62], [L.left - 80, B[1] + 70]]
}

// The hill the building stands on: one mound in a flat wash, from the left edge of the
// window up to the plaza, down its right side and back along its foot. No lines on it: its
// colour alone tells it from the plain behind.
function drawHill(D, L) {
  const { left, f0, f1, hill } = L
  const foot = hillFoot(L)
  const outline = [[left - 80, f0[1] - 6], [f0[0], f0[1] - 2], f1, ...hill.slice(1), ...foot.slice(1)]
  rp(D, smooth(outline) + ' Z', wash(HILL))
}

// Grass ground on the left of the building, from the window's edge up to the left wing, in
// front of the plaza's end: it hides where the plaza stops, so the building looks set into
// the hill rather than standing on a slab
function drawLeftBank(D, L) {
  const { left, P, f0 } = L
  const w0 = P(-2, 0, 0), w1 = P(-2, 0, 232)
  const topLine = [[left - 80, w0[1] - 22], [(left + w0[0]) / 2, w0[1] - 26], [w0[0] - 6, w0[1] - 4], [w0[0], w0[1] + 2]]
  const rest = [w0, [w1[0] + 2, w1[1] + 6], [w1[0] + 2, f0[1] + 40], [left - 80, f0[1] + 60]]
  const shape = smooth(topLine) + ' L ' + rest.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ') + ' Z'
  rp(D, shape, wash(HILL))
  rp(D, smooth(topLine), { strokeWidth: 2.4 })
}

// ---------- the footpath ----------

// Half the gate's opening, between its posts: the path starts exactly this wide
const GATE_HALF = 37

// A point on the footpath: s along it, t across it (-1 and 1 are its two edges). Near the
// gate the path runs straight out between the gate posts, so its edges line up with them.
function pathAt(L, s, t) {
  const p = along(L.path, s)
  const n = [Math.sin(p.angle), -Math.cos(p.angle)]
  const b = clamp((s - L.straight) / 160, 0, 1)
  const cross = [-(1 - b) + b * n[0], b * n[1]]
  const len = Math.hypot(cross[0], cross[1]) || 1
  const half = (1 - b) * GATE_HALF * L.bs + b * L.pathW(p.y)
  return [p.x + (cross[0] / len) * half * t, p.y + (cross[1] / len) * half * t]
}

// One line along the path, t across it, from s0 to s1 along it
function pathLine(L, t, s0, s1, n = 60) {
  const out = []
  for (let i = 0; i <= n; i++) out.push(pathAt(L, s0 + ((s1 - s0) * i) / n, t))
  return out
}

// The footpath, paved in slabs: joints across it, further apart as they come toward you,
// one line down the middle, and its kerbs
function drawPath(D, L) {
  const { C } = D
  const end = L.pathEnd
  const a = pathLine(L, -1, 0, end), b = pathLine(L, 1, 0, end)
  D.poly([...a, ...[...b].reverse()], wash(PATH))
  // paving joints all the way down, further apart as they come toward you
  const joint = { stroke: C.muted, strokeWidth: 1.2, roughness: 0.6 }
  for (let s = 10; s < end - 4;) {
    const p = pathAt(L, s, -0.9), q = pathAt(L, s, 0.9)
    D.line(p[0], p[1], q[0], q[1], joint)
    s += 14 + L.pathW(along(L.path, s).y) * 0.6
  }
  // its edges: thin up the hill, bolder near you
  const half = Math.round(a.length / 2)
  for (const side of [a, b]) {
    rp(D, smooth(side.slice(0, half + 1)), { strokeWidth: 2 })
    rp(D, smooth(side.slice(half)), { strokeWidth: 2.8 })
  }
}

// ---------- the bike road ----------

// A point on the bike road: s along it, t across it (-1 and 1 are its two edges)
function roadAt(L, s, t) {
  const p = along(L.road, s)
  const n = [Math.sin(p.angle), -Math.cos(p.angle)]
  const half = L.roadW(p.y)
  return [p.x + n[0] * half * t, p.y + n[1] * half * t]
}

function roadLine(L, t, s0, s1, n = 60) {
  const out = []
  for (let i = 0; i <= n; i++) out.push(roadAt(L, s0 + ((s1 - s0) * i) / n, t))
  return out
}

const PATH = '#efe3c3', LANE = '#b9483c'

// The red bike road: painted red, with white bikes painted on it, and its kerbs
function drawRoad(D, L) {
  const { C } = D
  const end = L.roadEnd
  const a = roadLine(L, -1, 0, end), b = roadLine(L, 1, 0, end)
  D.poly([...a, ...[...b].reverse()], wash(LANE))
  const paint = { stroke: C.paper, strokeWidth: 3.8, roughness: 0.25, bowing: 0, disableMultiStroke: true }
  // the bikes painted on it: one in front of the station, one past the bend
  const onScreen = (s) => roadAt(L, s, 0)[0] < L.right - 70
  const first = L.road.find((p) => p[0] < L.dock.a + 330)
  if (first && onScreen(first[2])) roadBike(D, L, first[2], 1.45, paint)
  rp(D, smooth(a), { strokeWidth: 3 })
  rp(D, smooth(b), { strokeWidth: 3 })
}

// A bike painted flat on the road, facing along it: sc is how far along the road its
// middle is, r its size
function roadBike(D, L, sc, r, e) {
  const k = 0.05
  const g = (dx, dz) => roadAt(L, sc - dx * r, -dz * k)
  for (const cx of [-15, 15]) {
    const ring = []
    for (let t = 0; t <= 12; t++) ring.push(g(cx + 9 * Math.cos((t / 12) * Math.PI * 2), 8 + 9 * Math.sin((t / 12) * Math.PI * 2)))
    D.path(ring, e)
  }
  D.path([g(-15, 8), g(-5, -8), g(9, -8), g(0, 8), g(-15, 8)], e)
  D.path([g(15, 8), g(9, -8), g(7, -14), g(12, -15)], e)
  D.path([g(-5, -8), g(-7, -13)], e); D.path([g(-11, -13), g(-3, -13)], e)
}

// A round blue bike road sign on its post. (x, y): its foot.
function laneSign(D, x, y, u) {
  const { C } = D
  D.line(x - 10 * u, y, x + 10 * u, y, { strokeWidth: 3 })
  D.rect(x - 4 * u, y - 104 * u, 8 * u, 104 * u, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4 })
  const cy = y - 124 * u
  D.circle(x, cy, 58 * u, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.6 })
  D.circle(x, cy, 48 * u, { fill: SIGN_BLUE, fillStyle: 'solid', strokeWidth: 1.6, roughness: 0.6 })
  const w = { stroke: C.paper, strokeWidth: 2.6, roughness: 0.6 }
  for (const dx of [-10, 10]) D.circle(x + dx * u, cy + 7 * u, 13 * u, w)
  D.path([[x - 10 * u, cy + 7 * u], [x - 3 * u, cy - 4 * u], [x + 6 * u, cy - 4 * u], [x, cy + 7 * u], [x - 10 * u, cy + 7 * u]], w)
  D.path([[x + 10 * u, cy + 7 * u], [x + 6 * u, cy - 4 * u], [x + 4 * u, cy - 9 * u], [x + 8 * u, cy - 9 * u]], w)
  D.path([[x - 6 * u, cy - 8 * u], [x - 1 * u, cy - 8 * u]], w)
}

// The one bike road sign, beside the road at its bend, on the side away from the station
const signSize = (y) => 0.5 + ((y - 600) / 400) * 0.55
function drawSign(D, L) {
  const spots = []
  for (let s = 40; s < L.roadEnd - 60; s += 12) {
    const p = along(L.road, s)
    if (Math.abs(Math.sin(p.angle)) < 0.5) continue // only where the road runs toward you
    for (const t of [-1.5, 1.5]) {
      const [x, y] = roadAt(L, s, t)
      if (x > p.x - 20) continue // the side away from the station
      const u = signSize(y)
      if (y > 990 || x < L.left + 40) continue
      if (!L.free([x - 30 * u, y - 155 * u, x + 30 * u, y])) continue
      spots.push({ x, y, u })
    }
  }
  spots.sort((p, q) => p.y - q.y)
  // where the bend is under the ticket or out of the window: beside the road, left of the
  // station's ramp
  if (!spots.length) {
    const top = roadLine(L, -1, 0, L.roadEnd, 160)
    const x = L.dock.a - 34
    const near = top.reduce((p, q) => (Math.abs(q[0] - x) < Math.abs(p[0] - x) ? q : p))
    const y = near[1] - 6, u = signSize(y)
    if (y < 990 && L.free([x - 30 * u, y - 155 * u, x + 30 * u, y])) spots.push({ x, y, u })
  }
  const sp = spots[0]
  if (sp) { laneSign(D, sp.x, sp.y, sp.u); L.sign = sp }
}

// GIU's name in its three colours: G black, I red, U yellow
// How far a point is from the bike road's edge (below 0: on it)
const offRoad = (L, x, y) => L.road.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - y) - L.roadW(p[1])), 1e9)

// How far a point is from the footpath's edge (below 0: on it)
const offPath = (L, x, y) => L.path.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - y) - L.pathW(p[1])), 1e9)

// How big a plant looks at height y on the sheet: small far up the hill, big near you
const nearness = (y) => clamp(0.32 + ((y - 430) / 560) * 0.95, 0.3, 1.3)

// The two leafy trees beside the building, where they stay clear of the ticket
function hillTrees(L) {
  const { left, bs, bx, f1 } = L
  const out = []
  if (bx - 50 * bs > left + 30) out.push({ x: bx - 50 * bs, y: L.by + 8, s: 0.58 * bs })
  out.push({ x: f1[0] + 34 * bs, y: f1[1] + 6, s: 0.55 * bs })
  return out.filter((t) => L.free([t.x - 80 * t.s, t.y - 240 * t.s, t.x + 80 * t.s, t.y]))
}

// Where the plants go: a row along the plaza wall, both edges of the footpath, and small
// beds over the lawns and slopes and in front of the station: a bush (some in flower) with
// a fern, tulips or a grass clump beside it, and now and then wild flowers in front. No
// plant ever overlaps another (so no flowers seem to sit on a bush), and none go on a path,
// the bike lane, the station, the sign or under the ticket. Nearest drawn last.
const SIZE = { bush: [84, 56], flowers: [84, 56], fern: [96, 56], tulips: [50, 66], grass: [70, 56], wild: [76, 22] }
const PETAL_ORDER = ['pink', 'yellow', 'white', 'red', 'orange', 'blue']
const COMPANIONS = ['fern', 'tulips', 'grass', 'tulips', 'fern']
function plantSpots(L) {
  const rnd = seeded(303)
  const { P, bs, left, right, dock } = L
  const placed = []
  const plazaFront = P(0, 0, 240)[1]
  const bLeft = P(-40, 0, 0)[0], bRight = P(430, 0, 240)[0]
  const boxOf = (kind, x, y, s) => { const [w, h] = SIZE[kind]; return [x - (w * s) / 2, y - h * s, x + (w * s) / 2, y] }
  const fits = (kind, x, y, s) => {
    const [x0, y0, x1, y1] = boxOf(kind, x, y, s)
    const half = (x1 - x0) / 2
    if (y > 1040 || x < left - 20 || x > right + 20) return false
    if (!L.free([x0, y0, x1, y1])) return false
    if (offPath(L, x, y) < half * 0.85 || offPath(L, x, y0 + (y1 - y0) * 0.5) < half * 0.6) return false
    if (Math.min(offRoad(L, x, y), offRoad(L, x0, y), offRoad(L, x1, y), offRoad(L, x, y0 + (y1 - y0) * 0.4)) < 6) return false
    if (x1 > dock.a - 40 && y0 < dock.FF + 20) return false // the station
    if (L.sign && x1 > L.sign.x - 30 && x0 < L.sign.x + 30 && y > L.sign.y - 170 * L.sign.u && y0 < L.sign.y + 10) return false
    if (x1 > bLeft && x0 < bRight && y < plazaFront + 4) return false // the building and its plaza
    if (y < yAt(L.ground, x) + 10) return false // the far plain's edge (the sky)
    // never overlapping another plant
    for (const p of placed) {
      const b = p.box
      if (x0 < b[2] - 3 && x1 > b[0] + 3 && y0 < b[3] - 3 && y1 > b[1] + 3) return false
    }
    return true
  }
  const add = (kind, x, y, s, petal) => {
    if (!fits(kind, x, y, s)) return false
    placed.push({ kind, x, y, s, box: boxOf(kind, x, y, s), petal: petal || PETAL_ORDER[placed.length % PETAL_ORDER.length], seed: Math.floor(rnd() * 1e6) })
    return true
  }
  // a bed: a bush, a companion beside it, sometimes wild flowers in front
  const bed = (x, y, k) => {
    const petal = PETAL_ORDER[Math.floor(rnd() * PETAL_ORDER.length)]
    const main = rnd() < 0.45 ? 'flowers' : 'bush'
    const s = k * (0.9 + rnd() * 0.25)
    if (!add(main, x, y, s, petal)) return
    const side = rnd() < 0.5 ? -1 : 1
    const comp = COMPANIONS[Math.floor(rnd() * COMPANIONS.length)]
    const cs = k * (0.8 + rnd() * 0.2)
    const gap = (SIZE[main][0] * s) / 2 + (SIZE[comp][0] * cs) / 2 + 2
    if (!add(comp, x + side * gap, y + 4 * k, cs, petal)) add(comp, x - side * gap, y + 4 * k, cs, petal)
    if (rnd() < 0.35 && y > 640) add('wild', x + side * 10 * k, y + 16 * k, k, petal)
  }
  // along the plaza wall, both sides of the gate
  for (let X = -10; X < 410; X += 62) {
    if (X > 120 && X < 262) continue
    const [x, y] = P(X, 0, 250)
    add(X % 124 < 62 ? 'flowers' : 'bush', x, y + 4, 0.42 * bs, 'pink')
  }
  // both edges of the footpath, on and on down the hill
  let side = 1
  const edgeKinds = ['bush', 'fern', 'flowers', 'grass', 'tulips', 'bush']
  for (let s = L.straight + 30, n = 0; s < L.pathEnd - 10; s += 40 + L.pathW(along(L.path, s).y) * 1.1, n++) {
    const p = along(L.path, s)
    const k = nearness(p.y)
    const kind = edgeKinds[n % edgeKinds.length]
    const [x, y] = pathAt(L, s, side * (1.3 + (SIZE[kind][0] * k) / 2 / L.pathW(p.y)))
    add(kind, x, y + 6 * k, k)
    side = -side
  }
  // beds over the rest of the grass, further apart and bigger toward the bottom
  for (let y = 480; y < 1040;) {
    const k = nearness(y)
    for (let x = left + 30 + rnd() * 80 * k; x < right; x += (150 + rnd() * 90) * k) {
      if (rnd() < 0.3) continue
      bed(x, y + rnd() * 20 * k, k)
    }
    y += 70 * k
  }
  return placed.sort((a, b) => a.y - b.y)
}

function drawPlants(D, L) {
  for (const p of plantSpots(L)) {
    const rnd = seeded(p.seed)
    const petal = PETALS[p.petal]
    if (p.kind === 'bush') bushPlant(D, p.x, p.y, p.s, rnd)
    else if (p.kind === 'flowers') bushPlant(D, p.x, p.y, p.s, rnd, petal)
    else if (p.kind === 'fern') fern(D, p.x, p.y, p.s, rnd)
    else if (p.kind === 'tulips') tulips(D, p.x, p.y, p.s, rnd, p.petal === 'white' || p.petal === 'blue' ? PETALS.red : petal)
    else if (p.kind === 'grass') grassClump(D, p.x, p.y, p.s, rnd)
    else wildflowers(D, p.x, p.y, p.s, rnd, petal)
  }
}

// Far away on the plain, right of the hill: an acacia or two, small, behind everything
function drawFarTrees(D, L) {
  const rnd = seeded(808)
  const end = L.hill[L.hill.length - 1][0]
  for (const f of [0.35, 0.8]) {
    const x = end + 80 + (L.ticketLeft - end - 160) * f
    const y = yAt(L.ground, x) + 14
    const s = 0.55 + f * 0.2
    if (x > L.ticketLeft - 90 * s || !L.free([x - 80 * s, y - 110 * s, x + 80 * s, y])) continue
    acacia(D, x, y, s, rnd)
  }
}

// GIU's building: one U-shaped block, the back part and two wings toward you joined into
// one, seen from the front and a little from above, on a paved plaza on top of the hill
function drawBuilding(D, L) {
  const { C } = D
  const { P, bs } = L
  const H = 140, FLOORS = 4
  const poly = (pts, e) => rp(D, `M ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')} Z`, e)
  const paper = { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 }
  const shade = { stroke: 'none', fill: C.ink, fillStyle: 'hachure', hachureGap: 6, fillWeight: 1.1, hachureAngle: 70 }
  const fh = (H - 14) / FLOORS
  const rnd = seeded(29)
  const glass = (lit) => lit
    ? { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2 }
    : { fill: C.sky, fillStyle: 'hachure', hachureGap: 4, fillWeight: 1, strokeWidth: 2 }
  // a wall facing you (Z fixed) with its windows; skip(X, floor) leaves a window out
  const front = (x0, x1, z, skip = () => false) => {
    poly([P(x0, 0, z), P(x1, 0, z), P(x1, H, z), P(x0, H, z)], { ...paper, strokeWidth: 3.5 })
    poly([P(x0, 0, z), P(x1, 0, z), P(x1, 6, z), P(x0, 6, z)], { fill: C.ink, fillStyle: 'hachure', hachureGap: 3, fillWeight: 1, strokeWidth: 2 })
    const cols = Math.max(2, Math.round((x1 - x0) / 32))
    const cw = (x1 - x0 - 14) / cols
    for (let f = 0; f < FLOORS; f++) {
      for (let c = 0; c < cols; c++) {
        const X = x0 + 9 + c * cw
        if (skip(X + cw / 2, f)) continue
        const p = P(X, H - 10 - f * fh, z)
        const lit = (f * 7 + c * 3 + x0) % 11 === 0
        D.rect(p[0], p[1], (cw - 9) * bs, (fh - 12) * bs, glass(lit))
        // each dark window can light up as you type your e-mail (drawn on the glow layer)
        // (not the back wall's windows that the left wing hides; the glow layer sits on top)
        if (!lit && (z > 64 || X + 0.3 * z >= 90 + 0.3 * 190 - 1)) L.windows.push({ x: p[0], y: p[1], w: (cw - 9) * bs, h: (fh - 12) * bs, order: rnd() })
      }
    }
  }
  // a wall facing left (X fixed), in shade, with its windows drawn slanted
  const side = (x, z0, z1) => {
    const face = [P(x, 0, z0), P(x, H, z0), P(x, H, z1), P(x, 0, z1)]
    poly(face, paper)
    poly(face, shade)
    const cols = Math.max(2, Math.round((z1 - z0) / 64))
    const cw = (z1 - z0 - 16) / cols
    for (let f = 0; f < FLOORS; f++) {
      for (let c = 0; c < cols; c++) {
        const z = z0 + 8 + c * cw, y = H - 10 - f * fh
        poly([P(x, y, z), P(x, y, z + cw - 26), P(x, y - fh + 12, z + cw - 26), P(x, y - fh + 12, z)], glass(false))
      }
    }
  }
  // the plaza the building stands on: flat paving
  const PZ = 232
  poly([P(-24, 0, -10), P(408, 0, -10), P(408, 0, PZ), P(-24, 0, PZ)], { fill: C.bg, fillStyle: 'solid', strokeWidth: 2.5 })
  for (let z = 90; z < PZ; z += 38) { const a = P(96, 0, z), b = P(288, 0, z); D.line(a[0], a[1], b[0], b[1], { strokeWidth: 1.2, stroke: C.muted }) }
  // back to front: the outside of the left wing, the back wall of the courtyard with the
  // GIU sign, the shadow the left wing throws across the courtyard, the inside of the
  // right wing, the fronts of both wings, and last the roof, one U over all of it
  side(0, 0, 190)
  const sign = [146, 238]
  front(90, 294, 64, (X, f) => f === 0 && X > sign[0] - 8 && X < sign[1] + 8)
  const s0 = P(sign[0], H - 8, 64), s1 = P(sign[1], H - 36, 64)
  D.rect(s0[0], s0[1], s1[0] - s0[0], s1[1] - s0[1], { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
  giu(D, (s0[0] + s1[0]) / 2, s1[1] - 5 * bs, 24 * bs)
  poly([P(90, 0, 64), P(126, 0, 64), P(126, 0, 190), P(90, 0, 190)], { ...shade, hachureGap: 5, hachureAngle: 20 })
  side(294, 64, 190)
  front(0, 90, 190)
  front(294, 384, 190)
  // seen from below there is no roof to see: just a cornice along the top of each wall
  for (const [x0, x1, z] of [[0, 90, 190], [294, 384, 190], [90, 294, 64]]) {
    const a = P(x0, H, z), b = P(x1, H, z)
    D.line(a[0] - 4, a[1] - 3, b[0] + 4, b[1] - 3, { strokeWidth: 4 })
  }
  // the front wall of the plaza, with the gate in the middle where the path comes in
  const gl = 148, gr = 236, WH = 16
  for (const [x0, x1] of [[-24, gl - 6], [gr + 6, 408]]) {
    poly([P(x0, 0, PZ), P(x1, 0, PZ), P(x1, WH, PZ), P(x0, WH, PZ)], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.6 })
    poly([P(x0, WH, PZ), P(x1, WH, PZ), P(x1, WH, PZ - 8), P(x0, WH, PZ - 8)], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2 })
  }
  // the gate leaves stand open, swung in toward the courtyard, with their bars
  const leaf = (hx, ex, ez) => {
    const top = 40
    poly([P(hx, 2, PZ), P(ex, 2, ez), P(ex, top, ez), P(hx, top, PZ)], { strokeWidth: 2.4 })
    for (let t = 0.2; t < 0.95; t += 0.2) {
      const x = hx + (ex - hx) * t, z = PZ + (ez - PZ) * t
      const a = P(x, 2, z), b = P(x, top, z)
      D.line(a[0], a[1], b[0], b[1], { strokeWidth: 1.8 })
    }
  }
  leaf(gl, gl + 18, PZ - 36)
  leaf(gr, gr - 18, PZ - 36)
  // the two gate posts, with an iron arch between them
  for (const X of [gl, gr]) {
    poly([P(X - 6, 0, PZ + 4), P(X + 6, 0, PZ + 4), P(X + 6, 54, PZ + 4), P(X - 6, 54, PZ + 4)], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.8 })
    const c = P(X, 58, PZ + 4)
    D.circle(c[0], c[1], 10 * bs, { fill: C.red, fillStyle: 'solid', strokeWidth: 2 })
  }
  const a0 = P(gl + 6, 50, PZ + 4), a1 = P(gr - 6, 50, PZ + 4), am = P((gl + gr) / 2, 66, PZ + 4)
  D.curve([a0, am, a1], { strokeWidth: 3 })
}

// A point on the path: s along it, t across it (-1 and 1 are its two edges). Near the gate
// the path runs straight out between the gate posts, so its edges line up with them.

function bikeBack(D, x, y, s, tilt = 9) {
  const { C } = D
  const P = (px, py) => [x + px * s, y + py * s]
  const L2 = (a, b, e) => { const p = P(...a), q = P(...b); D.line(p[0], p[1], q[0], q[1], e) }
  const g = D.group(() => {
    // the pedals stick out on both sides of the wheel
    L2([-24, -31], [24, -27], { strokeWidth: 3 })
    for (const px of [-28, 20]) { const p = P(px, -33 + (px < 0 ? 0 : 3)); D.rect(p[0], p[1], 9 * s, 5 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.5 }) }
    // the handlebar, further away and wider than the saddle, with its grips and brake levers
    L2([-26, -110], [26, -114], { strokeWidth: 3.5 })
    L2([-30, -110], [-21, -110], { strokeWidth: 7 }); L2([21, -114], [30, -114], { strokeWidth: 7 })
    L2([-17, -109], [-22, -101], { strokeWidth: 2 }); L2([17, -113], [22, -105], { strokeWidth: 2 })
    L2([0, -112], [0, -100], { strokeWidth: 3 })
    // the seat stays, from the hub up to the seat post
    L2([-7, -36], [-2, -88], { strokeWidth: 3.2, stroke: C.red }); L2([7, -36], [2, -88], { strokeWidth: 3.2, stroke: C.red })
    // the back tyre, edge on
    const w = P(0, -36)
    D.ellipse(w[0], w[1], 16 * s, 72 * s, { fill: C.ink, fillStyle: 'hachure', hachureGap: 2.5, fillWeight: 1.3, strokeWidth: 3 })
    L2([-14, -36], [14, -36], { strokeWidth: 3.2 })
    // the rack, the mudguard and its reflector
    const r = P(-17, -85); D.rect(r[0], r[1], 34 * s, 6 * s, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2 })
    const m = P(-8, -79); D.rect(m[0], m[1], 16 * s, 22 * s, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2 })
    const f = P(-5, -73); D.rect(f[0], f[1], 10 * s, 8 * s, { fill: C.red, fillStyle: 'solid', strokeWidth: 1.4 })
    // the seat post with its little light, and the saddle seen from behind
    L2([0, -88], [0, -99], { strokeWidth: 3.5 })
    const l = P(0, -93); D.circle(l[0], l[1], 6 * s, { fill: C.red, fillStyle: 'solid', strokeWidth: 1.4 })
    const sd = P(0, -103); D.ellipse(sd[0], sd[1], 30 * s, 12 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
  })
  g.setAttribute('transform', `rotate(${tilt} ${x.toFixed(1)} ${y.toFixed(1)})`)
}

// A person standing at the dock, looking down at their phone to unlock a bike: jeans,

function hoop(D, x, y, k) {
  const { C } = D
  const far = [x + 22 * k, y - 50 * k]
  const d = `M ${x} ${y} L ${x} ${y - 70 * k} C ${x} ${y - 98 * k} ${far[0]} ${far[1] - 86 * k} ${far[0]} ${far[1] - 58 * k} L ${far[0]} ${far[1]}`
  rp(D, d, { strokeWidth: 5 * Math.max(0.8, k) })
  rp(D, `M ${x + 2.5 * k} ${y - 8 * k} L ${x + 2.5 * k} ${y - 68 * k}`, { strokeWidth: 1.4, stroke: C.paper, roughness: 0.6 })
  D.line(x - 7 * k, y + 1, x + 7 * k, y, { strokeWidth: 3 })
}

// The dock post at the head of a bay: the bike's front wheel locks into it. A light on top
// shows the bay is working. (x, y): its foot.
function dockPost(D, x, y, k) {
  const { C } = D
  rp(D, `M ${x - 8 * k} ${y} L ${x - 8 * k} ${y - 58 * k} Q ${x} ${y - 68 * k} ${x + 8 * k} ${y - 58 * k} L ${x + 8 * k} ${y} Z`, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4 })
  D.circle(x, y - 54 * k, 7 * k, { fill: C.green, fillStyle: 'solid', strokeWidth: 1.6 })
  D.rect(x - 5 * k, y - 38 * k, 10 * k, 14 * k, { fill: C.ink, fillStyle: 'hachure', hachureGap: 2.5, strokeWidth: 1.6 })
}

// The route on the kiosk's screen, round the kiosk's foot (its dot rides along it)
const KIOSK_ROUTE = [[-8, -118], [-3, -126], [2, -120], [8, -125]]

// The station's kiosk: a tall stand with a screen and a card reader, and the area map on
// its front. (x, y): the middle of its foot.
function kiosk(D, x, y, k) {
  const { C } = D
  const paper = { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.6 }
  D.rect(x - 26 * k, y - 6 * k, 52 * k, 8 * k, { fill: C.ink, fillStyle: 'hachure', hachureGap: 3, strokeWidth: 2 })
  rp(D, `M ${x - 20 * k} ${y - 6 * k} L ${x - 20 * k} ${y - 142 * k} Q ${x} ${y - 154 * k} ${x + 20 * k} ${y - 142 * k} L ${x + 20 * k} ${y - 6 * k} Z`, paper)
  D.rect(x - 14 * k, y - 132 * k, 28 * k, 20 * k, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
  D.rect(x - 11 * k, y - 129 * k, 22 * k, 14 * k, { fill: C.sky, fillStyle: 'solid', strokeWidth: 1.2 })
  // the screen: a route on a little map, with a bike's dot riding along it (lights layer)
  D.path(KIOSK_ROUTE.map(([u, v]) => [x + u * k, y + v * k]), { strokeWidth: 1.3, stroke: C.ink, roughness: 0.4 })
  D.rect(x - 6 * k, y - 106 * k, 12 * k, 4 * k, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1 })
  // the map: a few streets, the river, and a red dot for "you are here"
  D.rect(x - 15 * k, y - 94 * k, 30 * k, 64 * k, { fill: C.bg, fillStyle: 'solid', strokeWidth: 2 })
  D.path([[x - 15 * k, y - 80 * k], [x - 2 * k, y - 70 * k], [x + 15 * k, y - 74 * k]], { strokeWidth: 1.2, stroke: C.muted })
  D.path([[x - 6 * k, y - 94 * k], [x - 4 * k, y - 60 * k], [x + 2 * k, y - 30 * k]], { strokeWidth: 1.2, stroke: C.muted })
  D.path([[x - 15 * k, y - 48 * k], [x + 15 * k, y - 54 * k]], { strokeWidth: 2.4, stroke: C.sky })
  D.circle(x + 6 * k, y - 62 * k, 6 * k, { fill: C.red, fillStyle: 'solid', strokeWidth: 1.2 })
}

// The bike station, at ground level just above the bike road: a low base with its kerb, a
// canopy over it, the kiosk, and up to five bays. Each bay has a base plate, a dock post with
// its light, a bike parked from behind, and its P sign; metal stands part the bays. The red
// bike road runs along its front kerb.
function drawDock(D, L) {
  const { C } = D
  const { a, b, FF, FB } = L.dock
  const R = b + 60, K = 8, DY = FF - 956 // K: the base's height; DY: how far up the canopy sits
  // a point on the base's top: x across, d from the front edge (0) to the back (1)
  const fy = (x, d) => FF - (8 * (x - a)) / (R - a) - (FF - FB) * d
  const fx = (x, d) => x + 22 * d
  const paper = { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.6 }
  // the base: its top, the kerb along its front, and a yellow line along the edge
  D.poly([[a, FF], [R, FF - 8], [R + 22, FB - 8], [a + 22, FB]], { ...paper, strokeWidth: 3 })
  D.poly([[a, FF], [R, FF - 8], [R, FF - 8 + K], [a, FF + K]], { ...paper, strokeWidth: 2.6 })
  D.line(a + 10, FF - 6, R, FF - 14, { stroke: C.mustard, strokeWidth: 4 })
  // what fits on it, kept inside the window's right edge (a little left of b): the kiosk,
  // then the bays
  const kx = a + 32
  const x0 = a + 84, x1 = b - 40
  const n = Math.max(2, Math.min(5, Math.floor((x1 - x0) / 64))), bay = (x1 - x0) / n, k = Math.min(1, bay / 84)
  // the canopy: a slanted roof on a post at each end
  for (const x of [a + 6, b - 40]) {
    const y0 = fy(x, 0.9)
    rp(D, `M ${x - 7} ${y0} L ${x - 6} ${712 + DY} L ${x + 6} ${710 + DY} L ${x + 7} ${y0 - 2} Z`, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.8 })
    D.line(x - 15, y0, x + 15, y0 - 2, { strokeWidth: 3.5 })
  }
  rp(D, `M ${a - 40} ${706 + DY} L ${b + 40} ${680 + DY} L ${b + 40} ${648 + DY} L ${a - 14} ${672 + DY} Z`, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3.5 })
  rp(D, `M ${a - 40} ${706 + DY} L ${b + 40} ${680 + DY} L ${b + 40} ${664 + DY} L ${a - 30} ${690 + DY} Z`, { stroke: 'none', fill: C.red, fillStyle: 'hachure', hachureGap: 5, fillWeight: 1.8 })
  rp(D, `M ${a - 14} ${672 + DY} L ${a + 40} ${636 + DY} L ${b + 40} ${610 + DY} L ${b + 40} ${648 + DY} Z`, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
  for (let x = a + 20; x < b + 30; x += 44) {
    const y0 = 672 + DY - ((x - a) / (b - a)) * 24
    D.line(x - 10, y0 - 2, x + 34, y0 - 34, { strokeWidth: 1.6, stroke: C.muted })
  }
  // the base plate the docks stand on, and the rail along the back of the bays
  D.poly([[fx(x0, 0.15), fy(x0, 0.15)], [fx(x1, 0.15), fy(x1, 0.15)], [fx(x1, 0.92), fy(x1, 0.92)], [fx(x0, 0.92), fy(x0, 0.92)]], { fill: C.ink, fillStyle: 'hachure', hachureGap: 7, fillWeight: 0.9, hachureAngle: -20, strokeWidth: 2.2 })
  D.line(fx(x0, 0.86), fy(x0, 0.86) - 30 * k, fx(x1, 0.86), fy(x1, 0.86) - 30 * k, { strokeWidth: 3.5 })
  for (let i = 0; i < n; i++) {
    const cx = x0 + bay * (i + 0.5)
    // the parking sign, hung under the canopy, with the bay number under it
    const top = 700 + DY - ((cx - a) / (b - a)) * 24
    const sw = 38 * Math.max(0.8, k), sy = top + 34
    D.line(cx - sw * 0.3, top + 6, cx - sw * 0.3, sy, { strokeWidth: 1.8 }); D.line(cx + sw * 0.3, top + 5, cx + sw * 0.3, sy, { strokeWidth: 1.8 })
    D.rect(cx - sw / 2, sy, sw, sw * 0.95, { fill: C.sky, fillStyle: 'solid', strokeWidth: 2.5 })
    D.text(cx, sy + sw * 0.75, 'P', { size: sw * 0.65, anchor: 'middle', font: 'display', fill: C.ink })
    D.text(cx, sy + sw + 22, String(i + 1), { size: 20, anchor: 'middle', font: 'hand', weight: 700 })
    // the dock post at the back of the bay, then the bike in front of it
    dockPost(D, fx(cx + 10 * k, 0.86), fy(cx, 0.86), k)
    // the bay's little status light, set in the kerb in front of it (lit on the lights layer)
    D.rect(cx - 6, fy(cx, 0) + 1.5, 12, 5, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.2, roughness: 0.4 })
    L.lights.push({ x: cx - 4.5, y: fy(cx, 0) + 2.5, w: 9, h: 3 })
    const bx = fx(cx - 6 * k, 0.35), by = fy(cx, 0.35), bk = 1.02 * k
    bikeBack(D, bx, by, bk, 6 + (i % 2) * 2)
  }
  // the metal stands between the bays, and at both ends of the row
  for (let i = 0; i <= n; i++) {
    const x = x0 + bay * i
    hoop(D, fx(x, 0.12), fy(x, 0.12), k)
  }
  const kp = [fx(kx, 0.55), fy(kx, 0.55)]
  kiosk(D, kp[0], kp[1], 1)
  L.kiosk = { x: kp[0], y: kp[1] }
  // the departure board, hung from the canopy over the kiosk; its time is on the lights layer
  const bw = 74, bh = 34, bx = kp[0] - bw / 2 + 4
  const roofAt = (x) => 706 + DY - ((x - (a - 40)) / (b + 80 - a)) * 26
  const by = roofAt(bx + bw / 2) + 10
  D.line(bx + 12, roofAt(bx + 12) - 2, bx + 12, by, { strokeWidth: 1.8 })
  D.line(bx + bw - 12, roofAt(bx + bw - 12) - 2, bx + bw - 12, by, { strokeWidth: 1.8 })
  D.rect(bx, by, bw, bh, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2.6 })
  L.board = { x: bx, y: by, w: bw, h: bh }
  // where the station cat lies: on the canopy roof, near its left end
  const cx = a + 74
  const front = 672 + DY - ((cx - (a - 14)) / (b + 54 - a)) * 24
  const back = 636 + DY - ((cx - (a + 40)) / (b - a)) * 26
  L.cat = { x: cx, y: (front * 0.6 + back * 0.4) + 2 }
}


// ---------- the train ----------

const SPEED = 290 // how fast the train runs, sheet units a second
const FIRST_WAIT = 3.5

// Each car is its own small picture, drawn once; moving it is only a CSS transform, which
// the graphics card does without drawing anything again
const BOX = { x: -CAR / 2 - 24, y: -CAR_H - 24, w: CAR + 48, h: CAR_H + 44 }
function buildTrain(holder, scale) {
  holder.replaceChildren()
  return ['head', 'mid', 'tail'].map((kind, i) => {
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('class', 'doodle auth-art__car')
    svg.setAttribute('viewBox', `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`)
    svg.style.width = `${BOX.w * scale}px`
    svg.style.height = `${BOX.h * scale}px`
    svg.style.left = `${BOX.x * scale}px`
    svg.style.top = `${BOX.y * scale}px`
    svg.style.transformOrigin = `${-BOX.x * scale}px ${-BOX.y * scale}px`
    svg.style.visibility = 'hidden'
    holder.append(svg)
    const g = document.createElementNS(NS, 'g')
    svg.append(g)
    const D = createKit(g, { animate: false, firstSeed: 500 + i * 41 })
    let sd = (500 + i * 41) * 31
    D.seed = () => (sd += 13)
    drawCar(D, kind)
    return svg
  })
}

// Puts the cars on the track with the head s along it; says how much of the train shows,
// where it is and how near
function place(cars, L, at, s) {
  let pos = s, seen = 0, sumX = 0, head = null
  for (const car of cars) {
    const p = along(L.track, pos)
    const k = L.depth(p.x)
    const on = pos > 0 && p.x > L.left - CAR && p.x < L.right + CAR
    car.style.visibility = on ? 'visible' : 'hidden'
    if (on) {
      const x = (p.x - at.left) * at.scale, y = (p.y - at.top) * at.scale
      car.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${((p.angle * 180) / Math.PI).toFixed(2)}deg) scale(${k.toFixed(3)})`
      if (car === cars[0]) head = { x, y, angle: p.angle, k, sx: p.x }
      seen += 1 / cars.length
      sumX += p.x
    }
    pos -= (CAR + CAR_GAP) * k
  }
  return { seen, head, x: seen ? sumX / Math.round(seen * cars.length) : 0, k: L.depth(along(L.track, s).x) }
}

// GIU's dark windows, on their own small layer: they light up one by one as you type your
// e-mail and go dark as you delete it. Only these few rectangles change, so typing stays
// quick.
function drawWindows(glow, L) {
  const D = createKit(glow, { animate: false, firstSeed: 77 })
  return L.windows.slice().sort((a, b) => a.order - b.order).map((w) => {
    const g = D.group(() => D.rect(w.x, w.y, w.w, w.h, { fill: D.C.mustard, fillStyle: 'solid', strokeWidth: 2 }), { className: 'auth-art__window' })
    return g
  })
}

// ---------- holding the still drawing as a picture ----------

// Once the ground and the front have drawn themselves in, each is turned into one plain
// image: a big drawing of thousands of hand-drawn lines costs the browser a lot to keep
// showing while other things move, a picture of it costs nearly nothing. The words (the
// P signs, the bay numbers, GIU's sign) stay as they are, on top, in their own fonts.
function freeze(svg, keep) {
  if (!svg.isConnected || !svg.clientWidth) return
  const copy = svg.cloneNode(true)
  copy.querySelectorAll('text').forEach((t) => t.remove())
  copy.setAttribute('xmlns', NS)
  copy.setAttribute('width', svg.clientWidth)
  copy.setAttribute('height', svg.clientHeight)
  copy.removeAttribute('class')
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  const img = new Image()
  img.className = 'auth-art__layer auth-art__still'
  img.alt = ''
  img.src = url
  keep.push({ img, url })
  img.decode().then(() => {
    if (!svg.isConnected || !img.src) return
    svg.before(img)
    svg.classList.add('is-frozen')
  }).catch(() => {})
}

// ---------- small moving pictures ----------

// A small picture of its own, as its own element: (x, y) is a point on the sheet, the
// picture is drawn round (0, 0) inside box (sheet units), and it moves and turns round
// (0, 0). Moving it is a CSS transform, which the graphics card does without drawing
// anything again. frames > 1: drawn that many times and played like a little GIF.
function sprite(holder, at, x, y, box, draw, { cls = '', seed = 1, frames = 1, fps = SCENE_FPS } = {}) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', `doodle auth-art__sprite ${cls}`)
  svg.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`)
  const k = at.scale
  Object.assign(svg.style, {
    left: `${(x - at.left + box.x) * k}px`, top: `${(y - at.top + box.y) * k}px`,
    width: `${box.w * k}px`, height: `${box.h * k}px`,
    transformOrigin: `${-box.x * k}px ${-box.y * k}px`,
  })
  holder.append(svg)
  boil(svg, draw, { animate: false, seed, frames, fps })
  return svg
}

// A plain box on a layer (a glow, the board's text, a place to press), in sheet units
function lamp(holder, at, x, y, w, h, cls, tag = 'div') {
  const el = document.createElement(tag)
  el.className = cls
  const k = at.scale
  Object.assign(el.style, { left: `${(x - at.left) * k}px`, top: `${(y - at.top) * k}px`, width: `${w * k}px`, height: `${h * k}px` })
  holder.append(el)
  return el
}

const box = (x0, y0, x1, y1) => ({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 })
const px = (v, at) => `${(v * at.scale).toFixed(1)}px`

// The train's headlight at night: the lamp glowing, and a soft beam ahead of it that fades
// out as it goes, its edges blurred like real light. (0, 0): the lamp; it points left.
function headlightSvg(holder, at) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'auth-art__sprite auth-art__beam')
  svg.setAttribute('viewBox', '-240 -50 260 100')
  const k = at.scale
  Object.assign(svg.style, { left: `${-240 * k}px`, top: `${-50 * k}px`, width: `${260 * k}px`, height: `${100 * k}px`, transformOrigin: `${240 * k}px ${50 * k}px`, visibility: 'hidden' })
  svg.innerHTML = `
    <defs>
      <radialGradient id="pu-beam" cx="1" cy="0.5" r="1" fx="1" fy="0.5">
        <stop offset="0" stop-color="#fff1bf" stop-opacity="0.75"/>
        <stop offset="0.45" stop-color="#ffe08a" stop-opacity="0.32"/>
        <stop offset="1" stop-color="#ffe08a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="pu-lamp">
        <stop offset="0" stop-color="#fffbe6"/>
        <stop offset="0.35" stop-color="#ffe9a0" stop-opacity="0.9"/>
        <stop offset="1" stop-color="#ffe08a" stop-opacity="0"/>
      </radialGradient>
      <filter id="pu-soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <path d="M 0 -6 L -215 -34 Q -232 0 -215 34 L 0 6 Z" fill="url(#pu-beam)" filter="url(#pu-soft)"/>
    <circle r="16" fill="url(#pu-lamp)"/>`
  holder.append(svg)
  return svg
}

// Builds everything that moves or lights up, for one layout. Returns what the clock and the
// page talk to.
function buildLife({ sky, sun, life, lights, at, L, motion }) {
  for (const el of [sky, sun, life, lights]) el.replaceChildren()
  const anims = []
  let calmed = false
  const keep = (a) => { anims.push(a); if (!motion()) { a.pause(); a.currentTime = 0 } return a }
  // Things that happen now and then (a hop, a flick of the tail, a falling leaf) are played
  // once each time, so in between nothing is moving and nothing has to be drawn
  const timers = []
  const nowAndThen = (fn, min, max, first = min) => {
    const t = { id: 0 }
    const go = () => { if (motion() && !document.hidden) fn(); t.id = setTimeout(go, min + Math.random() * (max - min)) }
    t.id = setTimeout(go, first)
    timers.push(t)
  }
  const { left, right, top } = L
  const k = at.scale
  const rnd = seeded(91)

  // ---- the sun, the moon and the stars: they set and rise behind the track ----
  // The layer shows only the sky above the track, so going down they slip behind it
  const edge = L.track.filter((p) => p[0] > left - 60 && p[0] < right + 60).filter((_, i) => i % 3 === 0)
  sun.style.clipPath = `polygon(${[[right + 60, top - 400], [left - 60, top - 400], ...edge.slice().reverse().map(([x, y]) => [x, y - 4])]
    .map(([x, y]) => `${px(x - left, at)} ${px(y - top, at)}`).join(', ')})`
  const sunEl = sprite(sun, at, left - 30, top - 30, box(-SUN_R - 80, -SUN_R - 80, SUN_R + 80, SUN_R + 80), drawSun, { cls: 'auth-art__sun', seed: 15 })
  sunEl.style.setProperty('--set-x', px(70, at)); sunEl.style.setProperty('--set-y', px(150, at)); sunEl.style.setProperty('--gone-y', px(700, at))
  const mx = left + 140
  const my = Math.min(top + 105, yAt(L.track, mx) - 135)
  const moonEl = sprite(sun, at, mx, my, box(-66, -66, 66, 66), moon, { cls: 'auth-art__moon', seed: 120 })
  moonEl.style.setProperty('--gone-y', px(yAt(L.track, mx) - my + 90, at))
  // they start in their places: only a change of the time of day makes them move
  for (const el of [sunEl, moonEl]) { el.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = '' })) }
  const starBox = document.createElement('div')
  starBox.className = 'auth-art__stars'
  sun.append(starBox)
  const twinkles = []
  const sr = seeded(17)
  for (let n = 0, made = 0; n < 60 && made < 18; n++) {
    const x = left + 40 + sr() * (right - left - 80), y = top + 24 + sr() * 260
    if (x > L.logo.x0 - 40 && x < L.logo.x1 + 40 && y < L.logo.y1 + 30) continue
    if (x > L.ticketLeft - 30 && x < L.ticketRight + 30) continue
    if (y > yAt(L.track, x) - 30 || Math.hypot(x - mx, y - my) < 95) continue
    const el = sprite(starBox, at, x, y, box(-10, -10, 10, 10), twinkle, { cls: 'auth-art__star', seed: 130 + n })
    el.style.scale = (0.6 + sr() * 0.6).toFixed(2)
    if (made % 3 === 0) twinkles.push(el.animate([{ opacity: 1 }, { opacity: 0.3 }], { duration: 1600 + sr() * 2200, delay: -sr() * 3000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }))
    made++
  }

  // ---- the sky: a few small clouds, high up, drifting to and fro beside the wordmark ----
  const clouds = []
  const bands = [[left + 300, L.logo.x0 - 50], [L.logo.x1 + 50, right - 40]]
  bands.forEach(([a, b], i) => {
    if (b - a < 160) return
    for (let j = 0; j < 2; j++) {
      const c = 0.32 + rnd() * 0.14
      const w = 110 * c
      const x = a + w + rnd() * Math.max(0, (b - a) / 2 - w) + j * (b - a) / 2
      const y = top + 34 + rnd() * 50 + j * 16
      if (x + w > b || x - w < a) continue
      const el = sprite(sky, at, x, y, box(-110 * c, -75 * c, 110 * c, 45 * c), (D) => D.cloud(0, 0, c), { cls: 'auth-art__drift', seed: 11 + i * 7 + j * 3, frames: BOIL })
      const room = Math.min(x - w - a, b - x - w, 90)
      clouds.push(keep(el.animate([{ transform: `translateX(${px(-room, at)})` }, { transform: `translateX(${px(room, at)})` }],
        { duration: 26000 + rnd() * 16000, delay: -rnd() * 20000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' })))
    }
  })
  // a flock now and then, across the sky over the track
  const flock = sprite(sky, at, right + 80, top + 205, box(-90, -40, 90, 60),
    (D, f) => { [[0, 0, 0.8], [-34, 16, 0.7], [34, 18, 0.7], [-66, 30, 0.6], [62, 34, 0.55]].forEach(([x, y, s2], i) => flyer(D, x, y, s2, (f + i) % 2)) },
    { cls: 'auth-art__drift auth-art__flock', seed: 31, frames: 2, fps: 5 })
  keep(flock.animate([
    { transform: 'translate(0px, 0px)', offset: 0 },
    { transform: `translate(${px(-(right - left + 260), at)}, ${px(-40, at)})`, offset: 0.55 },
    { transform: `translate(${px(-(right - left + 260), at)}, ${px(-40, at)})`, offset: 1 },
  ], { duration: 52000, delay: -30000, iterations: Infinity, easing: 'linear' }))

  // two sparrows on the track, left of the ticket
  const perched = []
  for (const x of [L.ticketLeft - 150, L.ticketLeft - 110]) {
    if (x < left + 60) continue
    const y = yAt(L.track, x)
    const el = sprite(sky, at, x, y, box(-20, -24, 20, 3), sparrow, { cls: 'auth-art__bird', seed: 40 + x })
    let turned = false
    nowAndThen(() => {
      if (Math.random() < 0.35) { turned = !turned; el.style.transform = turned ? 'scaleX(-1)' : '' }
      else el.animate([{ translate: '0 0' }, { translate: `0 ${px(-6, at)}` }, { translate: '0 0' }], { duration: 260, easing: 'ease-out', composite: 'add' })
    }, 2500, 6000, 1500 + rnd() * 3000)
    perched.push({ el, x })
  }

  // ---- the two leafy trees beside the building, swaying, dropping a leaf now and then ----
  hillTrees(L).forEach((t, i) => {
    const el = sprite(life, at, t.x, t.y, box(-120 * t.s, -260 * t.s, 120 * t.s, 16 * t.s), (D) => leafyTree(D, t.s, seeded(61 + i)), { cls: 'auth-art__sway', seed: 61 + i })
    keep(el.animate([{ transform: 'rotate(-0.8deg)' }, { transform: 'rotate(1deg)' }],
      { duration: 4600 + i * 900, delay: -i * 1300, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }))
    const ly = t.y - 150 * t.s, lx = t.x + (i ? -40 : 40) * t.s
    const leaf = sprite(life, at, lx, ly, box(-9, -9, 9, 9), leafBit, { cls: 'auth-art__leaf', seed: 70 + i })
    const fall = (t.y - ly - 6) * k
    leaf.style.opacity = '0'
    nowAndThen(() => leaf.animate([
      { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 0 },
      { opacity: 1, offset: 0.08 },
      { transform: `translate(${px(18, at)}, ${fall * 0.35}px) rotate(80deg)`, offset: 0.35 },
      { transform: `translate(${px(-8, at)}, ${fall * 0.7}px) rotate(-30deg)`, offset: 0.65 },
      { transform: `translate(${px(12, at)}, ${fall}px) rotate(40deg)`, opacity: 1, offset: 0.85 },
      { transform: `translate(${px(12, at)}, ${fall}px) rotate(40deg)`, opacity: 0 },
    ], { duration: 6000 }), 14000, 26000, 3000 + i * 7000)
  })

  // ---- the station cat on the canopy roof; it wakes for trains and for your password ----
  const cat = document.createElement('div')
  cat.className = 'auth-art__cat'
  life.append(cat)
  const c = L.cat
  cat.style.transformOrigin = `${px(c.x - left, at)} ${px(c.y - top, at)}`
  cat.style.scale = '1.35'
  const tail = sprite(cat, at, c.x, c.y, box(14, -30, 48, 4), catTail, { cls: 'auth-art__tail', seed: 103 })
  tail.style.transformOrigin = `${px(21 - 14, at)} ${px(-4 + 30, at)}`
  sprite(cat, at, c.x, c.y, box(-28, -28, 34, 8), catBody, { seed: 101 })
  nowAndThen(() => tail.animate([
    { transform: 'rotate(0deg)' }, { transform: 'rotate(-22deg)', offset: 0.25 }, { transform: 'rotate(8deg)', offset: 0.5 },
    { transform: 'rotate(-12deg)', offset: 0.75 }, { transform: 'rotate(0deg)' },
  ], { duration: 1100, easing: 'ease-in-out' }), 4000, 9000, 2500)
  const down = sprite(cat, at, c.x, c.y, box(-42, -30, 2, 4), catHeadDown, { cls: 'auth-art__cat-down', seed: 105 })
  nowAndThen(() => down.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0deg)' }],
    { duration: 500 }), 7000, 13000, 6000)
  sprite(cat, at, c.x, c.y, box(-40, -54, 2, -6), catHeadUp, { cls: 'auth-art__cat-up', seed: 107 })

  // ---- the lights layer: above the night tint, so these glow in the dark ----
  const docks = L.lights.map((d) => lamp(lights, at, d.x, d.y, d.w, d.h, 'auth-art__dock-light'))
  // the kiosk's screen: a bike's dot riding the route, a step at a time
  const kx = L.kiosk.x, ky = L.kiosk.y
  const dot = lamp(lights, at, kx + KIOSK_ROUTE[0][0] - 2, ky + KIOSK_ROUTE[0][1] - 2, 4, 4, 'auth-art__kiosk-dot')
  const route = [...KIOSK_ROUTE, ...KIOSK_ROUTE.slice(1, -1).reverse()]
  let leg = 0
  nowAndThen(() => {
    leg = (leg + 1) % route.length
    const [u, v] = route[leg]
    dot.style.transform = `translate(${px(u - KIOSK_ROUTE[0][0], at)}, ${px(v - KIOSK_ROUTE[0][1], at)})`
  }, 900, 900)
  // the departure board's time
  const b = L.board
  const board = lamp(lights, at, b.x, b.y, b.w, b.h, 'auth-art__board')
  board.style.fontSize = px(10, at)
  board.innerHTML = '<span>Next train</span><b>0:00</b>'
  const clock = board.querySelector('b')
  clock.style.fontSize = px(15, at)
  // the train's headlight, shown at night (moved with the first car)
  const beam = headlightSvg(lights, at)

  // the sun and the moon can be pressed: the picture moves on to the next time of day
  const press = lamp(lights, at, left, top, 300, Math.max(150, Math.min(300, yAt(L.track, left + 150) - top - 10)), 'auth-art__sky-press', 'button')
  press.type = 'button'
  press.tabIndex = -1
  press.title = 'Press the sun or the moon to change the time of day'

  const setScene = (scene) => {
    const night = scene === 'night'
    twinkles.forEach((a) => (night && motion() && !calmed ? a.play() : a.pause()))
    clouds.forEach((a) => (!night && motion() && !calmed ? a.play() : a.pause()))
  }

  return {
    perched, docks, clock, beam, cat, press, setScene,
    setMotion(on) {
      anims.forEach((a) => { if (on && !calmed) a.play(); else if (!on) { a.pause(); a.currentTime = 0 } })
      setScene(document.documentElement.dataset.scene)
    },
    stop() { timers.forEach((t) => clearTimeout(t.id)); anims.forEach((a) => a.cancel()); twinkles.forEach((a) => a.cancel()) },
    // on a computer that can't keep up, the things that never stop moving (the clouds, the
    // flock, the trees, the stars) hold still where they are; the rest goes on
    calm() { anims.forEach((a) => a.pause()); twinkles.forEach((a) => a.pause()); calmed = true },
  }
}

// ---------- running it ----------

function runScene({ back, sun, sky, train, front, life, glow, lights }) {
  if (!back || !sun || !sky || !train || !front || !life || !glow || !lights) return undefined
  let alive = true
  let undo = []
  let L = null
  let at = null
  let cars = []
  let windows = []
  let living = null
  let parkAt = 0
  let runEnd = 0
  let lastSize = ''
  let stills = []
  let paintedAt = 0
  let scene = currentScene()
  const root = document.documentElement
  root.dataset.scene = scene
  const motion = () => root.dataset.motion !== 'off'

  // GIU's windows: one more lights up for each letter of your e-mail; at night many are
  // lit already. When the night comes or goes they change one by one, not all at once.
  let lit = 0
  const lightUp = (slowly = false) => {
    const box2 = document.querySelector('.auth-ticket input[type="email"]')
    const n = (box2 ? box2.value.length : 0) + (scene === 'night' ? Math.round(windows.length * 0.45) : 0)
    windows.forEach((w, i) => {
      const on = i < n
      if (on === w.classList.contains('is-on')) return
      if (slowly && motion()) setTimeout(() => w.classList.toggle('is-on', on), 400 + Math.abs(i - lit) * 70 + Math.random() * 300)
      else w.classList.toggle('is-on', on)
    })
    lit = n
  }

  const paint = (animate) => {
    const w = back.clientWidth, h = back.clientHeight
    if (!w || !h) return
    lastSize = `${w}x${h}`
    undo.forEach((f) => f())
    undo = []
    at = sheet(w, h)
    // where the ticket and the wordmark are, in the sheet's units (offsets, so their
    // entrance animations don't throw the reading off)
    let ticket = null
    const el = document.querySelector('.auth-ticket')
    if (el) {
      let y = 0
      for (let n = el; n; n = n.offsetParent) y += n.offsetTop
      ticket = { top: at.top + y / at.scale, bottom: at.top + (y + el.offsetHeight) / at.scale }
    }
    L = layout(at, ticket)
    const mark = document.querySelector('.brand-mark svg')?.getBoundingClientRect()
    L.logo = mark && mark.width
      ? { x0: at.left + mark.left / at.scale, x1: at.left + mark.right / at.scale, y1: at.top + mark.bottom / at.scale }
      : { x0: L.ticketLeft, x1: L.ticketRight, y1: at.top + 150 }
    stills.forEach(({ img, url }) => { img.remove(); img.removeAttribute('src'); URL.revokeObjectURL(url) })
    stills = []
    for (const svg of [back, front, glow]) {
      svg.setAttribute('viewBox', `${at.left} ${at.top} ${at.vw} ${at.vh}`)
      svg.replaceChildren()
      svg.classList.remove('is-frozen')
    }
    undo.push(boil(back, (D) => drawGround(D, L), { animate, delay: 200, gap: 6, seed: 13, frames: 1 }))
    undo.push(boil(front, (D) => drawFront(D, L), { animate, delay: 900, gap: 4, seed: 71, frames: 1 }))
    // the plants draw themselves in alongside, quickly (there are many of them)
    undo.push(boil(front, (D) => drawPlants(D, L), { animate, delay: 1400, gap: 0.7, seed: 401, frames: 1 }))
    // once drawn in, the ground and the front become still pictures (freeze())
    for (const svg of [back, front]) {
      let last = 0
      if (animate) svg.querySelectorAll('.doodle__piece').forEach((n) => { last = Math.max(last, parseFloat(n.style.getPropertyValue('--at')) || 0) })
      const t = setTimeout(() => freeze(svg, stills), animate ? last + 1200 : 50)
      undo.push(() => clearTimeout(t))
    }
    windows = drawWindows(glow, L)
    lit = 0
    lightUp()
    cars = buildTrain(train, at.scale)
    paintedAt = performance.now()
    living?.stop()
    living = buildLife({ sky, sun, life, lights, at, L, motion })
    living.press.addEventListener('click', () => nextScene())
    living.setScene(scene)
    if (calm) living.calm()
    // the train runs until its last car has left the window on the left
    const total = L.track[L.track.length - 1][2]
    let out = 0
    while (out < total && along(L.track, out).x > L.left - CAR - 60) out += 10
    runEnd = Math.min(total, out + 3 * (CAR + CAR_GAP) * 0.7)
    // with Motion off the train waits on the track, right of the ticket
    parkAt = 0
    while (parkAt < total && along(L.track, parkAt).x > Math.min(L.right - 60, 1460)) parkAt += 10
  }

  const ready = document.fonts?.load
    ? Promise.all([document.fonts.load('700 20px Kalam'), document.fonts.load('400 20px "Bowlby One"')]).catch(() => null)
    : Promise.resolve()
  ready.then(() => alive && paint(true))
  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { if (L && `${back.clientWidth}x${back.clientHeight}` !== lastSize) paint(false) })
    : null
  observer?.observe(back)

  // The sounds of the place, soft and low: birds by day, a breeze in the evening, a low
  // hush of night air at night. They cross-fade slowly when the time of day changes.
  const rails = startLoop('train')
  const birds = startLoop('birds'), breeze = startLoop('wind'), nightAir = startLoop('nightAir')
  const ambience = () => {
    const on = !document.hidden && back.clientWidth > 0
    birds.set(on ? { day: 1, evening: 0.35, night: 0 }[scene] : 0, 0, 1, 1.6)
    breeze.set(on ? { day: 0.45, evening: 1, night: 0 }[scene] : 0, 0, 1, 1.6)
    nightAir.set(on ? { day: 0, evening: 0, night: 1 }[scene] : 0, 0, 1, 1.6)
  }
  const everySecond = setInterval(ambience, 1000)

  // A new time of day: the sky, the light, the sun and moon all glide over (AuthArt.css);
  // here the windows, the sounds and what moves follow
  const applyScene = (next) => {
    if (next === scene) return
    scene = next
    root.dataset.scene = scene
    living?.setScene(scene)
    lightUp(true)
    ambience()
  }
  const onScene = (e) => applyScene(e.detail)
  window.addEventListener('pedalup:scene', onScene)
  // and every minute: has the clock moved on to a new time of day? (unless one was picked)
  const everyMinute = setInterval(() => applyScene(currentScene()), 60000)

  // The cat: asleep, awake while a train passes, looking over while you type your password
  let catTrain = false, catTyping = 0
  const catState = () => {
    const up = catTrain || performance.now() < catTyping
    living?.cat.classList.toggle('is-up', up)
  }

  // Now and then a bike is returned at one of the docks: its light blinks, sometimes a bell
  let nextReturn = performance.now() + 4000
  const bikeReturned = () => {
    if (!living?.docks.length) return
    const el = living.docks[Math.floor(Math.random() * living.docks.length)]
    el.animate([{ opacity: 0, transform: 'scale(0.8)' }, { opacity: 1, transform: 'scale(1.5)' }, { opacity: 0, transform: 'scale(0.8)' }],
      { duration: 900, iterations: 3, easing: 'ease-in-out', composite: 'add' })
    if (Math.random() < 0.4) playSound('bell')
  }

  // Watching the frame rate: if this computer draws fewer than about 45 frames a second for
  // a few seconds, the scene calms down (buildLife calm()) so the train and the page stay
  // smooth. Once calmed, it stays calm until the page is opened again.
  let lastFrame = 0, slowFor = 0, calm = false
  const watch = (now) => {
    const dt = now - lastFrame
    lastFrame = now
    if (calm || !living || dt > 250 || document.hidden || !motion() || now - paintedAt < 5000) return
    slowFor = dt > 22 ? slowFor + dt : Math.max(0, slowFor - dt * 2)
    if (slowFor > 2500) { calm = true; living.calm() }
  }

  // The timetable: a train glides in from the right, behind the ticket and away to the left
  // until its last car is gone; then the track is empty for 5 to 10 seconds
  let cycle = performance.now(), wait = FIRST_WAIT
  let raf = 0
  let parked = false
  let hornDone = false
  let lastBoard = ''
  const setBoard = (text) => { if (living && text !== lastBoard) { living.clock.textContent = text; lastBoard = text } }
  const hideTrainBits = () => {
    if (living?.beam) living.beam.style.visibility = 'hidden'
    living?.perched.forEach((p) => p.el.classList.remove('is-off'))
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    watch(now)
    if (!L || !cars.length || !back.clientWidth) return rails.set(0) // hidden on small screens
    if (!motion() || document.hidden) {
      if (!parked) {
        place(cars, L, at, parkAt); parked = true
        hideTrainBits()
        catTrain = false; catState()
        setBoard('Due')
      }
      return rails.set(0, 0, 0.9, 0.8)
    }
    parked = false
    if (now > nextReturn) { bikeReturned(); nextReturn = now + 6000 + Math.random() * 6000 }
    const runTime = runEnd / SPEED
    let t = (now - cycle) / 1000
    if (t > wait + runTime) { cycle = now; wait = 5 + Math.random() * 5; t = 0; hornDone = false }
    if (t < wait) {
      if (cars[0].style.visibility !== 'hidden') { place(cars, L, at, -1); hideTrainBits() }
      if (catTrain) { catTrain = false; catState() }
      setBoard(`0:${String(Math.ceil(wait - t)).padStart(2, '0')}`)
      return rails.set(0, 0, 0.9, 0.8)
    }
    setBoard('Due')
    // a gentle ease in and out, so it glides rather than sliding at one speed
    const u = (t - wait) / runTime
    const eased = u * 0.86 + 0.14 * (0.5 - Math.cos(u * Math.PI) / 2)
    const { x, k, head } = place(cars, L, at, eased * runEnd)
    const mid = (L.left + L.right) / 2, half = (L.right - L.left) / 2
    const side = Math.max(-0.8, Math.min(0.8, ((x - mid) / half) * 0.8))
    // its sound swells as it comes and fades away slowly as it goes
    const swell = Math.min(1, u / 0.2) * Math.min(1, (1 - u) / 0.35)
    rails.set(swell * (0.6 + 0.4 * Math.min(1, k)), side, 0.9, 0.8)
    if (!head) return
    // its headlight (seen at night), at the nose of the first car
    const beam = living?.beam
    if (beam) {
      const nx = -83, ny = -14, c = Math.cos(head.angle), s = Math.sin(head.angle), m = head.k * at.scale
      const bx = head.x + m * (c * nx - s * ny), by = head.y + m * (s * nx + c * ny)
      beam.style.visibility = 'visible'
      beam.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px) rotate(${((head.angle * 180) / Math.PI).toFixed(2)}deg) scale(${head.k.toFixed(3)})`
    }
    // its horn, now and then, as it slides in behind the ticket
    if (!hornDone && head.sx < L.ticketRight) { hornDone = true; if (Math.random() < 0.35) playSound('horn') }
    // the sparrows fly off as it comes near, and land again once it has gone
    living?.perched.forEach((p) => { if (head.sx - p.x < 340) p.el.classList.add('is-off') })
    // the cat wakes while it passes over the station
    const near = head.sx > L.dock.a - 260 && head.sx < L.right + 400
    if (near !== catTrain) { catTrain = near; catState() }
  }
  raf = requestAnimationFrame(frame)
  const hush = () => { if (document.hidden) { rails.set(0); ambience() } }
  document.addEventListener('visibilitychange', hush)
  const onType = (e) => {
    if (e.target.matches?.('.auth-ticket input[type="email"]')) lightUp()
    if (e.target.matches?.('.auth-ticket input[autocomplete$="password"]')) { catTyping = performance.now() + 3000; catState(); setTimeout(catState, 3100) }
  }
  document.addEventListener('input', onType)
  const onMotion = () => living?.setMotion(motion())
  window.addEventListener('pedalup:motion', onMotion)
  // how logging in went: the dock lights flash red once, or all turn green
  const onAuth = (e) => {
    if (!living) return
    const ok = e.detail?.ok
    living.docks.forEach((el) => {
      el.classList.toggle('is-ok', Boolean(ok))
      if (!ok) el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 1100, composite: 'add' })
    })
    lights.classList.toggle('is-fail', !ok)
    if (!ok) setTimeout(() => lights.classList.remove('is-fail'), 1150)
  }
  window.addEventListener('pedalup:auth', onAuth)

  return () => {
    alive = false
    observer?.disconnect()
    undo.forEach((f) => f())
    cancelAnimationFrame(raf)
    clearInterval(everySecond)
    clearInterval(everyMinute)
    document.removeEventListener('visibilitychange', hush)
    document.removeEventListener('input', onType)
    window.removeEventListener('pedalup:scene', onScene)
    window.removeEventListener('pedalup:motion', onMotion)
    window.removeEventListener('pedalup:auth', onAuth)
    living?.stop()
    for (const loop of [rails, birds, breeze, nightAir]) loop.stop()
    stills.forEach(({ url }) => URL.revokeObjectURL(url))
    delete root.dataset.scene
  }
}
