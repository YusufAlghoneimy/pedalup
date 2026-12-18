// Everything the campus map draws by itself: the pins.
// Each one is drawn once on a small canvas, in the app's own fonts and colours, and handed
// to MapLibre as an image. The map then draws them on the graphics card, so they move with
// the map without lag and MapLibre can keep pin names from piling up on each other.

const RATIO = 2 // drawn at twice the size, so they stay sharp on phones

// Reads a colour or font from tokens.css, e.g. token('--color-ink')
export function token(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function colours() {
  return {
    ink: token('--color-ink', '#1f140c'),
    surface: token('--color-surface-2', '#fffdf6'),
    red: token('--color-accent', '#a71d18'),
    redInk: token('--color-accent-ink', '#f6ebd3'),
    mustard: token('--color-highlight', '#e9ac1c'),
    soft: token('--color-danger-soft', '#f2c9c2'),
  }
}

const FONT_NUMBER = '"Anybody Variable", "Arial Narrow", sans-serif'
const FONT_BODY = '"Chivo Variable", Arial, sans-serif'

// The fonts must be loaded before a canvas can draw with them
export function fontsReady() {
  if (!document.fonts?.load) return Promise.resolve()
  return Promise.all([
    document.fonts.load(`800 20px ${FONT_NUMBER}`),
    document.fonts.load(`800 13px ${FONT_BODY}`),
  ]).catch(() => {})
}

function canvas(width, height) {
  const element = document.createElement('canvas')
  element.width = Math.ceil(width * RATIO)
  element.height = Math.ceil(height * RATIO)
  const context = element.getContext('2d', { willReadFrequently: true })
  context.scale(RATIO, RATIO)
  return { element, context }
}

function asImage({ element, context }) {
  return { image: context.getImageData(0, 0, element.width, element.height), pixelRatio: RATIO }
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
}

/* ---------- Pins ---------- */

// Station: a round token with the number of free bikes. Red when low, mustard when it has bikes.
function stationToken(c, level, free, selected) {
  const r = selected ? 19 : 15
  const shadow = 3
  const size = r * 2 + 6 + shadow
  const art = canvas(size, size)
  const { context } = art
  const centre = r + 3
  const fill = level === 'low' ? c.red : level === 'empty' ? c.surface : c.mustard
  const text = level === 'low' ? c.redInk : c.ink
  context.fillStyle = c.ink
  context.beginPath()
  context.arc(centre + shadow, centre + shadow, r, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = fill
  context.strokeStyle = c.ink
  context.lineWidth = 3
  context.beginPath()
  context.arc(centre, centre, r, 0, Math.PI * 2)
  context.fill()
  context.stroke()
  context.fillStyle = text
  context.font = `800 ${selected ? 22 : 18}px ${FONT_NUMBER}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(String(free), centre, centre + 1)
  return asImage(art)
}

// The same token standing on a stem, for the tilted map: it reads as a pin stuck in the
// ground instead of a button lying flat. The image's bottom edge is the station's spot.
export const STEM = 24
function standingToken(c, level, free, selected) {
  const r = selected ? 19 : 15
  const shadow = 3
  const width = r * 2 + 6 + shadow * 2
  const height = r * 2 + 6 + shadow + STEM
  const art = canvas(width, height)
  const { context } = art
  const cx = width / 2
  const cy = r + 3
  context.fillStyle = c.ink
  context.fillRect(cx - 1.5, cy, 3, height - cy - 2)
  context.beginPath()
  context.arc(cx, height - 2.5, 2.5, 0, Math.PI * 2)
  context.fill()
  const fill = level === 'low' ? c.red : level === 'empty' ? c.surface : c.mustard
  context.beginPath()
  context.arc(cx + shadow, cy + shadow, r, 0, Math.PI * 2)
  context.fill()
  context.fillStyle = fill
  context.strokeStyle = c.ink
  context.lineWidth = 3
  context.beginPath()
  context.arc(cx, cy, r, 0, Math.PI * 2)
  context.fill()
  context.stroke()
  context.fillStyle = level === 'low' ? c.redInk : c.ink
  context.font = `800 ${selected ? 22 : 18}px ${FONT_NUMBER}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(String(free), cx, cy + 1)
  return asImage(art)
}

// How far above its spot a standing token's centre is, so the name can sit beside it
export const standLift = (selected) => STEM + (selected ? 19 : 15) + 3

// Station name: a paper label that sits to the right of the token
function nameLabel(c, name, selected) {
  const measure = canvas(1, 1).context
  measure.font = `800 13px ${FONT_BODY}`
  const width = Math.ceil(measure.measureText(name).width) + 20
  const height = 26
  const shadow = 3
  const art = canvas(width + shadow + 2, height + shadow + 2)
  const { context } = art
  context.fillStyle = c.ink
  roundRect(context, 1 + shadow, 1 + shadow, width, height, height / 2)
  context.fill()
  context.fillStyle = selected ? c.mustard : c.surface
  context.strokeStyle = c.ink
  context.lineWidth = 2.5
  roundRect(context, 1, 1, width, height, height / 2)
  context.fill()
  context.stroke()
  context.fillStyle = c.ink
  context.font = `800 13px ${FONT_BODY}`
  context.textBaseline = 'middle'
  context.fillText(name, 11, 1 + height / 2 + 1)
  return asImage(art)
}

const BIKE_COLOURS = (c) => ({
  available: [c.mustard, c.ink],
  in_use: [c.ink, c.mustard],
  maintenance: [c.soft, c.ink],
  out_of_service: [c.red, c.redInk],
})

// Loose bike: a small tag with the bike code and a point at the bottom, where the bike is
function bikeTag(c, status, code, selected) {
  const [fill, text] = BIKE_COLOURS(c)[status] || [c.surface, c.ink]
  const fontSize = selected ? 16 : 13
  const measure = canvas(1, 1).context
  measure.font = `800 ${fontSize}px ${FONT_NUMBER}`
  const width = Math.ceil(measure.measureText(code).width) + 16
  const height = selected ? 28 : 23
  const point = 7
  const shadow = 2.5
  const art = canvas(width + shadow + 3, height + point + shadow + 3)
  const { context } = art
  const draw = (dx, dy) => {
    context.beginPath()
    context.roundRect(1.5 + dx, 1.5 + dy, width, height, 6)
    context.moveTo(1.5 + dx + width / 2 - point, 1.5 + dy + height)
    context.lineTo(1.5 + dx + width / 2, 1.5 + dy + height + point)
    context.lineTo(1.5 + dx + width / 2 + point, 1.5 + dy + height)
  }
  context.fillStyle = c.ink
  draw(shadow, shadow)
  context.fill()
  context.fillStyle = fill
  context.strokeStyle = selected ? c.mustard : c.ink
  context.lineWidth = selected ? 3 : 2.5
  context.lineJoin = 'round'
  draw(0, 0)
  context.fill()
  context.stroke()
  context.fillStyle = text
  context.font = `800 ${fontSize}px ${FONT_NUMBER}`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(code, 1.5 + width / 2, 1.5 + height / 2 + 1)
  return asImage(art)
}

/*
  Image names the map asks for, and how each is drawn:
    tok:<level>:<free>:<0|1>                              station token (1 = selected)
    stand:<level>:<free>:<0|1>                            the same token on a stem (tilted map)
    name:<station id>:<0|1>                               station name label
    bike:<status>:<code>:<0|1>                            loose bike tag
  names = Map of station id -> station name, for the name labels.
*/
export function drawMapImage(id, names) {
  const c = colours()
  const [kind, a, b, d] = id.split(':')
  if (kind === 'tok') return stationToken(c, a, b, d === '1')
  if (kind === 'stand') return standingToken(c, a, b, d === '1')
  if (kind === 'name') return nameLabel(c, names.get(a) || '', b === '1')
  if (kind === 'bike') return bikeTag(c, a, b, d === '1')
  return null
}
