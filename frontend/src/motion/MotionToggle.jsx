import { useState } from 'react'
import { isMotionOn, setMotionOn } from './motionPref.js'

// Switches the moving drawings and icons on or off (motionPref.js). Next to Sound.
export default function MotionToggle({ className = '' }) {
  const [on, setOn] = useState(isMotionOn)
  return (
    <button
      type="button"
      className={`button button--small button--ghost ${className}`}
      aria-pressed={on}
      onClick={() => { setMotionOn(!on); setOn(!on) }}
    >
      {on ? 'Motion on' : 'Motion off'}
    </button>
  )
}
