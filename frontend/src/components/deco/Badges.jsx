import { play } from '../../sound/sound.js'
import Doodle from '../doodle/Doodle.jsx'
import './deco.css'

/*
  A board of hand-drawn medals the rider earns by riding. Won medals swing gently; the rest
  are faded, with what is left to do written under them.
    <Badges badges={[{ id, name, mark: '10', won: true, how: '3.2 km to go' }]} />
  mark: a short word or number drawn in the middle of the medal.
*/
export default function Badges({ badges }) {
  return (
    <ul className="badges">
      {badges.map((b) => (
        <li key={b.id} className={`badge ${b.won ? 'badge--won' : 'badge--locked'}`}>
          <button type="button" className="badge__medal" tabIndex={-1} aria-hidden="true" data-sound="none" onClick={(e) => spin(e.currentTarget, b.won)}>
            <Doodle width={100} height={100} animate={false} deps={[b.mark, b.won]} draw={(D) => drawMedal(D, b)} />
          </button>
          <span className="badge__name">{b.name}</span>
          <span className="badge__how">{b.won ? b.wonText ?? 'earned!' : b.how}</span>
        </li>
      ))}
    </ul>
  )
}

// Press a medal and it spins on its ribbon; a won one rings
function spin(el, won) {
  play(won ? 'bell' : 'click')
  el.classList.remove('badge__medal--spin')
  void el.offsetWidth
  el.classList.add('badge__medal--spin')
  el.addEventListener('animationend', () => el.classList.remove('badge__medal--spin'), { once: true })
}

function drawMedal(D, { mark, colour = 'mustard' }) {
  const { C } = D
  const fill = colour === 'red' ? C.red : colour === 'green' ? C.green : C.mustard
  // ribbon tails
  D.poly([[36, 58], [26, 96], [38, 88], [46, 98], [50, 62]], { fill: C.red, fillStyle: 'solid', strokeWidth: 2.2, roughness: 0.6 })
  D.poly([[50, 62], [54, 98], [62, 88], [74, 96], [64, 58]], { fill: colour === 'red' ? C.mustard : C.red, fillStyle: 'solid', strokeWidth: 2.2, roughness: 0.6 })
  // the medal: scalloped edge, then the face
  const pts = []
  for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2, r = k % 2 ? 34 : 38; pts.push([50 + Math.cos(a) * r, 42 + Math.sin(a) * r]) }
  D.poly(pts, { fill, fillStyle: 'hachure', hachureGap: 5, strokeWidth: 2.6, roughness: 0.7 })
  D.circle(50, 42, 50, { fill: C.paper, fillStyle: 'solid', strokeWidth: 2.4, roughness: 0.6 })
  D.text(50, 42 + (mark.length > 2 ? 6 : 9), mark, { size: mark.length > 2 ? 15 : mark.length > 1 ? 19 : 24, anchor: 'middle', font: 'display' })
}
