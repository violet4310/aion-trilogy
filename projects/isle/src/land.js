import * as T from 'three'
import {
  V,
  C,
  sin,
  cos,
  tau,
  abs,
  sqrt,
  min,
  max,
  exp,
  hypot,
  mix,
  smooth,
  clamp,
  random,
  pick,
  batch,
  surface,
} from './model.js'

function coast(x, z) {
  const a = Math.atan2(x, z)
  return (
    (1 - hypot(x / 9.65, z / 7.18)) * 8 +
    0.53 * sin(5 * a + 0.33) +
    0.32 * sin(9 * a - 1) +
    0.18 * sin(16 * a) +
    0.07 * sin(25 * a) +
    0.55 * exp((-x * x) / 6) * smooth(4, 6, z)
  )
}
function field(x, z) {
  const l = hypot(x + 2, z + 1),
    w = hypot(x - 5, z + 1.65)
  let y = 1.67 + 0.18 * sin(x * 1.25 + z * 0.8) + 0.13 * cos(z * 1.25 - x * 0.65) + 0.16 * cos(z * 0.53)
  const box = (cx, cz, a, b) => max(abs(x - cx) - a, abs(z - cz) - b)
  y +=
    1.7 * exp(-((x + 4) ** 2 + (z + 3.6) ** 2) / 7) + 1.1 * exp(-((x - 1.3) ** 2 + (z + 4.3) ** 2) / 5)
  y = mix(y, 4.3, smooth(4.4, 2.1, l + 0.1 * sin(x * 4) * sin(z * 4) * smooth(2.1, 3, l)))
  y = mix(y, 2.8, smooth(3.25, 1.95, w))
  y = mix(y, 2.05, smooth(0.8, 0, box(-5.25, 3, 2.45, 1.4)))
  y = mix(y, 1.85, smooth(0.7, 0, box(3.9, 3, 1.9, 1.25)))
  y = mix(y, 1.55, smooth(0.8, 0, box(0, 6.72, 3.1, 1.4)))
  const d = max(
    coast(x, z),
    min(3.16 - abs(x), 7.78 - z, z - 4),
    min(7.78 - abs(x + 0.08), 4.43 - z, z - 1.55),
  )
  const edge = min(d, (0.934 - hypot(x / 11, z / 8.4)) * 9)
  return y - 1.92 * smooth(0.06, -0.81, edge) - 1.66 * smooth(-0.38, -1.65, edge)
}
const paths = [
  [
    [0, 5.55],
    [0, 4.05],
    [-0.32, 3.38],
    [-1.1, 2.69],
    [-1.49, 1.0],
  ],
  [
    [0, 4.73],
    [-2.4, 4.96],
    [-4.52, 4.75],
    [-4.82, 4.28],
  ],
  [
    [0, 4.73],
    [1.8, 4.87],
    [3.91, 4.62],
    [3.93, 4.1],
  ],
  [
    [-0.12, 3.74],
    [1.22, 2.93],
    [1.51, 1.8],
    [2.3, 1.05],
    [4.92, 0.87],
    [5.11, 0.15],
  ],
  [
    [1.55, 1.73],
    [1.58, 0.06],
    [1.62, -3.5],
    [0.7, -5.1],
    [-2.4, -5.1],
    [-3, -4.93],
  ],
].map((arr) => new T.CatmullRomCurve3(arr.map(([x, z]) => V(x, 0, z))).getSpacedPoints(24))
function dist(x, z) {
  let d = 100
  for (const path of paths)
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        dx = path[i].x - p.x,
        dz = path[i].z - p.z,
        vx = x - p.x,
        vz = z - p.z
      const a = clamp((vx * dx + vz * dz) / (dx * dx + dz * dz))
      d = min(d, (vx - dx * a) ** 2 + (vz - dz * a) ** 2)
    }
  return sqrt(d)
}
export function createLand(scene) {
  const r = random(45678),
    { put, beam, add } = batch()
  const pts = [],
    colors = [],
    ids = []
  const nx = 192,
    nz = 146
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = (i - nx / 2) * 0.122 + r(-0.035, 0.035),
        z = (j - nz / 2) * 0.122 + r(-0.035, 0.035),
        y = field(x, z),
        k = pts.length / 3
      const slope = max(abs(y - field(x + 0.11, z)), abs(y - field(x, z + 0.11)))
      const v = sin(x * 1.5 + z * 0.8) * 0.19 + 0.5 + 0.19 * cos(x * 0.75 - z * 1.35) + r(-0.09, 0.09)
      const c = C('#649f48')
        .lerp(C('#cae369'), v)
        .lerp(C('#567638'), smooth(1.3, 2.9, y) * 0.17)
        .lerp(C('#917f67').lerp(C('#d3b58d'), v), max(smooth(0.09, 0.26, slope), smooth(1.52, 0.88, y)))
        .lerp(C('#615d5b'), smooth(0.75, 0.05, y) * 0.67)
      if (y > 1.15) c.lerp(C('#f3d497'), smooth(0.404, 0.25, dist(x, z) + r(-0.042, 0.042)))
      c.multiplyScalar(r(0.95, 1.03))
      pts.push(x, y, z)
      colors.push(...c.toArray())
      if (i && j && y > -0.95) ids.push(k - nx - 2, k - 1, k, k, k - nx - 1, k - nx - 2)
    }
  surface(scene, pts, colors, ids)
  // Stone steps follow the grade, with a short landing at each turn.
  for (const path of paths) {
    const line = new T.CatmullRomCurve3(path),
      n = Math.ceil(line.getLength() / 0.16)
    for (let i = 0; i < n; i++) {
      const p = line.getPointAt(i / n),
        q = line.getPointAt((i + 1) / n),
        a = field(p.x, p.z),
        b = field(q.x, q.z)
      if (abs(a - b) < 0.045) continue
      put(
        'box',
        pick(r, [0xd9b88c, 0xedd1a2, 0xe5c595]),
        (p.x + q.x) / 2,
        max(a, b) - 0.155,
        (p.z + q.z) / 2,
        0.64,
        0.38,
        0.195,
        Math.atan2(q.x - p.x, q.z - p.z),
      )
    }
  }
  // Slabs of fractured basalt, lighter on the sunlit upper edge
  const rocks = [0x948778, 0x887c73, 0xaca194, 0xbcb2a0, 0xa9957b, 0xd1b891]
  for (let i = 0; i < 550; i++) {
    const a = (i / 550) * tau,
      s = r(0.91, 1.105),
      x = 9.66 * s * sin(a),
      z = 7.2 * s * cos(a),
      y = field(x, z)
    const h = r(0.3, 0.96)
    if (y > 1.48 || y < -1.2) continue
    put(
      'rock',
      pick(r, rocks),
      x,
      max(-0.18, y - h * 0.65),
      z,
      r(0.38, 0.9),
      h,
      r(0.4, 0.76),
      a,
      r(-0.27, 0.27),
      r(-0.38, 0.38),
    )
  }
  for (let i = 0; i < 66; i++) {
    const a = r(0, tau),
      radius = r(1.15, 1.57),
      x = 11 * radius * sin(a),
      z = 8.4 * radius * cos(a),
      h = r(0.16, 1.3) * (0.45 + 0.55 * cos(a * 4 + 0.2) ** 2)
    if ((abs(x) < 5 && z > 0) || (x > 5 && z > 2)) continue
    for (let j = 0; j < 5; j++) {
      const b = h * r(0.31, 1.1)
      put(
        'rock',
        pick(r, rocks),
        x + r(-1, 1) * h,
        -b * 0.23,
        z + r(-1, 1) * h,
        b,
        b * r(0.48, 1.24),
        b * 0.9,
        a,
        r(-0.5, 0.5),
        r(-0.7, 0.7),
      )
    }
  }
  function tree(x, z, h, style) {
    const y = field(x, z)
    put('bough', 0x795333, x, y + 0.22 * h, z, 0.058 * h, 0.63 * h, 0.057 * h)
    if (style === 0) {
      const shade = pick(r, [0x155b47, 0x116b53, 0x317550, 0x15715b, 0x225841])
      for (let i = 0; i < 3; i++) {
        const w = (0.263 - i * 0.049) * h
        put(
          'point',
          C(shade).multiplyScalar(0.86 + i * 0.24),
          x,
          y + h * (0.45 + i * 0.165),
          z,
          w,
          h * 0.49,
          w,
          i * 1.3,
          0.018,
          0.015,
        )
      }
    } else if (style === 1) {
      put(
        'round',
        pick(r, [0x28623e, 0x36824f, 0x1c7050]),
        x,
        y + h * 0.558,
        z,
        h * 0.138,
        h * 0.514,
        h * 0.131,
        r(0, tau),
        0.02,
        r(-0.07, 0.07),
      )
    } else {
      const col = pick(r, [0x6fbc48, 0x58ab47, 0xa2c540, 0x369454, 0x4c9f40, 0x76b938, 0x479a47])
      for (let i = 0; i < 5; i++) {
        const a = i * 1.67,
          w = r(0.2, 0.28) * h
        put(
          'rock',
          C(col).multiplyScalar(0.78 + i * 0.1),
          x + sin(a) * h * 0.17,
          y + h * (0.54 + 0.064 * i),
          z + cos(a) * h * 0.17,
          w,
          w * 1.04,
          w,
          a,
          r(-1, 1),
        )
      }
    }
  }
  function vacant(x, z) {
    return (
      hypot(x + 2, z + 1) > 2.15 &&
      hypot(x - 5, z + 1.65) > 2.04 &&
      !(z > 1.4 && z < 4.52 && ((x < -2.72 && x > -7.8) || (x > 1.86 && x < 5.92))) &&
      !(abs(x) < 3.29 && z > 5.15) &&
      dist(x, z) > 0.49 &&
      field(x, z) > 1.32 &&
      hypot(x / 11, z / 8.4) < 0.876
    )
  }
  const trees = []
  for (let i = 0; i < 870; i++) {
    const x = r(-9.5, 9.5),
      z = r(-6.85, 6.85)
    if (!vacant(x, z) || trees.some((p) => hypot(p.x - x, p.z - z) < 0.72) || (abs(x) < 1.82 && z > 0))
      continue
    const h = r(0.82, 2.34) * (z > 1 ? 0.77 : 1)
    tree(x, z, h, z < -2 ? pick(r, [0, 0, 0, 1, 2]) : pick(r, [0, 1, 1, 2, 2, 2]))
    trees.push({ x, z })
  }
  const leaf = [0x43883b, 0x52a44e, 0x7fb641, 0x99c846, 0x659833, 0x448e56]
  for (let i = 0; i < 1600; i++) {
    const x = r(-9.7, 9.7),
      z = r(-6.8, 6.8)
    if (!vacant(x, z)) continue
    const y = field(x, z),
      s = r(0.09, 0.325)
    if (r() < 0.45)
      put('gem', pick(r, leaf), x, y + s * 0.21, z, s, s * r(0.65, 1.33), s, r(0, 6), 0.2, 0.35)
    else
      for (let j = 0; j < 4; j++) {
        const u = x + r(-0.13, 0.13),
          v = z + r(-0.13, 0.13),
          h = r(0.08, 0.22),
          b = field(u, v)
        put(
          'tri',
          pick(r, leaf),
          u,
          b + 0.23 * h,
          v,
          0.035,
          h * 1.55,
          0.035,
          0,
          r(-0.38, 0.38),
          r(-0.38, 0.38),
        )
        if (r() < 0.48)
          put(
            'gem',
            pick(r, [0xfffae7, 0xfffadc, 0xffc531, 0xff8050, 0xe493f1]),
            u,
            b + h * 0.93,
            v,
            0.042,
            0.033,
            0.04,
          )
      }
  }
  // Footbridge and boat landing on the west shore
  const wood = 0x9d603b
  for (let i = 0; i < 32; i++) {
    const z = 6.28 + i * 0.18
    put(
      'box',
      pick(r, [0xc8915b, 0xb77b4c, 0xefbc7a, 0xd7a06b]),
      -4.95,
      0.46,
      z,
      i < 23 ? 1.14 : 2.66,
      0.12,
      0.166,
    )
    if (i % 5 === 1 || i === 23)
      for (let s of [-1, 1]) {
        const x = -4.95 + s * (i < 23 ? 0.49 : 1.25)
        put('log', wood, x, 0.29, z, 0.078, 1.15, 0.078)
        put('log', 0xf3d9a7, x, 0.834, z, 0.087, 0.09, 0.087)
        if (i >= 6 && i <= 21) beam(V(x, 0.75, z), V(x, 0.75, z - 0.9), 0.027, 0xf3d9a7)
      }
  }
  for (let i = 0; i < 4; i++)
    put(
      'box',
      wood,
      -5.64 + r(-0.28, 0.28),
      0.68 + (i === 3 ? 0.32 : 0),
      11 + r(-0.24, 0.24),
      0.36,
      0.34,
      0.4,
      r(-1, 1),
    )
  add(scene)
  // An unlit map shares the same shoreline with the water shader.
  const n = 384,
    data = new Uint8Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      data[j * n + i] = clamp(0.5 - field((i / n - 0.5) * 40, (j / n - 0.5) * 40) * 0.21) * 255
  const tex = new T.DataTexture(data, n, n, T.RedFormat)
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
