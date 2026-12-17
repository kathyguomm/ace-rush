import { T, V, mobile } from './Three.js'
import { createPaths } from './Letters.js'
import { court } from '../config/gameplay.js'
import { pi, tau } from '../core/math.js'

const audience = []

const white = 0xf9ffff,
  dark = 0x081321,
  steel = 0x8496a5,
  metal = 0xd4dfe4,
  cyan = 0x19c9ff

const parts = [],
  colors = new Map()
let p,
  seatCount = 0
function group(name) {
  p = { name, v: [], c: [], i: [] }
  parts.push(p)
}
function vertex(a, c) {
  if (!colors.has(c))
    colors.set(
      c,
      new T.Color(c).toArray().map((v) => Math.round(v * 65535))
    )
  p.v.push(...a)
  p.c.push(...colors.get(c))
}
function quad(a, b, d, e, c) {
  let i = p.v.length / 3
  for (let v of [a, b, d, e]) vertex(v, c)
  p.i.push(i, i + 1, i + 2, i, i + 2, i + 3)
}
const idx = [
  0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1,
  7, 5,
]
function box(x, y, z, w, h, l, c, r = 0, tilt = 0) {
  let start = p.v.length / 3,
    cs = Math.cos(r),
    sn = Math.sin(r),
    ct = Math.cos(tilt),
    st = Math.sin(tilt)
  for (let i = 0; i < 8; i++) {
    let a = (i & 1 ? 0.5 : -0.5) * w,
      b = (i & 2 ? 0.5 : -0.5) * h,
      d = (i & 4 ? 0.5 : -0.5) * l,
      f = b * st + d * ct
    vertex([x + a * cs + f * sn, y + b * ct - d * st, z - a * sn + f * cs], c)
  }
  for (let k of idx) p.i.push(start + k)
}
function bar(a, b, w, c, h = w) {
  let v = new V(...b).sub(new V(...a)),
    m = new V(...a).lerp(new V(...b), 0.5)
  box(...m.toArray(), w, h, v.length() + 0.01, c, Math.atan2(v.x, v.z), -Math.asin(v.y / v.length()))
}
function letters(s, x, y, z, w, h, c = white, r = 0, ground = false) {
  let g = new T.ShapeGeometry(
    createPaths(s, 1).flatMap((t) => t.toShapes()),
    5
  )
  g.computeBoundingBox()
  let m = g.boundingBox.getCenter(new V()),
    d = g.boundingBox.getSize(new V()),
    start = p.v.length / 3
  let a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    let u = ((a.getX(i) - m.x) * w) / d.x,
      v = ((a.getY(i) - m.y) * h) / d.y,
      k = ground ? -v : 0
    vertex(
      [
        x + u * Math.cos(r) + k * Math.sin(r),
        y + (ground ? 0 : v),
        z - u * Math.sin(r) + k * Math.cos(r),
      ],
      c
    )
  }
  for (let j of g.index.array) p.i.push(start + j)
}
group('01 - Melbourne hard court')
box(0, -0.13, 0, 22, 0.26, 42, 0x078ed6)
box(0, 0.004, 0, 10.97, 0.008, 23.77, 0x0054ab)
for (let s of [-1, 1]) {
  for (let d of [5.46, 4.09]) box(d * s, 0.011, 0, 0.05, 0.006, 23.77, white)
  box(0, 0.012, s * court.baseline, 10.97, 0.008, court.lineWidth, white)
  box(0, 0.012, s * 6.375, 8.23, 0.008, 0.05, white)
  box(0, 0.012, s * 11.744, 0.05, 0.008, 0.11, white)
  letters('M E L B O U R N E', 0, 0.015, s * 15.4, 7.7, 1.02, white, s > 0 ? pi : 0, true)
}
box(0, 0.012, 0, 0.05, 0.008, 12.8, white)
group('02 - Net and posts')
function net(x) {
  return 0.914 + 0.156 * (x / 6.4) ** 2
}
for (let i = -128; i <= 128; i++) {
  let x = i * 0.05
  box(x, net(x) / 2, 0, 0.006, net(x), 0.006, 0x0c1822)
}
for (let i = -16; i < 16; i++) {
  let x = i * 0.4
  for (let j = 1; j < 20; j++)
    bar([x, (j * net(x)) / 20, 0], [x + 0.4, (j * net(x + 0.4)) / 20, 0], 0.006, dark)
  bar([x, net(x) - 0.025, 0], [x + 0.4, net(x + 0.4) - 0.025, 0], 0.031, white, 0.054)
}
box(0, 0.46, 0, 0.045, 0.92, 0.04, white)
for (let s of [-1, 1]) {
  box(6.4 * s, 0.55, 0, 0.102, 1.1, 0.102, dark)
  box(6.4 * s, 1.105, 0, 0.109, 0.025, 0.109, metal)
}
group('03 - Perimeter and equipment')
for (let s of [-1, 1]) {
  let r = s > 0 ? pi : 0
  box(0, 1.21, s * 20.78, 22, 2.42, 0.4, 0x060a13)
  box(s * 10.8, 1.21, 0, 0.4, 2.42, 41.6, 0x060a13)
  for (let x of [-6, 0, 6]) letters('KIA', x, 1.25, s * 20.565, 2.7, 0.85, white, r)
  for (let z of [-17, -11, -5, 0, 5, 11, 17])
    letters(
      Math.abs(z) == 11 ? 'Emirates'.toUpperCase() : z == 0 ? 'AO' : 'KIA',
      s * 10.58,
      1.3,
      z,
      Math.abs(z) == 11 ? 3.5 : 2,
      0.72,
      white,
      (-s * pi) / 2
    )
  box(s * 8.95, 1.14, s * 20.45, 2.45, 2.28, 0.32, 0x005546)
  letters('ROLEX', s * 8.95, 1.85, s * 20.27, 1.85, 0.34, 0xfad38b, r)

  let z = s * 4
  box(-8, 0.25, z, 1.05, 0.5, 3, 0x08396b)
  box(-8, 0.52, z, 0.9, 0.13, 2.92, 0x8bcefa)
  box(-8.47, 0.82, z, 0.18, 0.68, 3, 0x0079bd)
  box(-8.6, 1.3, z, 0.065, 2.6, 0.065, metal)
  box(-8, 2.58, z, 1.97, 0.09, 3.27, 0x02abe6, pi / 2, 0.09)
  box(-7.04, 2.44, z, 0.06, 0.18, 3.28, 0x007ac5)
  letters('AO', -7, 2.44, z, 0.3, 0.14, white, pi / 2)
  box(-8, 0.32, z + s * 2.04, 0.68, 0.64, 0.72, 0xe55329)
  box(-8, 0.66, z + s * 2.04, 0.7, 0.085, 0.74, white)
  for (let k of [-1, 1]) {
    box(s * 9.9, 0.41, 18.9 * k, 0.75, 0.82, 0.8, 0x093b6b)
    letters('AO', s * 9.9, 0.43, 18.48 * k, 0.56, 0.32, white, k > 0 ? pi : 0)
  }
}
box(-7.85, 1.02, 0, 1.15, 2.04, 1.04, 0x005594)
letters('AO', -7.26, 1.2, 0, 0.78, 0.4, white, pi / 2)
box(-8.22, 2.32, 0, 0.17, 0.75, 0.86, dark)
for (let s of [-1, 1]) bar([-7.34, 0, s * 0.46], [-7.34, 2.4, s * 0.46], 0.05, metal)
for (let i = 0; i < 7; i++) box(-7.34, 0.24 + i * 0.28, 0, 0.13, 0.05, 0.92, metal)
box(-8.32, 2.77, 0, 0.06, 1.6, 0.06, metal)
box(-7.81, 3.55, 0, 1.66, 0.09, 1.64, 0x00bde8)
// Parallel contours around a rounded rectangle
function path(d, y) {
  let out = [],
    R = d + 3
  for (let k = 0; k < 4; k++) {
    let x = k < 2 ? 8 : -8,
      z = k == 0 || k == 3 ? -18 : 18
    for (let i = 0; i <= 16; i++) {
      let a = ((k - 1 + i / 16) * pi) / 2
      out.push([x + R * Math.cos(a), y, z + R * Math.sin(a)])
    }
  }
  return out
}
function strip(a, b, c) {
  for (let i = 0; i < a.length; i++) {
    let j = (i + 1) % a.length
    quad(a[i], a[j], b[j], b[i], c)
  }
}
function ring(d, y, D, Y, c) {
  strip(path(d, y), path(D, Y), c)
}
function around(d, y, cb) {
  let a = path(d, y),
    len = 0
  for (let i = 0; i < a.length; i++) {
    let u = a[i],
      v = a[(i + 1) % a.length],
      L = Math.hypot(v[0] - u[0], v[2] - u[2]),
      r = Math.atan2(u[2] - v[2], v[0] - u[0])
    cb(u, v, L, r, len)
    len += L
  }
}
function seats(d, y, upper, row) {
  let R = d + 3
  function chair(x, z, r) {
    audience.push([x, y, z, r, upper])
    let c = (
      upper ? [0x266774, 0x277080, 0x205766, 0x246371] : [0x17626e, 0x1b596b, 0x247481, 0x2b8392]
    )[seatCount++ % 4]
    if (mobile && (upper || z > 11 || Math.abs(x) > 23)) {
      box(x, y + 0.574, z, 0.51, 0.58, 0.23, c, r)
      return
    }
    let a = Math.sin(r),
      b = Math.cos(r)
    box(x, y + 0.415, z, 0.51, 0.115, 0.44, c, r)
    box(x - a * 0.206, y + 0.663, z - b * 0.206, 0.51, 0.5, 0.088, c, r, -0.12)
    box(x, y + 0.205, z, 0.12, 0.39, 0.26, 0x263b4b, r)
  }
  for (let k = 0; k < 4; k++) {
    let x = k < 2 ? 8 : -8,
      z = k == 0 || k == 3 ? -18 : 18
    let n = Math.floor(((pi * R) / 4 - 1.12) / 0.595)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        let a = ((k - 1 + j * 0.5) * pi) / 2 + (0.56 + ((i + 0.5) * ((pi * R) / 4 - 1.12)) / n) / R
        chair(x + R * Math.cos(a), z + R * Math.sin(a), -pi / 2 - a)
      }
    let side = k % 2 == 0,
      L = side ? 36 : 16,
      N = side ? 3 : 2
    for (let j = 0; j < N; j++) {
      let margin = (row < 5 && upper) || (!upper && row >= 18) ? 1.45 : 0.59
      let n = Math.floor((L / N - 2 * margin) / 0.595)
      for (let i = 0; i < n; i++) {
        let t = -L / 2 + (j * L) / N + margin + ((i + 0.5) * (L / N - 2 * margin)) / n
        chair(side ? x + Math.sign(x) * R : t, side ? t : z + Math.sign(z) * R, -pi / 2 - (k * pi) / 2)
      }
    }
  }
}
group('04 - Lower bowl')
ring(-0.2, 0, 0.18, 2.42, dark)
for (let i = 0; i < 24; i++) {
  let d = 0.18 + i * 0.8,
    y = 1.68 + i * 0.358
  ring(d, y, d + 0.8, y, 0x455263)
  ring(d + 0.8, y, d + 0.8, y + 0.358, 0x465465)
  seats(d + 0.4, y, false, i)
}
group('05 - Suites and gallery')
ring(19.38, 10.27, 22, 10.27, steel)
ring(21.9, 10.26, 21.9, 13.65, 0x132733)
ring(19.1, 12.35, 22, 12.35, dark)
ring(19.1, 12.35, 19.1, 13.7, 0x004273)
ring(19.05, 13.64, 19.05, 13.72, cyan)
around(21.8, 11.4, (a, b, L, r) => {
  let n = Math.ceil(L / 3)
  for (let i = 0; i < n; i++)
    box(
      a[0] + (Math.cos(r) * L * i) / n,
      11.45,
      a[2] - (Math.sin(r) * L * i) / n,
      0.13,
      2.4,
      0.26,
      steel,
      r
    )
})
for (let s of [-1, 1]) {
  for (let z of [-13, 0, 13])
    letters(z ? 'AO' : 'AUSTRALIAN OPEN', 30 * s, 13.05, z, z ? 1.6 : 9, 0.68, white, (-s * pi) / 2)
  letters('ROD LAVER ARENA', 0, 13.05, 40 * s, 10, 0.65, white, s > 0 ? pi : 0)
}
group('06 - Upper bowl')
for (let i = 0; i < 20; i++) {
  let d = 19.1 + i * 0.79,
    y = 13.72 + i * 0.51
  ring(d, y, d + 0.79, y, 0x394658)
  ring(d + 0.79, y, d + 0.79, y + 0.51, 0x4c5b70)
  seats(d + 0.395, y, true, i)
}
group('07 - Facade')
ring(34.9, 23.92, 37, 23.92, steel)
ring(36.9, 23.92, 36.9, 28.4, 0x24384c)
ring(37, 0, 37, 28.4, 0x31526b)
for (let i = 0; i < 9; i++) ring(37.2, 11.4 + i * 1.85, 37.2, 12.88 + i * 1.85, 0xafbcc4)
around(37.1, 0, (a, b, L, r) => {
  let n = Math.ceil(L / 2.6)
  for (let i = 0; i < n; i++)
    box(
      a[0] + (Math.cos(r) * L * i) / n,
      5.75,
      a[2] - (Math.sin(r) * L * i) / n,
      0.18,
      11.5,
      0.35,
      steel,
      r
    )
})
ring(37.3, 0, 37.3, 0.65, dark)
ring(37.3, 10.6, 37.3, 11.55, metal)
for (let s of [-1, 1]) {
  box(0, 5.6, s * 57.6, 34, 11.2, 8, 0x1d3e57)
  for (let i = -16; i <= 16; i += 2) box(i, 5.5, 61.65 * s, 0.11, 11, 0.2, steel)
  box(0, 11.4, s * 58, 35, 0.54, 9, metal)
  box(0, 4.25, s * 62, 35, 0.35, 4, metal)
  letters('ROD LAVER ARENA', 0, 8, 61.8 * s, 22, 1.48, white, s > 0 ? 0 : pi)
}
group('08 - Fixed roof and lights')
let edge = path(38, 28.5),
  inside = edge.map(([x, y, z]) => {
    let q = Math.max(Math.abs(x) / 24, Math.abs(z) / 29)
    return [x / q, 30, z / q]
  })
// Insert exact corners into aperture
for (let i = inside.length - 1; i >= 0; i--) {
  let a = edge[i],
    b = edge[(i + 1) % edge.length],
    f = (u) => Math.abs(u[0]) / 24 - Math.abs(u[2]) / 29
  if (f(a) * f(b) < 0) {
    let t = f(a) / (f(a) - f(b)),
      v = a.map((x, k) => x + (b[k] - x) * t)
    edge.splice(i + 1, 0, v)
    inside.splice(i + 1, 0, [Math.sign(v[0]) * 24, 30, Math.sign(v[2]) * 29])
  }
}
strip(edge, inside, 0xb6c4ce)
strip(
  inside,
  inside.map(([x, y, z]) => [x, 27.3, z]),
  0x516477
)
strip(
  edge,
  edge.map(([x, y, z]) => [x, 27.3, z]),
  steel
)
strip(
  edge.map(([x, y, z]) => [x, 27.3, z]),
  inside.map(([x, y, z]) => [x, 27.3, z]),
  0x303c48
)
for (let i = 0; i < edge.length; i++) bar(edge[i], inside[i], 0.15, metal)
for (let s of [-1, 1]) {
  for (let x of [23.9, 24.7]) box(s * x, 30.11, 0, 0.4, 0.34, 94, steel)
  for (let a = 0; a < 2; a++) {
    let L = a ? 24 : 29
    for (let i = -L + 1; i < L; i += 2) {
      if (a && Math.abs(i) < 5) continue
      let x = a ? i : s * 23.94,
        z = a ? s * 28.92 : i
      box(x, 28, z, a ? 1.85 : 0.28, 0.99, a ? 0.28 : 1.85, dark)
      for (let k of [-0.6, 0, 0.6])
        for (let j of [-0.2, 0.2])
          box(
            a ? x + k : x - s * 0.16,
            28 + j,
            a ? z - s * 0.16 : z + k,
            a ? 0.46 : 0.08,
            0.31,
            a ? 0.08 : 0.46,
            white
          )
    }
  }
  box(0, 26, 29 * s, 10, 5.7, 0.56, dark)
  box(0, 26, 28.68 * s, 9.5, 5.25, 0.1, 0x023269)

  letters('M E L B O U R N E', 0, 23.98, 28.6 * s, 5.6, 0.33, white, s > 0 ? pi : 0)
}
for (let s of [-1, 1]) {
  group(s > 0 ? '09 - South sliding roof' : '10 - North sliding roof')
  box(0, 30.8, 43.5 * s, 49, 0.92, 29, 0xc6d1d8)
  for (let i = -24; i <= 24; i++) box(i, 31.29, 43.5 * s, 0.085, 0.11, 29, 0xe5eef4)
  for (let z of [29.4, 37, 45, 53, 57.6]) {
    let point = (x, t) => [x, 31.38 + (t ? 5.9 * (1 - (x / 24) ** 2) : 0), s * z]
    for (let x = -24; x < 24; x += 3) {
      bar(point(x, 1), point(x + 3, 1), 0.22, white)
      bar(point(x, 0), point(x + 3, 0), 0.22, steel)
      bar(point(x, 0), point(x + 3, 1), 0.13, metal)
      if (x > -24) bar(point(x, 0), point(x, 1), 0.13, metal)
    }
  }
}
// Bowl population. Build compact indexed geometry in blocks.
let seed = 8623
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const pick = (items) => items[Math.floor(random() * items.length)]
const skins = [
  0xb97b59, 0xe6a474, 0xf1b185, 0xad6743, 0xe5a378, 0xc6805e, 0x78432e, 0x613525, 0xf5c299, 0xe1a482,
]
const shirts = [
  0xf8f3e9, 0xffffff, 0xf0f6fa, 0xe8effc, 0xededde, 0x1d273c, 0x1c2840, 0x172134, 0x242833, 0x161b25,
  0x466784, 0x85bcec, 0xb8dcf8, 0x1190ca, 0x344cad, 0x054d85, 0x408880, 0xe0c9ab, 0xe58979, 0xd53930,
  0x69a594, 0xffbb4a, 0x1b1b26, 0x32486c, 0x9fabb7, 0xd8cebf, 0x88919c, 0xeb5e36, 0x2b68b5, 0xd9859a,
  0xededed, 0x88caff,
]
let fans = 0,
  allocation = 4781
for (const [x, y, z, r, upper] of audience) {
  allocation = (Math.imul(allocation, 1664525) + 1013904223) >>> 0
  if (allocation / 4294967296 < (upper ? 0.082 : 0.047)) continue
  if (fans++ % 800 === 0) group('11 - Spectators ' + Math.ceil(fans / 800))
  let twist = Math.atan2(-x, -z) - r
  let rot = r + Math.atan2(Math.sin(twist), Math.cos(twist)) * 0.53 + (random() - 0.5) * 0.48,
    C = Math.cos(rot),
    S = Math.sin(rot)
  let st = 0.83 + 0.28 * random(),
    lean = (random() - 0.26) * 0.188
  let shirt = pick(shirts),
    skin = pick(skins),
    hair = pick([
      0x211815, 0x1e1413, 0x191412, 0x42251a, 0x5f3923, 0xb4824e, 0x211e1e, 0xceb586, 0xc6bbb1,
    ]),
    cap = pick([white, white, 0xe1d6c1, 0x142749, 0x0054a9, 0x111723, 0xe44534]),
    pants = pick([0x212731, 0x1d273b, 0x293347, 0x4e5866, 0xd0c4ad])
  let bulk = 0.79 + random() * 0.28,
    slant = (random() - 0.5) * 0.124,
    pose = random(),
    long = random() < 0.33
  function pos(u, h, v) {
    u += slant * h
    return [x + C * u + S * v, y + 0.45 + h * st, z - S * u + C * v]
  }
  function loft(col, rows, n = 6) {
    if (mobile) n = 5
    let base = p.v.length / 3
    for (let [h, w, d, v = 0, u = 0] of rows)
      for (let j = 0; j < n; j++) {
        let a = (j * tau) / n
        vertex(pos(u + w * Math.cos(a), h, v + d * Math.sin(a)), col)
        let occlusion =
          (h < 0.15 ? 0.42 : h < 0.34 ? 0.7 : h < 0.45 ? 0.9 : h > 0.56 && h < 0.69 ? 0.72 : 1) *
          (0.88 + 0.12 * Math.sin(a))
        for (let q = p.c.length - 3; q < p.c.length; q++) p.c[q] *= occlusion
      }
    for (let k = 1; k < rows.length; k++)
      for (let j = 0; j < n; j++) {
        let a = base + (k - 1) * n + j,
          b = base + (k - 1) * n + ((j + 1) % n)
        p.i.push(a, a + n, b, b, a + n, b + n)
      }
    for (let j = 1; j < n - 1; j++) {
      let t = base + n * (rows.length - 1)
      p.i.push(base, base + j, base + j + 1, t, t + j + 1, t + j)
    }
  }
  let w = 0.196 * bulk
  if (mobile && (upper || z > 11 || Math.abs(x) > 23)) {
    loft(shirt, [
      [0, w, 0.2, 0.1],
      [0.412, w * 1.2, 0.148, lean],
      [0.52, 0.1, 0.084, lean],
    ])
    loft(skin, [
      [0.5, 0.067, 0.068, lean],
      [0.68, 0.098, 0.103, lean],
      [0.758, 0.079, 0.085, lean],
    ])
    loft(hair, [
      [0.68, 0.102, 0.105, lean - 0.02],
      [0.79, 0.074, 0.082, lean - 0.02],
    ])
  } else {
    loft(
      pants,
      [
        [-0.015, w, 0.218, 0.14],
        [0.132, w, 0.204, 0.14],
      ],
      6
    )
    loft(
      shirt,
      [
        [0.065, w * 0.93, 0.134, 0],
        [0.264, w * 0.95, 0.127, lean * 0.48],
        [0.434, w * 1.14, 0.134, lean],
        [0.5, w * 0.95, 0.103, lean],
        [0.536, 0.082, 0.072, lean],
      ],
      8
    )
    let l = lean + 0.058
    loft(
      skin,
      [
        [0.49, 0.058, 0.062, lean],
        [0.568, 0.055, 0.073, l],
        [0.647, 0.085, 0.103, l],
        [0.731, 0.078, 0.08, l - 0.011],
      ],
      8
    )
    loft(
      hair,
      [
        [long ? 0.421 : 0.58, long ? 0.115 : 0.073, long ? 0.074 : 0.049, l - 0.088],
        [0.67, 0.094, 0.089, l - 0.042],
        [0.742, 0.088, 0.095, l - 0.023],
        [0.783, 0.044, 0.05, l - 0.022],
      ],
      8
    )
    if (random() < 0.38) {
      let wide = random() < 0.24
      loft(
        cap,
        [
          [0.705, wide ? 0.166 : 0.1, wide ? 0.16 : 0.144, l + (wide ? 0 : 0.044)],
          [0.721, 0.1, 0.114, l],
          [0.784, 0.085, 0.089, l],
          [0.803, 0.048, 0.049, l],
        ],
        8
      )
    }
    if (!upper && (!mobile || y < 4.3)) {
      let shade = random() < 0.47,
        shorts = random() < 0.47
      for (let s of [-1, 1]) {
        let u = s * (w + 0.018),
          raised = pose < 0.063 || (pose < 0.145 && s == 1)
        let elbow = 0.194 + pose * 0.11
        loft(
          skin,
          [
            [0.175, 0.041, 0.046, elbow, u],
            [0.34, 0.047, 0.049, lean + 0.044, u],
          ],
          6
        )
        loft(
          shirt,
          [
            [0.315, 0.059, 0.071, lean + 0.084, u],
            [0.441, 0.063, 0.078, lean, u * 0.95],
            [0.501, 0.042, 0.053, lean, u * 0.86],
          ],
          6
        )
        let b = raised
          ? pos(u * 0.65, 0.61, l + 0.16)
          : pose < 0.39
            ? pos(-u * 0.6, 0.286, 0.232)
            : pos(u * 0.43, 0.174, 0.38)
        bar(pos(u, 0.19, elbow), b, 0.064, skin)
        bar(pos(s * 0.102, 0.066, 0.31), pos(s * 0.117, -0.335, 0.388), 0.095, shorts ? skin : pants)
        if (shade) box(...pos(s * 0.038, 0.656, l + 0.098), 0.075, 0.04, 0.022, 0x141723, rot)
        else box(...pos(s * 0.033, 0.652, l + 0.095), 0.024, 0.011, 0.012, 0x422d24, rot)
      }
    }
  }
  if (fans % 800 === 0) {
    p.v = new Float32Array(p.v)
    p.c = new Uint16Array(p.c)
    p.i = new Uint32Array(p.i)
  }
}
if (Array.isArray(p.v)) {
  p.v = new Float32Array(p.v)
  p.c = new Uint16Array(p.c)
  p.i = new Uint32Array(p.i)
}
group('12 - Courtside')
for (let s of [-1, 1]) {
  for (let d of [-1, 1]) {
    let x = d * 9.34,
      z = s * 19.68
    box(x, 0.67, z, 0.6, 1.34, 0.57, 0x0f3041)
    box(x, 1.54, z, 0.65, 0.42, 0.47, dark)
    bar([x, 1.58, z], [x - d * 0.22, 1.58, z - s * 0.46], 0.27, 0x283342)
  }
  for (let k of [-1, 1]) {
    let z = s * 4 + k * 1.07
    box(-8, 0.643, z, 0.71, 0.112, 0.35, white)
    box(-8, 0.71, z, 0.72, 0.028, 0.35, 0x00abdb)
    for (let i = 0; i < 3; i++) {
      let x = -7.1 + i * 0.15
      box(x, 0.136, z, 0.094, 0.26, 0.093, 0x36aecb)
      box(x, 0.142, z, 0.098, 0.083, 0.097, white)
      box(x, 0.285, z, 0.057, 0.048, 0.06, 0xec6144)
    }
  }
  for (let j = -4; j <= 4; j++) {
    let x = s * 10.3,
      z = j * 3.7
    box(x, 2.43, z, 0.36, 0.04, 3.55, 0x2d3744)
  }
}

group('14 - Live lettering')
for (let s of [-1, 1]) {
  let r = s > 0 ? pi : 0
  letters('1:28', s * 8.95, 0.68, s * 20.27, 1.43, 0.43, white, r)
  letters('AO    SINGLES', 0, 27.7, 28.6 * s, 6, 0.78, cyan, s > 0 ? pi : 0)
  letters('ELLIS     6   3   30', 0, 26.35, 28.6 * s, 7, 0.76, white, s > 0 ? pi : 0)
  letters('COSTA    4   4   40', 0, 25.22, 28.6 * s, 7, 0.76, white, s > 0 ? pi : 0)
}

export { white, pick, skins, parts }
