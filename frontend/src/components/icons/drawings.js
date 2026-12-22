/*
  The drawings for the animated icons (Icon.jsx), each made of frames like a small GIF.
  ICONS[name] = { frames, fps, boil?, draw(D, frame, frames) } on a 48 x 48 square.
  Every movement is one smooth loop: it follows a wave (sin and cos of the frame's place
  in the loop), so the last frame flows straight into the first, with no jump or pause.
  The trip sketch reuses the leaf and the flame at a bigger size.
*/
// A point turned by angle a (radians) around (cx, cy)
const turn = (cx, cy, a, x, y) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]
// An outline path, turned and moved
const shape = (pts, { a = 0, cx = 24, cy = 24, dx = 0, dy = 0 } = {}) => pts.map(([x, y]) => { const [px, py] = turn(cx, cy, a, x, y); return [px + dx, py + dy] })
const deg = (d) => (d * Math.PI) / 180

function wheel(D, x, y, r, a, opts = {}) {
  D.circle(x, y, r * 2, { strokeWidth: 2.6, roughness: 0.6, ...opts })
  for (let k = 0; k < 3; k++) {
    const t = a + (k * Math.PI) / 3
    D.line(x - Math.cos(t) * (r - 1), y - Math.sin(t) * (r - 1), x + Math.cos(t) * (r - 1), y + Math.sin(t) * (r - 1), { strokeWidth: 1.3, roughness: 0.3 })
  }
}

// Where frame f sits in the loop, as an angle (0 to 2π), and a wave that goes with it
const phase = (f, n) => (f / n) * Math.PI * 2
const wave = (f, n, shift = 0) => Math.sin(phase(f, n) + shift)

export const ICONS = {
  // Wheels turning, the bike rocking gently, a wind line streaming past
  bike: {
    frames: 12, fps: 12,
    draw(D, f, n) {
      const { C } = D
      const a = (f / n) * (Math.PI * 2) / 3 // three spokes: a third of a turn loops
      const bob = wave(f, n, 0) * 1.2
      wheel(D, 11, 34, 9, a)
      wheel(D, 37, 34, 9, a)
      D.path([[11, 34], [21, 34 + bob], [16, 21 + bob], [11, 34]], { stroke: C.red, strokeWidth: 3, roughness: 0.6 })
      D.path([[21, 34 + bob], [32, 21 + bob], [16, 21 + bob]], { stroke: C.red, strokeWidth: 3, roughness: 0.6 })
      D.line(32, 21 + bob, 37, 34, { stroke: C.red, strokeWidth: 3, roughness: 0.6 })
      D.line(12, 18 + bob, 20, 18 + bob, { strokeWidth: 3.4, roughness: 0.4 })
      D.path([[32, 21 + bob], [30, 15 + bob], [37, 14 + bob]], { strokeWidth: 2.6, roughness: 0.4 })
      const x = 6 - (f / n) * 10
      D.line(x - 4, 22, x + 4, 22, { strokeWidth: 1.6, roughness: 0.3 })
      D.line(x + 6, 22, x + 14, 22, { strokeWidth: 1.6, roughness: 0.3 })
    },
  },
  // Rays stretch out and pull back in, long and short rays taking turns
  sun: {
    frames: 12, fps: 8,
    draw(D, f, n) {
      const { C } = D
      for (let k = 0; k < 12; k++) {
        const t = (k * Math.PI) / 6
        const out = (wave(f, n, k % 2 ? Math.PI : 0) + 1) / 2 // 0 to 1
        const r2 = 18 + out * 5.5
        D.line(24 + Math.cos(t) * 14, 24 + Math.sin(t) * 14, 24 + Math.cos(t) * r2, 24 + Math.sin(t) * r2, { strokeWidth: 2.4, roughness: 0.3 })
      }
      D.circle(24, 24, 20 + wave(f, n) * 0.8, { fill: C.sun, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.5 })
    },
  },
  // Bounces: up and down in a smooth hop, squashing as it lands; its shadow grows and shrinks
  pin: {
    frames: 12, fps: 12,
    draw(D, f, n) {
      const { C } = D
      const hop = Math.abs(Math.sin(phase(f, n) / 2)) // 0 at landing, 1 at the top
      const lift = hop * 8
      const squash = 1 - (1 - hop) ** 4 * 0.12
      D.ellipse(24, 44, 20 - lift, 5, { stroke: C.red, strokeWidth: 2, roughness: 0.4 })
      const pts = [[24, 42], [14, 28], [10, 20], [11, 12], [17, 5], [24, 3], [31, 5], [37, 12], [38, 20], [34, 28]]
      D.poly(pts.map(([x, y]) => [24 + (x - 24) / squash ** 0.5, 42 - (42 - y) * squash - lift]), { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.8, roughness: 0.6 })
      D.circle(24, 42 - 25 * squash - lift, 11, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.2, roughness: 0.4 })
    },
  },
  // The shackle lifts and swings open, then settles shut again, in one smooth swing
  lock: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const up = (1 - Math.cos(phase(f, n))) / 2 // 0 shut, 1 open
      const lift = up * 7
      const open = deg(-32) * Math.max(0, up - 0.4) / 0.6
      const arc = []
      for (let k = 0; k <= 10; k++) { const t = Math.PI + (k / 10) * Math.PI; arc.push([24 + Math.cos(t) * 11, 23 + Math.sin(t) * 13]) }
      D.path(shape([[13, 26], ...arc, [35, 26]], { a: open, cx: 13, cy: 26, dy: -lift }), { strokeWidth: 3.4, roughness: 0.5 })
      D.rect(9, 24, 30, 20, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.8, roughness: 0.6 })
      D.circle(24, 32, 6, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.3 })
      D.line(24, 33, 24, 39, { strokeWidth: 2.4, roughness: 0.3 })
      if (up > 0.7) {
        const r = 2 + (up - 0.7) * 14
        D.line(42 - r, 8, 42 + r, 8, { stroke: C.red, strokeWidth: 2, roughness: 0.2 })
        D.line(42, 8 - r, 42, 8 + r, { stroke: C.red, strokeWidth: 2, roughness: 0.2 })
      }
    },
  },
  // The hand ticks all the way round; the button clicks on every quarter
  watch: {
    frames: 12, fps: 6,
    draw(D, f, n) {
      const { C } = D
      const press = f % 3 === 0 ? 1.5 : 0
      D.rect(20, 3 + press, 8, 5, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.4, roughness: 0.3 })
      D.line(36, 11, 39, 8, { strokeWidth: 2.4, roughness: 0.3 })
      D.circle(24, 27, 36, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.8, roughness: 0.6 })
      for (let k = 0; k < 12; k++) {
        const t = (k * Math.PI) / 6, r1 = k % 3 ? 14.5 : 12.5
        D.line(24 + Math.cos(t) * r1, 27 + Math.sin(t) * r1, 24 + Math.cos(t) * 16, 27 + Math.sin(t) * 16, { strokeWidth: k % 3 ? 1.2 : 2, roughness: 0.2 })
      }
      const t = -Math.PI / 2 + (f / n) * Math.PI * 2
      D.line(24, 27, 24 + Math.cos(t) * 12, 27 + Math.sin(t) * 12, { stroke: C.red, strokeWidth: 3, roughness: 0.2 })
      D.circle(24, 27, 5, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2 })
      if (press) for (const [x1, y1, x2, y2] of [[14, 6, 11, 3], [34, 6, 37, 3]]) D.line(x1, y1, x2, y2, { strokeWidth: 1.6, roughness: 0.2 })
    },
  },
  // Paper keeps feeding out of the printer: the printed lines roll up and away
  receipt: {
    frames: 12, fps: 9,
    draw(D, f, n) {
      const { C } = D
      const teeth = []
      for (let k = 0; k <= 6; k++) teeth.push([12 + k * 4, 4 + (k % 2 ? 3 : 0)])
      D.poly([[12, 32], ...teeth, [36, 32]], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.5 })
      const roll = (f / n) * 7 // one line's gap per loop
      for (let k = 0; k < 4; k++) {
        const y = 30 - roll - k * 7
        if (y > 9 && y < 30) D.line(16, y, k % 2 ? 28 : 32, y, { stroke: k === 0 ? C.red : C.ink, strokeWidth: 2, roughness: 0.3 })
      }
      D.rect(6, 30, 36, 14, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.8, roughness: 0.5 })
      D.line(11, 34, 37, 34, { strokeWidth: 3, roughness: 0.2 })
      D.circle(36, 39, 4, { fill: wave(f, n) > 0 ? C.red : C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2 })
    },
  },
  // Turns the nut back and forth, smoothly
  wrench: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const a = deg(-16 + wave(f, n) * 16)
      const [hx, hy] = [32, 16]
      const hex = []
      for (let k = 0; k < 6; k++) { const t = a + (k * Math.PI) / 3; hex.push([hx + 4 + Math.cos(t) * 4.5, hy - 4 + Math.sin(t) * 4.5]) }
      const head = []
      for (let d = -10; d <= 280; d += 18) head.push([hx + Math.cos(deg(d)) * 10, hy + Math.sin(deg(d)) * 10])
      head.push([hx + Math.cos(deg(280)) * 4, hy + Math.sin(deg(280)) * 4], [hx + Math.cos(deg(-10)) * 4, hy + Math.sin(deg(-10)) * 4])
      D.poly(shape([[8, 44], [3, 39], [26, 18], [31, 24]], { a, cx: hx, cy: hy }), { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.4 })
      D.poly(shape(head, { a, cx: hx, cy: hy }), { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.4 })
      D.poly(hex, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2, roughness: 0.3 })
    },
  },
  // A punched ticket rocking gently
  ticket: {
    frames: 12, fps: 9,
    draw(D, f, n) {
      const { C } = D
      const a = deg(wave(f, n) * 7)
      const dy = Math.cos(phase(f, n) * 2) * 0.8
      const body = [[6, 13], [42, 13], [42, 20], [39, 24], [42, 28], [42, 35], [6, 35], [6, 28], [9, 24], [6, 20]]
      D.poly(shape(body, { a, dy }), { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.6, roughness: 0.5 })
      const p = (x, y) => { const [px, py] = turn(24, 24, a, x, y); return [px, py + dy] }
      D.line(...p(31, 16), ...p(31, 32), { strokeWidth: 1.8, roughness: 0.3 })
      for (const [y, w] of [[21, 14], [27, 10]]) D.line(...p(12, y), ...p(12 + w, y), { strokeWidth: 2, roughness: 0.2 })
      D.circle(...p(36, 24), 6, { fill: C.bg, fillStyle: 'solid', strokeWidth: 1.6, roughness: 0.2 })
    },
  },
  // The bars rise and fall one after another, like a live chart
  chart: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      D.line(5, 42, 43, 42, { strokeWidth: 2.8, roughness: 0.3 })
      ;[[9, 18, C.ink], [20, 28, C.ink], [31, 34, C.red]].forEach(([x, h, colour], i) => {
        const hh = h * (0.72 + 0.28 * wave(f, n, -i * 1.4))
        D.rect(x, 41 - hh, 8, hh, { fill: colour, fillStyle: colour === C.red ? 'solid' : 'hachure', hachureGap: 3, strokeWidth: 2, roughness: 0.4 })
      })
    },
  },
  // Swings side to side, ringing on each side
  bell: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const sw = wave(f, n)
      const a = deg(sw * 16)
      D.circle(24, 6, 5, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2 })
      const body = [[10, 34], [13, 29], [13, 20], [16, 12], [24, 8], [32, 12], [35, 20], [35, 29], [38, 34]]
      D.poly(shape(body, { a, cx: 24, cy: 6 }), { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.6, roughness: 0.5 })
      const [kx, ky] = turn(24, 6, -a * 0.6, 24, 39) // the clapper lags behind
      D.circle(kx, ky, 7, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2 })
      if (Math.abs(sw) > 0.6) {
        const side = sw > 0 ? -1 : 1
        const from = side > 0 ? -Math.PI / 3 : (Math.PI * 2) / 3, to = side > 0 ? Math.PI / 3 : (Math.PI * 4) / 3
        D.arc(24 + side * 16, 22, 10, 18, from, to, false, { stroke: C.red, strokeWidth: 2, roughness: 0.2 })
        if (Math.abs(sw) > 0.85) D.arc(24 + side * 18, 22, 18, 28, from, to, false, { stroke: C.red, strokeWidth: 2, roughness: 0.2 })
      }
    },
  },
  // Flutters in the breeze
  leaf: {
    frames: 12, fps: 9,
    draw(D, f, n) {
      const { C } = D
      const a = deg(wave(f, n) * 10)
      const dy = Math.cos(phase(f, n)) * 1.5
      const outline = [[8, 40], [9, 30], [14, 19], [24, 11], [42, 8], [40, 22], [33, 32], [21, 38]]
      D.poly(shape(outline, { a, cx: 8, cy: 40, dy }), { fill: C.green, fillStyle: 'hachure', hachureGap: 3.5, strokeWidth: 2.4, roughness: 0.5 })
      const vein = shape([[8, 40], [34, 16]], { a, cx: 8, cy: 40, dy })
      D.line(vein[0][0], vein[0][1], vein[1][0], vein[1][1], { strokeWidth: 1.8, roughness: 0.3 })
      for (const [x, y] of [[18, 31], [25, 25]]) { const p = shape([[x, y], [x + 1, y - 7], [x + 7, y + 1]], { a, cx: 8, cy: 40, dy }); D.line(p[0][0], p[0][1], p[1][0], p[1][1], { strokeWidth: 1.2, roughness: 0.2 }); D.line(p[0][0], p[0][1], p[2][0], p[2][1], { strokeWidth: 1.2, roughness: 0.2 }) }
    },
  },
  // Flickers: the tip sways and stretches, the inside jumps, sparks float up
  flame: {
    frames: 12, fps: 12,
    boil: 0,
    draw(D, f, n) {
      const { C } = D
      const lean = wave(f, n) * 2.5
      const tall = wave(f, n, 1.3) * 2.5
      const tip = [29 + lean * 1.4, 2 - tall]
      D.curve([[24, 45], [11 + lean * 0.4, 38], [12, 26], [17 + lean, 17 - tall * 0.5], [20, 23], [22 + lean, 14 - tall * 0.6], tip, [33 + lean * 0.5, 15], [38 + lean * 0.3, 26], [36, 38], [24, 45]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.5, seed: 40 + (f % 4) })
      const h = 29 - wave(f, n, 2.4) * 3
      D.curve([[24, 43], [17, 38], [20, 33], [23 + lean * 0.6, h], [27, 34], [30, 39], [24, 43]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 1.6, roughness: 0.4, seed: 60 + (f % 4) })
      for (const [x0, k] of [[39, 0], [10, 0.5]]) {
        const t = ((f / n) + k) % 1
        D.circle(x0 + wave(f, n, k * 6) * 1.5, 22 - t * 22, 3 * (1 - t * 0.6), { fill: k ? C.red : C.mustard, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2, seed: 80 })
      }
    },
  },
  // A dot rides out along the route to the flag and back; the flag waves
  route: {
    frames: 16, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const pts = [[7, 40], [16, 38], [18, 30], [12, 24], [18, 18], [30, 20], [36, 15]]
      D.curve(pts, { stroke: C.red, strokeWidth: 2.8, roughness: 0.5 })
      D.circle(7, 40, 7, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2 })
      D.line(36, 4, 36, 26, { strokeWidth: 2.4, roughness: 0.2 })
      const flap = wave(f, n, 0) * 2.5
      D.poly([[36, 4], [41, 6 + flap * 0.5], [46, 8 + flap], [36, 12]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 1.8, roughness: 0.3 })
      const t = (1 - Math.cos(phase(f, n))) / 2
      const k = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), u = k - i
      D.circle(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, 7, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.2, roughness: 0.2 })
    },
  },
  // The moon rocks; the stars twinkle in turn
  moon: {
    frames: 12, fps: 7,
    draw(D, f, n) {
      const { C } = D
      const a = deg(wave(f, n) * 6)
      D.curve(shape([[30, 6], [18, 9], [13, 20], [15, 31], [24, 40], [38, 38], [27, 34], [22, 22], [30, 6]], { a, cx: 24, cy: 24 }), { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.4 })
      for (const [x, y, k] of [[40, 12, 0], [36, 28, 2.1], [8, 10, 4.2]]) {
        const r = 2.5 + (wave(f, n, k) + 1) * 1.3
        D.line(x - r, y, x + r, y, { strokeWidth: 1.8, roughness: 0.2 })
        D.line(x, y - r, x, y + r, { strokeWidth: 1.8, roughness: 0.2 })
      }
    },
  },
  // The needle climbs and eases back, like a speed rising and falling
  speed: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      D.arc(24, 34, 40, 40, Math.PI, Math.PI * 2, false, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.6, roughness: 0.4 })
      D.line(4, 34, 44, 34, { strokeWidth: 2.6, roughness: 0.3 })
      for (let k = 0; k <= 4; k++) { const t = Math.PI + (k / 4) * Math.PI; D.line(24 + Math.cos(t) * 14, 34 + Math.sin(t) * 14, 24 + Math.cos(t) * 18, 34 + Math.sin(t) * 18, { strokeWidth: 1.6, roughness: 0.2 }) }
      D.arc(24, 34, 32, 32, Math.PI * 1.75, Math.PI * 2, false, { stroke: C.red, strokeWidth: 3, roughness: 0.2 })
      const t = Math.PI + (0.5 + 0.32 * wave(f, n)) * Math.PI
      D.line(24, 34, 24 + Math.cos(t) * 15, 34 + Math.sin(t) * 15, { stroke: C.red, strokeWidth: 3, roughness: 0.2 })
      D.circle(24, 34, 6, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1, roughness: 0.2 })
    },
  },
  // Three speed lines streaming past (behind the Unlock buttons)
  rush: {
    frames: 8, fps: 14,
    boil: 0,
    draw(D, f, n) {
      for (const [y, len, off] of [[14, 24, 0], [24, 32, 0.35], [34, 20, 0.7]]) {
        const p = (f / n + off) % 1 // each line keeps sliding left and comes round again
        const x2 = 48 - p * 26
        const fade = Math.sin(p * Math.PI) // short at the ends of its run, so the loop has no jump
        D.line(x2 - len * fade, y, x2, y, { strokeWidth: 3, roughness: 0.3, seed: 5 + y })
      }
    },
  },
  // A bike at full speed: leaning into it, wheels spinning, wind streaming past, dust behind
  riding: {
    frames: 12, fps: 14,
    draw(D, f, n) {
      const { C } = D
      const a = (f / n) * Math.PI * 2 * 2 / 3
      const hop = Math.abs(wave(f, n)) * 1.4
      const y = 35 - hop
      wheel(D, 17, y, 8.5, a); wheel(D, 39, y - 0.5, 8.5, a)
      D.path([[17, y], [26, y], [23, y - 12], [17, y]], { stroke: C.red, strokeWidth: 3, roughness: 0.6 })
      D.path([[26, y], [36, y - 12], [23, y - 12]], { stroke: C.red, strokeWidth: 3, roughness: 0.6 })
      D.line(36, y - 12, 39, y, { stroke: C.red, strokeWidth: 3, roughness: 0.6 })
      D.line(19, y - 15, 26, y - 15, { strokeWidth: 3.4, roughness: 0.4 })
      D.path([[36, y - 12], [35, y - 18], [41, y - 18]], { strokeWidth: 2.6, roughness: 0.4 })
      for (const [ly, len, off] of [[13, 13, 0], [21, 9, 0.4], [29, 7, 0.75]]) {
        const p = (f / n + off) % 1, x2 = 17 - p * 12, l = len * Math.sin(p * Math.PI)
        if (l > 1) D.line(Math.max(-3, x2 - l), ly, x2, ly, { strokeWidth: 2.2, roughness: 0.3 })
      }
      const d = (f / n) * 8
      D.circle(6 - d * 0.5, 43 - d * 0.3, 2 + d * 0.3, { strokeWidth: 1.2, roughness: 0.3 })
    },
  },
  // A heart that beats: two quick pulses, then a rest, in one smooth loop
  heart: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const t = f / n
      const beat = 1 + 0.12 * Math.max(0, Math.sin(t * Math.PI * 4)) * (t < 0.5 ? 1 : 0)
      const pts = []
      for (let k = 0; k <= 24; k++) {
        const a = (k / 24) * Math.PI * 2
        const x = 16 * Math.sin(a) ** 3
        const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))
        pts.push([24 + x * 1.15 * beat, 25 + y * 1.15 * beat])
      }
      D.poly(pts, { fill: C.red, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.5 })
      D.line(15, 17, 18, 14, { stroke: C.paper, strokeWidth: 2.4, roughness: 0.2 })
    },
  },
  // A five-point star that twinkles and turns a little
  star: {
    frames: 12, fps: 8,
    draw(D, f, n) {
      const { C } = D
      const s = 1 + wave(f, n) * 0.12
      const a0 = deg(wave(f, n) * 8) - Math.PI / 2
      const pts = []
      for (let k = 0; k < 10; k++) { const r = (k % 2 ? 8 : 19) * s; const a = a0 + (k * Math.PI) / 5; pts.push([24 + Math.cos(a) * r, 25 + Math.sin(a) * r]) }
      D.poly(pts, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.5 })
    },
  },
  // A four-point sparkle that flashes in and out
  sparkle: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const r = 8 + (wave(f, n) + 1) * 7
      const w = 3 + (wave(f, n) + 1) * 1
      D.poly([[24, 24 - r], [24 + w, 24 - w], [24 + r, 24], [24 + w, 24 + w], [24, 24 + r], [24 - w, 24 + w], [24 - r, 24], [24 - w, 24 - w]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2, roughness: 0.3 })
      const r2 = 3 + (wave(f, n, Math.PI) + 1) * 2.5
      D.line(40 - r2, 9, 40 + r2, 9, { strokeWidth: 2, roughness: 0.2 })
      D.line(40, 9 - r2, 40, 9 + r2, { strokeWidth: 2, roughness: 0.2 })
    },
  },
  // A hand-drawn arrow nudging forward, pointing to the next step
  nudge: {
    frames: 12, fps: 10,
    draw(D, f, n) {
      const { C } = D
      const dx = (wave(f, n) + 1) * 3
      D.curve([[4 + dx, 28], [16 + dx, 20], [30 + dx, 26], [40 + dx, 22]], { stroke: C.red, strokeWidth: 3.4, roughness: 0.6 })
      D.line(40 + dx, 22, 31 + dx, 16, { stroke: C.red, strokeWidth: 3.4, roughness: 0.4 })
      D.line(40 + dx, 22, 33 + dx, 30, { stroke: C.red, strokeWidth: 3.4, roughness: 0.4 })
    },
  },
  // A tick drawn in a circle, the circle breathing
  tick: {
    frames: 12, fps: 8,
    draw(D, f, n) {
      const { C } = D
      D.circle(24, 24, 38 + wave(f, n) * 2, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.6, roughness: 0.6 })
      D.path([[13, 25], [21, 33], [36, 15]], { stroke: C.green, strokeWidth: 4, roughness: 0.4 })
    },
  },
  // A paper plane looping gently (messages sent)
  plane: {
    frames: 12, fps: 9,
    draw(D, f, n) {
      const { C } = D
      const dy = wave(f, n) * 3, dx = Math.cos(phase(f, n)) * 2
      D.poly([[42 + dx, 10 + dy], [6 + dx, 22 + dy], [20 + dx, 26 + dy]], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.4 })
      D.poly([[42 + dx, 10 + dy], [20 + dx, 26 + dy], [24 + dx, 38 + dy]], { fill: C.soft, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.4 })
      D.curve([[4, 42], [12, 38 + dy * 0.5], [18 + dx, 34 + dy]], { strokeWidth: 1.6, roughness: 0.3 })
    },
  },
  // A magnifying glass looking around (searching, the bike team checking)
  look: {
    frames: 12, fps: 8,
    draw(D, f, n) {
      const { C } = D
      const x = 20 + wave(f, n) * 5, y = 20 + Math.cos(phase(f, n)) * 3
      D.line(x + 9, y + 9, x + 22, y + 22, { strokeWidth: 6, roughness: 0.4 })
      D.circle(x, y, 26, { fill: C.sky, fillStyle: 'hachure', hachureGap: 4, strokeWidth: 3, roughness: 0.5 })
    },
  },
}
