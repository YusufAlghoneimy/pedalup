import { useMemo } from 'react'
import './Icon.css'
import { ICONS } from './drawings.js'
import { CELL, iconStrip } from './strip.js'

/*
  Small hand-drawn icons that move frame by frame, like little GIFs: the bike's wheels
  turn, the padlock opens, the stopwatch ticks, the bell rings, the flame flickers.
  Each frame is drawn again by hand, so the lines shimmer a little too.
    <Icon name="bike" />   <Icon name="watch" size={28} light />
  light: for a dark or red background (paper lines, mustard where it would be red).
  Names: see ICONS in drawings.js.
*/
export default function Icon({ name, size = 24, light = false, className = '' }) {
  const icon = ICONS[name]
  const url = useMemo(() => (icon && typeof URL.createObjectURL === 'function' ? iconStrip(name, light) : ''), [icon, name, light])
  if (!icon) return null
  const cell = (size * CELL) / 48
  const pad = (cell - size) / 2
  return (
    <span className={`icon icon--${name} ${className}`.trim()} style={{ width: size, height: size }} aria-hidden="true">
      <span className="icon__window" style={{ width: cell, height: cell, margin: -pad }}>
        {url && (
          <img
            src={url} alt="" draggable="false" className="icon__strip"
            style={{ width: cell * icon.frames, height: cell, animationDuration: `${icon.frames / icon.fps}s`, animationTimingFunction: `steps(${icon.frames})` }}
          />
        )}
      </span>
    </span>
  )
}
