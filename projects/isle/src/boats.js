import * as T from 'three'
import { V, C, PI, sin, cos, mix, smooth, batch, surface, glow } from './model.js'

const red = 0xed5032,
  navy = 0x183b52,
  teal = 0x148586,
  white = 0xfff5d9,
  brass = 0xffbd56
const oak = 0xb4773b,
  rope = 0x524739
const sides = [-1, 1]

// The hull is lofted from horizontal waterlines. Local +X points toward the bow.
function sloop() {
  const boat = new T.Group(),
    b = batch()
  const vertices = [],
    colors = [],
    indices = []
  function quad(a, b, c, d, paint) {
    const offset = vertices.length / 3,
      rgb = C(paint)
    for (const p of [a, b, c, d]) {
      vertices.push(...p)
      colors.push(rgb.r, rgb.g, rgb.b)
    }
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }
  const stations = [
    [-1.135, 0.221],
    [-1.036, 0.286],
    [-0.714, 0.362],
    [-0.316, 0.401],
    [0.133, 0.399],
    [0.507, 0.327],
    [0.877, 0.191],
    [1.202, 0.009],
  ]
  const layers = [
    [-0.217, 0.7, 0.15],
    [-0.05, 0.926, 0.89, red],
    [0.027, 0.952, 0.93, red],
    [0.142, 0.993, 0.986, teal],
    [0.179, 0.998, 1, brass],
    [0.277, 1, 1, white],
    [0.309, 1, 1.04, navy],
    [0.323, 1, 1.039, oak],
  ]
  function section(i, j, s) {
    const [x, w] = stations[i],
      [y, k, d] = layers[j]
    return [x * k, y + 0.048 * x * x * (x > 0 ? 1.33 : 0.72), s * w * d]
  }
  for (let j = 1; j < layers.length; j++) {
    const col = layers[j][3]
    for (const i of [0, 7])
      quad(section(i, j - 1, -1), section(i, j - 1, 1), section(i, j, 1), section(i, j, -1), col)
    for (let i = 1; i < stations.length; i++)
      for (const s of sides) {
        quad(section(i - 1, j - 1, s), section(i, j - 1, s), section(i, j, s), section(i - 1, j, s), col)
      }
  }
  for (let i = 1; i <= 7; i++) {
    const deck = (j, s) => section(j, 7, s)
    quad(deck(i - 1, -1), deck(i, -1), deck(i, 1), deck(i - 1, 1), 0xd5a264)
    for (const s of sides) {
      const a = V(...deck(i - 1, s)),
        c = V(...deck(i, s)),
        rise = V(0, 0.116, 0)
      b.beam(a, c, 0.018, white)
      b.beam(c, c.clone().add(rise), 0.008, navy)
      if (i === 1) b.beam(a, a.clone().add(rise), 0.008, navy)
      b.beam(a.add(rise), c.add(rise), 0.006, white)
    }
  }

  // A curved mainsail and jib, assembled in narrow bands of dyed sailcloth.
  for (const jib of [false, true]) {
    function panel(u, v) {
      const chord = (1 - v) * (jib ? 0.937 : 1.064) * (1 + 0.22 * v)
      const x = jib ? 0.208 + (1 - u) * chord : 0.117 - u * chord
      const y = mix(jib ? 0.676 - u * 0.147 : 0.81 + 0.09 * u, jib ? 2.309 : 2.519, v)
      const billow = chord * (0.162 * sin(PI * u) + 0.103 * u) * (0.93 + 0.33 * sin(v * PI))
      return [x, y, billow]
    }
    const strips = jib
      ? [
          [0, 0.044, teal],
          [0.044, 0.082, white],
          [0.082, 0.114, teal],
          [0.114, 0.66, white],
          [0.66, 1, 0xffecc6],
        ]
      : [
          [0, 0.04, teal],
          [0.04, 0.63, white],
          [0.63, 0.757, red],
          [0.757, 0.812, white],
          [0.812, 0.858, red],
          [0.858, 1, white],
        ]
    for (const [lo, hi, colour] of strips) {
      const rows = Math.ceil((hi - lo) * 16)
      for (let i = 0; i < rows; i++) {
        const a = mix(lo, hi, i / rows),
          d = mix(lo, hi, (i + 1) / rows)
        for (let j = 0; j < 10; j++) {
          const u = j / 10,
            v = (j + 1) / 10
          quad(panel(u, a), panel(v, a), panel(v, d), panel(u, d), colour)
        }
      }
    }
    for (const f of [0.19, 0.354, 0.508]) {
      for (let i = 0; i < 8; i++)
        b.beam(V(...panel(i / 8, f)), V(...panel((i + 1) / 8, f)), 0.004, 0xdfc998)
    }
  }
  const shell = surface(
    boat,
    vertices,
    colors,
    indices,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
  const mast = V(0.166, 2.617, 0)
  b.beam(V(0.166, 0.316, 0), mast, 0.027, oak)
  b.put('log', brass, 0.166, 2.703, 0, 0.048, 0.018, 0.048)
  b.beam(V(0.15, 0.779, 0), V(-1.024, 0.868, 0.119), 0.024, oak)
  b.beam(V(0.166, 2.339, 0), V(1.266, 0.4, 0), 0.008, rope)
  b.beam(V(0.977, 0.376, 0), V(1.321, 0.408, 0), 0.022, oak)
  b.beam(mast, V(-1.105, 0.379, -0.148), 0.007, rope)
  b.beam(V(-0.993, 0.851, 0.1), V(-0.744, 0.376, 0.031), 0.006, white)
  for (const s of sides) {
    b.beam(V(-0.31, 0.349, s * 0.389), V(0.166, 2.239, 0), 0.005, rope)
    b.beam(V(0.204, 0.527, 0.103), V(-0.308, 0.414, s * 0.374), 0.005, white)
    for (const x of [-0.407, 0.474]) {
      const z = s * (x > 0 ? 0.338 : 0.406)
      b.beam(V(x, 0.449, z), V(x, 0.256, z * 1.058), 0.006, white)
      b.put('round', white, x, 0.221, z * 1.063, 0.064, 0.115, 0.063)
      b.put('log', red, x, 0.221, z * 1.063, 0.066, 0.041, 0.067)
    }
  }
  b.put('box', white, 0.031, 0.461, 0, 0.786, 0.273, 0.517)
  b.put('box', navy, 0.031, 0.58, 0, 0.863, 0.052, 0.553)
  b.put('box', white, 0.031, 0.613, 0, 0.866, 0.031, 0.557)
  b.put('box', teal, 0.327, 0.658, 0, 0.137, 0.059, 0.334)
  b.put('box', oak, -0.385, 0.472, 0, 0.065, 0.241, 0.212)
  b.put('box', teal, -0.835, 0.374, -0.132, 0.466, 0.092, 0.208)
  const windows = batch()
  windows.put('log', 0xffffff, 0.166, 2.659, 0, 0.038, 0.099, 0.038)
  for (const s of sides)
    for (const x of [-0.189, 0.03, 0.251]) {
      b.put('log', navy, x, 0.455, s * 0.258, 0.083, 0.023, 0.083, 0, PI / 2)
      windows.put('log', 0xffffff, x, 0.455, s * 0.276, 0.062, 0.014, 0.062, 0, PI / 2)
    }
  const lights = new T.MeshLambertMaterial({ color: 0x42717a, emissive: 0xffae47 })
  windows.add(boat, false, lights)

  // The skipper wears a striped jersey under a yellow southwester.
  const x = -0.817,
    z = 0.19
  for (const s of sides) {
    b.put('box', navy, x, 0.412, z + s * 0.036, 0.053, 0.139, 0.045)
    b.beam(V(x, 0.548, z + s * 0.061), V(x + 0.128, 0.483, z + s * 0.085), 0.022, white)
    b.put('gem', 0xeeae7c, x + 0.132, 0.483, z + s * 0.085, 0.029, 0.032, 0.029)
  }
  b.put('log', white, x, 0.529, z, 0.069, 0.148, 0.069)
  for (let i = 0; i < 3; i++) b.put('log', teal, x, 0.479 + 0.041 * i, z, 0.073, 0.019, 0.073)
  b.put('round', 0xf2ab76, x, 0.661, z, 0.093, 0.103, 0.091)
  b.put('log', brass, x, 0.725, z, 0.119, 0.024, 0.119)
  b.put('round', brass, x, 0.744, z, 0.084, 0.066, 0.083)
  for (const s of sides) b.put('gem', navy, x + 0.081, 0.672, z + s * 0.032, 0.009, 0.011, 0.011)
  b.beam(V(x + 0.112, 0.467, z), V(x - 0.26, 0.394, 0), 0.018, oak)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    b.put(
      'box',
      i % 3 ? red : white,
      -1.164,
      0.308 + 0.098 * sin(a),
      0.098 * cos(a),
      0.046,
      0.061,
      0.051,
      0,
      -a,
    )
  }
  b.add(boat)
  const flag = new T.Mesh(
    new T.PlaneGeometry(0.449, 0.157, 8, 1).translate(-0.224, 0, 0),
    new T.MeshLambertMaterial({ color: red, side: T.DoubleSide }),
  )
  flag.position.set(0.161, 2.593, 0)
  const p = flag.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + p.getX(i) * 2.23))
  const lamp = new T.Sprite(
    new T.SpriteMaterial({
      map: glow(),
      color: 0xffc464,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  lamp.scale.setScalar(0.94)
  lamp.position.set(0.167, 2.683, 0)
  boat.add(flag, lamp)
  return {
    boat,
    shell,
    trim(t, night) {
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        p.setZ(i, x * 0.223 * sin(15 * x + 6 * t))
      }
      p.needsUpdate = true
      flag.geometry.computeVertexNormals()
      lights.emissiveIntensity = night * 1.69
      lamp.material.opacity = night
    },
  }
}

// Successive waterline samples follow the boat's actual curved course.
function wake(scene, path) {
  const n = 76,
    points = [],
    colors = [],
    indices = []
  for (let j = 0; j < 5; j++)
    for (let i = 0; i <= n; i++) {
      const k = points.length / 3
      points.push(0, 0.022, 0, 0, 0.022, 0)
      colors.push(1, 1, 1, 0, 1, 1, 1, 0)
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  const p = new T.Float32BufferAttribute(points, 3),
    col = new T.Float32BufferAttribute(colors, 4)
  geo.setAttribute('position', p)
  geo.setAttribute('color', col)
  const mat = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  const streaks = new T.Mesh(geo, mat)
  streaks.name = '尾迹'
  streaks.frustumCulled = false
  scene.add(streaks)
  const length = path.getLength(),
    a = V(),
    b = V()
  const ice = C(0xf3fffe),
    glowBlue = C(0x66ffe7)
  return (u, t, night) => {
    mat.color.copy(ice).lerp(glowBlue, night)
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        fromBow = f * 5.54,
        v = (1 + u + (1 - fromBow) / length) % 1
      path.getPointAt(v, a)
      path.getPointAt((v + 0.0001) % 1, b)
      b.sub(a).normalize()
      for (let j = 0; j < 5; j++) {
        const k = 2 * ((n + 1) * j + i),
          s = j % 2 === 0 ? 1 : -1
        const wave = sin(f * 41 - t * 3.5 + 2 * j) + 0.62 * cos(f * 63 - t * 4.9 - j)
        const center = j === 4
        const span = center
          ? 0.052 * wave
          : s * (0.43 * smooth(0, 0.235, f) + f * (j < 2 ? 0.98 : 0.535) + 0.045 * wave)
        const width =
          (center ? 0.23 : j < 2 ? 0.064 : 0.034) *
          (0.86 + 0.259 * wave) *
          smooth(0, 0.103, f) *
          (1 - 0.38 * f)
        const opacity =
          (center ? 0.394 : j < 2 ? 0.884 : 0.545) *
          smooth(center ? 0.312 : 0, center ? 0.452 : 0.065, f) *
          (1 - smooth(0.24, 1, f)) *
          smooth(-1.19, 0.34, wave + 0.38)
        for (let h = 0; h <= 1; h++) {
          const off = span + width * (h ? 1 : -1)
          p.setXYZ(k + h, a.x - b.z * off, 0.021 + j * 0.001, a.z + b.x * off)
          col.setW(k + h, opacity)
        }
      }
    }
    col.needsUpdate = p.needsUpdate = true
  }
}

export function createBoats(scene) {
  const { boat, shell, trim } = sloop()
  boat.name = '小帆船'
  scene.add(boat)
  // The outer legs give the boat room to round the reefs and the landing pier.
  const path = new T.CatmullRomCurve3(
    [
      [10.9, 8],
      [15.47, 5.47],
      [19.068, 1.176],
      [19.047, -4.167],
      [14.47, -10.711],
      [7.1, -14.6],
      [-2.5, -15.35],
      [-12.3, -12.5],
      [-18.9, -4.4],
      [-18.83, 4.44],
      [-14.54, 11.164],
      [-7.24, 14.96],
      [0.72, 13.95],
      [6.5, 11.91],
    ].map(([x, z]) => V(x, 0, z)),
    true,
  )
  path.arcLengthDivisions = 512
  const direction = V(),
    drawWake = wake(scene, path)
  const fleet = [
    [-2.411, 38, 0.62],
    [-3.005, 48, 0.83],
    [-1.91, 44, 0.52],
    [2.831, 40, 0.673],
    [0.42, 52, 0.77],
  ].map(([angle, radius, size]) => {
    const hull = shell.clone()
    hull.name = '远帆'
    hull.castShadow = hull.receiveShadow = false
    hull.scale.setScalar(size)
    scene.add(hull)
    return { hull, angle, radius }
  })
  function update(t, night) {
    const u = (t / 224) % 1
    path.getPointAt(u, boat.position)
    path.getTangentAt(u, direction)
    boat.position.y = 0.022 * sin(t * 2.23) + 0.016 * sin(t * 1.67)
    boat.rotation.set(
      0.057 * sin(t * 1.404) + 0.055,
      -Math.atan2(direction.z, direction.x),
      0.039 * sin(t * 1.671),
      'YXZ',
    )
    trim(t, night)
    drawWake(u, t, night)
    for (const { hull, angle, radius } of fleet) {
      const a = angle + 0.0043 * t
      hull.position.set(radius * sin(a), 0.026 * sin(t * 2 + angle), radius * cos(a))
      hull.rotation.set(0.086 * sin(t * 1.38 + angle), a + 0.074, 0, 'YXZ')
    }
  }
  update(0, 0)
  return { update }
}
