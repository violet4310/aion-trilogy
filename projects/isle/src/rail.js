// Local x is forward along the train. Local z points away from the island.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow } from './model.js'

const V = THREE.Vector3,
  Y = new V(0, 1, 0)
const { sin, cos, PI } = Math
const both = [-1, 1]
const railTop = 1.64
const curve = new THREE.EllipseCurve(0, 0, 8.4, 11)
curve.arcLengthDivisions = 1024
const loop = curve.getLength()

// Arc length is used throughout, including the sleeper spacing and wheelbase.
function frame(distance) {
  const a = curve.getUtoTmapping(THREE.MathUtils.euclideanModulo(distance, loop) / loop) * 2 * PI
  const angle = Math.atan2(8.4 * sin(a), 11 * cos(a))
  const x = 11 * sin(a),
    z = 8.4 * cos(a)
  const c = cos(angle),
    s = sin(angle)
  return { angle, at: (y, d = 0) => new V(x + d * s, y, z + d * c) }
}

const unit = new THREE.BoxGeometry()
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 12)
const palette = new Map()
function color(value) {
  if (!palette.has(value)) palette.set(value, new THREE.Color(value))
  return palette.get(value)
}

// Batch by material, so viaduct, track and all their fittings share one draw.
class Batch {
  positions = []
  normals = []
  indices = []
  colors = []

  quad(a, b, c, d, paint) {
    const start = this.positions.length / 3
    const normal = new THREE.Triangle(a, b, c).getNormal(new V())
    for (const p of [a, b, c, d]) {
      this.positions.push(p.x, p.y, p.z)
      this.normals.push(normal.x, normal.y, normal.z)
      color(paint).toArray(this.colors, this.colors.length)
    }
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }

  add(shape, paint, origin, size, rotation) {
    const { position, normal } = shape.attributes
    const start = this.positions.length / 3
    const v = new V()
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).multiply(size).applyQuaternion(rotation).add(origin)
      this.positions.push(v.x, v.y, v.z)
      v.fromBufferAttribute(normal, i).divide(size).normalize().applyQuaternion(rotation)
      this.normals.push(v.x, v.y, v.z)
      color(paint).toArray(this.colors, this.colors.length)
    }
    if (shape.index) for (const i of shape.index.array) this.indices.push(start + i)
    else for (let i = 0; i < position.count; i++) this.indices.push(start + i)
  }

  box(paint, p, w, h, d, angle = 0) {
    this.add(unit, paint, p, new V(w, h, d), new THREE.Quaternion().setFromAxisAngle(Y, angle))
  }

  rod(paint, a, b, r, square = false) {
    const axis = b.clone().sub(a)
    const size = new V(r, axis.length(), r)
    this.add(
      square ? unit : cylinder,
      paint,
      a.clone().lerp(b, 0.5),
      size,
      new THREE.Quaternion().setFromUnitVectors(Y, axis.normalize()),
    )
  }

  attach(parent, material, shadow = true) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.indices)
    const mesh = new THREE.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = shadow
    parent.add(mesh)
    return mesh
  }
}

const iron = 0x354853,
  steel = 0x6a8282,
  stone = 0xb19c84,
  limestone = 0xe1c9a5
const spans = 24,
  pitch = loop / spans
function viaduct(b) {
  // The soffit, spandrel and ring stones follow a common elliptical arch.
  const arc = (mid, a, r = 0) => {
    const f = frame(mid - (0.98 + r) * cos(a))
    const y = 0.355 + (0.845 + r) * sin(a)
    return (z) => f.at(y, z)
  }
  for (let k = 0; k < spans; k++) {
    const s = k * pitch
    const n = 13
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n,
        c = ((i + 1) * PI) / n
      const left = arc(s, a),
        right = arc(s, c)
      b.quad(left(-0.5), right(-0.5), right(0.5), left(0.5), 0x816f63)
      const key = i === 6
      const r = key ? 0.145 : 0.113
      const tone = key ? 0xf5ddba : [0xcdb394, limestone, 0xe8caa5, 0xd8bf9f][i % 4]
      for (const j of both) {
        const lo = left(j * 0.5),
          hi = right(j * 0.5)
        b.quad(lo, hi, hi.clone().setY(1.37), lo.clone().setY(1.37), stone)
        const z = (key ? 0.542 : 0.522) * j
        const A = arc(s, a + 0.006)(z),
          B = arc(s, c - 0.006)(z)
        const C = arc(s, c - 0.006, r)(z),
          D = arc(s, a + 0.006, r)(z)
        b.quad(A, B, C, D, tone)
        b.quad(A, B, right(0.5 * j), left(0.5 * j), 0x968574)
        b.quad(C, D, arc(s, a, r)(0.5 * j), arc(s, c, r)(0.5 * j), limestone)
      }
    }

    const pier = frame(s + pitch / 2)
    const L = frame(s + 0.98),
      R = frame(s + pitch - 0.98)
    for (const j of both) {
      const z = 0.5 * j
      b.quad(L.at(-0.22, z), R.at(-0.22, z), R.at(1.37, z), L.at(1.37, z), stone)
      const edge = j === 1 ? L : R
      b.quad(
        edge.at(-0.22, -0.5),
        edge.at(0.355, -0.5),
        edge.at(0.355, 0.5),
        edge.at(-0.22, 0.5),
        0x948678,
      )
      // Dressed stone buttress, corbel and tide-stained foot.
      b.box(0xc2ab8e, pier.at(0.79, 0.51 * j), 0.255, 1, 0.093, pier.angle)
      b.box(limestone, pier.at(1.29, 0.51 * j), 0.33, 0.113, 0.15, pier.angle)
    }
    b.box(0x817a70, pier.at(-0.04), 0.775, 0.42, 1.23, pier.angle)
    b.box(0xb7a58d, pier.at(0.184), 0.746, 0.091, 1.196, pier.angle)
    b.box(limestone, pier.at(0.344), 0.69, 0.096, 1.15, pier.angle)
  }
}

// Sweep a rectangular section along the line, so the rails stay continuous
// on tight bends. Both sides of the bridge can be seen from the water.
function track(b) {
  const lamps = new Batch(),
    signals = []
  viaduct(b)
  const count = spans * 10
  const edge = Array.from({ length: count + 1 }, (_, i) => frame((i * loop) / count))
  function strip(left, right, bottom, top, side, surface = side, cap = false) {
    for (let i = 0; i < count; i++) {
      const a = edge[i].at,
        c = edge[i + 1].at
      b.quad(a(bottom, left), a(top, left), c(top, left), c(bottom, left), side)
      b.quad(a(bottom, right), c(bottom, right), c(top, right), a(top, right), side)
      b.quad(a(top, right), c(top, right), c(top, left), a(top, left), surface)
      if (cap) b.quad(a(bottom, left), c(bottom, left), c(bottom, right), a(bottom, right), side)
    }
  }
  strip(-0.586, 0.586, 1.347, 1.425, 0x927f6e, stone, true)
  strip(-0.615, 0.615, 1.419, 1.55, limestone, 0x8c837a, true)
  strip(-0.434, 0.434, 1.55, 1.56, 0x71635b)
  for (const j of both) {
    const z = 0.207 * j
    strip(z - 0.02, z + 0.02, 1.591, railTop, iron, 0xc8d6ce, true)
  }
  for (let i = 0; i < count; i++) {
    const { at, angle } = edge[i]
    b.box(i % 3 ? 0x705445 : 0x886a54, at(1.575), 0.117, 0.047, 0.686, angle)
    if (i % 2 === 0) b.box(iron, at(1.685, 0.574), 0.038, 0.294, 0.038, angle)
  }
  // Low sea-side guard rail. The island side is clear for the station.
  strip(0.556, 0.593, 1.805, 1.843, 0x456267, 0x8c9e91, true)
  strip(0.566, 0.582, 1.675, 1.696, steel)

  // Light catenary masts on the island side with a clear span over the station.
  const gap = loop / 16
  for (let i = 1; i < 16; i++) {
    const { at, angle } = frame(gap * i)
    const beam = (y, z, w, h, d, c) => b.box(c, at(y, z), w, h, d, angle)
    beam(2.335, -0.568, 0.055, 1.594, 0.055, iron)
    beam(1.705, -0.568, 0.116, 0.332, 0.122, stone)
    beam(2.96, -0.225, 0.042, 0.046, 0.81, iron)
    beam(3.135, -0.568, 0.068, 0.042, 0.068, limestone)
    b.rod(steel, at(2.667, -0.561), at(2.961, -0.183), 0.025, true)
    for (const y of [2.885, 2.927]) beam(y, 0, 0.068, 0.031, 0.087, limestone)
    if (i % 4 === 1) {
      beam(2.37, -0.586, 0.126, 0.406, 0.166, iron)
      const lenses = []
      for (let n = 0; n < 3; n++) {
        const a = at(2.487 - n * 0.117, -0.586)
        const p = new V(cos(angle), 0, -sin(angle)).multiplyScalar(0.075)
        const start = lamps.colors.length / 3
        lamps.rod(0x192e35, a, a.clone().sub(p), 0.048)
        lenses.push([start, lamps.colors.length / 3])
      }
      signals.push({ distance: gap * i, lenses })
      beam(1.94, -0.568, 0.07, 0.13, 0.07, 0xffb644)
    }
  }
  strip(-0.006, 0.006, 2.853, 2.866, 0x536666)
  return { lamps, signals }
}

// The protected block stays red until the tail has passed, then amber.
function updateSignals(signals, colors, distance) {
  for (const signal of signals) {
    const passed = THREE.MathUtils.euclideanModulo(distance + 1.15 - signal.distance, loop)
    const state = passed < loop / 4 ? 0 : passed < loop / 2 ? 1 : 2
    if (state === signal.state) continue
    signal.state = state
    signal.lenses.forEach(([from, to], n) => {
      const c = color(n === state ? [0xff5431, 0xffb638, 0x61ffad][n] : 0x12252b)
      for (let i = from; i < to; i++) colors.setXYZ(i, c.r, c.g, c.b)
    })
    colors.needsUpdate = true
  }
}

// Painted enamel destination plate.
function nameboard() {
  if (typeof document === 'undefined') return null
  const el = document.createElement('canvas')
  el.width = 512
  el.height = 156
  const ctx = el.getContext('2d')
  ctx.fillStyle = '#122f35'
  ctx.fillRect(0, 0, el.width, el.height)
  ctx.fillStyle = '#ffefd1'
  ctx.textAlign = 'center'
  ctx.font = '700 98px "PingFang SC", sans-serif'
  ctx.fillText('洄 声 岛', 256, 97)
  ctx.font = '700 35px sans-serif'
  ctx.fillText('E C H O    I S L E', 256, 142)
  const map = new THREE.CanvasTexture(el)
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map, toneMapped: false })
}

const ivory = 0xfff0ce,
  yellow = 0xffb41c,
  tangerine = 0xe36927,
  rim = 0x20363f
function buildCar(parent, front, bodyMat, glassMat, lightsMat, sign) {
  const root = new THREE.Group()
  parent.add(root)
  const car = new THREE.Group()
  car.position.y = -0.55
  if (!front) car.rotation.y = PI
  root.add(car)

  const body = new Batch(),
    glass = new Batch(),
    lights = new Batch()
  const cube = (c, x, y, z, w, h, d) => body.box(c, new V(x, y, z), w, h, d)
  const rounded = (c, x, y, z, w, h, d, r) =>
    body.add(
      new RoundedBoxGeometry(w, h, d, 2, r),
      c,
      new V(x, y, z),
      new V(1, 1, 1),
      new THREE.Quaternion(),
    )
  const strut = (c, a, b, r) => body.rod(c, new V(...a), new V(...b), r)

  // Running gear. The wheels sit on the chord between the two bogie centres.
  rounded(iron, 0, 0.173, 0, 2.2, 0.107, 0.738, 0.043)
  for (const j of both) {
    const center = j * 0.712
    cube(rim, center, 0.107, 0, 0.51, 0.099, 0.477)
    for (const x of [center - 0.134, center + 0.134]) {
      strut(iron, [x, 0.078, -0.256], [x, 0.078, 0.256], 0.078)
      strut(steel, [x, 0.078, -0.28], [x, 0.078, 0.28], 0.043)
    }
    cube(iron, 0, 0.09, j * 0.195, 0.665, 0.123, 0.146)
    for (let i = -2; i <= 2; i++) cube(steel, i * 0.11, 0.09, j * 0.274, 0.016, 0.083, 0.018)
  }

  // Enameled waist stripe and gently rounded roof.
  rounded(yellow, 0, 0.531, 0, 2.24, 0.707, 0.799, 0.088)
  rounded(ivory, 0, 0.681, 0, 2.245, 0.409, 0.804, 0.072)
  rounded(0x617377, 0, 0.889, 0, 2.274, 0.092, 0.828, 0.046)
  rounded(0xd4d4c1, 0, 0.927, 0, 2.262, 0.113, 0.81, 0.055)
  rounded(0xf7edce, 0.02, 0.977, 0, 2.11, 0.042, 0.633, 0.021)

  for (const j of both) {
    cube(tangerine, 0, 0.249, j * 0.398, 2.1, 0.038, 0.007)
    cube(tangerine, 0, 0.464, j * 0.4, 2.12, 0.03, 0.013)
    cube(0xf59425, 0, 0.845, j * 0.399, 2.108, 0.039, 0.014)
    for (let i = -3; i <= 3; i++) cube(0xadb6ac, i * 0.29, 0.973, 0.333 * j, 0.018, 0.027, 0.111)

    // A pair of recessed passenger doors each side.
    for (const x of [-0.812, 0.812]) {
      cube(rim, x, 0.523, 0.401 * j, 0.334, 0.627, 0.014)
      cube(yellow, x, 0.522, 0.407 * j, 0.309, 0.602, 0.013)
      cube(iron, x, 0.66, 0.415 * j, 0.239, 0.26, 0.016)
      glass.box(0xffffff, new V(x, 0.66, 0.424 * j), 0.206, 0.226, 0.006)
      cube(ivory, x, 0.436, 0.415 * j, 0.306, 0.032, 0.01)
      cube(steel, x, 0.204, 0.406 * j, 0.342, 0.037, 0.059)
      cube(iron, x + 0.11, 0.349, 0.422 * j, 0.023, 0.095, 0.018)
      cube(0xf5d7a9, x, 0.704, 0.427 * j, 0.213, 0.016, 0.009)
    }

    // Four double-hung windows with slim frames and painted sill.
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.309
      cube(rim, x, 0.657, j * 0.405, 0.286, 0.275, 0.013)
      glass.box(i % 2 ? 0xfbffff : 0xe7f6f1, new V(x, 0.657, j * 0.413), 0.253, 0.241, 0.005)
      cube(steel, x, 0.719, 0.416 * j, 0.263, 0.015, 0.009)
      cube(0xfad095, x, 0.51, 0.412 * j, 0.303, 0.015, 0.016)
    }
    // Sun-and-sea roundel on both flanks.
    strut(tangerine, [0, 0.351, 0.399 * j], [0, 0.351, 0.411 * j], 0.083)
    strut(ivory, [0, 0.351, 0.411 * j], [0, 0.351, 0.414 * j], 0.061)
    for (const y of [0.325, 0.361]) cube(ivory, 0, y, j * 0.417, y > 0.35 ? 0.437 : 0.319, 0.017, 0.01)

    // Three-piece windscreen and twin headlamps in chrome bezels.
    cube(iron, 1.119, 0.642, 0.217 * j, 0.022, 0.248, 0.214)
    glass.box(0xf2fffd, new V(1.133, 0.642, 0.217 * j), 0.007, 0.216, 0.184)
    strut(rim, [1.141, 0.526, 0.24 * j], [1.141, 0.615, 0.182 * j], 0.008)
    strut(rim, [1.108, 0.368, 0.266 * j], [1.145, 0.368, 0.266 * j], 0.08)
    strut(0xd7d2bd, [1.145, 0.368, 0.266 * j], [1.154, 0.368, 0.266 * j], 0.067)
    lights.rod(
      front ? 0xfff2bc : 0xff391d,
      new V(1.154, 0.368, 0.266 * j),
      new V(1.166, 0.368, 0.266 * j),
      0.052,
    )
    cube(iron, 1.126, 0.161, 0.223 * j, 0.061, 0.085, 0.186)
    cube(0xccd4c0, 1.158, 0.167, 0.223 * j, 0.008, 0.031, 0.155)
  }
  cube(rim, 1.124, 0.639, 0, 0.023, 0.255, 0.178)
  glass.box(0xd6edee, new V(1.14, 0.639, 0), 0.011, 0.222, 0.149)
  cube(tangerine, 1.12, 0.462, 0, 0.011, 0.033, 0.677)
  cube(iron, 1.12, 0.824, 0, 0.063, 0.117, 0.371)
  if (sign) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.342, 0.104), sign)
    plate.rotation.y = PI / 2
    plate.position.set(1.153, 0.824, 0)
    car.add(plate)
  }
  strut(tangerine, [1.12, 0.343, 0], [1.134, 0.343, 0], 0.099)
  strut(ivory, [1.134, 0.343, 0], [1.141, 0.343, 0], 0.077)
  cube(tangerine, 1.145, 0.345, 0, 0.009, 0.036, 0.168)
  cube(rim, 1.128, 0.109, 0, 0.193, 0.067, 0.106)
  cube(0x243d43, -1.148, 0.5, 0, 0.089, 0.538, 0.417)
  cube(iron, -1.18, 0.148, 0, 0.274, 0.062, 0.229)

  // Ribbed ventilators and a sprung diamond pantograph.
  for (const x of [0.479, -0.113]) {
    rounded(0x91a3a0, x, 1.023, 0, 0.431, 0.076, 0.417, 0.034)
    for (let i = -3; i <= 3; i++) cube(0xd6dfcf, x + 0.05 * i, 1.066, 0, 0.021, 0.013, 0.304)
  }
  for (const j of both) {
    const z = j * 0.119
    cube(iron, -0.711, 1.014, z, 0.506, 0.041, 0.059)
    if (front) {
      for (const s of both) {
        strut(iron, [-0.708, 1.036, z], [-0.708 + 0.228 * s, 1.119, z], 0.013)
        strut(iron, [-0.708 + 0.228 * s, 1.119, z], [-0.708, 1.197, z], 0.011)
      }
    } else cube(0xc9d2c5, -0.711, 1.049, z, 0.431, 0.055, 0.099)
  }
  if (front) cube(steel, -0.708, 1.206, 0, 0.059, 0.028, 0.479)
  body.attach(car, bodyMat)
  glass.attach(car, glassMat, false)
  lights.attach(car, lightsMat, false)
  return root
}

// Place each car between its axles rather than on the tangent, keeping the
// wheels aligned with the track even where the line turns sharply.
function pose(car, distance) {
  const a = frame(distance - 0.712).at(railTop + 0.55)
  const b = frame(distance + 0.712).at(railTop + 0.55)
  car.position.lerpVectors(a, b, 0.5)
  car.rotation.y = Math.atan2(a.z - b.z, b.x - a.x)
}

function headlights(scene, train) {
  if (typeof document === 'undefined') return () => {}
  const options = {
    map: glow(),
    color: 0xffcf80,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }
  const lens = new THREE.SpriteMaterial(options)
  for (const j of both) {
    const bulb = new THREE.Sprite(lens)
    bulb.position.set(1.19, -0.182, j * 0.266)
    bulb.scale.setScalar(0.77)
    train.add(bulb)
  }
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 1.33), new THREE.MeshBasicMaterial(options))
  scene.add(pool)
  return (distance, night) => {
    lens.opacity = night * 0.94
    pool.material.opacity = night * 0.49
    pool.visible = lens.visible = night > 0.01
    if (!pool.visible) return
    const f = frame(distance + 2.62)
    pool.position.copy(f.at(railTop + 0.006, 0.078))
    pool.rotation.set(-PI / 2, f.angle, 0, 'YXZ')
  }
}

export function createRail(scene) {
  const bridge = new Batch(),
    { lamps, signals } = track(bridge)
  bridge.attach(scene, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  const neon = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const colors = lamps.attach(scene, neon, false).geometry.attributes.color
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.67 })
  const glass = new THREE.MeshLambertMaterial({ vertexColors: true })
  const sign = nameboard()
  const train = buildCar(scene, true, paint, glass, neon, sign)
  const trailer = buildCar(scene, false, paint, glass, neon, sign)
  const illuminate = headlights(scene, train)
  const blue = new THREE.Color(0x255269),
    gold = new THREE.Color(0xe59c3b)
  let distance = 2.22
  function update(t, night = 0, dt = 0) {
    distance = (distance + (loop * dt) / 45) % loop
    pose(train, distance)
    pose(trailer, distance - 2.46)
    illuminate(distance, night)
    updateSignals(signals, colors, distance)
    glass.color.copy(blue).lerp(gold, night)
    glass.emissive.setHex(0xffc151).multiplyScalar(night * 1.08)
  }
  function ridePose() {
    const position = frame(distance + 1.203).at(2.303, -0.033)
    const target = frame(distance + 6.92).at(2.566, -0.914)
    return { position, target }
  }
  update(0)
  return {
    train,
    ridePose,
    update,
    seek(seconds) {
      distance = (2.22 + (loop * seconds) / 45) % loop
    },
  }
}
