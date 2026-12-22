import { play } from '../../sound/sound.js'
import { createKit } from '../doodle/kit.js'
import './paperPlane.css'

// A sent report folds itself into a paper plane and loops away to the bike team, leaving a
// pen line behind it. from: the element it takes off from.
const NS = 'http://www.w3.org/2000/svg'
export function flyPlane(from) {
  if (!from || document.documentElement.dataset.motion === 'off' || !Element.prototype.animate) return
  const b = from.getBoundingClientRect()
  const W = window.innerWidth, H = window.innerHeight
  const x = b.left + b.width / 2, y = b.top + b.height / 2
  const r = 74, lx = x + (W - x) * 0.42, ly = Math.max(190, y - H * 0.34)
  const d = `M ${x} ${y} C ${x + 90} ${y + 34} ${lx - 60} ${ly + r * 1.2} ${lx} ${ly + r * 0.7} C ${lx + r * 1.5} ${ly - 4} ${lx + r * 0.6} ${ly - r * 1.5} ${lx - r * 0.2} ${ly - r * 0.8} C ${lx - r * 0.9} ${ly} ${lx + r * 0.7} ${ly + r * 0.9} ${W * 0.86} ${H * 0.2} L ${W + 160} ${-40}`
  const layer = document.createElement('div')
  layer.className = 'plane-layer'
  layer.setAttribute('aria-hidden', 'true')
  const trail = document.createElementNS(NS, 'svg')
  trail.setAttribute('class', 'plane-trail')
  trail.innerHTML = `<path d="${d}" pathLength="1"/>`
  const plane = document.createElementNS(NS, 'svg')
  plane.setAttribute('viewBox', '-46 -34 92 68')
  plane.setAttribute('class', 'plane')
  plane.style.offsetPath = `path("${d}")`
  layer.append(trail, plane)
  document.body.append(layer)
  const D = createKit(plane, { firstSeed: 9 })
  const paper = (fill) => ({ fill, fillStyle: 'solid', strokeWidth: 3, roughness: 0.8 })
  D.poly([[42, 0], [-38, -26], [-20, 0]], paper(D.C.paper))
  D.poly([[42, 0], [-20, 0], [-30, 24]], paper(D.C.soft))
  D.poly([[42, 0], [-20, 0], [-22, 10]], paper('#d8c49c'))
  play('whoosh', 0.12)
  const T = 1750, easing = 'cubic-bezier(0.45, 0.05, 0.6, 0.9)'
  plane.animate([{ offsetDistance: '0%', scale: '0.2' }, { offsetDistance: '14%', scale: '1.1', offset: 0.18 }, { offsetDistance: '100%', scale: '0.85' }], { duration: T, easing, fill: 'forwards' })
  trail.firstChild.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0.88, offset: 0.18 }, { strokeDashoffset: 0.02 }], { duration: T, easing, fill: 'forwards' })
  trail.animate([{ opacity: 0.9 }, { opacity: 0.9, offset: 0.7 }, { opacity: 0 }], { duration: T + 500, fill: 'forwards' }).finished.finally(() => layer.remove())
}
