// The campus cat on its bike (World.jsx), facing right, wheels on y = 0. It is made of a few
// pictures laid over each other, so each part can move by itself: two wheels that turn, legs
// that pedal (LEGS drawings that take turns), the scarf and tail, the body, and the head
// with eyes that follow the pointer.
import { rp, FUR, FUR_DARK, NOSE } from './pieces.js'

export const WHEEL = 27, W1 = -47, W2 = 47
export const LEGS = 8
const CRANK = [-2, -25]
const HIP = [-16, -64]
const solid = (fill, e = {}) => ({ fill, fillStyle: 'solid', ...e })

export function wheel(D) {
  const { C } = D
  D.circle(0, 0, WHEEL * 2, solid('rgba(255, 253, 246, 0.35)', { strokeWidth: 5, roughness: 0.7 }))
  D.circle(0, 0, WHEEL * 2 - 9, { strokeWidth: 1.6, roughness: 0.6 })
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI; D.line(-Math.cos(a) * 22, -Math.sin(a) * 22, Math.cos(a) * 22, Math.sin(a) * 22, { strokeWidth: 1.5, roughness: 0.4 }) }
  D.circle(13, -13, 7, solid(C.mustard, { strokeWidth: 1.4 })) // a reflector, so you see it turn
  D.circle(0, 0, 9, solid(C.ink, { strokeWidth: 1 }))
}

export function frame(D) {
  const { C } = D
  const red = { stroke: C.red, strokeWidth: 6, roughness: 0.8 }
  const seat = [-20, -58], bar = [34, -64]
  D.path([[W1, -WHEEL], CRANK, seat, [W1, -WHEEL]], red)
  D.path([CRANK, bar, seat], red)
  D.line(bar[0], bar[1], W2, -WHEEL, red)
  D.line(-31, -62, -8, -63, { strokeWidth: 7 })
  D.path([bar, [31, -78], [42, -82], [47, -76]], { strokeWidth: 4.4, roughness: 0.6 })
  D.circle(CRANK[0], CRANK[1], 16, solid(C.paper, { strokeWidth: 2.4 }))
  D.arc(W1, -WHEEL, 66, 66, Math.PI * 1.02, Math.PI * 1.55, false, { strokeWidth: 3.6 })
  D.arc(W2, -WHEEL, 66, 66, Math.PI * 1.15, Math.PI * 1.7, false, { strokeWidth: 3.6 })
  // the basket, with today's post in it, and the lamp
  rp(D, 'M 44 -72 L 76 -72 L 71 -48 L 48 -48 Z', { fill: '#c08a55', fillStyle: 'cross-hatch', hachureGap: 5, strokeWidth: 2.6 })
  D.rect(50, -86, 11, 15, solid(C.paper, { strokeWidth: 1.8 })); D.rect(60, -82, 10, 11, solid(C.soft, { strokeWidth: 1.8 }))
  D.circle(76, -58, 9, solid(C.mustard, { strokeWidth: 2 }))
}

// One leg for the pedal at turn t (0 to 1): hip, knee, foot
export function leg(D, t, back) {
  const a = t * Math.PI * 2 + (back ? Math.PI : 0)
  const foot = [CRANK[0] + Math.cos(a) * 12, CRANK[1] + Math.sin(a) * 12]
  const L1 = 25, L2 = 25
  const dx = foot[0] - HIP[0], dy = foot[1] - HIP[1], d = Math.min(L1 + L2 - 0.5, Math.hypot(dx, dy))
  const bend = Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))
  const dir = Math.atan2(dy, dx) - bend
  const knee = [HIP[0] + Math.cos(dir) * L1, HIP[1] + Math.sin(dir) * L1]
  D.line(CRANK[0], CRANK[1], foot[0], foot[1], { strokeWidth: 3.6, roughness: 0.3 })
  D.curve([HIP, knee, foot], { strokeWidth: 13, roughness: 0.4 })
  D.curve([HIP, knee, foot], { strokeWidth: 8.5, stroke: back ? FUR_DARK : FUR, roughness: 0.3 })
  D.ellipse(foot[0] + 4, foot[1] - 1, 17, 9, solid(back ? FUR_DARK : FUR, { strokeWidth: 2.2, roughness: 0.4 }))
}

export function body(D) {
  const { C } = D
  const fur = solid(FUR, { strokeWidth: 2.8 })
  rp(D, 'M -30 -60 C -36 -78 -24 -104 -4 -108 C 8 -110 14 -102 12 -92 C 10 -78 2 -62 -6 -58 C -14 -55 -26 -55 -30 -60 Z', fur)
  rp(D, 'M -2 -66 C 6 -76 10 -88 8 -98 C 2 -92 -6 -76 -8 -62 Z', { stroke: 'none', fill: '#fbe6c4', fillStyle: 'solid' })
  for (const [x, y] of [[-31, -76], [-27, -87], [-19, -97]]) D.curve([[x, y], [x + 6, y + 1], [x + 11, y + 5]], { stroke: FUR_DARK, strokeWidth: 3, roughness: 0.5 })
  // the arm to the handlebar
  D.curve([[0, -92], [18, -78], [38, -82]], { strokeWidth: 12.5, roughness: 0.4 })
  D.curve([[0, -92], [18, -78], [37, -82]], { strokeWidth: 8, stroke: FUR, roughness: 0.3 })
  D.ellipse(40, -83, 13, 10, solid(FUR, { strokeWidth: 2.2 }))
  // the scarf round the neck
  rp(D, 'M -10 -107 Q 4 -98 17 -105 L 18 -97 Q 4 -89 -11 -98 Z', solid(C.red, { strokeWidth: 2.4 }))
}

// The scarf's loose end, streaming behind; f of n, flapping more when fast
export function scarf(D, f, n, fast) {
  const w = Math.sin((f / n) * Math.PI * 2), k = fast ? 7 : 2.5, len = fast ? 1 : 0.72
  const y0 = fast ? -103 : -100, drop = fast ? 0 : 20
  rp(D, `M -6 ${y0} C ${-20 * len} ${y0 - 6 + w * k * 0.5 + drop * 0.3} ${-32 * len} ${y0 + 6 - w * k + drop * 0.8} ${-48 * len} ${y0 - 2 + w * k + drop} L ${-45 * len} ${y0 + 10 + w * k + drop} C ${-30 * len} ${y0 + 15 - w * k + drop * 0.8} ${-18 * len} ${y0 + 5 + w * k * 0.5 + drop * 0.3} -6 ${y0 + 9} Z`,
    solid(D.C.red, { strokeWidth: 2.4 }))
  D.line(-40 * len, y0 - 1 + w * k + drop, -38 * len, y0 + 11 + w * k + drop, { stroke: D.C.mustard, strokeWidth: 3, roughness: 0.4 })
}

export function tail(D) {
  const line = 'M -26 -62 C -46 -58 -58 -74 -54 -90 C -51 -101 -40 -100 -41 -91'
  rp(D, line, { strokeWidth: 12, roughness: 0.4 })
  rp(D, line, { strokeWidth: 7.4, stroke: FUR, roughness: 0.3 })
  for (const [x, y, x2, y2] of [[-43, -70, -48, -65], [-58, -82, -50, -80], [-51, -99, -47, -92]]) D.line(x, y, x2, y2, { stroke: FUR_DARK, strokeWidth: 3.2, roughness: 0.3 })
}

// The head, drawn round its own middle; the pupils and the lids are separate groups
export function head(D) {
  const { C } = D
  const fur = solid(FUR, { strokeWidth: 2.8 })
  rp(D, 'M -21 -8 L -20 -32 L -5 -19 Z', fur); rp(D, 'M 21 -8 L 20 -32 L 5 -19 Z', fur)
  rp(D, 'M -17 -13 L -17 -24 L -10 -18 Z', solid(NOSE, { stroke: 'none' })); rp(D, 'M 17 -13 L 17 -24 L 10 -18 Z', solid(NOSE, { stroke: 'none' }))
  D.ellipse(0, 0, 50, 40, fur)
  for (const [x, l] of [[-6, 8], [0, 10], [6, 8]]) D.line(x, -19, x * 0.8, -19 + l, { stroke: FUR_DARK, strokeWidth: 2.8, roughness: 0.3 })
  D.ellipse(1, 9, 24, 15, solid('#fbe6c4', { stroke: 'none' }))
  for (const x of [-10, 11]) D.ellipse(x, -2, 14, 13, solid('#e9f0bf', { strokeWidth: 2, roughness: 0.4 }))
  D.group(() => { for (const x of [-10, 11]) { D.ellipse(x, -2, 6, 9.5, solid(C.ink, { strokeWidth: 0.8, roughness: 0.2 })); D.circle(x + 1.4, -5, 2, solid(C.paper, { stroke: 'none', roughness: 0.1 })) } }, { className: 'world-cat__pupils' })
  D.group(() => {
    for (const x of [-10, 11]) { D.ellipse(x, -2, 15, 14, solid(FUR, { stroke: 'none', roughness: 0.2 })); D.path([[x - 7, -2], [x - 3, 2], [x + 3, 2], [x + 7, -2]], { strokeWidth: 2.4, roughness: 0.3 }) }
  }, { className: 'world-cat__lids' })
  rp(D, 'M -3 6 L 5 6 L 1 10 Z', solid(NOSE, { strokeWidth: 1.4, roughness: 0.3 }))
  D.path([[-5, 14], [-1, 15], [1, 11], [3, 15], [7, 14]], { strokeWidth: 1.8, roughness: 0.4 })
  for (const s of [-1, 1]) for (const dy of [6, 11]) D.line(s * 17, dy, s * 33, dy + (dy - 8) * 0.8, { strokeWidth: 1.5, roughness: 0.4 })
}
