import rough from 'roughjs'
import '@fontsource/kalam/700.css'
import { token } from './mapArt.js'

/*
  The hand-drawn notes on the My ride map: a circle round the station you started from,
  the way you came (from your bike's real GPS points), and a red pen line from your bike to
  the station you chose to return it to, with notes in handwriting. They are drawn into the map itself, under the pins, so they move, zoom and
  tilt with it.

  The shapes are made with Rough.js (MIT) in screen pixels, then turned into map
  coordinates, so a pen line stays where it was drawn on the ground.

    const sketch = createRideSketch(map)
    sketch.update({ start, startTime, here, points, km, dest: { at, name } })   // [lng, lat] points
    sketch.remove()

  Load the handwriting font before the first update (kalamReady below), or the notes are
  drawn in a stand-in font.
*/
export const kalamReady = () => (document.fonts?.load ? document.fonts.load('700 22px Kalam').catch(() => null) : Promise.resolve())

const SOURCE = 'ride-sketch'
const LINES = 'ride-sketch-lines'
const NOTES = 'ride-sketch-notes'
const BELOW = 'pin-names' // drawn under the pins

export function createRideSketch(map) {
  const gen = rough.generator()
  const sampler = makeSampler()
  const ink = token('--color-ink', '#1f140c')
  const red = token('--color-accent', '#a71d18')
  const images = new Set()

  map.addSource(SOURCE, { type: 'geojson', data: empty() })
  map.addLayer({
    id: LINES,
    type: 'line',
    source: SOURCE,
    filter: ['==', ['geometry-type'], 'LineString'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'] },
  }, map.getLayer(BELOW) ? BELOW : undefined)
  map.addLayer({
    id: NOTES,
    type: 'symbol',
    source: SOURCE,
    filter: ['==', ['geometry-type'], 'Point'],
    layout: {
      'icon-image': ['get', 'image'],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-pitch-alignment': 'viewport',
    },
  }, map.getLayer(BELOW) ? BELOW : undefined)

  // A note in handwriting, as a map image; returns its size on screen
  function note(text, { size = 22, colour = ink, turn = -7 } = {}) {
    const id = `sketch-note:${text}:${size}:${colour}`
    const ratio = 2
    const probe = document.createElement('canvas').getContext('2d')
    probe.font = `700 ${size}px Kalam, cursive`
    const w = Math.ceil(probe.measureText(text).width)
    const h = Math.ceil(size * 1.3)
    // room for the turn
    const a = (turn * Math.PI) / 180
    const boxW = Math.ceil(Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) + 8
    const boxH = Math.ceil(Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) + 8
    if (!map.hasImage(id)) {
      const canvas = document.createElement('canvas')
      canvas.width = boxW * ratio
      canvas.height = boxH * ratio
      const c = canvas.getContext('2d')
      c.scale(ratio, ratio)
      c.translate(boxW / 2, boxH / 2)
      c.rotate(a)
      c.font = `700 ${size}px Kalam, cursive`
      c.fillStyle = colour
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 0, 2)
      map.addImage(id, c.getImageData(0, 0, canvas.width, canvas.height), { pixelRatio: ratio })
      images.add(id)
    }
    return { id, w: boxW, h: boxH }
  }

  function update({ start, startTime, here, points = [], km, dest }) {
    if (!map.getSource(SOURCE)) return
    if (!start || !here) {
      map.getSource(SOURCE).setData(empty())
      return
    }
    const P = (lngLat) => { const p = map.project(lngLat); return [p.x, p.y] }
    const back = ([x, y]) => { const q = map.unproject([x, y]); return [q.lng, q.lat] }
    const features = []
    const stroke = (drawable, color, width) => {
      for (const d of gen.toPaths(drawable)) {
        if (d.stroke === 'none' || !d.d) continue
        for (const line of sampler(d.d)) features.push({ type: 'Feature', properties: { color, width }, geometry: { type: 'LineString', coordinates: line.map(back) } })
      }
    }
    const put = (lngLat, image) => features.push({ type: 'Feature', properties: { image }, geometry: { type: 'Point', coordinates: lngLat } })
    const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d
    const shorten = (from, to, by) => { const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy) || 1; return [from[0] + (dx / l) * by, from[1] + (dy / l) * by] }
    const arrowHead = (from, to, colour, size, width, seed) => {
      const ang = Math.atan2(to[1] - from[1], to[0] - from[0])
      for (const s of [-1, 1]) stroke(gen.line(to[0], to[1], to[0] - Math.cos(ang + s * 0.5) * size, to[1] - Math.sin(ang + s * 0.5) * size, { seed: seed + s }), colour, width)
    }
    // a note with an arrow that starts just outside its own box
    const noteWithArrow = (text, centre, target, options = {}) => {
      const n = note(text, options)
      put(back(centre), n.id)
      const edge = boxEdge(centre, n, target, 8)
      const to = shorten(target, edge, options.short ?? 40)
      const mid = [(edge[0] + to[0]) / 2 + (to[1] - edge[1]) * 0.25, (edge[1] + to[1]) / 2 - (to[0] - edge[0]) * 0.25]
      stroke(gen.curve([edge, mid, to], { seed: 40 + text.length, roughness: 1 }), options.colour ?? ink, 2.5)
      arrowHead(mid, to, options.colour ?? ink, 11, 2.5, 50)
    }

    const a = P(start)
    const b = P(here)
    const bike = [b[0], b[1] - 24] // the bike tag sits above its spot
    const width = map.getContainer().clientWidth
    const awayFromMiddle = (p) => (p[0] > width / 2 ? -1 : 1)

    // Where you started: one circle and one note
    stroke(gen.circle(a[0], a[1], 70, { seed: 21, roughness: 1.4 }), red, 3)
    noteWithArrow(`started here, ${clock(startTime)}`, [a[0] + awayFromMiddle(a) * 170, a[1] - 92], a, { short: 42 })

    // The way you came, if you have moved off: through your bike's GPS points
    if (!near(a, bike, 90)) {
      const middle = points.map((p) => P(p.at)).filter((p) => !near(p, bike, 30) && !near(p, a, 40))
      const track = [a, ...middle, bike].filter((p, i, all) => i === 0 || !near(p, all[i - 1], 14))
      if (track.length === 2) {
        const [p, q] = track
        track.splice(1, 0, [(p[0] + q[0]) / 2 + (q[1] - p[1]) * 0.18, (p[1] + q[1]) / 2 - (q[0] - p[0]) * 0.18])
      }
      track[0] = shorten(track[0], track[1], 38)
      track[track.length - 1] = shorten(track[track.length - 1], track[track.length - 2], 26)
      stroke(gen.curve(track, { seed: 11, roughness: 1.1, bowing: 1.2 }), ink, 4)
      if (km > 0) {
        const mid = track[Math.floor(track.length / 2)]
        const t = note(`${km.toFixed(km < 10 ? 1 : 0)} km so far`, { size: 22, turn: -8 })
        put(back([mid[0] - awayFromMiddle(mid) * (t.w / 2 + 24), mid[1]]), t.id)
      }
    }

    // Where you are taking it: a red pen line from your bike to the station you picked
    if (dest?.at) {
      const d = P(dest.at)
      if (!near(d, b, 50)) {
        const from = shorten(bike, d, 30)
        const to = shorten(d, bike, 42)
        const bend = [(from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.2, (from[1] + to[1]) / 2 - (to[0] - from[0]) * 0.2]
        stroke(gen.curve([from, bend, to], { seed: 61, roughness: 1.2, bowing: 1.4 }), red, 5)
        arrowHead(bend, to, red, 18, 5, 62)
        stroke(gen.circle(d[0], d[1], 74, { seed: 63, roughness: 1.5 }), red, 3)
        const label = note(`drop it at ${dest.name}`, { size: 24, colour: red, turn: -6 })
        put(back([d[0] + awayFromMiddle(d) * (label.w / 2 + 50), d[1] + 62]), label.id)
      }
    }

    map.getSource(SOURCE).setData({ type: 'FeatureCollection', features })
  }

  function remove() {
    if (!map.style) return
    for (const id of [NOTES, LINES]) if (map.getLayer(id)) map.removeLayer(id)
    if (map.getSource(SOURCE)) map.removeSource(SOURCE)
    for (const id of images) if (map.hasImage(id)) map.removeImage(id)
    sampler.done()
  }

  return { update, remove }
}

const empty = () => ({ type: 'FeatureCollection', features: [] })
const clock = (time) => new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

// Where a line from a note's box (centre, size) to the target leaves the box, plus a gap
function boxEdge(centre, { w, h }, target, gap) {
  const dx = target[0] - centre[0], dy = target[1] - centre[1]
  const sx = Math.abs(dx) / (w / 2), sy = Math.abs(dy) / (h / 2)
  const k = 1 / Math.max(sx, sy, 1e-6)
  const len = Math.hypot(dx, dy) || 1
  return [centre[0] + dx * k + (dx / len) * gap, centre[1] + dy * k + (dy / len) * gap]
}

// Turns an SVG path into lists of points along it (one list per piece of the path)
function makeSampler() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', '0')
  svg.setAttribute('height', '0')
  svg.style.position = 'absolute'
  svg.style.visibility = 'hidden'
  document.body.append(svg)
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  svg.append(path)
  const sample = (d) => d.split(/(?=M)/).map((piece) => {
    path.setAttribute('d', piece)
    const length = path.getTotalLength()
    const steps = Math.max(2, Math.ceil(length / 4))
    const out = []
    for (let i = 0; i <= steps; i++) { const p = path.getPointAtLength((length * i) / steps); out.push([p.x, p.y]) }
    return out
  }).filter((line) => line.length > 1)
  sample.done = () => svg.remove()
  return sample
}
