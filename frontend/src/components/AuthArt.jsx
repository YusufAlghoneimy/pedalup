import { useEffect, useRef } from 'react'
import rough from 'roughjs'
import { token } from './map/mapArt.js'
import './AuthArt.css'

// The artwork around the Login and Register ticket, drawn by hand in ink, red and
// mustard (Rough.js, MIT). Left: a bike parked in a two-slot dock. Right: our three
// stations on a route that climbs, with ride times, a monorail car and the campus.
// On top: a few notes and arrows that point at the ticket. Every stroke draws itself
// in once, then stays still. Only on wide screens; phones show the ticket alone.
// page = 'login' or 'register' (the e-mail note and "new here?" only show on Login).
export default function AuthArt({ page = 'login' }) {
  const left = useRef(null)
  const right = useRef(null)
  return (
    <div className="auth-art" aria-hidden="true">
      <Drawing svgRef={left} className="auth-art__side auth-art__side--left" w={470} h={560} draw={drawBike} />
      <Drawing svgRef={right} className="auth-art__side auth-art__side--right" w={440} h={660} draw={drawRoute} />
      <Marks page={page} left={left} right={right} />
    </div>
  )
}

const SVG = 'http://www.w3.org/2000/svg'

function colours() {
  return {
    ink: token('--color-ink', '#1f140c'),
    red: token('--color-accent', '#a71d18'),
    mustard: token('--color-highlight', '#e9ac1c'),
    paper: token('--color-surface-2', '#fffdf6'),
  }
}

// The small tools every drawing shares. start = when the first piece draws (ms).
// animate = false draws everything at once (used when the window changes size).
function pen(svg, { start = 250, animate = true } = {}) {
  const c = colours()
  const rc = rough.svg(svg)
  let order = 0
  // Adds one drawn piece; pieces draw in one after another, gap ms apart
  const add = (node, gap = 140) => {
    if (animate) {
      node.style.setProperty('--at', `${start + order * gap}ms`)
      node.classList.add('auth-art__piece')
    }
    node.querySelectorAll('path').forEach((path) => {
      if (path.getAttribute('stroke') && path.getAttribute('stroke') !== 'none') {
        path.style.setProperty('--length', Math.ceil(path.getTotalLength?.() || 400))
      }
    })
    svg.append(node)
    order += 1
    return node
  }
  const text = (x, y, words, { size = 18, anchor = 'start', fill = c.ink, family = 'body', turn = 0 } = {}) => {
    const t = document.createElementNS(SVG, 'text')
    t.setAttribute('x', x)
    t.setAttribute('y', y)
    t.setAttribute('text-anchor', anchor)
    t.setAttribute('class', `auth-art__text auth-art__text--${family}`)
    t.setAttribute('font-size', size)
    t.setAttribute('fill', fill)
    if (turn) t.setAttribute('transform', `rotate(${turn} ${x} ${y})`)
    t.textContent = words
    return t
  }
  const group = (...children) => {
    const g = document.createElementNS(SVG, 'g')
    g.append(...children)
    return g
  }
  // An arrow drawn the way a pen does it: the line first, then the V head straight
  // after, from the same point, so it reads as one stroke. points = the line's path.
  const arrow = (points, options, headSize = 14) => {
    const end = points[points.length - 1]
    const before = points[points.length - 2]
    const angle = Math.atan2(end[1] - before[1], end[0] - before[0])
    const wing = (turn) => [end[0] - headSize * Math.cos(angle - turn), end[1] - headSize * Math.sin(angle - turn)]
    const line = points.length > 2 ? rc.curve(points, options) : rc.line(...points[0], ...end, options)
    const head = rc.linearPath([wing(0.5), end, wing(-0.5)], { ...options, seed: (options.seed || 1) + 1 })
    head.classList.add('auth-art__head')
    return group(line, head)
  }
  return { rc, add, text, group, arrow, c }
}

function Drawing({ svgRef, className, w, h, draw }) {
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    svg.replaceChildren()
    draw(pen(svg))
  }, [draw, svgRef])
  return (
    <svg
      ref={svgRef} className={className} viewBox={`0 0 ${w} ${h}`}
      style={{ '--vw': w }} focusable="false"
    />
  )
}

// ---------- Left: a bike parked in a two-slot dock, with speed lines going up ----------
function drawBike({ rc, add, text, group, c }) {
  const ink = { stroke: c.ink, strokeWidth: 3, roughness: 1.2, seed: 7 }
  const frame = { stroke: c.red, strokeWidth: 6, roughness: 1.1, bowing: 0.8, seed: 11 }

  // The ground
  add(rc.line(30, 474, 452, 470, { ...ink, strokeWidth: 3.5, seed: 3 }))
  // Speed lines rising behind the bike
  add(rc.line(58, 300, 62, 190, { ...ink, strokeWidth: 2.5, seed: 21 }), 80)
  add(rc.line(86, 270, 90, 130, { ...ink, strokeWidth: 2.5, seed: 22 }), 80)
  add(rc.line(114, 290, 116, 205, { ...ink, strokeWidth: 2.5, seed: 23 }), 80)

  // The dock: a base on the ground and two lock posts. The bike is locked in the
  // first slot; the second slot is free, with its red light on.
  add(rc.line(300, 466, 456, 464, { ...ink, strokeWidth: 7, seed: 201 }), 90)
  for (const [x, seed] of [[392, 203], [440, 206]]) {
    add(rc.rectangle(x - 7, 386, 14, 80, { ...ink, fill: c.mustard, fillStyle: 'hachure', hachureGap: 5, fillWeight: 1.5, seed }), 90)
  }
  // The clamp from the first post onto the front wheel's rim
  add(rc.linearPath([[385, 404], [372, 404], [372, 414]], { ...ink, strokeWidth: 3.5, seed: 209 }), 70)
  // The free slot's light
  add(rc.circle(440, 376, 13, { ...ink, strokeWidth: 2.5, fill: c.red, fillStyle: 'solid', seed: 210 }), 70)

  // Wheels: mustard hatching inside an ink tyre, an ink hub
  for (const [x, seed] of [[118, 31], [312, 32]]) {
    add(rc.circle(x, 398, 146, { ...ink, strokeWidth: 4, fill: c.mustard, fillStyle: 'hachure', hachureGap: 9, fillWeight: 2, seed }))
    add(rc.circle(x, 398, 20, { ...ink, fill: c.ink, fillStyle: 'solid', seed: seed + 5 }), 60)
  }

  // Frame (red): chain stay, seat stay, seat tube, down tube, top tube, fork
  const bb = [205, 404]
  const seat = [180, 292]
  const head = [290, 298]
  const forkEnd = [312, 398]
  add(rc.linearPath([[118, 398], bb, seat, [118, 398]], frame))
  add(rc.linearPath([bb, head, seat], { ...frame, seed: 12 }))
  add(rc.line(head[0], head[1], forkEnd[0], forkEnd[1], { ...frame, seed: 13 }))

  // Saddle, handlebar and stem (ink)
  add(rc.line(156, 280, 204, 278, { ...ink, strokeWidth: 9, seed: 41 }), 90)
  add(rc.line(180, 292, 182, 280, { ...ink, strokeWidth: 4, seed: 42 }), 60)
  add(rc.linearPath([[290, 298], [286, 266], [312, 258], [322, 270]], { ...ink, strokeWidth: 4.5, seed: 43 }), 90)

  // Crank and pedal
  add(rc.line(205, 404, 228, 432, { ...ink, strokeWidth: 4, seed: 51 }), 60)
  add(rc.rectangle(218, 430, 24, 9, { ...ink, fill: c.ink, fillStyle: 'solid', seed: 52 }), 60)

  // A ticket stub on a string from the handlebar: every ride is a ticket
  add(rc.line(318, 262, 334, 196, { ...ink, strokeWidth: 2, seed: 61 }), 80)
  const stub = group(
    rc.rectangle(282, 150, 108, 46, { ...ink, fill: c.paper, fillStyle: 'solid', seed: 62 }),
    text(336, 179, 'ADMIT ONE', { size: 15, anchor: 'middle', family: 'display' }),
  )
  stub.setAttribute('transform', 'rotate(-9 330 170)')
  add(stub, 160)
}

// Ride times between the stops, worked out from the stations' map positions
// (schema/07_campus_stations.sql) in a straight line at an easy 15 km/h.
// Change them here if the team times the real rides.
const RIDE_MIN = { dormsToCampus: 8, campusToMonorail: 5 }

// ---------- Right: our stations on a route that climbs ----------
function drawRoute({ rc, add, text, arrow, c }) {
  const ink = { stroke: c.ink, strokeWidth: 3, roughness: 1.1 }
  const stops = [
    { x: 150, y: 428, name: 'Dorms', side: 'right' },
    { x: 262, y: 286, name: 'Campus', side: 'left' },
    { x: 318, y: 120, name: 'Monorail Station', side: 'left' },
  ]

  // A small "you" dot where the route starts
  add(rc.circle(72, 508, 16, { ...ink, fill: c.ink, fillStyle: 'solid', seed: 71 }), 80)
  add(text(92, 514, 'You', { size: 17 }), 80)

  // The route (red), climbing from stop to stop, with its arrow head at the top
  add(arrow([[72, 508], [110, 470], [stops[0].x, stops[0].y], [210, 380], [196, 330], [stops[1].x, stops[1].y],
    [300, 230], [276, 180], [stops[2].x, stops[2].y], [350, 60]],
  { stroke: c.red, strokeWidth: 6, roughness: 1.4, bowing: 1.5, seed: 81 }, 18), 300)

  // The stops: paper discs with an ink edge and a mustard middle, and their names
  stops.forEach((stop, index) => {
    add(rc.circle(stop.x, stop.y, 40, { ...ink, strokeWidth: 3.5, fill: c.paper, fillStyle: 'solid', seed: 90 + index }), 90)
    add(rc.circle(stop.x, stop.y, 16, { ...ink, strokeWidth: 2, fill: c.mustard, fillStyle: 'solid', seed: 95 + index }), 60)
    const right = stop.side === 'right'
    add(text(stop.x + (right ? 32 : -32), stop.y + 6, stop.name, { size: 19, anchor: right ? 'start' : 'end' }), 120)
  })

  // Ride times written beside the route
  add(text(222, 372, `${RIDE_MIN.dormsToCampus} min`, { size: 16, turn: -6 }), 90)
  add(text(268, 214, `${RIDE_MIN.campusToMonorail} min`, { size: 16, anchor: 'end', turn: -6 }), 90)

  // A curly bracket from Dorms up to the Monorail Station: the whole ride
  add(rc.path('M392 122 Q404 122 404 142 L404 254 Q404 274 416 274 Q404 274 404 294 L404 406 Q404 426 392 426',
    { ...ink, strokeWidth: 2.5, roughness: 0.9, seed: 111 }), 90)
  add(text(434, 274, `about ${RIDE_MIN.dormsToCampus + RIDE_MIN.campusToMonorail} min end to end`, { size: 15, anchor: 'middle', turn: -90 }), 90)

  // The monorail car on its raised track, pulling into the station
  add(rc.line(90, 72, 280, 72, { ...ink, strokeWidth: 5, seed: 121 }), 80)
  for (const [x, seed] of [[128, 123], [248, 125]]) {
    add(rc.line(x, 74, x, 96, { ...ink, strokeWidth: 4, seed }), 60)
    add(rc.line(x - 9, 97, x + 9, 97, { ...ink, strokeWidth: 3, seed: seed + 1 }), 50)
  }
  add(rc.path('M122 62 L122 36 Q122 28 132 28 L214 28 Q240 30 246 54 L246 62 Z',
    { ...ink, fill: c.mustard, fillStyle: 'hachure', hachureGap: 7, fillWeight: 1.5, seed: 131 }), 120)
  for (const [x, seed] of [[134, 141], [162, 142], [190, 143]]) {
    add(rc.rectangle(x, 34, 20, 14, { ...ink, strokeWidth: 2, fill: c.paper, fillStyle: 'solid', seed }), 50)
  }
  add(rc.line(124, 52, 244, 52, { stroke: c.red, strokeWidth: 3, roughness: 0.9, seed: 145 }), 60)

  // Up arrow ("N") in the corner
  add(text(372, 520, 'N', { size: 22, anchor: 'middle', family: 'display' }), 60)
  add(arrow([[372, 496], [372, 468]], { ...ink, strokeWidth: 3, seed: 101 }, 11), 60)

  // The campus along the bottom: the dorm blocks under Dorms, the main building under Campus
  add(rc.line(40, 640, 424, 638, { ...ink, strokeWidth: 3.5, seed: 151 }), 80)
  for (const [x, top, w, seed] of [[100, 572, 44, 153], [148, 590, 44, 156]]) {
    add(rc.rectangle(x, top, w, 640 - top, { ...ink, fill: c.paper, fillStyle: 'solid', seed }), 70)
    for (let row = top + 10; row < 624; row += 16) {
      add(rc.line(x + 9, row, x + 15, row, { ...ink, strokeWidth: 2.5, seed: seed + row }), 20)
      add(rc.line(x + w - 15, row, x + w - 9, row, { ...ink, strokeWidth: 2.5, seed: seed + row + 1 }), 20)
    }
  }
  add(rc.polygon([[222, 588], [270, 560], [318, 588]], { ...ink, fill: c.mustard, fillStyle: 'hachure', hachureGap: 6, fillWeight: 1.5, seed: 171 }), 80)
  add(rc.rectangle(228, 588, 84, 52, { ...ink, fill: c.paper, fillStyle: 'solid', seed: 172 }), 80)
  for (const [x, seed] of [[246, 173], [270, 174], [294, 175]]) {
    add(rc.line(x, 598, x, 638, { ...ink, strokeWidth: 3, seed }), 30)
  }
  add(rc.line(270, 560, 270, 538, { ...ink, strokeWidth: 2.5, seed: 177 }), 50)
  add(rc.polygon([[270, 538], [288, 543], [270, 549]], { stroke: c.red, strokeWidth: 2, fill: c.red, fillStyle: 'solid', roughness: 0.8, seed: 178 }), 50)
}

// ---------- On top: notes and arrows that point at the ticket ----------
// They are drawn over the whole window from where the ticket and the drawings are
// on screen, and drawn again (without the draw-in) when the window changes size.
// Each one only shows when there is room for it.
function Marks({ page, left, right }) {
  const ref = useRef(null)
  useEffect(() => {
    const svg = ref.current
    if (!svg || typeof svg.getBoundingClientRect !== 'function') return
    let frame = 0
    let first = true
    let stopped = false
    const redraw = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (stopped) return
        svg.replaceChildren()
        drawMarks(svg, { page, left: left.current, right: right.current, animate: first })
        first = false
      })
    }
    // Wait for the fonts and for the page's own rise-in to finish, so the ticket is where it stays
    const ready = document.fonts?.ready ?? Promise.resolve()
    let wait = 0
    ready.then(() => { wait = setTimeout(redraw, 600) })
    const ticket = document.querySelector('.auth-ticket')
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(redraw) : null
    if (watch && ticket) watch.observe(ticket)
    window.addEventListener('resize', redraw)
    window.addEventListener('scroll', redraw, { passive: true })
    return () => {
      stopped = true
      clearTimeout(wait)
      cancelAnimationFrame(frame)
      watch?.disconnect()
      window.removeEventListener('resize', redraw)
      window.removeEventListener('scroll', redraw)
    }
  }, [page, left, right])
  return <svg ref={ref} className="auth-art__marks" focusable="false" />
}

// Where a point of a side drawing (in its own units) is on screen
function onScreen(svg, w, x, y) {
  const box = svg.getBoundingClientRect()
  const scale = box.width / w
  return [box.left + x * scale, box.top + y * scale]
}

function drawMarks(svg, { page, left, right, animate }) {
  const ticket = document.querySelector('.auth-ticket')
  if (!ticket || !left || !right) return
  const box = ticket.getBoundingClientRect()
  if (!box.width || !left.getBoundingClientRect().width) return
  const { rc, add, text, arrow, c } = pen(svg, { start: 3000, animate })
  const note = { size: 16 }

  // The red scribble under PEDAL UP: across, then back under itself, in one stroke
  const brand = document.querySelector('.signed-out-brand')
  if (brand?.firstChild) {
    const range = document.createRange()
    range.selectNodeContents(brand)
    const word = range.getBoundingClientRect()
    const y = word.bottom + 4
    const l = word.left + 6
    const r = word.right - 6
    const m = (l + r) / 2
    const scribble = rc.curve([[l, y + 2], [m - 60, y + 5], [m + 40, y + 1], [r, y + 3], [r - 30, y + 9], [m, y + 12], [l + 40, y + 10]],
      { stroke: c.red, strokeWidth: 4, roughness: 1.3, bowing: 1, seed: 301 })
    scribble.querySelectorAll('path').forEach((path) => path.style.setProperty('--length', Math.ceil(path.getTotalLength?.() || 900)))
    if (animate) {
      scribble.style.setProperty('--at', '100ms')
      scribble.classList.add('auth-art__piece', 'auth-art__piece--slow')
    }
    svg.append(scribble)
  }

  // How much room there is between the ticket and each drawing
  const [tagX, tagY] = onScreen(left, 470, 398, 168)
  const roomLeft = box.left - tagX
  const [youX, youY] = onScreen(right, 440, 60, 508)
  const roomRight = onScreen(right, 440, 96, 0)[0] - box.right

  // C: from the bike's ADMIT ONE tag to the ticket's ADMIT ONE
  const stubTitle = ticket.querySelector('.ticket__stub-title')?.getBoundingClientRect()
  const dockRight = onScreen(left, 470, 462, 0)[0]
  if (stubTitle && roomLeft > 90 && box.left - dockRight > 70) {
    const end = [box.left - 16, stubTitle.top + stubTitle.height / 2]
    const start = [tagX + 8, tagY + 6]
    // Keep the line right of the dock, so it never runs through the posts
    const mid = [Math.max((start[0] + end[0]) / 2, dockRight + 30), (start[1] + end[1]) / 2 + 18]
    add(arrow([start, mid, [end[0] - 26, end[1] + 4], end],
      { stroke: c.ink, strokeWidth: 2.5, roughness: 1, bowing: 1, seed: 311 }), 500)
    add(text(mid[0] - 12, mid[1] + 26, 'your ticket', { ...note, anchor: 'end', turn: -4 }), 300)
  }

  // Scissors at the tear line, with "tear here"
  const tear = ticket.querySelector('.ticket__tear')?.getBoundingClientRect()
  if (tear && roomRight > 110) {
    const x = box.right + 40
    const y = tear.top
    const ink = { stroke: c.ink, strokeWidth: 2.2, roughness: 0.8, seed: 321 }
    add(rc.polygon([[x + 12, y - 2], [x - 18, y - 9], [x - 16, y - 4]], { ...ink, fill: c.paper, fillStyle: 'solid' }), 80)
    add(rc.polygon([[x + 12, y + 2], [x - 18, y + 9], [x - 16, y + 4]], { ...ink, fill: c.paper, fillStyle: 'solid', seed: 322 }), 80)
    add(rc.circle(x + 22, y - 9, 15, { ...ink, stroke: c.red, strokeWidth: 3, seed: 323 }), 80)
    add(rc.circle(x + 22, y + 9, 15, { ...ink, stroke: c.red, strokeWidth: 3, seed: 324 }), 80)
    add(rc.circle(x + 8, y, 4, { ...ink, fill: c.ink, fillStyle: 'solid', seed: 325 }), 80)
    add(text(x - 14, y + 36, 'tear here', { ...note, size: 15, turn: -4 }), 300)
  }

  // B: a loop from "You" on the map to the button, "start here"
  const button = ticket.querySelector('button[type="submit"]')?.getBoundingClientRect()
  if (button && roomRight > 170) {
    const end = [box.right + 16, button.top + button.height / 2]
    const [x, y] = [youX, youY]
    // A small loop just after "You", then the line climbs past the scissors to the button
    const after = [x - 70, y - 20]
    const climb = Math.max(box.right + 130, (after[0] + box.right) / 2)
    add(arrow([[x, y], [x - 30, y + 8], [x - 60, y - 10], [x - 50, y - 50], [x - 25, y - 38], [x - 35, y - 12], after,
      [climb, (after[1] + end[1]) / 2], [box.right + 90, end[1] - 24], end],
    { stroke: c.red, strokeWidth: 2.8, roughness: 1, bowing: 1, seed: 331 }), 600)
    add(text(x - 50, y + 32, 'start here', { ...note, anchor: 'middle', turn: -5 }), 300)
  }

  // D (Login only): which e-mails work
  const email = ticket.querySelector('input[type="email"]')?.getBoundingClientRect()
  if (page === 'login' && email && roomRight > 230) {
    const tx = box.right + 62
    const ty = email.top - 18
    add(text(tx, ty, 'ends in giu-uni.de', { ...note, turn: -4 }), 400)
    add(arrow([[tx - 8, ty - 4], [tx - 32, ty + 6], [box.right + 16, email.top + email.height / 2]],
      { stroke: c.ink, strokeWidth: 2.5, roughness: 1, seed: 341 }), 400)
  }

  // E (Login only): a circle around "Create one", "new here?"
  const link = page === 'login' ? document.querySelector('.auth-switch a')?.getBoundingClientRect() : null
  if (link?.width) {
    const cx = link.left + link.width / 2
    const cy = link.top + link.height / 2
    add(rc.ellipse(cx + 1, cy, link.width + 14, link.height + 18, { stroke: c.red, strokeWidth: 2.5, roughness: 1, seed: 351 }), 300)
    add(text(link.right + 24, cy + 5, 'new here?', { ...note, size: 15, turn: -5 }), 300)
  }
}
