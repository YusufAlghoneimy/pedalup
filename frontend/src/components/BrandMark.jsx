import Doodle from './doodle/Doodle.jsx'
import './BrandMark.css'

/*
  The PedalUp wordmark above Login and Register, drawn like a sticker: PEDAL in red with a
  hard ink shadow, UP on a tilted mustard tag that bobs, a red arrow that swoops up under the
  word, and speed lines streaming past the P (in frames, one smooth loop).
*/
export default function BrandMark() {
  return (
    <p className="brand-mark">
      <span className="visually-hidden">PedalUp</span>
      <Doodle width={800} height={210} gap={60} delay={100} draw={drawMark} />
    </p>
  )
}

function drawMark(D) {
  const { C } = D
  const NS = 'http://www.w3.org/2000/svg'
  const word = (x, y, words, size, fill, extra = {}) => {
    const t = document.createElementNS(NS, 'text')
    Object.entries({ x, y, 'font-size': size, fill, 'font-family': "'Bowlby One', 'Arial Black', sans-serif", ...extra }).forEach(([k, v]) => t.setAttribute(k, v))
    t.textContent = words
    return D.put(t)
  }

  // PEDAL: ink shadow, then the red word with an ink edge
  const tilt = { transform: 'rotate(-3 300 120)' }
  word(84 + 7, 150 + 7, 'PEDAL', 118, C.ink, tilt)
  const pedal = word(84, 150, 'PEDAL', 118, C.red, { ...tilt, stroke: C.ink, 'stroke-width': 3, 'paint-order': 'stroke' })
  const end = pedal.getBBox().x + pedal.getBBox().width

  // speed lines streaming past the P
  D.frames(8, 12, (f, n) => {
    for (const [y, len, off] of [[70, 46, 0], [104, 60, 0.33], [138, 38, 0.66]]) {
      const p = (f / n + off) % 1
      const x2 = 72 - p * 34
      const fade = Math.sin(p * Math.PI)
      D.line(x2 - len * fade, y, x2, y, { strokeWidth: 5, roughness: 0.4, seed: 9 + y })
    }
  }, { boil: 0 })

  // the arrow: swoops under PEDAL and flicks up at the tag
  const tx = end + 34 // where the UP tag starts
  D.arrow([[96, 184], [300, 196], [tx - 70, 184], [tx - 20, 160]], { color: C.red, width: 6, head: 20 })

  // UP on a tilted mustard tag that bobs gently
  D.group(() => {
    D.rect(tx + 6, 46, 176, 120, { fill: C.ink, fillStyle: 'solid', strokeWidth: 3, roughness: 0.7 })
    D.rect(tx, 38, 176, 120, { fill: C.mustard, fillStyle: 'solid', strokeWidth: 4, roughness: 0.9 })
    word(tx + 92, 140, 'UP', 104, C.ink, { 'text-anchor': 'middle' })
  }, { className: 'brand-mark__tag', origin: [tx + 88, 98] })
  // a star that twinkles by the tag
  D.frames(12, 8, (f, n) => {
    const r = 9 + Math.sin((f / n) * Math.PI * 2) * 4
    const [sx, sy] = [tx + 206, 40]
    D.line(sx - r, sy, sx + r, sy, { strokeWidth: 3.5, roughness: 0.3 })
    D.line(sx, sy - r, sx, sy + r, { strokeWidth: 3.5, roughness: 0.3 })
  }, { boil: 0 })
}
