// Little hand-drawn cars driving the real roads on the campus map. They follow the road
// lines the map already has, stay on the right, fade in and out at the ends of a road, and
// keep their place when you drag, zoom or tilt. Drawn on one small canvas over the map,
// 30 times a second, only while the map is on screen and Motion is on.
const CARS = 16
const MIN_ZOOM = 13.4
const COLOURS = ['#a71d18', '#e9ac1c', '#fffdf6', '#2f6b77', '#d98a5f', '#fffdf6']
const INK = '#1f140c'
const LANE = { motorway: 90, trunk: 75, primary: 60, secondary: 45, tertiary: 36 } // metres a second on the map, brisk
const M = 111320 // metres in a degree of latitude

export function startTraffic(map) {
  const box = map.getCanvasContainer()
  const canvas = document.createElement('canvas')
  canvas.className = 'campus-map__traffic'
  canvas.setAttribute('aria-hidden', 'true')
  box.append(canvas)
  const ctx = canvas.getContext('2d')
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  let roads = [], cars = [], raf = 0, last = 0, clean = true, inView = true
  const kx = () => Math.cos((map.getCenter().lat * Math.PI) / 180)

  const watch = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { inView = e.isIntersecting }) : null
  watch?.observe(canvas)

  // The road lines in view, long enough to drive along
  function readRoads() {
    if (map.getZoom() < MIN_ZOOM || !map.getSource('openmaptiles')) { roads = []; return }
    const c = kx()
    const seen = new Set()
    roads = []
    for (const f of map.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation', filter: ['in', ['get', 'class'], ['literal', Object.keys(LANE)]] })) {
      const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : []
      for (const line of lines) {
        const id = `${line[0]}|${line[line.length - 1]}`
        if (seen.has(id) || line.length < 2) continue
        seen.add(id)
        const pts = [[line[0][0], line[0][1], 0]]
        let len = 0
        for (let i = 1; i < line.length; i++) {
          len += Math.hypot((line[i][0] - line[i - 1][0]) * c, line[i][1] - line[i - 1][1]) * M
          pts.push([line[i][0], line[i][1], len])
        }
        if (len > 160) roads.push({ pts, len, speed: LANE[f.properties.class], oneway: f.properties.oneway === 1 })
      }
    }
  }

  const pick = () => {
    // longer roads get more cars
    const total = roads.reduce((s, r) => s + r.len, 0)
    let at = Math.random() * total
    return roads.find((r) => (at -= r.len) < 0) ?? roads[0]
  }
  function spawn(anywhere) {
    const road = pick()
    if (!road) return null
    return {
      road, s: anywhere ? Math.random() * road.len : 0, back: !road.oneway && Math.random() < 0.5,
      speed: road.speed * (0.75 + Math.random() * 0.4), colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
      bus: Math.random() < 0.14, born: performance.now(),
    }
  }
  const pointAt = (road, s) => {
    const { pts } = road
    let i = 1
    while (i < pts.length - 1 && pts[i][2] < s) i++
    const a = pts[i - 1], b = pts[i], t = (s - a[2]) / (b[2] - a[2] || 1)
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  }

  // One car from above: body, windscreen, two lamps, all with an ink line round them
  function drawCar(x, y, angle, k, car, alpha) {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.translate(0, 1.4 * k) // keep to the right
    ctx.scale(k, k)
    const L = car.bus ? 11 : 7, W = car.bus ? 4 : 3.7
    ctx.lineWidth = 1.7; ctx.strokeStyle = INK; ctx.lineJoin = 'round'
    ctx.fillStyle = car.bus ? '#a71d18' : car.colour
    ctx.beginPath()
    ctx.moveTo(-L, -W + 0.6); ctx.quadraticCurveTo(-L, -W, -L + 1.5, -W); ctx.lineTo(L - 2.4, -W + 0.2)
    ctx.quadraticCurveTo(L + 0.6, -W + 0.8, L, 0.1); ctx.quadraticCurveTo(L + 0.5, W - 0.6, L - 2.2, W)
    ctx.lineTo(-L + 1.2, W - 0.1); ctx.quadraticCurveTo(-L, W, -L, W - 1.4); ctx.closePath()
    ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#a9cdd2'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.rect(L - 5.2, -W + 1.2, 2.2, W * 2 - 2.4); ctx.fill(); ctx.stroke()
    if (car.bus) { ctx.strokeStyle = '#e9ac1c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-L + 2, 0); ctx.lineTo(L - 7, 0); ctx.stroke() }
    ctx.restore()
  }

  function frame(now) {
    raf = requestAnimationFrame(frame)
    if (now - last < 31) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    const stop = document.hidden || !inView || document.documentElement.dataset.motion === 'off' || map.getZoom() < MIN_ZOOM
    if (stop || !roads.length) {
      if (!clean) { ctx.clearRect(0, 0, canvas.width, canvas.height); clean = true }
      return
    }
    const w = map.getContainer().clientWidth, h = map.getContainer().clientHeight
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    clean = false
    while (cars.length < CARS) { const c = spawn(true); if (!c) break; cars.push(c) }
    const k = Math.max(0.95, Math.min(1.9, 1.12 * 2 ** ((map.getZoom() - 15) * 0.5)))
    cars = cars.map((car) => {
      car.s += car.speed * dt * 0.42
      if (car.s >= car.road.len) return spawn(false) ?? car
      const s = car.back ? car.road.len - car.s : car.s
      const ahead = Math.max(0, Math.min(car.road.len, s + (car.back ? -8 : 8)))
      const a = map.project(pointAt(car.road, s)), b = map.project(pointAt(car.road, ahead))
      if (a.x < -30 || a.y < -30 || a.x > w + 30 || a.y > h + 30) {
        // out of sight for good: send it somewhere you can see
        if (now - car.born > 6000) return spawn(true) ?? car
        return car
      }
      const edge = Math.min(1, car.s / 25, (car.road.len - car.s) / 25)
      drawCar(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), k, car, Math.max(0, edge))
      return car
    })
  }
  const refresh = () => { readRoads(); const live = new Set(roads); cars = cars.filter((c) => live.has(c.road) || c.s < c.road.len).slice(0, CARS) }
  map.on('idle', refresh)
  raf = requestAnimationFrame(frame)
  return () => {
    cancelAnimationFrame(raf)
    watch?.disconnect()
    map.off('idle', refresh)
    canvas.remove()
  }
}
