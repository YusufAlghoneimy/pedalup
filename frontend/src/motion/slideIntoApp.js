import { play } from '../sound/sound.js'
import './slide.css'
import { addSlideFx } from './slideFx.js'

// After Login or Register only: the rider's page rises from the bottom and pushes the
// ticket page up, passes the top once and settles, with ink speed lines and a whoosh.
// Uses the browser's View Transitions (Chrome and Edge); other browsers get the
// plain page change. It plays even when the device asks for reduced motion: it is
// one short moment, only after the rider's own Login or Register click (the team's choice).

// Waits until React has drawn the signed-in app (at most one second)
function signedInAppDrawn() {
  return new Promise((resolve) => {
    if (document.querySelector('.app--signed-in')) return resolve()
    const observer = new MutationObserver(() => {
      if (document.querySelector('.app--signed-in')) done()
    })
    const timeout = setTimeout(done, 1000)
    function done() {
      observer.disconnect()
      clearTimeout(timeout)
      resolve()
    }
    observer.observe(document.body, { childList: true, subtree: true, attributes: true })
  })
}

// Keep in step with slide.css (600 ms slide) and the whoosh file
const WHOOSH_DELAY_MS = 118

// go() switches to the app: it sets the user and navigates.
export function slideIntoApp(go) {
  if (!document.startViewTransition) {
    go()
    return
  }

  const root = document.documentElement
  root.classList.add('slide-to-app')

  let fx = null
  const transition = document.startViewTransition(async () => {
    go()
    fx = addSlideFx()
    await signedInAppDrawn()
  })
  // The page barely moves for the first ~130 ms and is fastest at ~190 ms (slide.css).
  // The whoosh is loudest 75 ms into its file, so it starts 118 ms after the slide does.
  transition.ready.then(() => play('whoosh', WHOOSH_DELAY_MS / 1000)).catch(() => {})
  transition.finished.finally(() => {
    root.classList.remove('slide-to-app')
    fx?.remove()
  })
}
