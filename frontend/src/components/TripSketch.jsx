import { useEffect, useState } from 'react'
import client from '../api/client.js'
import Doodle from './doodle/Doodle.jsx'
import './TripSketch.css'
import { ICONS } from './icons/drawings.js'

/*
  After a ride: the trip drawn by hand next to the receipt. The start and end are drawn
  as what they are (a monorail for Monorail Station, the dorms for Dorms, a building with
  its name for any other station), with the real times, distance, average speed, CO₂ and
  calories. A rosette counts your rides (from your history).
  receiptRef: the receipt's box, so the CO₂ and calorie notes can point at its lines.
*/
export default function TripSketch({ summary, receiptRef }) {
  const [rideNumber, setRideNumber] = useState(null)
  const [week, setWeek] = useState([]) // km ridden on each of the last 7 days, oldest first

  useEffect(() => {
    let active = true
    client.get('/rentals/history')
      .then(({ data }) => {
        if (!active) return
        const done = data.filter((r) => r.session_status === 'completed')
        setRideNumber(done.length)
        setWeek(lastSevenDays(done))
      })
      .catch(() => active && setRideNumber(0))
    return () => { active = false }
  }, [])

  if (rideNumber === null) return <div className="trip-sketch" />

  const minutes = Number(summary.duration_minutes) || 0
  const km = Number(summary.distance_km) || 0
  const data = {
    start: summary.start_station,
    end: summary.end_station,
    left: clock(summary.start_time),
    arrived: clock(summary.end_time),
    km,
    speed: minutes >= 1 ? km / (minutes / 60) : null,
    co2: Number(summary.co2_saved_g) || 0,
    kcal: Number(summary.calories_burned) || 0,
    rideNumber,
    week,
    endTime: summary.end_time,
  }

  return (
    <div className="trip-sketch">
      <Doodle
        width={1060}
        height={640}
        gap={22}
        redrawOnResize
        label={`Your trip from ${data.start} to ${data.end}, ${km.toFixed(2)} km`}
        draw={(D) => drawTrip(D, data, receiptRef.current)}
      />
    </div>
  )
}

const clock = (value) => new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

// A station drawn as what it is. x,y = its ground point, about 180 wide
function drawPlace(D, name, x, y) {
  const { C } = D
  if (/monorail/i.test(name)) {
    D.rect(x - 90, y - 50, 190, 13, { fill: C.ink, fillStyle: 'hachure', hachureGap: 4, strokeWidth: 2.5 })
    D.line(x - 70, y - 37, x - 70, y, { strokeWidth: 2.5 }); D.line(x + 80, y - 37, x + 80, y, { strokeWidth: 2.5 })
    D.train(x - 80, y - 50, 160, 56)
  } else {
    const dorm = /dorm/i.test(name)
    D.building(x - 75, y, 150, 160, { floors: dorm ? 2 : 1, cols: 3, roof: dorm ? C.red : C.mustard, door: !dorm, sign: shortName(name) })
  }
}
const shortName = (name) => (name.length > 11 ? `${name.slice(0, 10)}.` : name).toUpperCase()

function drawTrip(D, t, receipt) {
  const { C } = D
  const hand = (x, y, words, o = {}) => D.text(x, y, words, { font: 'hand', weight: 700, size: 26, rotate: -6, ...o })
  // Where a line of the receipt is, in the drawing's units. Measured from the page layout
  // (offsetLeft/Top), which the receipt's print-and-tear movement and the page's zoom do
  // not change. The drawing keeps its shape in its box, so it may sit in the middle.
  const paper = D.svg.closest('.ride-summary__paper')
  const within = (el) => { let x = 0, y = 0; while (el && el !== paper) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent } return [x, y] }
  const [boxX, boxY] = within(D.svg.parentElement)
  const w = D.svg.clientWidth, h = D.svg.clientHeight
  const scale = Math.min(w / 1060, h / 640) || 1
  const left = boxX + (w - 1060 * scale) / 2, top = boxY + (h - 640 * scale) / 2
  const line = (word) => [...(receipt?.querySelectorAll('.receipt__lines > div') ?? [])].find((d) => d.textContent.includes(word))
  const toLocal = (el) => {
    if (!el || !paper) return null
    const [x, y] = within(el)
    return [(x + el.offsetWidth - left) / scale + 46, (y + el.offsetHeight / 2 - top) / scale]
  }

  // Start (A) and end (B), the way between, and the distance written on it
  drawPlace(D, t.start, 140, 190)
  D.stop(140, 236, 'A', { d: 44 })
  hand(176, 236, t.start, { size: 26 }); hand(182, 266, `left ${t.left}`, { size: 22, fill: C.muted })
  drawPlace(D, t.end, 700, 590)
  D.stop(560, 590, 'B', { d: 44 })
  hand(540, 634, `${t.end}, in at ${t.arrived}`, { size: 24, anchor: 'end', rotate: -4 })
  D.curve([[140, 260], [170, 330], [300, 330], [400, 300], [470, 400], [520, 470], [556, 566]], { stroke: C.red, strokeWidth: 6, roughness: 1.3, bowing: 2 })
  hand(320, 296, `${t.km.toFixed(2)} km`, { size: 34, fill: C.red, rotate: -10 })

  // The rosette: which ride this was
  if (t.rideNumber > 0) {
    const [rx, ry] = [452, 100]
    D.poly([[rx - 28, ry + 30], [rx - 42, ry + 98], [rx - 24, ry + 86], [rx - 12, ry + 108], [rx - 8, ry + 32]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2.5 })
    D.poly([[rx + 8, ry + 30], [rx + 14, ry + 106], [rx + 28, ry + 88], [rx + 48, ry + 98], [rx + 28, ry + 28]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2.5 })
    D.circle(rx, ry, 92, { fill: C.mustard, fillStyle: 'hachure', hachureGap: 6, strokeWidth: 3.5 })
    D.circle(rx, ry, 66, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5 })
    D.text(rx, ry + 13, `#${t.rideNumber}`, { size: t.rideNumber > 99 ? 22 : 32, font: 'display', anchor: 'middle' })
    hand(rx + 60, ry - 10, `your ${ordinal(t.rideNumber)} ride!`, { size: 26 })
    D.spark(rx + 70, ry + 40, 8); D.spark(rx - 64, ry - 40, 7)
  }

  // The speedometer: the needle swings up to your average speed and keeps trembling
  if (t.speed != null) speedometer(D, 690, 304, 112, t.speed, hand)
  drawWeek(D, t.week, hand)
  // the time of day you rode in: the sun by day, the moon at night
  const hour = new Date(t.endTime).getHours()
  const day = hour >= 6 && hour < 18
  bigIcon(D, day ? 'sun' : 'moon', 900, 70, 2.6)
  hand(1036, 236, day ? 'a ride in the sun' : 'a ride under the moon', { size: 24, anchor: 'end' })

  // CO₂ and calories, each pointing at its line on the receipt
  if (t.co2 > 0) {
    bigIcon(D, 'leaf', 4, 346, 2.4)
    hand(186, 384, `${t.co2 >= 1000 ? `${(t.co2 / 1000).toFixed(2)} kg` : `${Math.round(t.co2)} g`} of CO\u2082`, { size: 28 })
    hand(192, 414, 'kept out of the air', { size: 22, fill: C.muted })
    const target = toLocal(line('CO'))
    if (target) D.arrow([[10, 396], [-24, 372], [target[0], target[1]]], { color: C.red, width: 3.5, head: 16 })
  }
  if (t.kcal > 0) {
    bigIcon(D, 'flame', 18, 500, 1.8)
    hand(150, 520, `${Math.round(t.kcal)} kcal`, { size: 28 })
    hand(156, 550, 'burned on the way', { size: 22, fill: C.muted })
    const target = toLocal(line('Calories'))
    if (target) D.arrow([[22, 548], [-14, 520], [target[0], target[1]]], { color: C.red, width: 3.5, head: 16 })
  }
}

// One of the animated icons (icons/drawings.js), drawn big, top-left corner at x,y
// The last seven days, oldest first: [{ day: 'M', km, today }]
function lastSevenDays(rides) {
  const days = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let k = 6; k >= 0; k--) {
    const from = new Date(today); from.setDate(today.getDate() - k)
    const to = new Date(from); to.setDate(from.getDate() + 1)
    const km = rides.filter((r) => { const t = new Date(r.start_time); return t >= from && t < to }).reduce((sum, r) => sum + (Number(r.distance_km) || 0), 0)
    days.push({ day: from.toLocaleDateString('en-GB', { weekday: 'narrow' }), km, today: k === 0 })
  }
  return days
}

// Your week, top right: hand-drawn bars of the km ridden on each of the last 7 days
function drawWeek(D, week, hand) {
  const { C } = D
  if (!week.length) return
  const x0 = 850, base = 600, w = 22, gap = 7, tall = 150
  const most = Math.max(1, ...week.map((d) => d.km))
  const total = week.reduce((sum, d) => sum + d.km, 0)
  hand(x0, 400, 'your week', { size: 26 })
  D.line(x0 - 8, base, x0 + 7 * (w + gap) + 2, base, { strokeWidth: 3 })
  week.forEach((d, i) => {
    const x = x0 + i * (w + gap)
    const h = d.km > 0 ? Math.max(8, (d.km / most) * tall) : 3
    D.rect(x, base - h, w, h, { fill: d.today ? C.red : C.mustard, fillStyle: d.today ? 'solid' : 'hachure', hachureGap: 4, strokeWidth: 2.2, roughness: 0.8 })
    D.text(x + w / 2, base + 22, d.day, { size: 16, anchor: 'middle', font: 'number', weight: 800 })
  })
  hand(x0 + 4, base + 54, `${total.toFixed(1)} km in 7 days`, { size: 22, fill: C.red })
}

function bigIcon(D, name, x, y, scale) {
  const icon = ICONS[name]
  const g = D.group(() => D.frames(icon.frames, icon.fps, (f, n) => icon.draw(D, f, n), { boil: icon.boil ?? 3 }))
  g.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)
}

// A dial from 0 to 30 km/h: a mustard band for an easy ride, a red band for fast, numbers
// every 5, and a needle that swings up to the average speed (CSS) and then trembles a
// little in frames, like a real needle on a bumpy road. The whole dial shimmers like ink.
function speedometer(D, sx, sy, r, speed, hand) {
  const { C } = D
  const at = (v) => Math.PI + (Math.min(v, 30) / 30) * Math.PI
  const ring = (r1, r2, from, to, fill, style) => {
    const pts = []
    for (let k = 0; k <= 12; k++) { const a = at(from + ((to - from) * k) / 12); pts.push([sx + Math.cos(a) * r1, sy + Math.sin(a) * r1]) }
    for (let k = 12; k >= 0; k--) { const a = at(from + ((to - from) * k) / 12); pts.push([sx + Math.cos(a) * r2, sy + Math.sin(a) * r2]) }
    D.poly(pts, { fill, fillStyle: style, hachureGap: 5, strokeWidth: 2, roughness: 0.6 })
  }
  // the face, with a second rim
  D.arc(sx, sy, r * 2 + 18, r * 2 + 18, Math.PI, Math.PI * 2, true, { fill: C.ink, fillStyle: 'solid', strokeWidth: 3, roughness: 0.6 })
  D.arc(sx, sy, r * 2, r * 2, Math.PI, Math.PI * 2, true, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.5, roughness: 0.6 })
  ring(r - 6, r - 20, 0, 20, C.mustard, 'hachure')
  ring(r - 6, r - 20, 20, 30, C.red, 'solid')
  for (let v = 0; v <= 30; v += 2.5) {
    const a = at(v), big = v % 5 === 0
    D.line(sx + Math.cos(a) * (r - (big ? 34 : 26)), sy + Math.sin(a) * (r - (big ? 34 : 26)), sx + Math.cos(a) * (r - 22), sy + Math.sin(a) * (r - 22), { strokeWidth: big ? 3 : 1.6, roughness: 0.4 })
    // the numbers: 0 and 30 sit up off the base line
    if (v % 10 === 0) D.text(sx + Math.cos(a) * (r - 54), sy + Math.sin(a) * (r - 54) + (v === 0 || v === 30 ? -12 : 8), String(v), { size: 20, anchor: 'middle', font: 'number', weight: 800 })
  }
  D.line(sx - r - 14, sy, sx + r + 14, sy, { strokeWidth: 4, roughness: 0.6 })
  // the needle: swings in once (CSS), then trembles in frames
  const turnTo = (Math.min(speed, 30) / 30) * 180
  const needle = D.group(() => {
    D.frames(6, 12, (f) => {
      const wob = [0, 1.6, -1, 2, -1.6, 0.6][f] * (Math.PI / 180)
      const tip = [sx - Math.cos(wob) * (r - 30), sy - Math.sin(wob) * (r - 30)]
      D.poly([[sx, sy - 5], tip, [sx, sy + 5]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2.2, roughness: 0.4 })
    }, { boil: 0 })
  }, { className: 'trip-sketch__needle', origin: [sx, sy] })
  needle.style.setProperty('--turn', `${turnTo}deg`)
  D.circle(sx, sy, 20, { fill: C.ink, fillStyle: 'solid', strokeWidth: 2, roughness: 0.4 })
  D.circle(sx, sy, 7, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 1.5, roughness: 0.3 })
  hand(sx, sy + 46, `${speed.toFixed(1)} km/h average`, { anchor: 'middle', size: 24, rotate: -4 })
}
