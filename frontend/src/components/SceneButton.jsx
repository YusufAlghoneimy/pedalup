import { useEffect, useState } from 'react'
import { SCENE_NAMES, currentScene, nextScene } from './sceneTime.js'
import './SceneButton.css'

// The small round button on the Login and Register ticket's stub: it shows the picture's
// time of day (a sun, a setting sun, a moon) and moves it on to the next one. Pressing the
// sun or the moon in the picture does the same. Only where the picture shows.
export default function SceneButton() {
  const [scene, setScene] = useState(currentScene)
  useEffect(() => {
    const follow = (e) => setScene(e.detail)
    window.addEventListener('pedalup:scene', follow)
    return () => window.removeEventListener('pedalup:scene', follow)
  }, [])
  const name = SCENE_NAMES[scene]
  return (
    <button
      type="button"
      className="scene-button"
      onClick={() => nextScene()}
      aria-label={`Time of day in the picture: ${name}. Change it`}
      title={`${name}: press to change the time of day`}
    >
      <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true" focusable="false">
        {scene === 'day' && (
          <g>
            <circle cx="16" cy="16" r="6.5" fill="var(--color-highlight)" stroke="var(--color-ink)" strokeWidth="2.2" />
            <path d="M16 3.5v4M16 24.5v4M3.5 16h4M24.5 16h4M7.2 7.2l2.8 2.8M22 22l2.8 2.8M24.8 7.2L22 10M10 22l-2.8 2.8" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
        {scene === 'evening' && (
          <g>
            <path d="M8 21a8 8 0 0 1 16 0z" fill="#e58a3a" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M4 21.5h24M9 26h14M16 6.5v4M7.5 10.5l2.6 2.6M24.5 10.5l-2.6 2.6" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
        {scene === 'night' && (
          <g>
            <path d="M20.5 5.5a10.5 10.5 0 1 0 6 17.8a9 9 0 0 1 -6 -17.8z" fill="var(--color-surface-2, #fffdf6)" stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M24.5 6.5v3M23 8h3" stroke="var(--color-ink)" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </button>
  )
}
