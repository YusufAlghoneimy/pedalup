import Doodle from '../doodle/Doodle.jsx'
import './Icon.css'
import { ICONS } from './drawings.js'

/*
  Small hand-drawn icons that move frame by frame, like little GIFs: the bike's wheels
  turn, the padlock opens, the stopwatch ticks, the bell rings, the flame flickers.
  Each frame is drawn again by hand (kit frames()), so the lines shimmer a little too.
    <Icon name="bike" />   <Icon name="watch" size={28} light />
  light: for a dark or red background (paper lines, mustard where it would be red).
  Names: see ICONS below.
*/
export default function Icon({ name, size = 24, light = false, className = '' }) {
  const icon = ICONS[name]
  if (!icon) return null
  return (
    <span className={`icon icon--${name} ${className}`.trim()} style={{ width: size, height: size }} aria-hidden="true">
      <Doodle
        width={48}
        height={48}
        animate={false}
        deps={[name, light]}
        draw={(D) => {
          if (light) Object.assign(D.C, { ink: D.C.paper, red: D.C.mustard, paper: 'transparent' })
          D.frames(icon.frames, icon.fps, (f, n) => icon.draw(D, f, n), { boil: icon.boil ?? 3 })
        }}
      />
    </span>
  )
}


