// The time of day the Login and Register picture shows (AuthArt.jsx): day, evening or
// night. It follows the computer's clock until someone picks one, by pressing the sun or
// the moon in the picture or the small button on the ticket (SceneButton.jsx); the pick is
// kept for this visit. ?scene=night (or day, evening) in the address picks one too.
const KEY = 'pedalup_scene'
export const SCENES = ['day', 'evening', 'night']
export const SCENE_NAMES = { day: 'Day', evening: 'Evening', night: 'Night' }

export function clockScene() {
  const h = new Date().getHours()
  if (h >= 5 && h < 16) return 'day'
  if (h >= 16 && h < 19) return 'evening'
  return 'night'
}

function picked() {
  try { return sessionStorage.getItem(KEY) } catch { return null }
}

export function currentScene() {
  const kept = picked()
  if (SCENES.includes(kept)) return kept
  const asked = new URLSearchParams(window.location.search).get('scene')
  if (SCENES.includes(asked)) return asked
  return clockScene()
}

// Moves on to the next time of day and tells the picture (and the button)
export function nextScene() {
  const next = SCENES[(SCENES.indexOf(currentScene()) + 1) % SCENES.length]
  try { sessionStorage.setItem(KEY, next) } catch { /* private mode: just for now */ }
  window.dispatchEvent(new CustomEvent('pedalup:scene', { detail: next }))
  return next
}
