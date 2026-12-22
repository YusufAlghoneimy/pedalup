import { play } from '../../sound/sound.js'
import { createKit } from '../doodle/kit.js'
import './shutter.css'

// Logging out: the box office's shutter rolls down over the window, its sign swinging in on
// two strings; behind it the page changes; then it rolls up again on the login ticket.
// change() is called while the shutter is all the way down. With Motion off it just changes.
let busy = false
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const LINES = ['closed for now', 'see you soon', 'back in a tick', 'mind the cat']

export async function rollShutter(change) {
  if (busy) return
  const still = document.documentElement.dataset.motion === 'off'
  if (still || !Element.prototype.animate) { change(); return }
  busy = true
  const el = document.createElement('div')
  el.className = 'shutter'
  el.setAttribute('aria-hidden', 'true')
  const sign = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  sign.setAttribute('viewBox', '0 0 420 260')
  sign.setAttribute('class', 'shutter__sign')
  el.append(sign)
  document.body.append(el)
  const D = createKit(sign, { firstSeed: 31 })
  D.line(120, 0, 74, 78, { strokeWidth: 3 }); D.line(300, 0, 346, 78, { strokeWidth: 3 })
  D.rect(24, 78, 372, 150, { fill: D.C.paper, fillStyle: 'solid', strokeWidth: 5 })
  D.rect(38, 92, 344, 122, { stroke: D.C.red, strokeWidth: 3 })
  D.circle(74, 90, 9, { fill: D.C.ink, fillStyle: 'solid' }); D.circle(346, 90, 9, { fill: D.C.ink, fillStyle: 'solid' })
  D.text(210, 158, 'CLOSED', { size: 58, anchor: 'middle', font: 'display', fill: D.C.red, weight: 400 })
  D.text(210, 197, LINES[Math.floor(Math.random() * LINES.length)], { size: 29, anchor: 'middle', font: 'hand', weight: 700 })
  try {
    play('shutter')
    await el.animate([{ transform: 'translateY(-102%)' }, { transform: 'translateY(0)' }], { duration: 620, easing: 'cubic-bezier(0.5, 0, 0.75, 0.6)', fill: 'forwards' }).finished
    sign.animate([{ rotate: '5deg' }, { rotate: '-3.5deg' }, { rotate: '2deg' }, { rotate: '-1deg' }, { rotate: '0deg' }], { duration: 1100, easing: 'ease-in-out' })
    change()
    await wait(820)
    play('shutter')
    await el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-102%)' }], { duration: 760, easing: 'cubic-bezier(0.6, 0, 0.3, 1)', fill: 'forwards' }).finished
  } finally {
    el.remove()
    busy = false
  }
}
