// Task 8 (PWA): Chrome and Edge send "beforeinstallprompt" once, as soon as the app can be
// installed, often before React has drawn anything. This file is imported first in main.jsx,
// so the event is caught at once and kept here. The Install app buttons read it from here.
// iPhones never send it: there riders use Share, then Add to Home Screen.

let savedPrompt = null
let installed =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)
const listeners = new Set()

function changed() {
  listeners.forEach((listener) => listener())
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault() // no browser mini bar: our own button opens the install window
    savedPrompt = event
    changed()
  })
  window.addEventListener('appinstalled', () => {
    savedPrompt = null
    installed = true
    changed()
  })
}

// True when the browser said the app can be installed and it is not installed yet
export function canInstall() {
  return Boolean(savedPrompt) && !installed
}

// Opens the browser's install window. The event works only once, so it is dropped after.
export async function install() {
  if (!savedPrompt) return
  const prompt = savedPrompt
  savedPrompt = null
  prompt.prompt()
  await prompt.userChoice // "accepted" or "dismissed"
  changed()
}

// For useSyncExternalStore: tell React when canInstall() may have changed
export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
