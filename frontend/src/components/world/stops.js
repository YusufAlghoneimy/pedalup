// The stops along the street behind the app (World.jsx), one for each page: GIU's building,
// the bike station, the bike shop, the padlock kiosk, the open park, the box office, the
// workshop and the dorms. Each is drawn round x = 0 with its feet on y = 0 (up is minus),
// STOP units wide. `lit` is a second drawing that shows only at night: lamps and windows
// that are on. words() returns the signs' words: they are set as text over the picture.
import {
  rp, smooth, seeded, bushPlant, fern, tulips, grassClump, wildflowers, leafyTree, acacia, PETALS,
} from './pieces.js'

export const STOP = 1200
export const TOP = 330 // how far a stop reaches up
const WALL = '#fff8e8', WALL2 = '#efe0bf', PINK = '#f2c9c2', GLASS = '#a9cdd2', DARK = '#3a2a1e', WOOD = '#c08a55'
const solid = (fill, e = {}) => ({ fill, fillStyle: 'solid', ...e })
const hatch = (fill, gap = 5, e = {}) => ({ fill, fillStyle: 'hachure', hachureGap: gap, fillWeight: 1.5, ...e })

function lampPost(D, lit, x, h = 150) {
  const { C } = D
  D.line(x, 0, x, -h, { strokeWidth: 5 })
  D.rect(x - 8, -10, 16, 10, solid(C.ink, { strokeWidth: 1.5 }))
  D.curve([[x, -h], [x + 4, -h - 18], [x + 26, -h - 18]], { strokeWidth: 4 })
  rp(D, `M ${x + 14} ${-h - 14} L ${x + 38} ${-h - 14} L ${x + 34} ${-h + 4} L ${x + 18} ${-h + 4} Z`, solid(WALL, { strokeWidth: 2.4 }))
  rp(lit, `M ${x + 14} ${-h - 14} L ${x + 38} ${-h - 14} L ${x + 34} ${-h + 4} L ${x + 18} ${-h + 4} Z`, solid(C.mustard, { strokeWidth: 2.4 }))
  for (const [dx, l] of [[-8, 20], [8, 26], [24, 20]]) lit.line(x + 18 + dx, -h + 12, x + 18 + dx * 1.7, -h + 12 + l, { stroke: C.mustard, strokeWidth: 2.6 })
}

// Windows in rows; some are on at night
function windows(D, lit, x, y, cols, rows, w, h, gx, gy, rnd, share = 0.45) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + c * (w + gx), wy = y + r * (h + gy)
    D.rect(wx, wy, w, h, solid(GLASS, { strokeWidth: 2.2 }))
    D.line(wx + w * 0.25, wy + h * 0.75, wx + w * 0.7, wy + h * 0.2, { stroke: '#e8f3f2', strokeWidth: 2.2 })
    if (rnd() < share) lit.rect(wx, wy, w, h, solid(D.C.mustard, { strokeWidth: 2.2 }))
  }
}

// A striped awning with a scalloped edge
function awning(D, x, y, w, h, stripe) {
  const n = Math.round(w / 30), sw = w / n
  for (let i = 0; i < n; i++) {
    const a = x + i * sw, inset = 14
    const t = (v) => x + inset + ((v - x) / w) * (w - inset * 2)
    rp(D, `M ${t(a)} ${y} L ${t(a + sw)} ${y} L ${a + sw} ${y + h} Q ${a + sw / 2} ${y + h + 16} ${a} ${y + h} Z`, solid(i % 2 ? WALL : stripe, { strokeWidth: 2.2 }))
  }
  D.line(x + 14, y, x + w - 14, y, { strokeWidth: 4 })
}

// Green along the verge, kept clear of `busy` stretches: [from, to]
function verge(D, seed, busy) {
  const rnd = seeded(seed)
  const free = (x, w) => busy.every(([a, b]) => x + w / 2 < a || x - w / 2 > b)
  const petals = ['pink', 'yellow', 'red', 'white', 'orange', 'blue']
  let last = ''
  for (let x = -STOP / 2 + 34; x < STOP / 2 - 30; x += 58 + rnd() * 34) {
    if (!free(x, 60)) continue
    let kind = ['bush', 'fern', 'flowers', 'tulips', 'grass', 'wild'][Math.floor(rnd() * 6)]
    if (kind === last) kind = kind === 'bush' ? 'tulips' : 'bush'
    last = kind
    const s = 0.72 + rnd() * 0.3, p = PETALS[petals[Math.floor(rnd() * 6)]], y = 4 + rnd() * 8
    if (kind === 'bush') bushPlant(D, x, y, s, rnd)
    else if (kind === 'flowers') bushPlant(D, x, y, s, rnd, p)
    else if (kind === 'fern') fern(D, x, y, s, rnd)
    else if (kind === 'tulips') tulips(D, x, y, s, rnd, p === PETALS.white ? PETALS.red : p)
    else if (kind === 'grass') grassClump(D, x, y, s, rnd)
    else wildflowers(D, x, y, s, rnd, p)
  }
}

// A tree with its foot at (x, 2)
function tree(D, x, s, seed) {
  D.group(() => leafyTree(D, s, seeded(seed))).setAttribute('transform', `translate(${x} 2)`)
}

// ---------- the stops ----------

function giuStop(D, lit) {
  const { C } = D, rnd = seeded(5)
  tree(D, -390, 0.95, 21); tree(D, 392, 0.88, 22); tree(D, -510, 0.7, 23)
  // the middle, set back, then the two wings
  D.rect(-96, -218, 192, 200, solid(WALL2, { strokeWidth: 3 }))
  windows(D, lit, -80, -152, 5, 3, 24, 22, 10, 16, rnd)
  for (const x of [-272, 96]) {
    D.rect(x, -236, 176, 218, solid(WALL, { strokeWidth: 3.2 }))
    D.rect(x - 6, -246, 188, 12, solid(C.ink, { strokeWidth: 2 }))
    windows(D, lit, x + 14, -220, 5, 4, 22, 26, 10, 20, rnd)
  }
  // the shade the wings throw on the middle
  D.rect(-96, -218, 20, 196, hatch(C.muted, 6, { stroke: 'none' }))
  D.rect(-62, -206, 124, 40, solid(C.paper, { strokeWidth: 3 }))
  // plinth, steps, door
  D.rect(-300, -18, 600, 18, solid(WALL, { strokeWidth: 3 }))
  D.rect(-26, -58, 52, 42, solid(DARK, { strokeWidth: 2.6 }))
  D.line(0, -56, 0, -18, { stroke: C.mustard, strokeWidth: 2 })
  for (let k = 0; k < 3; k++) D.rect(-44 - k * 8, -18 + k * 6, 88 + k * 16, 6, solid(C.paper, { strokeWidth: 2 }))
  lampPost(D, lit, -330); lampPost(D, lit, 470)
  verge(D, 11, [[-70, 70], [-340, -310], [460, 500]])
}

function stationStop(D, lit) {
  const { C } = D
  tree(D, 470, 0.85, 31)
  acacia(D, -500, 2, 1, seeded(32))
  // the canopy on its posts
  for (const x of [-300, -100, 100, 300]) D.line(x, 0, x, -176, { strokeWidth: 6 })
  rp(D, 'M -352 -176 L 352 -200 L 330 -226 L -318 -204 Z', solid(C.paper, { strokeWidth: 3.2 }))
  rp(D, 'M -352 -176 L 352 -200 L 352 -182 L -352 -158 Z', hatch(C.red, 4.5, { strokeWidth: 3 }))
  for (let x = -260; x < 330; x += 74) D.line(x, -206 - (x + 318) * 0.034, x - 16, -176 - (x + 352) * 0.034, { strokeWidth: 1.4, stroke: C.muted })
  // platform, docks and bikes
  D.rect(-340, -14, 680, 14, solid(WALL2, { strokeWidth: 3 }))
  D.line(-336, -5, 336, -5, { stroke: C.mustard, strokeWidth: 3 })
  const frames = [C.red, '#2f6b77', C.red, C.mustard]
  ;[-222, -66, 90, 246].forEach((x, i) => {
    D.rect(x - 62, -62, 14, 48, solid(C.paper, { strokeWidth: 2.4 }))
    D.rect(x - 59, -57, 8, 8, solid(C.red, { strokeWidth: 1.2 }))
    D.bike(x, -14, 0.42, { frame: frames[i], wheel: C.soft })
    D.line(x, -196 - x * 0.034 + 24, x, -150, { strokeWidth: 1.8 })
    D.rect(x - 15, -150, 30, 28, solid(C.sky, { strokeWidth: 2.2 }))
    lit.rect(x - 15, -150, 30, 28, solid(C.mustard, { strokeWidth: 2.2 }))
  })
  // the round blue sign
  D.line(-420, 0, -420, -118, { strokeWidth: 5 })
  D.circle(-420, -134, 46, solid('#2f5f9e', { strokeWidth: 3 }))
  D.group(() => {
    const w = { stroke: '#fffdf6', strokeWidth: 2.4, roughness: 0.5 }
    D.circle(-430, -128, 13, w); D.circle(-410, -128, 13, w)
    D.path([[-430, -128], [-421, -128], [-425, -139], [-430, -128]], w); D.path([[-421, -128], [-413, -139], [-425, -139]], w)
    D.path([[-410, -128], [-414, -143], [-409, -144]], w)
  })
  lampPost(D, lit, 392)
  verge(D, 12, [[-352, 352], [-440, -400], [384, 424]])
}
const stationWords = () => [-222, -66, 90, 246].map((x) => ({ t: 'P', x, y: -128, size: 22, font: 'display' }))

function shopStop(D, lit) {
  const { C } = D
  tree(D, -440, 0.9, 41); tree(D, 500, 0.78, 42)
  D.rect(-300, -226, 380, 226, solid(PINK, { strokeWidth: 3.2 }))
  D.rect(-312, -240, 404, 16, solid(C.red, { strokeWidth: 3 }))
  D.rect(-250, -222, 280, 44, solid(C.mustard, { strokeWidth: 3 }))
  awning(D, -304, -168, 388, 34, C.red)
  // the shop window: wheels on hooks, a frame on the shelf
  D.rect(-284, -122, 220, 92, solid(GLASS, { strokeWidth: 3 }))
  lit.rect(-284, -122, 220, 92, solid('#f5d98b', { strokeWidth: 3 }))
  for (const K of [D, lit]) {
    for (const x of [-252, -196]) {
      K.line(x, -122, x, -102, { strokeWidth: 1.6 })
      K.circle(x, -80, 44, { strokeWidth: 3.4, roughness: 0.7 })
      for (let a = 0; a < 4; a++) K.line(x - Math.cos(a * 0.785) * 20, -80 - Math.sin(a * 0.785) * 20, x + Math.cos(a * 0.785) * 20, -80 + Math.sin(a * 0.785) * 20, { strokeWidth: 1.2, roughness: 0.4 })
    }
    K.bike(-114, -34, 0.3, { frame: '#2f6b77', wheel: C.soft })
  }
  // the door
  D.rect(-40, -124, 76, 124, solid(C.red, { strokeWidth: 3 }))
  D.rect(-28, -112, 52, 58, solid(GLASS, { strokeWidth: 2.4 })); lit.rect(-28, -112, 52, 58, solid('#f5d98b', { strokeWidth: 2.4 }))
  D.circle(24, -44, 7, solid(C.mustard, { strokeWidth: 1.6 }))
  // the rack outside
  D.line(130, -30, 420, -30, { strokeWidth: 4 }); for (const x of [130, 275, 420]) D.line(x, 0, x, -32, { strokeWidth: 5 })
  D.bike(186, 0, 0.5, { frame: C.mustard, wheel: C.paper }); D.bike(276, 3, 0.5, { frame: C.red, wheel: C.soft }); D.bike(366, 0, 0.5, { frame: '#2f6b77', wheel: C.paper })
  // the board on the pavement
  rp(D, 'M -372 0 L -364 -74 L -320 -74 L -312 0 Z', solid(DARK, { strokeWidth: 3 }))
  lampPost(D, lit, 450)
  verge(D, 13, [[-376, 92], [110, 440], [440, 480]])
}
const shopWords = () => [
  { t: 'BIKES', x: -110, y: -188, size: 34, font: 'display' },
  { t: 'fresh', x: -342, y: -46, size: 17, font: 'hand', fill: '#f5d98b' }, { t: 'tyres!', x: -342, y: -26, size: 17, font: 'hand', fill: '#f5d98b' },
]

// A kiosk shaped like a padlock, its door the keyhole
function lockStop(D, lit) {
  const { C } = D
  tree(D, 420, 0.95, 51); acacia(D, -450, 2, 0.95, seeded(52))
  const arch = []
  for (let k = 0; k <= 16; k++) { const a = Math.PI + (k / 16) * Math.PI; arch.push([Math.cos(a) * 74, -196 + Math.sin(a) * 92]) }
  D.curve([[-74, -160], ...arch, [74, -160]], { strokeWidth: 26 })
  D.curve([[-74, -160], ...arch, [74, -160]], { strokeWidth: 17, stroke: '#cfd3cc', roughness: 0.6 })
  D.curve([[-80, -168], ...arch.slice(1, 9).map(([x, y]) => [x - 3, y - 2])], { strokeWidth: 3, stroke: C.paper, roughness: 0.4 })
  D.rect(-128, -172, 256, 172, solid(C.mustard, { strokeWidth: 3.6 }))
  D.rect(92, -168, 34, 164, hatch('#a8720c', 6, { stroke: 'none' }))
  D.rect(-128, -172, 256, 16, solid('#f5d98b', { strokeWidth: 3 }))
  for (const [x, y] of [[-112, -140], [112, -140], [-112, -16], [112, -16]]) D.circle(x, y, 9, solid(C.ink, { strokeWidth: 1 }))
  D.circle(0, -92, 62, solid(DARK, { strokeWidth: 3 }))
  rp(D, 'M -15 -78 L -30 0 L 30 0 L 15 -78 Z', solid(DARK, { strokeWidth: 3 }))
  lit.circle(0, -92, 62, solid('#f5d98b', { strokeWidth: 3 })); rp(lit, 'M -15 -78 L -30 0 L 30 0 L 15 -78 Z', solid('#f5d98b', { strokeWidth: 3 }))
  // bollards with a chain between them
  const posts = [-330, -250, -170, 170, 250, 330]
  posts.forEach((x) => { D.rect(x - 8, -44, 16, 44, solid(C.red, { strokeWidth: 2.6 })); D.circle(x, -48, 17, solid(C.red, { strokeWidth: 2.6 })) })
  for (const [a, b] of [[-330, -250], [-250, -170], [170, 250], [250, 330]]) {
    for (let k = 1; k < 7; k++) { const t = k / 7, x = a + 8 + (b - a - 16) * t; D.ellipse(x, -34 + Math.sin(t * Math.PI) * 20, 11, 7, { strokeWidth: 2.2, roughness: 0.5 }) }
  }
  lampPost(D, lit, -540); lampPost(D, lit, 520)
  verge(D, 14, [[-350, 350], [-550, -530], [510, 550]])
}

function parkStop(D) {
  const { C } = D
  acacia(D, -430, 2, 1.35, seeded(61)); tree(D, 330, 1.05, 62); tree(D, 470, 0.7, 63); acacia(D, 90, 2, 0.8, seeded(64))
  // a wooden signpost with three arms
  D.rect(-196, -190, 13, 190, solid(WOOD, { strokeWidth: 2.8 }))
  rp(D, 'M -262 -184 L -140 -188 L -122 -172 L -140 -156 L -262 -154 Z', solid(C.paper, { strokeWidth: 2.8 }))
  rp(D, 'M -120 -146 L -240 -142 L -258 -127 L -240 -112 L -120 -114 Z', solid(C.mustard, { strokeWidth: 2.8 }))
  rp(D, 'M -262 -104 L -150 -106 L -132 -91 L -150 -76 L -262 -74 Z', solid(C.paper, { strokeWidth: 2.8 }))
  // the milestone and a fence
  rp(D, 'M -40 0 L -40 -46 Q -40 -66 -16 -66 Q 8 -66 8 -46 L 8 0 Z', solid(WALL, { strokeWidth: 3 }))
  for (const y of [-40, -20]) D.line(172, y, 560, y - 2, { strokeWidth: 5, stroke: C.ink })
  for (let x = 180; x < 570; x += 62) { D.rect(x, -52, 11, 52, solid(WOOD, { strokeWidth: 2.4 })) }
  verge(D, 15, [[-215, -170], [-50, 20]])
}
const parkWords = () => [
  { t: 'DORMS', x: -196, y: -163, size: 17, font: 'display' }, { t: 'CAMPUS', x: -186, y: -121, size: 17, font: 'display' },
  { t: 'MONORAIL', x: -204, y: -83, size: 15, font: 'display' }, { t: '1 km', x: -16, y: -28, size: 18, font: 'hand' },
]

function officeStop(D, lit) {
  const { C } = D
  tree(D, -470, 0.9, 71); tree(D, 480, 0.82, 72)
  // the booth
  D.rect(-150, -178, 250, 178, solid(C.red, { strokeWidth: 3.4 }))
  D.rect(-150, -64, 250, 64, hatch('#6d0f0b', 7, { strokeWidth: 3 }))
  rp(D, 'M -176 -178 L -25 -262 L 126 -178 Z', solid(C.mustard, { strokeWidth: 3.4 }))
  for (const t of [-110, -66, -25, 16, 60]) D.line(-25, -260, t * 1.35 + 8, -180, { strokeWidth: 2 })
  D.line(-25, -262, -25, -306, { strokeWidth: 3.6 })
  D.rect(-132, -174, 214, 34, solid(C.paper, { strokeWidth: 3 }))
  // the ticket window with its counter
  D.rect(-86, -134, 122, 66, solid(DARK, { strokeWidth: 3 })); lit.rect(-86, -134, 122, 66, solid('#f5d98b', { strokeWidth: 3 }))
  for (const K of [D, lit]) { K.rect(-58, -96, 40, 28, solid(C.red, { strokeWidth: 2 })); K.circle(-38, -96, 22, solid(C.paper, { strokeWidth: 2 })) }
  D.rect(-104, -70, 158, 10, solid(WOOD, { strokeWidth: 2.8 }))
  // the ticket roll, unwinding on to the pavement
  D.circle(176, -44, 88, solid(C.soft, { strokeWidth: 3.2 }))
  for (const d of [62, 40]) D.circle(176, -44, d, { strokeWidth: 1.8 })
  D.circle(176, -44, 18, solid(C.ink, { strokeWidth: 1.4 }))
  rp(D, 'M 176 -1 L 330 -1 L 330 -9 L 200 -9 Z', solid(C.soft, { strokeWidth: 2.6 }))
  for (let x = 222; x < 330; x += 36) D.line(x, -9, x, -1, { strokeWidth: 2 })
  // the poster column
  D.rect(-330, -188, 76, 188, solid(WALL, { strokeWidth: 3.2 }))
  rp(D, 'M -342 -188 Q -292 -238 -242 -188 Z', solid('#2f6b77', { strokeWidth: 3.2 }))
  D.rect(-320, -176, 56, 72, solid(C.mustard, { strokeWidth: 2.2 })); D.bike(-292, -118, 0.2, { frame: C.red, wheel: C.paper })
  D.rect(-318, -94, 52, 62, solid(PINK, { strokeWidth: 2.2 })); D.star(-292, -62, 17)
  lampPost(D, lit, 390)
  verge(D, 16, [[-345, -240], [-180, 340], [380, 425]])
}
const officeWords = () => [{ t: 'BOX OFFICE', x: -25, y: -148, size: 25, font: 'display', fill: '#a71d18' }]

function garageStop(D, lit) {
  const { C } = D
  tree(D, -480, 0.88, 81); acacia(D, 500, 2, 0.95, seeded(82))
  D.rect(-290, -210, 440, 210, solid(WALL2, { strokeWidth: 3.4 }))
  rp(D, 'M -306 -210 L -270 -248 L 130 -248 L 166 -210 Z', hatch(C.red, 6, { strokeWidth: 3.2 }))
  D.rect(-190, -240, 240, 36, solid(C.ink, { strokeWidth: 3 }))
  // the open door: rolled up at the top, tools on the back wall
  D.rect(-262, -176, 384, 176, solid(DARK, { strokeWidth: 3.2 })); lit.rect(-262, -176, 384, 176, solid('#e9c878', { strokeWidth: 3.2 }))
  D.rect(-268, -190, 396, 22, hatch('#cfd3cc', 4, { strokeWidth: 3 }))
  for (const K of [D, lit]) {
    const metal = K === D ? '#cfd3cc' : C.ink
    K.rect(-240, -150, 178, 78, solid(WOOD, { strokeWidth: 2.4 }))
    K.line(-218, -138, -218, -92, { stroke: metal, strokeWidth: 6 }); K.circle(-218, -138, 15, { stroke: metal, strokeWidth: 5 })
    K.line(-186, -136, -186, -96, { stroke: C.red, strokeWidth: 6 }); K.line(-198, -138, -174, -138, { stroke: metal, strokeWidth: 9 })
    K.line(-158, -140, -158, -112, { stroke: metal, strokeWidth: 4 }); K.line(-158, -112, -158, -90, { stroke: C.mustard, strokeWidth: 8 })
    K.circle(-114, -114, 40, { stroke: K === D ? C.paper : C.ink, strokeWidth: 4 }); K.circle(-114, -114, 8, solid(metal, { strokeWidth: 1 }))
    K.rect(-250, -48, 150, 9, solid(WOOD, { strokeWidth: 2.4 })); for (const x of [-240, -110]) K.line(x, -40, x, 0, { stroke: WOOD, strokeWidth: 6 })
    K.rect(-226, -66, 34, 18, solid(C.red, { strokeWidth: 2.2 }))
  }
  // a stack of tyres and an oil can
  for (let k = 0; k < 4; k++) D.ellipse(208, -12 - k * 19, 84, 24, solid(k % 2 ? '#4a3a2c' : C.ink, { stroke: WALL, strokeWidth: 1.6 }))
  D.ellipse(208, -71, 40, 9, solid(WALL2, { strokeWidth: 1.4 }))
  rp(D, 'M 286 0 L 286 -34 L 330 -34 L 330 0 Z', solid(C.mustard, { strokeWidth: 2.6 })); D.line(330, -28, 352, -48, { strokeWidth: 3 })
  lampPost(D, lit, 400)
  verge(D, 17, [[-310, 360], [390, 430]])
}
const garageWords = () => [{ t: 'WORKSHOP', x: -70, y: -213, size: 25, font: 'display', fill: '#e9ac1c' }]

function dormStop(D, lit) {
  const { C } = D, rnd = seeded(9)
  tree(D, 330, 1.02, 91); tree(D, -470, 0.86, 92)
  D.rect(-280, -254, 300, 254, solid('#f0b98a', { strokeWidth: 3.4 }))
  D.rect(-292, -268, 324, 16, solid(WALL, { strokeWidth: 3 }))
  D.rect(-8, -250, 26, 246, hatch('#b06a35', 6, { stroke: 'none' }))
  for (const y of [-236, -166]) for (const x of [-254, -160, -66]) {
    D.rect(x, y, 46, 42, solid(GLASS, { strokeWidth: 2.6 })); D.line(x + 23, y, x + 23, y + 42, { strokeWidth: 2 })
    if (rnd() < 0.6) { lit.rect(x, y, 46, 42, solid(C.mustard, { strokeWidth: 2.6 })); lit.line(x + 23, y, x + 23, y + 42, { strokeWidth: 2 }) }
    // the balcony, with a plant on some
    D.rect(x - 9, y + 40, 64, 6, solid(C.paper, { strokeWidth: 2.2 }))
    for (let k = 0; k <= 5; k++) D.line(x - 7 + k * 12, y + 40, x - 7 + k * 12, y + 24, { strokeWidth: 2 })
    D.line(x - 9, y + 24, x + 55, y + 24, { strokeWidth: 2.6 })
  }
  D.rect(-162, -86, 58, 86, solid(C.red, { strokeWidth: 3 })); D.circle(-114, -42, 7, solid(C.mustard, { strokeWidth: 1.4 }))
  D.rect(-170, -98, 74, 12, solid(C.paper, { strokeWidth: 2.4 }))
  for (const x of [-254, -72]) { D.rect(x, -78, 54, 44, solid(GLASS, { strokeWidth: 2.6 })); lit.rect(x, -78, 54, 44, solid(C.mustard, { strokeWidth: 2.6 })) }
  // the washing line to the tree
  D.curve([[20, -186], [150, -160], [326, -172]], { strokeWidth: 2.2 })
  // the letter box
  D.line(-346, 0, -346, -50, { strokeWidth: 5 })
  rp(D, 'M -374 -48 L -374 -74 Q -374 -90 -356 -90 L -326 -90 Q -312 -90 -312 -74 L -312 -48 Z', solid(C.red, { strokeWidth: 3 })); D.line(-362, -70, -340, -70, { stroke: C.paper, strokeWidth: 3 })
  D.bike(94, 0, 0.5, { frame: C.red, wheel: C.soft })
  lampPost(D, lit, 480)
  verge(D, 18, [[-385, 160], [470, 515]])
}

export const STOPS = [
  { name: 'giu', draw: giuStop, giu: { x: 0, y: -176, size: 34 } },
  { name: 'station', draw: stationStop, words: stationWords },
  { name: 'shop', draw: shopStop, words: shopWords },
  { name: 'lock', draw: lockStop },
  { name: 'park', draw: parkStop, words: parkWords },
  { name: 'office', draw: officeStop, words: officeWords },
  { name: 'garage', draw: garageStop, words: garageWords },
  { name: 'dorm', draw: dormStop },
]

// Which stop a page is at
const PLACE = [
  ['/admin/stats', 0], ['/admin/stations', 1], ['/admin/bikes', 2], ['/admin/reports', 6],
  ['/stations', 1], ['/bikes', 2], ['/unlock', 3], ['/ride', 4], ['/history', 5], ['/report', 6], ['/profile', 7],
]
export function stopOf(path) {
  const hit = PLACE.find(([start]) => path === start || path.startsWith(`${start}/`))
  return hit ? hit[1] : null
}

// ---------- the ground and the far campus: both repeat sideways without a seam ----------

// The verge, the kerb and the red bike lane. One tile is STOP wide; y = 0 is the plants' feet.
export const GROUND = { w: STOP, top: -26, bottom: 100 }
export function drawGround(D) {
  const wave = (x) => -14 + Math.sin((x / STOP) * Math.PI * 4) * 5
  const top = []
  for (let x = -60; x <= STOP + 60; x += 60) top.push([x, wave(x)])
  rp(D, `${smooth(top)} L ${STOP + 60} 110 L -60 110 Z`, { stroke: 'none', fill: '#c3d192', fillStyle: 'solid' })
  rp(D, `M -60 14 L ${STOP + 60} 14 L ${STOP + 60} 110 L -60 110 Z`, { stroke: 'none', fill: '#b3c57e', fillStyle: 'solid', roughness: 0.4 })
  const rnd = seeded(77)
  for (let i = 0; i < 26; i++) {
    const x = 20 + rnd() * (STOP - 40), y = 8 + rnd() * 18
    D.path([[x - 5, y - 6], [x, y], [x + 1, y - 9], [x + 2, y], [x + 7, y - 6]], { stroke: '#6f8f42', strokeWidth: 1.8, roughness: 0.6 })
  }
  // the lane: red, kerbs in ink, a pale line along its middle
  rp(D, `M -60 40 L ${STOP + 60} 40 L ${STOP + 60} 90 L -60 90 Z`, { stroke: 'none', fill: '#b9483c', fillStyle: 'solid', roughness: 0.3 })
  for (const y of [38, 90]) D.line(-60, y, STOP + 60, y, { strokeWidth: 4.4, roughness: 0.9, bowing: 0.05 })
  for (let x = 40; x < STOP; x += 150) D.line(x, 65, x + 70, 65, { stroke: '#f0d9c0', strokeWidth: 4, roughness: 0.8, bowing: 0.4 })
}

// The campus far behind: two soft hills, small acacias, the monorail's beam on its pillars
export const FAR = { w: 1700, top: -250, bottom: 0 }
export const BEAM = -168 // the top of the beam
export function drawFar(D) {
  const { C } = D
  const W = FAR.w
  const hill = (base, amp, waves, shift, fill, line) => {
    const pts = []
    for (let x = -100; x <= W + 100; x += 50) pts.push([x, base - amp * (0.5 + 0.5 * Math.sin((x / W) * Math.PI * 2 * waves + shift))])
    rp(D, `${smooth(pts)} L ${W + 100} 20 L -100 20 Z`, { stroke: 'none', fill, fillStyle: 'solid', roughness: 0.4 })
    if (line) rp(D, smooth(pts), { stroke: '#a9a27a', strokeWidth: 2, roughness: 0.8 })
  }
  hill(-84, 62, 2, 0.6, '#e6e8c6', true)
  // the beam and its pillars stand between the hills
  for (let x = W / 16; x < W; x += W / 8) {
    D.rect(x - 9, BEAM + 16, 18, 180, { fill: C.paper, fillStyle: 'solid', stroke: '#6b5a48', strokeWidth: 2 })
    D.rect(x - 24, BEAM + 12, 48, 9, { fill: C.paper, fillStyle: 'solid', stroke: '#6b5a48', strokeWidth: 2 })
  }
  D.rect(-60, BEAM, W + 120, 14, { fill: '#6b5a48', fillStyle: 'hachure', hachureGap: 5, stroke: '#6b5a48', strokeWidth: 2.2, roughness: 0.6, bowing: 0.05 })
  hill(-34, 46, 3, 2.2, '#d8dfb0', true)
  const rnd = seeded(404)
  for (const f of [0.08, 0.31, 0.47, 0.72, 0.9]) {
    const x = f * W, y = -34 - 46 * (0.5 + 0.5 * Math.sin((x / W) * Math.PI * 6 + 2.2)) + 5
    acacia(D, x, y, 0.42 + rnd() * 0.16, rnd)
  }
}
