/*
  Moving pictures on or off. On by default, for everyone; the Motion button (sidebar, and
  under the login ticket) turns them off for this browser and remembers it.
  The choice is written on <html data-motion="on|off">: CSS and frames.js read it there.
*/
const KEY = 'pedalup_motion'

function saved() {
  try { return localStorage.getItem(KEY) } catch { return null }
}

export function isMotionOn() {
  const choice = saved()
  return choice !== 'off'
}

export function applyMotion() {
  if (typeof document !== 'undefined') document.documentElement.dataset.motion = isMotionOn() ? 'on' : 'off'
}

export function setMotionOn(on) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode: this visit only */ }
  applyMotion()
  // moving pictures restart from their first frame
  window.dispatchEvent(new Event('pedalup:motion'))
}

applyMotion()
