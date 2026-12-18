/*
  Frame-by-frame animation for hand-drawn pictures, like a small GIF: a picture is drawn
  several times (one <g> per frame) and one clock shows one frame at a time.
  kit.js `frames()` draws the frames and calls play(); nothing else needs to call it.
  When motion is off (motion/motionPref.js: the computer's setting, or the Motion button),
  the first frame stays.
*/
import { isMotionOn } from '../../motion/motionPref.js'
const playing = new Set()
let timer = 0

const lessMotion = () => (document.documentElement.dataset.motion ? document.documentElement.dataset.motion === 'off' : !isMotionOn())

function show(item, index) {
  if (item.shown === index) return
  item.kids.forEach((kid, k) => { kid.style.display = k === index ? '' : 'none' })
  item.shown = index
}

// Everything registered, playing or held still, so the Motion button can start or stop them
const all = new Set()

function tick() {
  const now = performance.now()
  for (const item of playing) {
    if (!item.el.isConnected) { playing.delete(item); continue }
    if (lessMotion()) { show(item, 0); playing.delete(item); continue }
    show(item, Math.floor(((now - item.start) * item.fps) / 1000) % item.kids.length)
  }
  if (playing.size === 0) { clearInterval(timer); timer = 0 }
}

export function play(el, fps) {
  const item = { el, fps, kids: [...el.children], start: performance.now(), shown: -1 }
  show(item, 0)
  if (item.kids.length < 2) return
  all.add(item)
  start(item)
}

function start(item) {
  if (lessMotion()) return
  playing.add(item)
  if (!timer) timer = setInterval(tick, 1000 / 30)
}

if (typeof window !== 'undefined') {
  window.addEventListener('pedalup:motion', () => {
    for (const item of all) {
      if (!item.el.isConnected) { all.delete(item); continue }
      if (lessMotion()) show(item, 0)
      else start(item)
    }
  })
}
