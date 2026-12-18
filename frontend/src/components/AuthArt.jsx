import Doodle from './doodle/Doodle.jsx'
import './AuthArt.css'

// The story drawn around the Login and Register ticket, by hand (doodle/kit.js): you leave
// the dorms, scan a bike at the station, ride up to campus and catch the monorail. One red
// route ties the five steps together. The sun shines and the birds flap in frames, clouds
// drift, the balloon floats. It fills the whole window. Only on screens big enough for it.
export default function AuthArt() {
  return (
    <div className="auth-art" aria-hidden="true">
      {/* No fixed size: the drawing fills the whole window and redraws when it changes */}
      <Doodle className="auth-art__scene" draw={drawToFit} gap={8} />
    </div>
  )
}

const G = 870 // the ground line
const R = G + 36 // the route, along the road
const TICKET = 620 // room to keep clear in the middle for the ticket (px)

// The story is drawn on a 1600 x 1000 sheet. On a wider window the sheet grows sideways
// (more street on both sides) and the two halves move apart to keep the ticket clear;
// on a narrower one it grows upward (more sky).
function drawToFit(D, { width, height }) {
  const aspect = width / height
  const vw = aspect >= 1.6 ? 1000 * aspect : 1600
  const vh = aspect >= 1.6 ? 1000 : 1600 / aspect
  const ox = (vw - 1600) / 2
  const scale = width / vw
  const shift = Math.max(0, Math.min(ox, (TICKET / scale - 572) / 2))
  D.svg.setAttribute('viewBox', `${-ox} ${1000 - vh} ${vw} ${vh}`)
  // the paper plane flies to the e-mail box on the ticket (a screen point, in drawing units)
  const field = document.querySelector('.app--signed-out input[type="email"]')?.getBoundingClientRect()
  const svgTop = D.svg.getBoundingClientRect()
  const aim = field && field.width
    ? [-ox + (field.left - svgTop.left - 18) / scale, 1000 - vh + (field.top - svgTop.top + field.height / 2) / scale]
    : null
  drawStory(D, { shift, left: -ox, right: 1600 + ox, aim })
}

// Draws fn's pieces moved sideways by dx
function moved(D, dx, fn) {
  const g = D.group(fn)
  if (dx) g.setAttribute('transform', `translate(${dx} 0)`)
}

// Birds flapping, drawn in frames: wings up, level, down, level, and round again
function flappingFlock(D, x, y, n, s) {
  D.frames(4, 6, (f) => {
    const lift = [-9, -2, 5, -2][f]
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, k = Math.ceil(i / 2)
      const bx = x + side * k * 34 * s, by = y + k * 18 * s + (i % 3) * 2, bs = s * (1 - k * 0.08)
      D.path([[bx - 16 * bs, by + lift * bs], [bx - 6 * bs, by], [bx, by - 6 * bs], [bx + 6 * bs, by], [bx + 16 * bs, by + lift * bs]], { strokeWidth: 3, roughness: 0.8 })
    }
  }, { boil: 0 })
}

// The sun in frames, slow and calm: its rays stretch out and draw back in, long and short
// rays taking turns, like breathing. Nothing turns. One smooth loop with no jump.
function frameSun(D, x, y, d) {
  const { C } = D
  const n = 16
  D.frames(n, 5, (f) => {
    const p = (f / n) * Math.PI * 2
    D.circle(x, y, d + Math.sin(p) * 3, { fill: C.sun, fillStyle: 'hachure', hachureGap: 6, fillWeight: 2.4, strokeWidth: 3.5, roughness: 0.9 })
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const out = (Math.sin(p + (i % 2 ? Math.PI : 0)) + 1) / 2 // 0 drawn in, 1 stretched out
      const r1 = d * 0.6, r2 = d * (i % 2 ? 0.74 + out * 0.12 : 0.8 + out * 0.2)
      D.line(x + Math.cos(a) * r1, y + Math.sin(a) * r1, x + Math.cos(a) * r2, y + Math.sin(a) * r2, { strokeWidth: i % 2 ? 3 : 4, roughness: 0.7, seed: 300 + i })
    }
  }, { boil: 0 })
}

function drawStory(D, { shift, left, right, aim }) {
  const { C } = D
  const hand = (x, y, words, o = {}) => D.text(x, y, words, { font: 'hand', weight: 700, size: 30, rotate: -6, ...o })
  // where a point of the 1600-wide sheet lands once the halves move apart
  const X = (x) => (x < 800 ? x - shift : x + shift)

  // ---------- Sky, left ----------
  moved(D, -shift, () => {
    frameSun(D, 120, 130, 140)
    D.group(() => D.cloud(330, 95, 1), { className: 'doodle__drift' })
    D.group(() => D.cloud(190, 330, 0.62), { className: 'doodle__drift doodle__drift--slow' })
    flappingFlock(D, 280, 205, 5, 0.9)
    D.group(() => D.balloon(455, 175, 0.62), { className: 'doodle__float' })
    D.wind(40, 420, 0.8)
    hand(230, 545, 'log in to start!')
    D.star(60, 520, 14)
  })

  // A paper plane loops from the note and flies to the e-mail box
  {
    const s0 = [230 - shift, 470]
    const tip = aim ?? [512 - shift, 326]
    const before = [tip[0] - 70, tip[1] + 22]
    D.curve([s0, [s0[0] + 50, s0[1] - 70], [s0[0] + 140, s0[1] - 50], [s0[0] + 130, s0[1] + 20], [s0[0] + 70, s0[1]], [s0[0] + 120, s0[1] - 70], before, [tip[0] - 40, tip[1] + 10]], { strokeWidth: 2.5, roughness: 1.1, bowing: 0.6 })
    // the plane, turned to face where it is going (drawn facing about -22°)
    const turnBy = Math.atan2(tip[1] - before[1], tip[0] - before[0]) - (-22 * Math.PI) / 180
    const at = ([dx, dy]) => [tip[0] + dx * Math.cos(turnBy) - dy * Math.sin(turnBy), tip[1] + dx * Math.sin(turnBy) + dy * Math.cos(turnBy)]
    D.poly([tip, at([-60, -4]), at([-36, 12])], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5, roughness: 0.6 })
    D.poly([tip, at([-36, 12]), at([-44, 34])], { fill: C.soft, fillStyle: 'solid', strokeWidth: 2.5, roughness: 0.6 })
  }

  // ---------- Sky, right ----------
  moved(D, shift, () => {
    D.group(() => D.cloud(1260, 90, 0.9), { className: 'doodle__drift doodle__drift--slow' })
    D.group(() => D.cloud(1500, 200, 0.55), { className: 'doodle__drift' })
    flappingFlock(D, 1150, 170, 3, 0.8)
    D.star(1150, 300, 16); D.star(1560, 310, 12)
  })

  // ---------- More sky and street out to the window's edges ----------
  drawEdges(D, left - shift, right + shift, -shift, shift)

  // ---------- The ground, edge to edge ----------
  D.curve([[left - shift - 40, G + 2], [0 - shift, G], [400 - shift, G - 4], [800, G + 4], [1200 + shift, G - 4], [1600 + shift, G], [right + shift + 40, G - 2]], { strokeWidth: 4 })

  moved(D, -shift, () => {
    // 1 Dorms, and you walking out
    D.building(20, G, 200, 260, { floors: 3, cols: 3, roof: C.red, sign: 'DORMS' })
    D.person(255, G - 72, 0.95, { walking: true })
    // a bike-lane sign between the two of you, with flowers at its foot
    D.line(322, G, 322, G - 150, { strokeWidth: 5 })
    D.circle(322, G - 190, 92, { fill: C.red, fillStyle: 'solid', strokeWidth: 3.5 })
    D.circle(322, G - 190, 66, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5 })
    D.bike(322, G - 176, 0.15, { frame: C.ink, wheel: 'none' })
    for (const [fx, h, colour] of [[300, 26, C.red], [314, 36, C.mustard], [334, 30, C.red], [346, 22, C.mustard]]) {
      D.line(fx, G, fx + 2, G - h, { stroke: C.green, strokeWidth: 2.5 })
      D.circle(fx + 2, G - h, 11, { fill: colour, fillStyle: 'solid', strokeWidth: 2 })
    }
    // 2 The station: you scan the QR sign, two bikes wait side by side in the dock
    D.person(395, G - 72, 0.95, { phone: true })
    D.line(455, G, 455, 700, { strokeWidth: 5 }); D.qr(420, 636, 1)
    D.text(455, 624, 'SCAN', { size: 18, anchor: 'middle', font: 'display', fill: C.red })
    for (const bx of [545, 640]) {
      D.rect(bx + 14, G - 64, 11, 64, { fill: C.ink, fillStyle: 'hachure', hachureGap: 4, strokeWidth: 2.5 })
      D.bike(bx, G, 0.3, { frame: C.ink, wheel: C.paper })
    }
  })

  moved(D, shift, () => {
    // The monorail, high on the right
    for (const px of [1150, 1460, 1575]) D.line(px, 402, px, G, { strokeWidth: 3.5 })
    D.rect(1125, 380, 490, 22, { fill: C.ink, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 3 })
    D.train(1240, 380, 300)
    // 3 You ride up
    D.group(() => D.rider(1040, G, 0.5), { className: 'doodle__bob' })
    for (const [x, y] of [[960, G - 96], [950, G - 64], [968, G - 128]]) D.line(x, y, x - 44, y + 3, { strokeWidth: 3 })
    // 4 Campus, with the GIU sign on its tower
    D.building(1150, G, 200, 230, { floors: 2, cols: 3, roof: C.mustard, sign: 'CAMPUS' })
    D.tower(1365, G, 60, 320)
    D.rect(1352, G - 286, 86, 34, { fill: C.red, fillStyle: 'solid', strokeWidth: 3 })
    D.text(1395, G - 261, 'GIU', { size: 21, anchor: 'middle', font: 'display', fill: C.paper })
  })

  // ---------- The red route and the five steps ----------
  D.curve([[X(120), R], [X(430), R + 4], [800, R - 2], [X(1040), R + 3], [X(1260), R], [X(1480), R - 8], [X(1548), R - 110], [X(1552), 600], [X(1530), 440]],
    { stroke: C.red, strokeWidth: 7, roughness: 1.3, bowing: 1.5 })
  const steps = [[120, R, 1, 'Leave the dorms'], [430, R + 3, 2, 'Scan a bike'], [1040, R + 2, 3, 'Ride up'], [1260, R, 4, 'Class on campus']]
  for (const [x, y, n, words] of steps) { D.stop(X(x), y, n, { d: 50 }); hand(X(x) - 22, y + 66, words) }
  D.stop(X(1530), 440, 5, { d: 50 })
  moved(D, shift, () => D.noteArrow(1385, 262, 'Catch the monorail', [1540, 414], { size: 30, anchor: 'middle', side: 'right', bend: -0.35 }))
}

// Street and sky beyond the 1600-wide sheet, so a wide window has no empty sides.
// from/to: the window's left and right edges; l/r: how far the halves moved.
function drawEdges(D, from, to, l, r) {
  const { C } = D
  const leftEnd = l, rightStart = 1600 + r
  // left side, going outwards from the dorms
  if (from < leftEnd) {
    D.group(() => D.cloud(leftEnd - 140, 150, 0.7), { className: 'doodle__drift doodle__drift--slow' })
    flappingFlock(D, leftEnd - 260, 260, 3, 0.7)
    D.star(leftEnd - 60, 300, 12)
    lamp(D, leftEnd - 50)
    D.palm(leftEnd - 150, G, 0.62)
    D.building(leftEnd - 420, G, 220, 200, { floors: 2, cols: 3, roof: C.mustard })
    bush(D, leftEnd - 480)
    lamp(D, leftEnd - 560)
    D.palm(leftEnd - 650, G, 0.7)
    D.building(leftEnd - 920, G, 200, 240, { floors: 3, cols: 3, roof: C.red })
  }
  // right side, past the monorail
  if (to > rightStart) {
    D.group(() => D.cloud(rightStart + 160, 120, 0.75), { className: 'doodle__drift' })
    flappingFlock(D, rightStart + 300, 230, 3, 0.7)
    D.star(rightStart + 80, 330, 12)
    lamp(D, rightStart + 70)
    bush(D, rightStart + 140)
    D.palm(rightStart + 240, G, 0.66)
    D.building(rightStart + 320, G, 220, 210, { floors: 2, cols: 3, roof: C.red })
    lamp(D, rightStart + 590)
    D.palm(rightStart + 680, G, 0.72)
    D.building(rightStart + 760, G, 200, 250, { floors: 3, cols: 3, roof: C.mustard })
  }
}

function lamp(D, x) {
  const { C } = D
  D.line(x, G, x, G - 200, { strokeWidth: 5 })
  D.path([[x, G - 200], [x + 26, G - 214], [x + 50, G - 200]], { strokeWidth: 5 })
  D.poly([[x + 38, G - 200], [x + 62, G - 200], [x + 56, G - 184], [x + 44, G - 184]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 3 })
}

function bush(D, x) {
  const { C } = D
  for (const [dx, d] of [[0, 60], [34, 74], [70, 56]]) D.circle(x + dx, G - d / 2 + 6, d, { fill: C.green, fillStyle: 'hachure', hachureGap: 6, strokeWidth: 3 })
}
