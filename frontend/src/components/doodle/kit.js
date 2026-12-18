import rough from 'roughjs'
import '@fontsource/kalam/400.css'
import '@fontsource/kalam/700.css'
import { token } from '../map/mapArt.js'
import './doodle.css'
import { play } from './frames.js'

/*
  The app's hand-drawn kit: pen-and-marker drawings in our ink, red and mustard, built on
  Rough.js (github.com/pshihn/rough, MIT). Hand-written notes use Kalam (OFL), a free
  handwriting font. Every shape has a fixed seed, so a drawing comes out the same each time.

    const D = createKit(svgElement, { animate: true })
    D.sun(100, 100, 120)
    D.noteArrow(40, 200, 'you are here', [180, 260])

  With animate on, each piece draws itself in, one after another (doodle.css).
*/
export function createKit(svgEl, { animate = false, delay = 200, gap = 90, firstSeed = 1 } = {}) {
  const css = (n, f) => token(n, f)
  const NS = 'http://www.w3.org/2000/svg'
  const C = {
    ink: css('--color-ink', '#1f140c'), red: css('--color-accent', '#a71d18'),
    mustard: css('--color-highlight', '#e9ac1c'), paper: css('--color-surface-2', '#fffdf6'),
    soft: css('--color-highlight-soft', '#f3dfa0'), bg: css('--color-bg', '#f5ead4'), muted: '#6b5a48',
    green: '#7a8f3a', sky: '#9cc3c9', sun: '#d08a0e', // sun: a deeper mustard
  }
  const svg = svgEl
  const rc = rough.svg(svgEl)
  let seed = firstSeed
  let order = 0
  const next = () => (seed += 7)
  // Every drawn piece is added in order; with animate on, the pieces draw in one by one
  let target = svgEl
  // Draws fn's pieces inside one <g> (for things that move together, e.g. a spinning
  // wheel). origin: [x, y] the group turns or scales around.
  function group(fn, { className = '', origin } = {}) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    if (className) g.setAttribute('class', className)
    if (origin) g.style.transformOrigin = `${origin[0]}px ${origin[1]}px`
    target.append(g)
    const outer = target
    target = g
    try { fn() } finally { target = outer }
    return g
  }
  let still = 0 // inside frames(): pieces do not draw in one by one
  const put = (n) => {
    if (animate && !still) {
      n.classList?.add('doodle__piece')
      n.style?.setProperty('--at', `${delay + order * gap}ms`)
      n.querySelectorAll?.('path').forEach((path) => {
        const stroke = path.getAttribute('stroke')
        if (stroke && stroke !== 'none') path.style.setProperty('--length', Math.ceil(path.getTotalLength?.() || 300))
      })
      order += 1
    }
    target.append(n)
    return n
  }
  // A small moving picture drawn frame by frame (frames.js plays them like a GIF).
  // draw(f) draws frame f of n. Shapes are drawn with one of `boil` sets of pen wobble,
  // so the lines shimmer a little, like a hand-drawn cartoon.
  function frames(n, fps, draw, { className = '', boil = 3 } = {}) {
    const start = seed
    still += 1
    let holder
    try {
      holder = group(() => {
        for (let f = 0; f < n; f++) {
          seed = start + (boil ? f % boil : 0) * 997
          group(() => draw(f, n))
        }
      }, { className: `doodle__frames ${className}`.trim() })
    } finally { still -= 1 }
    seed = start + boil * 997 + 1
    if (animate) {
      holder.classList.add('doodle__fade')
      holder.style.setProperty('--at', `${delay + order * gap}ms`)
      order += 1
    }
    play(holder, fps)
    return holder
  }
  const o = (extra = {}) => ({ stroke: C.ink, strokeWidth: 3, roughness: 1.2, bowing: 1, seed: next(), ...extra })
  const line = (x1, y1, x2, y2, e) => put(rc.line(x1, y1, x2, y2, o(e)))
  const path = (pts, e) => put(rc.linearPath(pts, o(e)))
  const curve = (pts, e) => put(rc.curve(pts, o(e)))
  const circle = (x, y, d, e) => put(rc.circle(x, y, d, o(e)))
  const ellipse = (x, y, w, h, e) => put(rc.ellipse(x, y, w, h, o(e)))
  const rect = (x, y, w, h, e) => put(rc.rectangle(x, y, w, h, o(e)))
  const poly = (pts, e) => put(rc.polygon(pts, o(e)))
  const arc = (x, y, w, h, a, b, closed, e) => put(rc.arc(x, y, w, h, a, b, closed, o(e)))
  function text(x, y, words, { size = 22, anchor = 'start', fill = C.ink, font = 'body', weight = 800, rotate = 0, italic = false } = {}) {
    const t = document.createElementNS(NS, 'text')
    t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('text-anchor', anchor)
    t.setAttribute('font-size', size); t.setAttribute('fill', fill); t.setAttribute('font-weight', weight)
    t.setAttribute('font-family', font === 'hand' ? 'Kalam' : font === 'display' ? css('--font-display', 'Bowlby One') : font === 'number' ? css('--font-number', 'Anybody') : css('--font-body', 'Chivo'))
    if (italic) t.setAttribute('font-style', 'italic')
    if (rotate) t.setAttribute('transform', `rotate(${rotate} ${x} ${y})`)
    t.textContent = words; return put(t)
  }
  // ---------- things ----------
  function bike(x, y, s = 1, { frame = C.red, wheel = C.mustard, rider = false } = {}) {
    // x,y = ground point under the middle of the bike; s = scale (1 = wheels 120px)
    const r = 60 * s, w1 = [x - 95 * s, y - r], w2 = [x + 95 * s, y - r]
    for (const w of [w1, w2]) {
      circle(w[0], w[1], r * 2, { strokeWidth: 3.5 * s, fill: wheel, fillStyle: 'hachure', hachureGap: 8 * s, fillWeight: 1.8 * s })
      circle(w[0], w[1], 14 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
    }
    const bb = [x - 8 * s, y - r + 4 * s], seat = [x - 32 * s, y - r - 92 * s], head = [x + 70 * s, y - r - 86 * s]
    const f = { stroke: frame, strokeWidth: 6 * s, roughness: 1.1 }
    path([w1, bb, seat, w1], f); path([bb, head, seat], f); line(head[0], head[1], w2[0], w2[1], f)
    line(seat[0] - 22 * s, seat[1] - 10 * s, seat[0] + 18 * s, seat[1] - 12 * s, { strokeWidth: 8 * s })
    path([head, [head[0] - 4 * s, head[1] - 26 * s], [head[0] + 22 * s, head[1] - 32 * s], [head[0] + 30 * s, head[1] - 20 * s]], { strokeWidth: 4 * s })
    line(bb[0], bb[1], bb[0] + 20 * s, bb[1] + 26 * s, { strokeWidth: 4 * s })
    rect(bb[0] + 12 * s, bb[1] + 24 * s, 22 * s, 8 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
    if (rider) person(seat[0] + 4 * s, seat[1] - 8 * s, s, { riding: true, hands: [head[0] + 14 * s, head[1] - 30 * s], foot: [bb[0] + 22 * s, bb[1] + 26 * s] })
    return { seat, head, bb, w1, w2 }
  }
  // person: x,y = hip point. riding: legs to the pedal, arms to the bars
  // A proper rider: spoked wheels, chainring and chain, mudguards, and a person in a
  // helmet leaning into the ride. x,y = ground point under the middle; s = 1 is about 300px wide.
  function rider(x, y, s = 1, { frame = C.red, wheel = C.mustard, shirt = C.mustard, helmet = C.red, spin = false } = {}) {
    const r = 62 * s, w1 = [x - 100 * s, y - r], w2 = [x + 100 * s, y - r]
    for (const w of [w1, w2]) group(() => {
      circle(w[0], w[1], r * 2, { strokeWidth: 5 * s, fill: wheel, fillStyle: 'hachure', hachureGap: 10 * s, fillWeight: 1.4 * s })
      circle(w[0], w[1], r * 2 - 14 * s, { strokeWidth: 1.8 * s, roughness: 0.8 })
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 6 + 0.3; line(w[0] - Math.cos(a) * (r - 8 * s), w[1] - Math.sin(a) * (r - 8 * s), w[0] + Math.cos(a) * (r - 8 * s), w[1] + Math.sin(a) * (r - 8 * s), { strokeWidth: 1.4 * s, roughness: 0.6 }) }
      circle(w[0], w[1], 12 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
    }, { className: spin ? 'doodle__wheel' : '', origin: w })
    for (const w of [w1, w2]) arc(w[0], w[1], r * 2 + 16 * s, r * 2 + 16 * s, Math.PI * 1.05, Math.PI * 1.6, false, { strokeWidth: 4 * s })
    const bb = [x - 6 * s, y - r + 2 * s], seat = [x - 34 * s, y - r - 96 * s], head = [x + 72 * s, y - r - 90 * s]
    const f = { stroke: frame, strokeWidth: 7 * s, roughness: 1 }
    path([w1, bb, seat, w1], f); path([bb, head, seat], f); line(head[0], head[1], w2[0], w2[1], f)
    circle(bb[0], bb[1], 30 * s, { strokeWidth: 3 * s, fill: C.paper, fillStyle: 'solid' })
    line(bb[0], bb[1] - 15 * s, w1[0], w1[1] - 6 * s, { strokeWidth: 1.8 * s }); line(bb[0], bb[1] + 15 * s, w1[0], w1[1] + 6 * s, { strokeWidth: 1.8 * s })
    line(seat[0] - 26 * s, seat[1] - 10 * s, seat[0] + 18 * s, seat[1] - 12 * s, { strokeWidth: 9 * s })
    path([head, [head[0] - 2 * s, head[1] - 22 * s], [head[0] + 26 * s, head[1] - 28 * s], [head[0] + 34 * s, head[1] - 14 * s]], { strokeWidth: 5 * s })
    // the crank, at an angle, with both pedals
    const pf = [bb[0] + 24 * s, bb[1] + 18 * s], pb = [bb[0] - 24 * s, bb[1] - 18 * s]
    line(pf[0], pf[1], pb[0], pb[1], { strokeWidth: 5 * s })
    for (const pp of [pf, pb]) rect(pp[0] - 12 * s, pp[1] - 3 * s, 24 * s, 7 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.5 })
    // the person: hips on the saddle, back leaning forward, arms to the bars
    const hip = [seat[0] + 4 * s, seat[1] - 14 * s], shoulder = [x + 30 * s, y - r - 178 * s], hand = [head[0] + 28 * s, head[1] - 26 * s]
    const knee1 = [x + 26 * s, y - r - 60 * s], knee2 = [x - 6 * s, y - r - 74 * s]
    path([hip, knee2, pb], { strokeWidth: 9 * s, stroke: C.muted })
    poly([[hip[0] - 16 * s, hip[1] + 8 * s], [shoulder[0] - 14 * s, shoulder[1] - 8 * s], [shoulder[0] + 16 * s, shoulder[1] + 4 * s], [hip[0] + 18 * s, hip[1] + 6 * s]], { fill: shirt, fillStyle: 'solid', strokeWidth: 3.5 * s })
    // the backpack sits on the back, half way up
    const mid = [(hip[0] + shoulder[0]) / 2, (hip[1] + shoulder[1]) / 2]
    poly([[mid[0] - 34 * s, mid[1] - 6 * s], [mid[0] - 6 * s, mid[1] - 40 * s], [mid[0] + 10 * s, mid[1] - 24 * s], [mid[0] - 18 * s, mid[1] + 12 * s]], { fill: C.red, fillStyle: 'hachure', hachureGap: 5 * s, strokeWidth: 3 * s })
    path([hip, knee1, pf], { strokeWidth: 10 * s })
    rect(pf[0] - 4 * s, pf[1] - 6 * s, 26 * s, 10 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.5 })
    path([[shoulder[0] + 8 * s, shoulder[1] + 4 * s], [shoulder[0] + 44 * s, shoulder[1] + 40 * s], hand], { strokeWidth: 7 * s })
    const hd = [shoulder[0] + 22 * s, shoulder[1] - 27 * s]
    circle(hd[0], hd[1], 44 * s, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3.5 * s })
    put(rc.path(`M ${hd[0] - 24 * s} ${hd[1] - 2 * s} Q ${hd[0] - 18 * s} ${hd[1] - 34 * s} ${hd[0] + 14 * s} ${hd[1] - 28 * s} Q ${hd[0] + 32 * s} ${hd[1] - 22 * s} ${hd[0] + 30 * s} ${hd[1] - 6 * s} Z`, o({ fill: helmet, fillStyle: 'solid', strokeWidth: 3 * s })))
    line(hd[0] - 22 * s, hd[1] - 12 * s, hd[0] + 26 * s, hd[1] - 20 * s, { stroke: C.paper, strokeWidth: 2 * s })
    circle(hd[0] + 12 * s, hd[1] + 2 * s, 5 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1 })
    path([[hd[0] + 6 * s, hd[1] + 12 * s], [hd[0] + 14 * s, hd[1] + 14 * s]], { strokeWidth: 2 * s })
  }
  // A hand-drawn north arrow
  function compass(x, y, s = 1) {
    circle(x, y, 70 * s, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
    poly([[x, y - 30 * s], [x + 9 * s, y], [x - 9 * s, y]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2.5 })
    poly([[x, y + 30 * s], [x + 9 * s, y], [x - 9 * s, y]], { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5 })
    text(x, y - 40 * s, 'N', { size: 20 * s, anchor: 'middle', font: 'display' })
  }
  function scalebar(x, y, px, label) {
    rect(x, y, px, 10, { fill: C.ink, fillStyle: 'hachure', hachureGap: 4, strokeWidth: 2.5 })
    line(x, y - 8, x, y + 18, { strokeWidth: 3 }); line(x + px, y - 8, x + px, y + 18, { strokeWidth: 3 })
    text(x + px / 2, y - 12, label, { size: 22, anchor: 'middle', font: 'hand', weight: 700 })
  }
  function person(x, y, s = 1, { riding = false, hands, foot, walking = false, bag = true, phone = false, shirt = C.mustard, face = 1 } = {}) {
    const neck = [x + 10 * s, y - 70 * s]
    const head = [neck[0] + 6 * s, neck[1] - 26 * s]
    // body (a shirt shape)
    poly([[x - 12 * s, y], [neck[0] - 14 * s, neck[1] + 6 * s], [neck[0] + 14 * s, neck[1] + 2 * s], [x + 18 * s, y - 2 * s]], { fill: shirt, fillStyle: 'solid', strokeWidth: 3 * s })
    if (bag) rect(x - 30 * s, y - 62 * s, 20 * s, 40 * s, { fill: C.red, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 2.5 * s })
    circle(head[0], head[1], 40 * s, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 * s })
    // hair / cap
    arc(head[0], head[1] - 2 * s, 42 * s, 38 * s, Math.PI, Math.PI * 2, true, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
    circle(head[0] + 8 * s * face, head[1] + 2 * s, 4 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1 })
    if (riding) {
      line(x, y, foot[0] - 10 * s, foot[1] - 40 * s, { strokeWidth: 5 * s }); line(foot[0] - 10 * s, foot[1] - 40 * s, foot[0], foot[1], { strokeWidth: 5 * s })
      line(x + 6 * s, y, foot[0] + 14 * s, foot[1] - 52 * s, { strokeWidth: 5 * s, stroke: C.muted }); line(foot[0] + 14 * s, foot[1] - 52 * s, foot[0] + 6 * s, foot[1] - 12 * s, { strokeWidth: 5 * s, stroke: C.muted })
      path([[neck[0] + 4 * s, neck[1] + 14 * s], [hands[0] - 24 * s, hands[1] + 14 * s], hands], { strokeWidth: 4.5 * s })
    } else {
      const stride = walking ? 22 : 8
      line(x - 4 * s, y, x - stride * s, y + 70 * s, { strokeWidth: 5 * s }); line(x + 8 * s, y, x + (stride + 10) * s, y + 70 * s, { strokeWidth: 5 * s })
      line(x - stride * s - 8 * s, y + 72 * s, x - stride * s + 8 * s, y + 72 * s, { strokeWidth: 6 * s })
      line(x + (stride + 4) * s, y + 72 * s, x + (stride + 20) * s, y + 72 * s, { strokeWidth: 6 * s })
      if (phone) {
        path([[neck[0] + 6 * s, neck[1] + 12 * s], [neck[0] + 26 * s, neck[1] + 34 * s], [neck[0] + 40 * s, neck[1] + 10 * s]], { strokeWidth: 4.5 * s })
        rect(neck[0] + 36 * s, neck[1] - 8 * s, 12 * s, 22 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2 })
      } else {
        path([[neck[0], neck[1] + 12 * s], [neck[0] + 22 * s * (walking ? 1 : 0.4), neck[1] + 44 * s], [neck[0] + 30 * s * (walking ? 1 : 0.3), neck[1] + 66 * s]], { strokeWidth: 4.5 * s })
      }
    }
    return { head }
  }
  function building(x, y, w, h, { floors = 3, cols = 4, fill = C.paper, roof = C.red, door = true, sign } = {}) {
    // x,y = bottom-left
    rect(x, y - h, w, h, { fill, fillStyle: 'solid', strokeWidth: 3.5 })
    poly([[x - 12, y - h], [x + w / 2, y - h - 48], [x + w + 12, y - h]], { fill: roof, fillStyle: 'hachure', hachureGap: 7, strokeWidth: 3.5 })
    const fh = (h - (door ? 70 : 20)) / floors
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const wx = x + 18 + c * ((w - 36) / cols), wy = y - h + 18 + f * fh
      rect(wx, wy, (w - 36) / cols - 16, fh - 22, { fill: f === 1 && c === 1 ? C.mustard : C.sky, fillStyle: f === 1 && c === 1 ? 'solid' : 'hachure', hachureGap: 6, strokeWidth: 2.5 })
    }
    if (door) rect(x + w / 2 - 24, y - 64, 48, 64, { fill: C.ink, fillStyle: 'solid' })
    if (sign) { rect(x + w / 2 - 70, y - h + 8 - 2, 140, 0, {}); rect(x + w / 2 - 74, y - 104, 148, 30, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.5 }); text(x + w / 2, y - 82, sign, { size: 18, anchor: 'middle', font: 'display' }) }
  }
  function palm(x, y, s = 1) {
    curve([[x, y], [x + 8 * s, y - 90 * s], [x - 6 * s, y - 180 * s], [x + 14 * s, y - 250 * s]], { strokeWidth: 9 * s, stroke: C.ink })
    const top = [x + 14 * s, y - 250 * s]
    for (const [dx, dy] of [[-110, 20], [-80, -50], [10, -80], [100, -40], [120, 30]]) {
      curve([top, [top[0] + dx * 0.55 * s, top[1] + (dy - 40) * 0.6 * s], [top[0] + dx * s, top[1] + dy * s]], { strokeWidth: 4, stroke: C.green })
      curve([top, [top[0] + dx * 0.5 * s, top[1] + (dy - 20) * 0.5 * s], [top[0] + dx * 0.92 * s, top[1] + (dy + 14) * s]], { strokeWidth: 3, stroke: C.green })
    }
  }
  function sun(x, y, d = 140) {
    circle(x, y, d, { fill: C.mustard, fillStyle: 'hachure', hachureGap: 7, fillWeight: 2, strokeWidth: 3.5 })
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(x + Math.cos(a) * d * 0.62, y + Math.sin(a) * d * 0.62, x + Math.cos(a) * d * 0.82, y + Math.sin(a) * d * 0.82, { strokeWidth: 3.5 }) }
  }
  function cloud(x, y, s = 1) {
    // the puffs first, then the base on top, so the base's whole outline shows
    const e = { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 }
    ellipse(x - 40 * s, y - 18 * s, 80 * s, 60 * s, e); ellipse(x + 28 * s, y - 26 * s, 90 * s, 70 * s, e)
    ellipse(x, y + 2 * s, 160 * s, 52 * s, e)
    ellipse(x - 6 * s, y - 8 * s, 120 * s, 34 * s, { fill: C.paper, fillStyle: 'solid', stroke: 'none' })
  }
  function bird(x, y, s = 1) { path([[x - 16 * s, y - 6 * s], [x - 6 * s, y], [x, y - 8 * s], [x + 6 * s, y], [x + 16 * s, y - 6 * s]], { strokeWidth: 3 }) }
  // A hot-air balloon: striped envelope, ropes and a basket. x,y = middle of the envelope.
  function balloon(x, y, s = 1) {
    const w = 120 * s, h = 140 * s
    put(rc.path(`M ${x} ${y + h * 0.55} C ${x - w * 0.75} ${y + h * 0.1} ${x - w * 0.6} ${y - h * 0.55} ${x} ${y - h * 0.55} C ${x + w * 0.6} ${y - h * 0.55} ${x + w * 0.75} ${y + h * 0.1} ${x} ${y + h * 0.55} Z`, o({ fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })))
    put(rc.path(`M ${x} ${y + h * 0.55} C ${x - w * 0.28} ${y + h * 0.1} ${x - w * 0.24} ${y - h * 0.5} ${x} ${y - h * 0.55} C ${x + w * 0.24} ${y - h * 0.5} ${x + w * 0.28} ${y + h * 0.1} ${x} ${y + h * 0.55} Z`, o({ fill: C.red, fillStyle: 'hachure', hachureGap: 5 * s, strokeWidth: 2.5 })))
    line(x - 18 * s, y + h * 0.52, x - 14 * s, y + h * 0.78, { strokeWidth: 2 }); line(x + 18 * s, y + h * 0.52, x + 14 * s, y + h * 0.78, { strokeWidth: 2 })
    rect(x - 18 * s, y + h * 0.78, 36 * s, 24 * s, { fill: C.mustard, fillStyle: 'hachure', hachureGap: 4, strokeWidth: 2.5 })
  }
  // A flock of birds in a loose V
  function flock(x, y, n = 5, s = 1) {
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, k = Math.ceil(i / 2); bird(x + side * k * 34 * s, y + k * 18 * s + (i % 3) * 2, s * (1 - k * 0.08)) }
  }
  // Wind: two curly strokes
  function wind(x, y, s = 1) {
    curve([[x, y], [x + 60 * s, y - 6 * s], [x + 100 * s, y + 4 * s], [x + 110 * s, y - 14 * s], [x + 96 * s, y - 22 * s]], { strokeWidth: 2.5, stroke: C.muted })
    curve([[x + 20 * s, y + 18 * s], [x + 80 * s, y + 14 * s], [x + 120 * s, y + 20 * s]], { strokeWidth: 2.5, stroke: C.muted })
  }
  function arrow(pts, { color = C.red, width = 4, head = 16 } = {}) {
    curve(pts, { stroke: color, strokeWidth: width, roughness: 1.3 })
    const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]]
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    for (const sgn of [-1, 1]) line(b[0], b[1], b[0] - Math.cos(ang + sgn * 0.5) * head, b[1] - Math.sin(ang + sgn * 0.5) * head, { stroke: color, strokeWidth: width })
  }
  function stop(x, y, n, { d = 50 } = {}) {
    circle(x, y, d, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3.5 })
    text(x, y + d * 0.2, String(n), { size: d * 0.56, anchor: 'middle', font: 'display' })
  }
  // A hand-written note with an arrow to a target point. The arrow starts just outside
  // the note's own box (measured after drawing), so it never runs into the words.
  // side: where the arrow leaves the note ('right', 'left', 'top', 'bottom', or 'auto')
  function noteArrow(x, y, words, target, { size = 24, anchor = 'start', rotate = -6, fill = C.ink, color = C.ink, side = 'auto', bend = 0.25, gap = 10, stopShort = 16 } = {}) {
    const t = text(x, y, words, { size, anchor, rotate, fill, font: 'hand', weight: 700 })
    let box
    try { box = t.getBBox() } catch { box = null }
    if (!box || !box.width) return t
    // The note's box, turned like the text, as its four side midpoints
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2
    const turn = (px, py) => {
      const a = (rotate * Math.PI) / 180, dx = px - x, dy = py - y
      return [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)]
    }
    const sides = {
      right: turn(box.x + box.width + gap, cy), left: turn(box.x - gap, cy),
      top: turn(cx, box.y - gap / 2), bottom: turn(cx, box.y + box.height + gap / 2),
    }
    let from = sides[side]
    if (!from) {
      // the side nearest the target
      from = Object.values(sides).reduce((best, p) => (Math.hypot(p[0] - target[0], p[1] - target[1]) < Math.hypot(best[0] - target[0], best[1] - target[1]) ? p : best))
    }
    const dx = target[0] - from[0], dy = target[1] - from[1], len = Math.hypot(dx, dy) || 1
    const to = [target[0] - (dx / len) * stopShort, target[1] - (dy / len) * stopShort]
    const mid = [(from[0] + to[0]) / 2 - dy * bend, (from[1] + to[1]) / 2 + dx * bend]
    arrow([from, mid, to], { color, width: 2.5, head: 11 })
    return t
  }
  function caption(x, y, n, words, { anchor = 'start', size = 26 } = {}) { text(x, y, words, { size, anchor, font: 'body', weight: 900 }) }
  function qr(x, y, s = 1) {
    rect(x, y, 70 * s, 70 * s, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
    for (const [i, j] of [[0, 0], [2, 0], [0, 2]]) rect(x + 8 * s + i * 20 * s, y + 8 * s + j * 20 * s, 16 * s, 16 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1.5 })
    for (const [i, j] of [[2, 2], [1, 1], [2, 1]]) rect(x + 10 * s + i * 20 * s, y + 10 * s + j * 20 * s, 10 * s, 10 * s, { fill: C.ink, fillStyle: 'solid', strokeWidth: 1 })
  }
  function monorail(x, y, w) {
    // beam with pillars, y = beam top
    rect(x, y, w, 22, { fill: C.ink, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 3 })
    for (let px = x + 40; px < x + w; px += 150) rect(px, y + 22, 22, 900, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3 })
  }
  function train(x, y, w = 300, h = 86) {
    // y = bottom of the train (top of beam); h = height, windows scale with it
    const k = h / 86
    put(rc.path(`M ${x} ${y} L ${x + w - 60 * k} ${y} Q ${x + w} ${y} ${x + w} ${y - 40 * k} Q ${x + w - 20 * k} ${y - h} ${x + w - 80 * k} ${y - h} L ${x} ${y - h} Z`, o({ fill: C.red, fillStyle: 'solid', strokeWidth: 3.5 * Math.max(k, 0.7) })))
    const n = Math.floor((w - 100 * k) / (60 * k))
    for (let i = 0; i < n; i++) rect(x + 18 * k + i * 60 * k, y - h + 16 * k, 42 * k, 34 * k, { fill: C.sky, fillStyle: 'solid', strokeWidth: 2.5 * Math.max(k, 0.7) })
    put(rc.path(`M ${x + w - 70 * k} ${y - h + 14 * k} Q ${x + w - 26 * k} ${y - h + 14 * k} ${x + w - 14 * k} ${y - 46 * k} L ${x + w - 70 * k} ${y - 46 * k} Z`, o({ fill: C.sky, fillStyle: 'solid', strokeWidth: 2.5 * Math.max(k, 0.7) })))
    line(x, y - 26 * k, x + w - 6 * k, y - 26 * k, { stroke: C.mustard, strokeWidth: 5 * k })
  }
  function flag(x, y, s = 1, color = C.red) {
    line(x, y, x, y - 90 * s, { strokeWidth: 4 })
    poly([[x, y - 90 * s], [x + 56 * s, y - 76 * s], [x, y - 60 * s]], { fill: color, fillStyle: 'solid', strokeWidth: 3 })
  }
  function tower(x, y, w, h) {
    rect(x, y - h, w, h, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3.5 })
    for (let k = 0; k < Math.floor(h / 40) - 1; k++) line(x + 10, y - h + 30 + k * 40, x + w - 10, y - h + 30 + k * 40, { strokeWidth: 2, stroke: C.muted })
    line(x + w / 2, y - h, x + w / 2, y - h - 70, { strokeWidth: 4 })
    poly([[x + 8, y - h], [x + w / 2, y - h - 34], [x + w - 8, y - h]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 3 })
  }
  function star(x, y, r = 16) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]) }
    poly(pts, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 2.5 })
  }
  function leaf(x, y, s = 1) {
    put(rc.path(`M ${x} ${y} Q ${x + 40 * s} ${y - 50 * s} ${x + 90 * s} ${y - 40 * s} Q ${x + 60 * s} ${y + 20 * s} ${x} ${y} Z`, o({ fill: C.green, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 3 })))
    line(x, y, x + 80 * s, y - 34 * s, { strokeWidth: 2 })
  }
  function flame(x, y, s = 1) {
    put(rc.path(`M ${x} ${y} Q ${x - 40 * s} ${y - 30 * s} ${x - 10 * s} ${y - 90 * s} Q ${x} ${y - 50 * s} ${x + 14 * s} ${y - 70 * s} Q ${x + 44 * s} ${y - 20 * s} ${x} ${y} Z`, o({ fill: C.red, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 3 })))
    put(rc.path(`M ${x} ${y - 4 * s} Q ${x - 16 * s} ${y - 24 * s} ${x - 2 * s} ${y - 46 * s} Q ${x + 18 * s} ${y - 22 * s} ${x} ${y - 4 * s} Z`, o({ fill: C.mustard, fillStyle: 'solid', strokeWidth: 2 })))
  }
  function spark(x, y, r = 14) { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; line(x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r, { strokeWidth: 2.5 }) } }
  return { C, svg, rc, put, group, frames, balloon, flock, wind, rider, compass, scalebar, noteArrow, line, path, curve, circle, ellipse, rect, poly, arc, text, bike, person, building, palm, sun, cloud, bird, arrow, stop, caption, qr, monorail, train, flag, tower, star, leaf, flame, spark }
}
