import { useState } from 'react'
import { play } from '../../sound/sound.js'
import Doodle from '../doodle/Doodle.jsx'
import Icon from '../icons/Icon.jsx'
import './deco.css'

// The rider's punch card: ten rides fill it. Each finished ride is a real hole in the card
// (you see the street through it); the next one waits with a bike in it. Press a hole to
// hear how it got there.
export default function PunchCard({ rides }) {
  const [pressed, setPressed] = useState(null)
  const full = Math.floor(rides / 10)
  const on = rides % 10
  const left = 10 - on
  return (
    <section className="punch-card" aria-label={`Punch card: ${on} of 10 rides`}>
      <div className="punch-card__paper" style={{ '--holes': on }}>
        <div className="punch-card__top">
          <h2 className="punch-card__title">Ten-ride card</h2>
          <span className="punch-card__no number">No. {String(full + 1).padStart(2, '0')}</span>
        </div>
        <ol className="punch-card__slots">
          {Array.from({ length: 10 }, (_, i) => {
            const punched = i < on
            return (
              <li key={i} className={`punch-slot${punched ? ' punch-slot--punched' : i === on ? ' punch-slot--next' : ''}${pressed === i ? ' punch-slot--pressed' : ''}`} style={{ '--i': i }}>
                <button type="button" data-sound="none" tabIndex={-1} aria-hidden="true"
                  onClick={() => { play(punched ? 'punch' : 'click'); setPressed(null); requestAnimationFrame(() => setPressed(i)) }}>
                  {!punched && (i === on ? <Icon name="riding" size={34} /> : <span className="number">{i + 1}</span>)}
                </button>
              </li>
            )
          })}
        </ol>
        <p className="punch-card__foot">{on === 0 && full > 0 ? 'a fresh card. off you go' : `${left} more ${left === 1 ? 'ride fills' : 'rides fill'} this card`}</p>
        <span className="punch-card__stamp" aria-hidden="true">
          <Doodle width={90} height={90} animate={false} draw={(D) => {
            D.circle(45, 45, 78, { stroke: D.C.red, strokeWidth: 3.6 }); D.circle(45, 45, 62, { stroke: D.C.red, strokeWidth: 1.8 })
            D.group(() => D.bike(45, 62, 0.19, { frame: D.C.red, wheel: 'transparent' }))
          }} />
        </span>
      </div>
    </section>
  )
}
