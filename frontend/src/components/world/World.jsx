import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import client from '../../api/client.js'
import { play as playSound } from '../../sound/sound.js'
import { createKit } from '../doodle/kit.js'
import { SCENE_NAMES, currentScene, nextScene } from '../sceneTime.js'
import { BEAM, FAR, GROUND, STOP, STOPS, TOP, drawFar, drawGround, stopOf } from './stops.js'
import { CAR, CAR_GAP, CAR_H, drawCar, giu, moon, twinkle, flyer, seeded } from './pieces.js'
import { LEGS, W1, W2, WHEEL, body, frame, head, leg, scarf, tail, wheel } from './rider.js'
import './World.css'

// The street behind the signed-in app: one long hand-drawn campus street with a stop for
// each page (stops.js). Open another page and the view travels along the street to its
// stop, with the campus cat riding there on its bike. The sky follows the time of day, the
// same one as behind Login: press the sun or the moon to change it.
//
// The cat: its eyes follow your pointer, it blinks, naps when nothing happens for a while,
// and rings its bell and tells you something when you press it.
//
// Kept light: every picture is drawn once into a bitmap; after that only whole pictures
// move, by CSS transforms, so the graphics card does the work. With Motion off nothing
// moves and the street just changes places. Only on screens with room for it.
const NS = 'http://www.w3.org/2000/svg'
const WIDE = '(min-width: 901px) and (min-height: 560px)'
const motionOn = () => document.documentElement.dataset.motion !== 'off'

export default function World() {
  const { pathname } = useLocation()
  const box = useRef(null)
  const world = useRef(null)
  const [scene, setScene] = useState(currentScene)
  const [words, setWords] = useState('')

  useEffect(() => {
    const root = document.documentElement
    root.dataset.scene = currentScene()
    const follow = (e) => { root.dataset.scene = e.detail; setScene(e.detail) }
    const everyMinute = setInterval(() => follow({ detail: currentScene() }), 60000)
    window.addEventListener('pedalup:scene', follow)
    const run = runWorld(box.current)
    world.current = run
    return () => {
      window.removeEventListener('pedalup:scene', follow)
      clearInterval(everyMinute)
      run?.stop()
      world.current = null
      delete root.dataset.scene
    }
  }, [])

  useEffect(() => { world.current?.go(stopOf(pathname)) }, [pathname])

  // What the cat says goes away by itself
  useEffect(() => {
    if (!words) return undefined
    const t = setTimeout(() => setWords(''), 5200)
    return () => clearTimeout(t)
  }, [words])

  const turn = useRef(0)
  async function pressCat() {
    playSound(turn.current % 3 === 2 ? 'meow' : 'bell')
    world.current?.hop()
    turn.current += 1
    setWords(await catSays(turn.current))
  }

  return (
    <>
    <div className="world" ref={box}>
      <div className="world__sky world__sky--evening" />
      <div className="world__sky world__sky--night" />
      <div className="world__clouds" aria-hidden="true" />
      <div className="world__land" aria-hidden="true">
        <div className="world__far" />
        <div className="world__train" />
        <div className="world__street" />
      </div>
      <div className="world__tint" />
      <div className="world__heavens" aria-hidden="true" />
      <div className="world__land world__land--lit" aria-hidden="true"><div className="world__street world__street--lit" /></div>
      <button type="button" className="world__sky-press" onClick={() => nextScene()} data-sound="none"
        aria-label={`Time of day: ${SCENE_NAMES[scene]}. Change it`} title={`${SCENE_NAMES[scene]}: press to change the time of day`} />
      <button type="button" className="world-cat" onClick={pressCat} data-sound="none" aria-label="The campus cat. Press for a word">
        <span className="world-cat__rider" aria-hidden="true" />
        <span className="world-cat__zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
      </button>
    </div>
    {/* outside the street, so what the cat says is never hidden behind a card */}
    {words && <p className="world-says" role="status">{words}</p>}
    </>
  )
}

// What the cat has to say: how the bikes are doing right now, then its own thoughts
const THOUGHTS = [
  'ring the bell twice, once for luck',
  'I ride, therefore I nap',
  'press the sun. go on.',
  'helmet hair is worth it',
  'the monorail is just a very long cat',
  'soft tyres? tell the workshop',
  'try Ctrl K, it knows every page',
]
async function catSays(n) {
  if (n % 2 === 1) {
    try {
      const { data } = await client.get('/stations')
      const free = data.reduce((sum, s) => sum + (Number(s.free_bikes) || 0), 0)
      if (!free) return 'every bike is out. I got the last one'
      const best = data.reduce((a, b) => (Number(b.free_bikes) > Number(a.free_bikes) ? b : a))
      return `${free} free ${free === 1 ? 'bike' : 'bikes'} right now. ${best.station_name} has ${best.free_bikes}`
    } catch { /* offline: a thought instead */ }
  }
  return THOUGHTS[Math.floor(n / 2) % THOUGHTS.length]
}

// ---------- drawing ----------

// Draws once with the kit, off screen, and keeps it as a bitmap. view: [x, y, w, h] in
// drawing units; scale: pixels per unit. Resolves to a canvas of that size.
const bitmaps = new Map()
function bitmap(key, view, scale, draw, seed = 1) {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const id = `${key}@${scale.toFixed(3)}x${dpr}`
  if (!bitmaps.has(id)) {
    bitmaps.set(id, (async () => {
      const svg = document.createElementNS(NS, 'svg')
      const w = Math.round(view[2] * scale), h = Math.round(view[3] * scale)
      const D = createKit(svg, { firstSeed: seed })
      let s = seed * 31
      D.seed = () => (s += 13)
      draw(D)
      for (const [k, v] of [['xmlns', NS], ['viewBox', view.join(' ')], ['width', w * dpr], ['height', h * dpr], ['preserveAspectRatio', 'none']]) svg.setAttribute(k, v)
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
      const img = new Image()
      img.src = url
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = w * dpr; canvas.height = h * dpr
      // a pixel over the edge all round, so tiles laid side by side show no seam
      canvas.getContext('2d').drawImage(img, -1, -1, canvas.width + 2, canvas.height + 2)
      URL.revokeObjectURL(url)
      return { canvas, w, h }
    })())
  }
  return bitmaps.get(id)
}
// The same bitmap can stand in more than one place, so each use gets its own copy
function copyOf({ canvas, w, h }) {
  const c = document.createElement('canvas')
  c.width = canvas.width; c.height = canvas.height
  c.style.width = `${w}px`; c.style.height = `${h}px`
  c.getContext('2d').drawImage(canvas, 0, 0)
  return c
}
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200))

// A small drawing that stays an SVG (parts of the cat)
function part(holder, view, k, draw, { cls = '', seed = 1, origin } = {}) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('viewBox', view.join(' '))
  svg.setAttribute('class', `world-cat__part ${cls}`)
  Object.assign(svg.style, { left: `${view[0] * k}px`, bottom: `${-(view[1] + view[3]) * k}px`, width: `${view[2] * k}px`, height: `${view[3] * k}px` })
  if (origin) svg.style.transformOrigin = `${(origin[0] - view[0]) * k}px ${(origin[1] - view[1]) * k}px`
  holder.append(svg)
  const D = createKit(svg, { firstSeed: seed })
  let s = seed * 31
  D.seed = () => (s += 13)
  draw(D)
  return svg
}

// ---------- running it ----------

const ease = 'cubic-bezier(0.45, 0.05, 0.25, 1)'

function runWorld(root) {
  if (!root || typeof ResizeObserver === 'undefined' || !window.matchMedia) return null
  const q = (sel) => root.querySelector(sel)
  const street = q('.world__street'), lit = q('.world__street--lit'), far = q('.world__far'), trainBox = q('.world__train')
  const cat = q('.world-cat'), rider = q('.world-cat__rider'), clouds = q('.world__clouds'), heavens = q('.world__heavens')
  let alive = true
  let at = 1 // the stop we are at
  let s = 1, width = 0, builtFor = ''
  let wheels = [], legs = [], headEl = null, pupils = null, tailEl = null, scarves = []
  let moves = []
  const timers = new Set()
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn() }, ms); timers.add(t); return t }

  // Where the street sits so that stop i stands in the middle of the view
  const streetX = (i) => width / 2 - (i + 0.5) * STOP * s
  const farX = (i) => -((i * STOP * s * 0.22) % (FAR.w * s)) - 40

  async function build() {
    width = root.clientWidth
    const height = root.clientHeight
    if (!width || !height) return
    s = Math.max(0.6, Math.min(1.2, height / 970))
    const key = `${width}x${height}`
    if (key === builtFor) return
    builtFor = key
    root.style.setProperty('--s', s)
    ;[street, lit, far, trainBox, rider, clouds, heavens].forEach((el) => el.replaceChildren())
    buildCat(); buildClouds(); buildHeavens(height)
    street.style.transform = lit.style.transform = `translateX(${streetX(at)}px)`
    far.style.transform = `translateX(${farX(at)}px)`

    const [ground, back] = await Promise.all([
      bitmap('ground', [0, GROUND.top, GROUND.w, GROUND.bottom - GROUND.top], s, drawGround, 3),
      bitmap('far', [0, FAR.top, FAR.w, FAR.bottom - FAR.top], s, drawFar, 5),
    ])
    if (!alive || builtFor !== key) return
    // one tile before the first stop and one after the last, so the ends are never seen
    for (let i = -1; i <= STOPS.length; i++) {
      const c = copyOf(ground)
      c.className = 'world__tile'
      c.style.left = `${Math.round(i * STOP * s)}px`
      street.append(c)
    }
    const copies = Math.ceil(width / (FAR.w * s)) + 2
    for (let i = 0; i < copies; i++) {
      const c = copyOf(back)
      c.className = 'world__tile'
      c.style.left = `${Math.round(i * FAR.w * s)}px`
      far.append(c)
    }
    root.classList.add('is-ready')
    buildTrain()
    // this page's stop first, then its neighbours, then the rest when the page is quiet
    const order = STOPS.map((_, i) => i).sort((a, b) => Math.abs(a - at) - Math.abs(b - at))
    for (const i of order) {
      if (!alive || builtFor !== key) return
      await placeStop(i, key)
      if (Math.abs(i - at) > 0) await new Promise((r) => idle(r))
    }
  }

  async function placeStop(i, key) {
    const stop = STOPS[i]
    const view = [-STOP / 2, -TOP, STOP, TOP + 20]
    // both drawings are made in one go: the second holds what shines at night
    const litSvg = document.createElementNS(NS, 'svg')
    const litKit = createKit(litSvg, { firstSeed: 900 + i })
    let n = (900 + i) * 31
    litKit.seed = () => (n += 13)
    const picture = await bitmap(`stop${i}`, view, s, (D) => stop.draw(D, litKit), 40 + i * 13)
    if (!alive || builtFor !== key) return
    const c = copyOf(picture)
    c.className = 'world__stop'
    const place = (el) => { el.style.left = `${Math.round(i * STOP * s)}px` }
    place(c)
    street.append(c)
    // the signs' words, in the app's own fonts
    const list = stop.words?.() ?? []
    if (list.length || stop.giu) {
      const svg = document.createElementNS(NS, 'svg')
      svg.setAttribute('viewBox', view.join(' '))
      svg.setAttribute('class', 'world__stop')
      Object.assign(svg.style, { width: `${picture.w}px`, height: `${picture.h}px` })
      place(svg)
      const D = createKit(svg)
      if (stop.giu) giu(D, stop.giu.x, stop.giu.y, stop.giu.size)
      for (const w of list) D.text(w.x, w.y, w.t, { size: w.size, anchor: 'middle', font: w.font, weight: w.font === 'hand' ? 700 : 400, ...(w.fill && { fill: w.fill }) })
      street.append(svg)
    }
    if (litSvg.childNodes.length) {
      const shine = await bitmap(`lit${i}`, view, s, (D) => D.svg.append(...litSvg.childNodes), 7)
      if (!alive || builtFor !== key) return
      const l = copyOf(shine)
      l.className = 'world__stop'
      place(l)
      lit.append(l)
    }
  }

  // ---- the cat ----
  function buildCat() {
    const k = s * 0.92
    rider.style.setProperty('--k', k)
    const V = [-80, -160, 170, 164]
    tailEl = part(rider, V, k, tail, { cls: 'world-cat__tail', seed: 4, origin: [-26, -62] })
    legs = []
    const legSvg = part(rider, V, k, (D) => {
      for (let i = 0; i < LEGS; i++) legs.push([D.group(() => leg(D, i / LEGS, true))])
    }, { seed: 6 })
    wheels = [W1, W2].map((x, i) => part(rider, [x - 32, -WHEEL - 32, 64, 64], k, (D) => { D.group(() => wheel(D)).setAttribute('transform', `translate(${x} ${-WHEEL})`) }, { cls: 'world-cat__wheel', seed: 8 + i }))
    part(rider, V, k, frame, { seed: 12 })
    scarves = []
    part(rider, V, k, (D) => {
      for (let f = 0; f < 4; f++) scarves.push(D.group(() => scarf(D, f, 4, false)))
      for (let f = 0; f < 4; f++) scarves.push(D.group(() => scarf(D, f, 4, true)))
    }, { seed: 14 })
    part(rider, V, k, body, { seed: 16 })
    part(rider, V, k, (D) => { for (let i = 0; i < LEGS; i++) legs[i].push(D.group(() => leg(D, i / LEGS, false))) }, { seed: 18 })
    headEl = part(rider, [-40, -160, 88, 84], k, (D) => { D.group(() => head(D)).setAttribute('transform', 'translate(6 -124)') }, { cls: 'world-cat__head', seed: 20, origin: [4, -104] })
    pupils = headEl.querySelector('.world-cat__pupils')
    legSvg.style.zIndex = 0
    showLeg(1); showScarf(0)
    cat.style.setProperty('--w', `${150 * k}px`)
    cat.style.setProperty('--h', `${152 * k}px`)
  }
  const showLeg = (i) => legs.forEach((pair, n) => pair.forEach((g) => { g.style.display = n === i ? '' : 'none' }))
  const showScarf = (i) => scarves.forEach((g, n) => { g.style.display = n === i ? '' : 'none' })

  let riding = 0 // the timer that pedals
  function pedal(speedAt, ms, back) {
    clearInterval(riding)
    const start = performance.now()
    let turned = 1, last = start
    riding = setInterval(() => {
      const now = performance.now(), p = (now - start) / ms
      if (p >= 1 || !alive) { clearInterval(riding); showLeg(1); showScarf(0); return }
      const v = speedAt(p)
      turned += ((now - last) / 1000) * (3 + v * 13)
      last = now
      showLeg(((Math.floor(turned) % LEGS) + LEGS) % LEGS)
      showScarf((v > 0.25 ? 4 : 0) + (Math.floor((now - start) / 90) % 4))
    }, 40)
    rider.classList.toggle('is-back', back)
  }

  const nowX = (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41

  // Travel to stop i
  function go(i) {
    if (i == null) return
    const from = at
    at = i
    if (!builtFor || i === from) return
    wake()
    const to = streetX(i), start = nowX(street), farTo = farX(i), farStart = nowX(far)
    moves.forEach((m) => m.cancel())
    moves = []
    for (const el of [street, lit]) el.style.transform = `translateX(${to}px)`
    far.style.transform = `translateX(${farTo}px)`
    if (!motionOn()) return
    const dist = Math.abs(to - start) / (STOP * s)
    const ms = Math.min(2900, 1150 + dist * 330)
    const opts = { duration: ms, easing: ease }
    const slide = (el, a, b) => moves.push(el.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], opts))
    slide(street, start, to); slide(lit, start, to); slide(far, farStart, farTo)
    const back = to > start
    const turns = ((to - start) * -1) / (Math.PI * 2 * WHEEL * s * 0.92)
    // the bike is mirrored when it goes back, so its wheels turn forward either way
    wheels.forEach((w) => moves.push(w.animate([{ transform: 'rotate(0turn)' }, { transform: `rotate(${Math.abs(turns)}turn)` }], opts)))
    // it pulls ahead a little as it sets off, leans in, and drops back as it brakes
    const dir = back ? -1 : 1
    moves.push(cat.animate([
      { translate: '0 0' }, { translate: `${dir * 70 * s}px 0`, offset: 0.38 }, { translate: `${dir * 26 * s}px 0`, offset: 0.8 }, { translate: '0 0' },
    ], { duration: ms, easing: 'ease-in-out' }))
    moves.push(rider.animate([
      { rotate: '0deg' }, { rotate: `${dir * -5}deg`, offset: 0.1 }, { rotate: `${dir * 2}deg`, offset: 0.4 }, { rotate: `${dir * 3}deg`, offset: 0.86 }, { rotate: '0deg' },
    ], { duration: ms, easing: 'ease-in-out' }))
    pedal((p) => Math.sin(Math.min(1, p * 1.15) * Math.PI), ms, back)
  }

  function hop() {
    wake()
    if (!motionOn()) return
    rider.animate([{ translate: '0 0' }, { translate: '0 -16px', offset: 0.35 }, { translate: '0 0', offset: 0.7 }, { translate: '0 -4px', offset: 0.85 }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' })
  }

  // Eyes on the pointer
  let pointer = null, looking = 0, lastSeen = performance.now()
  const look = () => {
    looking = 0
    if (!pointer || !pupils) return
    const b = headEl.getBoundingClientRect()
    const dx = pointer[0] - (b.left + b.width / 2), dy = pointer[1] - (b.top + b.height / 2)
    const d = Math.hypot(dx, dy) || 1, far2 = Math.min(1, d / 160)
    const flip = rider.classList.contains('is-back') ? -1 : 1
    pupils.style.transform = `translate(${((dx / d) * 3.6 * far2 * flip).toFixed(2)}px, ${((dy / d) * 2.4 * far2).toFixed(2)}px)`
    headEl.style.rotate = `${(Math.max(-1, Math.min(1, dy / 500)) * 7 * (dx * flip > 0 ? 1 : -1)).toFixed(1)}deg`
  }
  const onPoint = (e) => {
    pointer = [e.clientX, e.clientY]
    lastSeen = performance.now()
    if (cat.classList.contains('is-asleep')) wake()
    if (!looking && motionOn()) looking = requestAnimationFrame(look)
  }
  window.addEventListener('pointermove', onPoint, { passive: true })
  window.addEventListener('keydown', wake)

  function wake() {
    lastSeen = performance.now()
    cat.classList.remove('is-asleep')
  }
  // Blinks, flicks of the tail; a nap after 40 quiet seconds
  const live = () => {
    later(live, 2600 + Math.random() * 3600)
    if (!motionOn() || document.hidden || !headEl) return
    if (performance.now() - lastSeen > 40000) { cat.classList.add('is-asleep'); headEl.style.rotate = '9deg'; return }
    headEl.classList.add('is-blinking')
    later(() => headEl?.classList.remove('is-blinking'), 130)
    if (Math.random() < 0.6) tailEl.animate([{ rotate: '0deg' }, { rotate: '-14deg' }, { rotate: '6deg' }, { rotate: '-7deg' }, { rotate: '0deg' }], { duration: 1200, easing: 'ease-in-out' })
  }
  later(live, 2200)

  // ---- the monorail, far away: one crosses now and then ----
  let trainRun = null
  async function buildTrain() {
    const k = s * 0.62
    const cars = await Promise.all(['head', 'mid', 'tail'].map((kind, i) => bitmap(`car-${kind}`, [-CAR / 2 - 24, -CAR_H - 24, CAR + 48, CAR_H + 44], k, (D) => drawCar(D, kind), 500 + i * 41)))
    if (!alive) return
    trainBox.replaceChildren()
    cars.forEach((car, i) => {
      const c = copyOf(car)
      c.style.left = `${i * (CAR + CAR_GAP) * k}px`
      trainBox.append(c)
    })
    trainBox.style.top = `calc(100% - ${(-BEAM + 62) * s + (CAR_H + 20) * k}px)`
    const run = () => {
      if (!motionOn() || document.hidden) { later(run, 4000); return }
      const w = root.clientWidth
      trainRun = trainBox.animate([{ transform: `translateX(${w + 40}px)` }, { transform: `translateX(${-3.6 * CAR * k}px)` }], { duration: 15000, easing: 'linear' })
      trainRun.finished.then(() => later(run, 9000 + Math.random() * 12000)).catch(() => {})
    }
    if (!trainRun) later(run, 2500)
  }

  // ---- the sky ----
  function buildClouds() {
    for (const [x, y, c, ms] of [[0.71, 26, 0.38, 46000], [0.79, 54, 0.3, 61000], [0.86, 24, 0.34, 54000]]) {
      if (width < 1500 && x < 0.85) continue // the title reaches this far on a small screen
      const w = 230 * c * s, h = 130 * c * s
      bitmap(`cloud${c}`, [-115, -80, 230, 130], c * s, (D) => D.cloud(0, 0, 1), 60 + Math.round(c * 100)).then((b) => {
        if (!alive) return
        const el = copyOf(b)
        Object.assign(el.style, { left: `${x * width - w / 2}px`, top: `${y * s - h / 4}px` })
        el.className = 'world__cloud'
        el.style.animationDuration = `${ms}ms`
        clouds.append(el)
      })
    }
    const f = document.createElement('div')
    f.className = 'world__flock'
    clouds.append(f)
    ;[0, 1].forEach((w) => bitmap(`flock${w}`, [-90, -40, 180, 100], 0.8 * s, (D) => { [[0, 0, 0.8], [-34, 16, 0.7], [34, 18, 0.7], [-66, 30, 0.6], [62, 34, 0.55]].forEach(([x, y, z], i) => flyer(D, x, y, z, (w + i) % 2)) }, 70 + w).then((b) => alive && f.append(copyOf(b))))
  }

  function buildHeavens(height) {
    const R = 104
    const add = (key, view, k, draw, seed, cls, style) => bitmap(key, view, k, draw, seed).then((b) => {
      if (!alive) return
      const el = copyOf(b)
      el.className = cls
      Object.assign(el.style, style)
      heavens.append(el)
    })
    // the sun peeks in from the top right corner; the moon hangs there at night
    add('sun', [-190, -190, 380, 380], s, (D) => {
      D.circle(0, 0, R * 2, { fill: D.C.sun, fillStyle: 'hachure', hachureGap: 7, fillWeight: 2, strokeWidth: 3.4 })
      for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + 0.1 + (i / 6) * (Math.PI / 2 - 0.2), r2 = i % 2 ? 30 : 48; D.line(Math.cos(a) * (R + 13), Math.sin(a) * (R + 13), Math.cos(a) * (R + r2), Math.sin(a) * (R + r2), { strokeWidth: 3.2 }) }
    }, 15, 'world__sun', { right: `${-190 * s}px`, top: `${-190 * s}px` })
    add('moon', [-66, -66, 132, 132], s * 0.7, moon, 120, 'world__moon', { right: `${26 * s}px`, top: `${14 * s}px` })
    const rnd = seeded(23)
    for (let n = 0; n < 26; n++) {
      const x = rnd(), y = rnd() * 0.62, z = 0.5 + rnd() * 0.6
      if (y < 0.16 && (x > 0.88 || x < 0.82)) continue // clear of the moon and of the page's title
      add(`star${Math.round(z * 4)}`, [-10, -10, 20, 20], Math.round(z * 4) / 4 * s, twinkle, 130, `world__star${n % 4 === 0 ? ' world__star--twinkle' : ''}`, { left: `${x * 100}%`, top: `${y * height}px`, animationDelay: `${-n * 0.7}s` })
    }
  }

  const wide = window.matchMedia(WIDE)
  const start = () => { if (wide.matches) build() }
  const observer = new ResizeObserver(() => { clearTimeout(resizing); resizing = setTimeout(start, 160) })
  let resizing = 0
  observer.observe(root)
  const ready = document.fonts?.load ? document.fonts.load('400 20px "Bowlby One"').catch(() => null) : Promise.resolve()
  ready.then(() => alive && start())

  return {
    go, hop,
    stop() {
      alive = false
      observer.disconnect()
      clearTimeout(resizing); clearInterval(riding); cancelAnimationFrame(looking)
      timers.forEach(clearTimeout)
      moves.forEach((m) => m.cancel())
      trainRun?.cancel()
      window.removeEventListener('pointermove', onPoint)
      window.removeEventListener('keydown', wake)
    },
  }
}
