import { useState } from 'react'
import { isSoundOn, play, setSoundOn } from './sound.js'

// Switches the app's sounds on or off. Used in the sidebar and under the login ticket.
export default function SoundToggle({ className = '' }) {
  const [on, setOn] = useState(isSoundOn)

  function handleClick() {
    setSoundOn(!on)
    setOn(!on)
    if (!on) play('click') // the rider hears that sound is back
  }

  return (
    <button
      type="button"
      className={`button button--small button--ghost ${className}`}
      aria-pressed={on}
      data-sound="none"
      onClick={handleClick}
    >
      {on ? 'Sound on' : 'Sound off'}
    </button>
  )
}
