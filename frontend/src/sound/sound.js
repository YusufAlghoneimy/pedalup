// The app's sounds, all recorded by people (see public/sounds/CREDITS.md):
// click (a soft pop), stamp (rubber stamp), whoosh (slide into the app),
// punch (ticket punch, Unlock), printer + tear (the ride receipt), scan (the QR
// scanner's beep), and train (monorail rails, looped quietly behind Login and Register).
// Behind Login and Register too, softly: birds by day, a breeze in the evening, a low,
// slow hush of night air at night (loops),
// now and then a bike bell at the station and the monorail's horn.
// Inside the app: the cat's meow, the shutter that rolls down when you log out, and a pen
// on paper when you draw.
// Login and Register buttons stay silent: there the stamp is the only sound.
// The rider can switch sound off (SoundToggle). The choice is kept in this browser.
//
// Sounds go through the Web Audio API: the files are decoded once, early, and each
// sound is started on an exact time, so it lands on the frame it belongs to.

const FILES = {
  click: 'click.mp3', stamp: 'stamp.mp3', whoosh: 'whoosh.mp3',
  punch: 'punch.mp3', printer: 'printer.mp3', tear: 'tear.mp3', scan: 'scan.mp3',
  train: 'train.wav', // a WAV, so the loop has no gap where it starts again
  birds: 'birds.wav', wind: 'wind.wav', nightAir: 'night-air.wav', // loops too, so WAVs
  bell: 'bell.mp3', horn: 'horn.mp3',
  meow: 'meow.mp3', shutter: 'shutter.mp3', scribble: 'scribble.mp3',
}
const VOLUME = { click: 0.7, stamp: 0.9, whoosh: 0.85, punch: 0.9, printer: 0.6, tear: 0.7, scan: 0.5, train: 0.45, birds: 0.1, wind: 0.09, nightAir: 0.06, bell: 0.16, horn: 0.14, meow: 0.3, shutter: 0.34, scribble: 0.3 }
const KEY = 'pedalup_sound'

let context = null
const buffers = {}

export function isSoundOn() {
  return localStorage.getItem(KEY) !== 'off'
}

export function setSoundOn(on) {
  localStorage.setItem(KEY, on ? 'on' : 'off')
}

// Plays one sound, delaySeconds from now (0 = right away). Returns a function that cancels it.
// Browsers keep sound blocked until the first click on the page, so a sound before that is skipped.
export function play(name, delaySeconds = 0) {
  if (!isSoundOn() || !context || !buffers[name]) return () => {}
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = buffers[name]
  gain.gain.value = VOLUME[name]
  source.connect(gain).connect(context.destination)
  source.start(context.currentTime + Math.max(0, delaySeconds))
  return () => {
    try { source.stop() } catch { /* already ended */ }
  }
}

// A sound that plays on a loop, for something that keeps going (the monorail's rails).
// set(level 0..1, side -1 left..1 right, speed, glide seconds) is called often; changes
// glide (slowly when glide is long), so nothing clicks. Silent while Sound is off. stop() ends it for good.
export function startLoop(name) {
  let source = null, gain = null, pan = null
  const begin = () => {
    if (source) return true
    if (!context || !buffers[name]) return false
    source = context.createBufferSource()
    source.buffer = buffers[name]
    source.loop = true
    gain = context.createGain()
    gain.gain.value = 0
    pan = context.createStereoPanner ? context.createStereoPanner() : null
    source.connect(gain)
    if (pan) gain.connect(pan).connect(context.destination)
    else gain.connect(context.destination)
    source.start()
    return true
  }
  return {
    set(level, side = 0, speed = 1, glide = 0.12) {
      const want = isSoundOn() ? level * VOLUME[name] : 0
      if (!source && want === 0) return
      if (!begin()) return
      const now = context.currentTime
      gain.gain.setTargetAtTime(want, now, glide)
      pan?.pan.setTargetAtTime(side, now, 0.2)
      source.playbackRate.setTargetAtTime(speed, now, 0.25)
    },
    stop() {
      try { source?.stop() } catch { /* already stopped */ }
      source?.disconnect()
      source = null
    },
  }
}

// Loads and decodes the sounds early, so the first play is on time.
// The audio context is woken up by the rider's first press anywhere on the page.
export function loadSounds() {
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) return
  context = new AudioContext()
  Object.entries(FILES).forEach(async ([name, file]) => {
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'sounds/' + file)
      buffers[name] = await context.decodeAudioData(await response.arrayBuffer())
    } catch {
      // No sound is better than a broken page
    }
  })
  const wake = () => context.resume().catch(() => {})
  document.addEventListener('pointerdown', wake, true)
  document.addEventListener('keydown', wake, true)
  startClickSounds()
}

// One listener for every button and link in the app (sidebar, pages, forms),
// so pages do not add the click one by one.
// Anything with data-sound="none" stays silent (Login, Register, the sound switch).
const CLICK_GAP_MS = 120
let lastClick = -Infinity

function startClickSounds() {
  document.addEventListener(
    'click',
    (event) => {
      const button = event.target.closest?.('button, .button, a[href], [role="button"]')
      if (!button) return
      // Silent when the click does nothing: a disabled or busy button (also inside a
      // disabled fieldset), or the sidebar link of the page you are already on
      if (button.matches(':disabled') || button.getAttribute('aria-disabled') === 'true') return
      if (button.getAttribute('aria-current') === 'page') return
      if (button.dataset.sound === 'none') return
      // Fast repeated clicks give one pop, not a pile of them
      const now = performance.now()
      if (now - lastClick < CLICK_GAP_MS) return
      lastClick = now
      play('click')
    },
    true,
  )
}
