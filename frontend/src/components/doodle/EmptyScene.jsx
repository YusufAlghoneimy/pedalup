import * as rider from '../world/rider.js'
import Doodle from './Doodle.jsx'

/*
  Drawings for pages with nothing to show yet:
    asleep  no rides yet: a bike dozing under a street lamp
    lost    page not found: the campus cat reading a map, question marks
    gone    no bikes match: empty docks with a "gone riding" note
*/
const SCENES = {
  asleep: {
    box: '120 170 420 570',
    label: 'A bike asleep under a street lamp',
    draw(D) {
      const C = D.C
      D.line(140, 720, 520, 716, { strokeWidth: 4 })
      D.line(200, 716, 200, 300, { strokeWidth: 6 })
      D.path([[200, 300], [250, 280], [290, 300]], { strokeWidth: 6 })
      D.poly([[270, 300], [310, 300], [300, 330], [280, 330]], { fill: C.mustard, fillStyle: 'solid', strokeWidth: 3 })
      D.bike(350, 718, 0.75, { frame: C.red, wheel: C.mustard })
      D.group(() => {
        D.text(400, 470, 'z', { size: 40, font: 'display' })
        D.text(435, 425, 'z', { size: 52, font: 'display' })
        D.text(470, 370, 'Z', { size: 66, font: 'display' })
      }, { className: 'doodle__float' })
      D.group(() => D.cloud(190, 210, 0.5), { className: 'doodle__drift doodle__drift--slow' })
    },
  },
  lost: {
    box: '590 270 460 470',
    label: 'The campus cat on its bike, lost, reading a map',
    draw(D) {
      const C = D.C
      D.line(610, 720, 1030, 716, { strokeWidth: 4 })
      let n = 40
      D.seed = () => (n += 7) // the cat's parts ask for this
      const at = (x, y, k, fn, className = '') => {
        const holder = D.group(() => D.group(fn, { className }))
        holder.setAttribute('transform', `translate(${x} ${y}) scale(${k})`)
      }
      at(790, 716, 1.75, () => {
        rider.leg(D, 0.62, true)
        for (const w of [rider.W1, rider.W2]) at(w, -rider.WHEEL, 1, () => rider.wheel(D))
        rider.tail(D); rider.frame(D); rider.leg(D, 0.62, false); rider.body(D)
        at(4, -124, 1, () => rider.head(D))
        // the map, folded open over the handlebar
        D.poly([[20, -106], [38, -100], [56, -106], [74, -100], [92, -106], [92, -66], [74, -60], [56, -66], [38, -60], [20, -66]], { fill: C.soft, fillStyle: 'solid', strokeWidth: 2.6 })
        for (const [x, y] of [[38, -100], [56, -106], [74, -100]]) D.line(x, y, x, y + 40, { strokeWidth: 1.5, roughness: 0.5 })
        D.curve([[27, -76], [42, -90], [58, -76], [72, -86]], { stroke: C.red, strokeWidth: 2.8 })
        D.line(78, -94, 86, -84, { stroke: C.red, strokeWidth: 2.8 }); D.line(86, -94, 78, -84, { stroke: C.red, strokeWidth: 2.8 })
      })
      D.group(() => {
        D.text(690, 400, '?', { size: 90, font: 'display', fill: C.red, rotate: -12 })
        D.text(890, 360, '?', { size: 64, font: 'display', rotate: 14 })
        D.text(985, 440, '?', { size: 48, font: 'display', fill: C.red })
      }, { className: 'doodle__bob' })
    },
  },
  gone: {
    box: '1140 230 400 510',
    label: 'Empty bike docks with a note: gone riding',
    draw(D) {
      const C = D.C
      D.line(1150, 720, 1520, 716, { strokeWidth: 4 })
      for (let i = 0; i < 4; i++) {
        D.rect(1170 + i * 80, 600, 26, 118, { fill: C.ink, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 3 })
        D.arc(1183 + i * 80, 600, 40, 40, Math.PI, Math.PI * 2, false, { strokeWidth: 4 })
      }
      D.rect(1200, 380, 220, 150, { fill: C.paper, fillStyle: 'solid', strokeWidth: 3.5 })
      D.circle(1310, 384, 18, { fill: C.red, fillStyle: 'solid', strokeWidth: 2 })
      D.text(1310, 440, 'GONE', { size: 30, font: 'display', anchor: 'middle', fill: C.red })
      D.text(1310, 480, 'RIDING', { size: 30, font: 'display', anchor: 'middle' })
      D.group(() => {
        D.bike(1460, 320, 0.28, { frame: C.red })
        for (const y of [270, 290, 310]) D.line(1400, y, 1360, y + 2, { strokeWidth: 2.5 })
      }, { className: 'doodle__bob' })
    },
  },
}

export default function EmptyScene({ scene, className = '' }) {
  const s = SCENES[scene]
  return (
    <div className={`empty-scene ${className}`.trim()}>
      <Doodle
        width={1600}
        height={1000}
        gap={40}
        label={s.label}
        deps={[scene]}
        draw={(D) => {
          D.svg.setAttribute('viewBox', s.box)
          s.draw(D)
        }}
      />
    </div>
  )
}
