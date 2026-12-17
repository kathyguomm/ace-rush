import { T, P } from './Three.js'
import { tau, pi, ease, mix } from '../core/math.js'
import { white, pick, skins } from './Arena.js'

const cast = new T.Group(),
  players = [],
  materials = new Map(),
  sphere = new T.SphereGeometry(1, 12, 9),
  tube = new T.CylinderGeometry(1, 1, 1, 10),
  cube = new T.BoxGeometry()

const Y = P(0, 1, 0)
function add(g, geo, c, x = 0, y = 0, z = 0) {
  if (!materials.has(c)) materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.78 }))
  let m = new T.Mesh(geo, materials.get(c))
  m.position.set(x, y, z)
  g.add(m)
  return m
}
function oval(g, c, x, y, z, w, h, d) {
  let m = add(g, sphere, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
function segment(g, c, r, b = r) {
  let m = add(g, b == r ? tube : new T.CylinderGeometry(b / r, 1, 1, 10), c)
  return (u, v) => {
    let d = v.clone().sub(u)
    m.position.lerpVectors(u, v, 0.5)
    m.scale.set(r, d.length() + 0.012, r)
    m.quaternion.setFromUnitVectors(Y, d.normalize())
    return m
  }
}
// Elliptic sections in anatomical coordinates. Local Y follows the joint chain.
function bodyProfile(g, col, rows, n = 22, fold = 0, paint = null) {
  let pos = [],
    index = [],
    rgb = []
  for (let k = 0; k < rows.length; k++) {
    let [y, w, d = w, z = 0, x = 0, tint = 1] = rows[k]
    for (let i = 0; i < n; i++) {
      let a = (tau * i) / n,
        F = fold * Math.sin(a * 8 + 2 * y) * Math.cos(4 * a + y * 13)
      let u = x + (w + F) * Math.cos(a),
        v = z + (d + F) * Math.sin(a)
      pos.push(u, y, v)
      let c = new T.Color(paint ? paint(k, a, u, v) : col).multiplyScalar(tint * (1 + F * 26))
      rgb.push(c.r, c.g, c.b)
      if (k) {
        let j = (k - 1) * n + i,
          b = (k - 1) * n + ((i + 1) % n)
        index.push(j, j + n, b, b, j + n, b + n)
      }
    }
  }
  for (let i = 1; i < n - 1; i++) {
    let t = (rows.length - 1) * n
    index.push(0, i, i + 1, t, t + i + 1, t + i)
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  let m = new T.Mesh(geo, cloth)
  g.add(m)
  return m
}
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
function fit(m, a, b) {
  let d = b.clone().sub(a)
  m.position.copy(a)
  m.scale.y = d.length()
  m.quaternion.setFromUnitVectors(Y, d.normalize())
  return m
}
function articulation(a, b, bend, len) {
  let d = b.clone().sub(a),
    half = d.length() * 0.5
  d.normalize()
  bend.addScaledVector(d, -bend.dot(d)).normalize()
  return a
    .clone()
    .lerp(b, 0.5)
    .addScaledVector(bend, Math.sqrt(Math.max(0.0005, len * len - half * half)))
}
function head(g, skin, cap) {
  let h = new T.Group()
  g.add(h)
  let hair = skin == 0xb97049 ? 0x211915 : 0x322019
  bodyProfile(
    h,
    skin,
    [
      [-0.112, 0.028, 0.04, -0.045, 0, 0.48],
      [-0.096, 0.053, 0.071, -0.023, 0, 0.72],
      [-0.068, 0.071, 0.087, -0.007, 0, 0.91],
      [-0.028, 0.08, 0.099, 0],
      [0.001, 0.081, 0.098, 0.001, 0, 0.55],
      [0.019, 0.082, 0.106, 0.004, 0, 0.65],
      [0.063, 0.079, 0.094, 0.009],
      [0.092, 0.066, 0.076, 0.01],
      [0.112, 0.03, 0.035, 0.01],
    ],
    32
  )
  bodyProfile(
    h,
    skin,
    [
      [-0.04, 0.017, 0.012, -0.103],
      [-0.031, 0.015, 0.015, -0.111],
      [-0.015, 0.011, 0.015, -0.104],
      [0.021, 0.008, 0.008, -0.098],
    ],
    12
  )
  oval(h, hair, 0, 0.046, 0.034, 0.089, 0.089, 0.098)
  oval(h, hair, 0, -0.016, 0.068, 0.073, 0.067, 0.055)
  for (let s of [-1, 1]) {
    oval(h, skin, 0.082 * s, -0.009, 0.008, 0.015, 0.031, 0.019)
    oval(h, hair, s * 0.078, 0.021, 0.009, 0.012, 0.042, 0.048)
    let eye = oval(h, 0xe2c7ac, s * 0.033, 0.002, -0.089, 0.016, 0.0055, 0.005)
    eye.rotation.y = -s * 0.39
    oval(h, 0x211a19, s * 0.032, 0.002, -0.094, 0.005, 0.005, 0.003)
    let brow = oval(h, hair, s * 0.034, 0.017, -0.093, 0.023, 0.004, 0.005)
    brow.rotation.set(0, -s * 0.35, s * 0.12)
  }
  oval(h, 0x663429, 0, -0.063, -0.094, 0.022, 0.0026, 0.003)
  if (cap) {
    bodyProfile(
      h,
      cap,
      [
        [0.03, 0.097, 0.114, 0.011],
        [0.041, 0.098, 0.115, 0.011],
        [0.091, 0.092, 0.105, 0.012],
        [0.119, 0.077, 0.088, 0.016],
        [0.142, 0.035, 0.045, 0.016],
        [0.147, 0.008, 0.01, 0.014],
      ],
      30,
      0.0012
    )
    oval(h, cap, 0, 0.032, -0.125, 0.097, 0.006, 0.09).rotation.x = -0.045
    oval(h, 0xa4a9ac, 0, 0.028, -0.125, 0.096, 0.004, 0.087).rotation.x = -0.045
    oval(h, 0x1c3851, 0, 0.074, -0.101, 0.015, 0.008, 0.004)
    oval(h, 0x283341, 0, 0.042, 0.124, 0.039, 0.012, 0.003)
  } else {
    bodyProfile(
      h,
      white,
      [
        [0.028, 0.092, 0.114, 0.012],
        [0.038, 0.094, 0.117, 0.012],
        [0.062, 0.092, 0.115, 0.012],
      ],
      28
    )
    for (let i = 0; i < 18; i++)
      oval(
        h,
        hair,
        Math.cos(i * 2.4) * 0.058,
        0.113 + Math.sin(i * 15) * 0.013,
        0.016 + Math.sin(i * 2.4) * 0.063,
        0.036,
        0.031,
        0.047
      )
  }
  return h
}
function jersey(g, shirt, panel, trim) {
  let core = new T.Group()
  g.add(core)
  bodyProfile(
    core,
    shirt,
    [
      [-0.02, 0.18, 0.13, 0, 0, 0.66],
      [0.001, 0.181, 0.129],
      [0.018, 0.174, 0.125],
      [0.044, 0.18, 0.128, 0, 0, 0.84],
      [0.11, 0.162, 0.116],
      [0.158, 0.169, 0.12, 0.005],
      [0.19, 0.163, 0.117],
      [0.27, 0.179, 0.125],
      [0.361, 0.206, 0.14, -0.008],
      [0.43, 0.218, 0.132, -0.004],
      [0.476, 0.225, 0.117],
      [0.505, 0.213, 0.105],
      [0.53, 0.16, 0.099],
      [0.552, 0.086, 0.086],
    ],
    36,
    0.004,
    (k, a, x, z) => (Math.abs(Math.cos(a)) > 0.92 ? panel : k === 0 ? panel : shirt)
  )
  bodyProfile(
    core,
    trim,
    [
      [0.535, 0.109, 0.094],
      [0.551, 0.094, 0.087],
      [0.562, 0.079, 0.076],
    ],
    26
  )
  for (let d of [-1, 1]) {
    let stripe = oval(core, trim, d * 0.083, 0.43, 0.123 * d - 0.005, 0.026, 0.005, 0.004)
    stripe.rotation.z = 0.25
    for (let i = 0; i < 3; i++) {
      let detail = oval(
        core,
        panel,
        d * 0.063,
        0.411 - i * 0.016,
        0.133 * d - 0.006,
        0.038 - i * 0.007,
        0.002,
        0.003
      )
      detail.rotation.z = 0.18 * d
    }
  }
  return core
}
function trainer(g, accent, col, d) {
  let shoe = new T.Group()
  g.add(shoe)
  bodyProfile(
    shoe,
    white,
    [
      [-0.073, 0.066, 0.145, -0.05],
      [-0.052, 0.07, 0.147, -0.05],
      [-0.024, 0.066, 0.128, -0.036, 0, 0.86],
      [-0.003, 0.062, 0.106, -0.024, 0, 0.77],
      [0.009, 0.056, 0.094, -0.008, 0, 0.66],
      [0.035, 0.051, 0.065, 0.01, 0, 0.8],
    ],
    24,
    0.0007
  )
  bodyProfile(
    shoe,
    accent,
    [
      [-0.095, 0.059, 0.139, -0.049],
      [-0.087, 0.071, 0.151, -0.05],
      [-0.069, 0.072, 0.152, -0.051],
      [-0.061, 0.069, 0.148, -0.05],
    ],
    24
  )
  for (let i = 0; i < 4; i++)
    segment(
      shoe,
      0x78879a,
      0.0038
    )(P(-0.028, 0.027 - i * 0.012, -0.051 - i * 0.021), P(0.028, 0.027 - i * 0.012, -0.051 - i * 0.021))
  for (let i = 0; i < 3; i++)
    oval(shoe, col, d * 0.065, -0.038, -0.063 + i * 0.021, 0.005, 0.022, 0.005).rotation.x = 0.6
  return shoe
}
const awayFabric = cloth.clone(),
  awayShoulder = new T.MeshStandardMaterial({ roughness: 0.78 })
let awayBun
function setUniform(r) {
  awayFabric.color.set(r?.color || 0xffffff)
  awayShoulder.color.set(r?.color || 0xf8ffff)
  awayBun.visible = !!r && (['ning', 'misaki'].includes(r.id) || (r.stage >= 2 && r.stage % 2 === 0))
}
function player(s, skin, shirt, shorts, accent) {
  const g = new T.Group()
  cast.add(g)
  g.rotation.y = s == 1 ? 0 : pi
  g.name = s == 1 ? 'Ellis' : 'Costa'
  const h = head(g, skin, s == 1 ? white : 0),
    panel = s == 1 ? 0xaf2817 : 0x099fbc,
    core = jersey(g, shirt, panel, accent)
  if (s === -1) {
    core.children[0].material = awayFabric
    awayBun = oval(h, 0x322019, 0, 0.063, 0.153, 0.074, 0.07, 0.068)
    awayBun.visible = false
  }
  let pelvis = bodyProfile(
    g,
    shorts,
    [
      [-0.117, 0.151, 0.111],
      [-0.061, 0.181, 0.134],
      [0.018, 0.166, 0.121],
      [0.06, 0.159, 0.117],
    ],
    26,
    0.003
  )
  let neck = segment(g, skin, 0.076, 0.056),
    limbs = []
  for (let d of [-1, 1]) {
    let leg = bodyProfile(g, skin, [
      [0, 0.085],
      [0.33, 0.096],
      [0.59, 0.083],
      [0.78, 0.067],
      [0.94, 0.056],
      [1.06, 0.05],
    ])
    let trunk = bodyProfile(
      g,
      shorts,
      [
        [-0.065, 0.084, 0.108],
        [0.145, 0.1, 0.119],
        [0.29, 0.103, 0.121],
        [0.49, 0.105, 0.114],
        [0.576, 0.108, 0.111],
        [0.59, 0.108, 0.111],
      ],
      26,
      0.004,
      (k, a, x, z) => (k === 5 || x * d > 0.095 ? accent : shorts)
    )
    let calf = bodyProfile(g, skin, [
      [-0.045, 0.05],
      [0.046, 0.055],
      [0.19, 0.064, 0.067, 0.009],
      [0.34, 0.063, 0.068, 0.012],
      [0.59, 0.046, 0.048, 0.007],
      [0.78, 0.036],
      [1, 0.034],
    ])
    let sock = bodyProfile(
      g,
      white,
      [
        [-0.05, 0.042],
        [0.08, 0.043],
        [0.18, 0.041],
        [0.33, 0.048],
        [0.35, 0.049],
        [0.37, 0.048],
        [0.39, 0.049],
        [0.41, 0.049],
      ],
      18,
      0.001,
      (k) => (k === 5 || k === 7 ? shorts : white)
    )
    let shoe = trainer(g, s == 1 ? 0xff7335 : 0x00beb7, shorts, d),
      knee = oval(g, skin, 0, 0, 0, 0.056, 0.059, 0.059)
    let shoulder = oval(g, shirt, 0, 0, 0, 0.079, 0.081, 0.087)
    let upper = bodyProfile(g, skin, [
      [0, 0.069],
      [0.36, 0.067],
      [0.62, 0.061, 0.065],
      [0.86, 0.046],
      [1.06, 0.043],
    ])
    let sleeve = bodyProfile(
      g,
      shirt,
      [
        [-0.12, 0.067],
        [0.031, 0.085, 0.091],
        [0.21, 0.085, 0.09],
        [0.49, 0.079],
        [0.55, 0.08],
        [0.57, 0.08],
      ],
      24,
      0.002,
      (k) => (k === 5 ? accent : shirt)
    )
    if (s === -1) {
      sleeve.material = awayFabric
      shoulder.material = awayShoulder
    }
    let fore = bodyProfile(g, skin, [
      [-0.03, 0.041],
      [0.1, 0.049],
      [0.28, 0.053],
      [0.47, 0.046],
      [0.68, 0.036],
      [0.88, 0.029],
      [1, 0.03],
    ])
    let wrist = bodyProfile(
      g,
      d === 1 ? accent : skin,
      [
        [0.69, 0.041],
        [0.73, 0.041],
        [0.83, 0.038],
        [0.88, 0.037],
      ],
      18,
      0.001
    )
    let hand = new T.Group()
    g.add(hand)
    oval(hand, skin, 0, 0, 0, 0.04, 0.048, 0.038)
    for (let i = -1; i <= 2; i++) oval(hand, skin, i * 0.016 - 0.008, 0.003, -0.026, 0.011, 0.031, 0.018)
    oval(hand, skin, -d * 0.02, 0.017, -0.03, 0.029, 0.013, 0.014)
    let joint = oval(g, skin, 0, 0, 0, 0.043, 0.045, 0.044)
    shoe.name = 'tennis shoe'
    limbs.push((H, top, grip, sw, side, run, phase, twist, dir, time, offset) => {
      let gait = phase + (d > 0 ? 0 : pi),
        plant = Math.max(0, Math.sin(gait))
      let foot = P(
        d * (0.317 + 0.081 * sw) +
          (d * offset > 0 ? 0.62 : 0.11) * offset -
          dir * run * 0.24 * Math.cos(gait),
        0.096 + plant * run * 0.173,
        0.055 + d * side * 0.148 * sw + 0.068 * d + 0.067 * run * Math.sin(gait)
      )
      let hip = H.clone().add(P(d * 0.088, 0, -d * 0.046 * twist))
      let k = articulation(hip, foot, P(0.41 * d, 0, -1), 0.446)
      knee.position.copy(k)
      fit(leg, hip, k)
      fit(trunk, hip, k)
      fit(calf, k, foot)
      fit(sock, foot, k)
      shoe.position.copy(foot)
      shoe.rotation.set(-0.35 * run * plant, -d * (0.32 + sw * 0.23), 0)
      let sh = top.clone().add(P(d * 0.189 * Math.cos(twist), -0.028, -d * 0.189 * Math.sin(twist)))
      shoulder.position.copy(sh)
      let w = grip.clone()
      if (d < 0) {
        w.add(P(0.084, 0, 0).applyQuaternion(rac.quaternion))
        if (side > 0)
          w.lerp(P(-0.37 - 0.11 * sw, 1.16 + 0.126 * sw, -0.43 + 0.34 * Math.sin(time * 6) * sw), stroke)
      }
      let el = articulation(sh, w, P(d * 0.73, -1, 0.65), 0.331)
      joint.position.copy(el)
      fit(upper, sh, el)
      fit(sleeve, sh, el)
      fit(fore, el, w)
      fit(wrist, el, w)
      hand.position.copy(w)
      hand.quaternion.identity().slerp(rac.quaternion, d < 0 && side > 0 ? 1 - stroke : 1)
    })
  }
  const rac = new T.Group()
  g.add(rac)
  segment(rac, 0x212325, 0.021)(P(-0.09, 0, 0), P(0.132, 0, 0))
  for (let d of [-1, 1]) segment(rac, accent, 0.013)(P(0.12, 0, 0), P(0.316, 0.083 * d, 0))
  let rim = add(rac, new T.TorusGeometry(0.143, 0.012, 6, 44), s == 1 ? 0xfb5127 : 0xdfff35, 0.484, 0, 0)
  rim.scale.x = 1.33
  for (let j = -7; j <= 7; j++) {
    let q = j / 8,
      v = Math.sqrt(1 - q * q)
    segment(
      rac,
      0xe1e6d5,
      0.0015
    )(P(0.484 + q * 0.185, -0.139 * v, 0), P(0.484 + q * 0.185, 0.139 * v, 0))
    segment(
      rac,
      0xe1e6d5,
      0.0015
    )(P(0.484 - 0.185 * v, 0.139 * q, 0), P(0.484 + 0.185 * v, 0.139 * q, 0))
  }
  let stroke = 0
  return (x, time, side, run, phase, bx, bz, dir, forward = 0, liftAtContact = 0, adjust = 0) => {
    // Step toward a wide ball or make space for a body shot, then recover on follow-through.
    const offset = adjust * (1 - ease(Math.abs(time) / 0.28))
    stroke = 1 - ease((Math.abs(time) - 0.34) / 0.45)
    let sw = Math.exp(-((time / 0.34) ** 2)),
      turn = ease((time + 0.32) / 0.62)
    let swing =
      -1.19 * ease((time + 0.66) / 0.32) + 1.19 * ease((time + 0.34) / 0.34) + 2.48 * ease(time / 0.35)
    let lift =
      0.29 * ease((time + 0.69) / 0.26) - 0.29 * ease((time + 0.43) / 0.43) + 0.56 * ease(time / 0.36)
    g.position.set(x, 0, s * (12.92 - forward))
    let load = Math.exp(-(((time + 0.14) / 0.28) ** 2)),
      transfer = side * (0.09 - 0.18 * turn) * stroke
    let H = P(
      transfer + offset * 0.46 + 0.02 * run * Math.sin(phase),
      0.867 -
        Math.abs(offset) * 0.15 -
        0.072 * load +
        0.043 * run * Math.abs(Math.sin(phase)) +
        0.039 * sw,
      0.075
    )
    let twist =
      side * mix(-1.04, 0.86, turn) * stroke +
      0.14 * run * Math.sin(phase) +
      (side < 0 ? 0.94 : 0.06) * sw
    let lean = offset * 0.2 + side * (side < 0 ? 0.209 : 0.114) * sw + 0.06 * dir * run
    let along = P(lean, 0.514, -0.208 + 0.063 * turn * stroke).normalize()
    let top = H.clone().addScaledVector(along, 0.508)
    pelvis.position.copy(H)
    pelvis.rotation.y = twist * 0.41
    core.position.copy(H)
    core.quaternion.setFromUnitVectors(Y, along)
    core.rotateY(twist)
    h.position.copy(top).add(P(0, 0.196, -0.083))
    h.rotation.y = Math.atan2((x - bx) * s, Math.max(1.52, 12.92 - forward - s * bz))
    h.rotation.x = -0.115 - 0.18 * sw
    neck(top, h.position)
    let grip = P(side * (0.56 * Math.cos(swing * 0.72)), 1.01 + lift, -0.52 - 0.136 * Math.sin(swing))
    grip.x += offset
    grip.y += liftAtContact * sw
    grip.lerp(P(0.04, 1.136, -0.565), 1 - stroke)
    rac.position.copy(grip)
    rac.rotation.set(
      0,
      mix(pi / 2, (side > 0 ? 0 : pi) + side * swing, stroke),
      mix(0.79, lift * 1.25, stroke),
      'YXZ'
    )
    for (let pose of limbs) pose(H, top, grip, sw, side, run, phase, twist, dir, time, offset)
  }
}
players.push(
  player(1, 0xb97049, 0xf34820, 0x101b34, white),
  player(-1, 0xe5a479, 0xf8ffff, 0x123383, 0x11bfbe)
)
function official(x, z, angle, sitting = false) {
  let g = new T.Group()
  cast.add(g)
  g.position.set(x, sitting ? 2.06 : 0, z)
  g.rotation.y = angle
  let skin = pick(skins),
    blue = sitting ? 0x152039 : 0x08bfc6,
    navy = 0x081a3b
  let hip = P(0, sitting ? 0.092 : 0.82, 0),
    top = hip.clone().add(P(0, 0.47, -0.09))
  let h = head(g, skin, navy)
  h.position.copy(top).add(P(0, 0.194, -0.05))
  segment(g, skin, 0.069)(top, h.position)
  let jerseyTop = jersey(g, blue, navy, white)
  jerseyTop.position.copy(hip)
  jerseyTop.quaternion.setFromUnitVectors(Y, top.clone().sub(hip).normalize())
  jerseyTop.scale.set(0.9, 0.9, 0.94)
  oval(g, navy, 0, hip.y, 0, 0.161, 0.128, 0.118)
  for (let d of [-1, 1]) {
    let H = hip.clone().add(P(0.09 * d, 0, 0)),
      k = P(0.16 * d, sitting ? 0.09 : 0.45, sitting ? -0.58 : -0.14),
      f = P(0.215 * d, sitting ? -0.31 : 0.09, sitting ? -0.65 : 0)
    fit(
      bodyProfile(g, navy, [
        [0, 0.095],
        [0.48, 0.094],
        [0.78, 0.083],
        [1, 0.056],
      ]),
      H,
      k
    )
    fit(
      bodyProfile(g, skin, [
        [0, 0.054],
        [0.3, 0.058],
        [0.75, 0.034],
        [1, 0.034],
      ]),
      k,
      f
    )
    trainer(g, navy, blue, d).position.copy(f)
    let a = top.clone().add(P(0.18 * d, 0, 0)),
      e = a.clone().add(P(0.055 * d, -0.245, -0.08)),
      w = e.clone().add(P(-0.162 * d, -0.149, -0.122))
    oval(g, blue, a.x, a.y, a.z, 0.07, 0.071, 0.078)
    segment(g, blue, 0.07, 0.053)(a, e)
    segment(g, skin, 0.043)(e, w)
    oval(g, skin, ...w.toArray(), 0.043, 0.054, 0.04)
  }
}
for (let i of [-1, 1])
  for (let j of [-1, 1]) official(i * 7.62, j * 19.93, j === 1 ? 0.27 * i : pi - 0.27 * i)
official(9.89, 0.45, pi / 2)
official(-7.85, 0, -pi / 2, true)
const ball = oval(cast, 0xd7ff00, 0, 1, 0, 0.043, 0.043, 0.043)
ball.material.emissive.set(0xb9da00)

export { ball, cast, players, setUniform }
