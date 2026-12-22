// Turns an icon's frames (drawings.js) into one long picture, frame beside frame, like a
// strip of film. Icon.jsx slides the strip past a small window with CSS steps, so a moving
// icon costs the page nothing: no timers and no redrawing, only the graphics card.
import { createKit } from '../doodle/kit.js'
import { ICONS } from './drawings.js'

export const CELL = 56 // each frame's square: the 48 x 48 drawing with 4 all round for pen wobble
const NS = 'http://www.w3.org/2000/svg'
const strips = new Map()

export function iconStrip(name, light) {
  const key = `${name}${light ? '-light' : ''}`
  if (strips.has(key)) return strips.get(key)
  const { frames, boil = 3, draw } = ICONS[name]
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('xmlns', NS)
  svg.setAttribute('viewBox', `0 0 ${CELL * frames} ${CELL}`)
  svg.setAttribute('width', CELL * frames * 2)
  svg.setAttribute('height', CELL * 2)
  for (let f = 0; f < frames; f++) {
    // each frame in its own box, so nothing leaks into the next one
    const box = document.createElementNS(NS, 'svg')
    for (const [k, v] of [['x', f * CELL], ['width', CELL], ['height', CELL], ['viewBox', '-4 -4 56 56']]) box.setAttribute(k, v)
    svg.append(box)
    const D = createKit(box, { firstSeed: 1 + (boil ? f % boil : 0) * 997 })
    if (light) Object.assign(D.C, { ink: D.C.paper, red: D.C.mustard, paper: 'transparent' })
    draw(D, f, frames)
  }
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  strips.set(key, url)
  return url
}
