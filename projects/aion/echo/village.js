import * as T from 'three'
import { glow } from './model.js'

const PI = Math.PI,
  TAU = 2 * PI
const plaster = 0xfff1ce,
  trim = 0xfff8e4,
  brick = 0xbc4730,
  coral = 0xe45935
const navy = 0x204456,
  iron = 0x173245,
  copper = 0x277b81,
  gold = 0xffbb49
const oak = 0xb67442,
  timber = 0x79422e,
  stone = 0xc4ad91,
  cream = 0xf0d9b7
const blue = 0x367da0,
  sage = 0x5eaa95,
  leaf = 0x59943e,
  red = 0xd93325
const block = new T.BoxGeometry(),
  oval = new T.IcosahedronGeometry(1, 0)
const gable = new T.CylinderGeometry(1, 1, 1, 3)
  .translate(0, 0, 0.5)
  .scale(1 / Math.sqrt(3), 1, 2 / 3)
  .rotateX(-PI / 2)
const vec = (x, y, z) => new T.Vector3(x, y, z)
const yAxis = vec(0, 1, 0)
const rotation = (y = 0, z = 0, x = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YZX'))

// Bake identical primitives into a solid batch and a smaller batch of lit windows.
function workshop(root) {
  const lit = new T.MeshLambertMaterial({ color: 0x3d7080, emissive: 0xffac45 })
  const solid = new T.MeshLambertMaterial({ vertexColors: true })
  let frame = new T.Matrix4()
  let buffers = new Map()
  const cylinders = new Map()
  function place(x, y, z, turn, build) {
    const prev = frame
    frame = prev
      .clone()
      .multiply(
        new T.Matrix4()
          .makeRotationFromQuaternion(typeof turn === 'number' ? rotation(turn) : turn)
          .setPosition(x, y, z),
      )
    build()
    frame = prev
  }
  const p = vec(),
    n = vec(),
    color = new T.Color()
  const transform = new T.Matrix4(),
    normal = new T.Matrix3()
  function part(geo, tint, x, y, z, w, h, d, q) {
    const material = tint === lit ? lit : solid
    if (!buffers.has(material)) buffers.set(material, { position: [], normal: [], color: [], index: [] })
    const b = buffers.get(material)
    const offset = b.position.length / 3
    const { position, normal: normals } = geo.attributes
    if (material === solid) color.set(tint)
    transform.makeScale(w, h, d)
    if (q) transform.premultiply(new T.Matrix4().makeRotationFromQuaternion(q))
    transform.setPosition(x, y, z).premultiply(frame)
    normal.getNormalMatrix(transform)
    for (let i = 0; i < position.count; ++i) {
      p.fromBufferAttribute(position, i).applyMatrix4(transform)
      n.fromBufferAttribute(normals, i).applyNormalMatrix(normal)
      b.position.push(p.x, p.y, p.z)
      b.normal.push(n.x, n.y, n.z)
      if (material === solid) b.color.push(color.r, color.g, color.b)
    }
    const indices = geo.index
    for (let i = 0; i < (indices?.count ?? position.count); ++i)
      b.index.push(offset + (indices ? indices.getX(i) : i))
  }
  function box(c, x, y, z, w, h, d, q) {
    part(block, c, x, y, z, w, h, d, q)
  }
  function bead(c, x, y, z, w, h = w, d = w) {
    part(oval, c, x, y, z, w, h, d)
  }
  function cyl(c, x, y, z, b, t, h, segments = 16, q) {
    const key = b + ',' + t + ',' + segments
    if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(t, b, 1, segments))
    part(cylinders.get(key), c, x, y, z, 1, h, 1, q)
  }
  function bar(c, w, a, b, round = false) {
    const A = vec(...a),
      B = vec(...b),
      len = A.distanceTo(B)
    const q = new T.Quaternion().setFromUnitVectors(yAxis, B.sub(A).normalize())
    const m = A.lerp(vec(...b), 0.5)
    if (round) cyl(c, m.x, m.y, m.z, w / 2, w / 2, len, 6, q)
    else box(c, m.x, m.y, m.z, w, len, w, q)
  }
  function bake(name, parent = root) {
    for (const [mat, b] of buffers) {
      const geo = new T.BufferGeometry()
      geo.setIndex(b.index)
      for (const key of ['position', 'normal', 'color'])
        if (b[key].length) geo.setAttribute(key, new T.Float32BufferAttribute(b[key], 3))
      const mesh = new T.Mesh(geo, mat)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.name = name
      parent.add(mesh)
    }
    buffers = new Map()
  }
  return { place, part, box, bead, cyl, bar, bake, lit }
}

export function createVillage(scene) {
  const village = new T.Group()
  village.name = '洄声岛 · 村落'
  scene.add(village)
  const { place, part, box, bead, cyl, bar, bake, lit } = workshop(village)
  const front = rotation(0, 0, PI / 2)
  const sides = [-1, 1]
  const chimneys = []
  function disk(c, x, y, z, r, h, n = 16) {
    cyl(c, x, y, z, r, r, h, n, front)
  }
  function windowPane(x, y, z, w, h, c, shutters = false) {
    box(c, x, y, z, w + 0.08, h + 0.08, 0.048)
    box(lit, x, y, z + 0.027, w, h, 0.012)
    box(trim, x, y, z + 0.039, w, 0.023, 0.017)
    box(trim, x, y, z + 0.04, 0.023, h, 0.019)
    box(cream, x, y - h / 2 - 0.03, z + 0.035, w + 0.13, 0.042, 0.095)
    if (shutters)
      for (const s of sides) {
        box(c, x + s * (w * 0.75 + 0.061), y, z + 0.01, w * 0.47, h + 0.065, 0.044)
        for (const dy of [-0.12, 0.12])
          box(navy, x + s * (w * 0.75 + 0.061), y + dy, z + 0.033, w * 0.47, 0.022, 0.01)
      }
  }
  function door(x, y, z, c) {
    box(cream, x, y + 0.394, z, 0.447, 0.788, 0.072)
    box(c, x, y + 0.37, z + 0.039, 0.36, 0.74, 0.048)
    box(lit, x, y + 0.56, z + 0.066, 0.26, 0.218, 0.017)
    box(c, x, y + 0.56, z + 0.079, 0.024, 0.218, 0.012)
    for (let i = -1; i < 2; i++)
      box(c === navy ? blue : navy, x + i * 0.09, y + 0.22, z + 0.065, 0.008, 0.323, 0.008)
    bead(gold, x + 0.135, y + 0.351, z + 0.084, 0.026)
    box(stone, x, y + 0.026, z + 0.075, 0.485, 0.052, 0.223)
  }
  function blossoms(x, y, z, w, shade = red) {
    const num = Math.max(3, Math.round(w / 0.113))
    box(timber, x, y + 0.052, z, w, 0.104, 0.136)
    box(oak, x, y + 0.11, z, w + 0.04, 0.042, 0.17)
    for (let i = 0; i < num; i++) {
      const u = x + w * ((i + 0.5) / num - 0.5)
      bead(i % 2 ? leaf : 0x83ab3c, u, y + 0.163, z, 0.104, 0.092, 0.092)
      bead(i % 3 ? shade : trim, u, y + 0.228 + 0.037 * Math.cos(7 * u), z + 0.03, 0.055)
    }
  }
  function pitchedRoof(w, d, y, rise, roof, edge) {
    part(gable, plaster, 0, y, 0, w, rise, d)
    const slope = Math.atan2(rise, w / 2),
      span = (w / 2 + 0.145) / Math.cos(slope)
    const ribs = Math.ceil(span / 0.174)
    for (const s of sides)
      place(0, y + rise, 0, rotation(0, -s * slope), () => {
        box(edge, (s * span) / 2, 0.016, 0, span, 0.12, d + 0.276)
        box(roof, (s * span) / 2, 0.087, 0, span, 0.053, d + 0.263)
        for (let i = 1; i <= ribs; i++)
          box(edge, (s * span * (i - 0.25)) / ribs, 0.114, 0, 0.023, 0.019, d + 0.26)
        for (const e of sides)
          box(trim, (s * span) / 2, -0.018, e * (d / 2 + 0.14), span + 0.021, 0.085, 0.047)
        box(edge, s * (span - 0.018), 0.047, 0, 0.047, 0.13, d + 0.321)
      })
    cyl(edge, 0, y + rise + 0.101, 0, 0.067, 0.067, d + 0.355, 8, front)
  }
  function chimney(x, y, z) {
    box(cream, x, y, z, 0.218, 0.72, 0.212)
    box(brick, x, y + 0.321, z, 0.267, 0.082, 0.259)
    box(iron, x, y + 0.364, z, 0.17, 0.018, 0.16)
  }
  function railing(radius, level, height, steps, paint) {
    for (let i = 0; i < steps; i++)
      place(0, level, 0, (TAU * i) / steps, () => {
        const z = radius * Math.cos(PI / steps),
          a = radius * Math.sin(PI / steps)
        cyl(paint, a, height / 2, z, 0.013, 0.013, height, 6)
        box(paint, 0, height * 0.48, z, a * 2 + 0.01, 0.016, 0.016)
        box(paint, 0, height, z, a * 2 + 0.021, 0.034, 0.033)
      })
  }
  function lifeRing(x, y, z, r) {
    disk(iron, x, y, z, r + 0.01, 0.036)
    for (let i = 0; i < 12; i++)
      place(x, y, z + 0.023, rotation(0, (i * TAU) / 12), () => {
        box(i % 3 ? trim : red, 0, r * 0.798, 0, r * 0.46, r * 0.409, 0.044)
      })
  }

  // Lantern room, gallery and keeper's annex.
  const lighthouse = [-2, 4.3, -1],
    beacon = vec(-2, 8.98, -1)
  place(...lighthouse, 0.27, () => {
    cyl(stone, 0, -0.165, 0, 0.998, 0.946, 0.51, 24)
    cyl(cream, 0, 0.11, 0, 0.94, 0.915, 0.16, 24)
    cyl(navy, 0, 0.219, 0, 0.866, 0.866, 0.125, 24)
    const radius = (y) => 0.854 - y * 0.087
    for (const [a, b, c] of [
      [0.275, 1.19, plaster],
      [1.19, 2.085, red],
      [2.085, 2.98, plaster],
      [2.98, 3.84, red],
    ])
      cyl(c, 0, (a + b) / 2, 0, radius(a), radius(b), b - a, 32)
    for (const y of [1.19, 2.085, 2.98])
      cyl(y === 2.085 ? brick : cream, 0, y, 0, radius(y) + 0.012, radius(y) + 0.012, 0.027, 32)
    for (let i = 0; i < 3; i++)
      box(i === 2 ? cream : stone, 0, 0.047 + i * 0.092, 1.3 - i * 0.175, 0.62 - i * 0.046, 0.096, 0.36)
    door(0, 0.28, 0.811, copper)
    for (let i = 0; i < 3; i++) {
      const y = 1.64 + i * 0.88
      for (let j = 0; j < 3; j++)
        place(0, y, 0, (i - 1) * 0.44 + (TAU * j) / 3, () => {
          const z = radius(y)
          const rim = i === 1 ? navy : trim
          disk(rim, 0, 0, z, 0.158, 0.064)
          disk(iron, 0, 0, z + 0.038, 0.121, 0.024)
          disk(lit, 0, 0, z + 0.054, 0.099, 0.015)
          box(rim, 0, 0, z + 0.064, 0.018, 0.189, 0.016)
        })
    }
    cyl(cream, 0, 3.845, 0, 0.554, 0.726, 0.205, 24)
    cyl(iron, 0, 3.996, 0, 0.846, 0.846, 0.136, 24)
    cyl(trim, 0, 4.075, 0, 0.866, 0.866, 0.06, 24)
    for (let i = 0; i < 12; i++)
      place(0, 3.69, 0, (TAU * i) / 12, () => {
        bar(navy, 0.047, [0, 0, 0.508], [0, 0.268, 0.785])
      })
    railing(0.798, 4.092, 0.332, 24, iron)
    cyl(brick, 0, 4.196, 0, 0.527, 0.527, 0.221, 24)
    cyl(iron, 0, 4.332, 0, 0.575, 0.575, 0.075, 24)
    cyl(iron, 0, 5.016, 0, 0.589, 0.589, 0.087, 24)
    for (let i = 0; i < 8; i++)
      place(0, 4.671, 0, (TAU * i) / 8, () => {
        box(navy, 0, 0, 0.471, 0.057, 0.634, 0.05)
      })
    cyl(gold, 0, 4.68, 0, 0.19, 0.19, 0.527, 16)
    for (let i = -2; i <= 2; i++) cyl(0xffe693, 0, 4.68 + i * 0.09, 0, 0.232, 0.232, 0.066, 20)
    cyl(brick, 0, 5.095, 0, 0.643, 0.635, 0.113, 24)
    cyl(red, 0, 5.302, 0, 0.634, 0.171, 0.319, 24)
    for (let i = 0; i < 8; i++)
      place(0, 5.145, 0, (TAU * i) / 8, () => {
        bar(brick, 0.027, [0, 0, 0.635], [0, 0.326, 0.166])
      })
    cyl(navy, 0, 5.49, 0, 0.197, 0.197, 0.083)
    bead(gold, 0, 5.586, 0, 0.094)
    cyl(iron, 0, 5.83, 0, 0.026, 0.015, 0.619, 8)
    bead(gold, 0, 6.137, 0, 0.054)
    box(gold, 0, 5.851, 0, 0.632, 0.034, 0.035)
    box(gold, -0.201, 5.851, 0, 0.134, 0.133, 0.033)
    for (const s of sides) bar(gold, 0.036, [0.312, 5.851, 0], [0.181, 5.851 + 0.094 * s, 0])

    place(-1.135, 0, 0.046, 0, () => {
      box(plaster, 0, 0.437, 0, 0.988, 1.06, 1.208)
      box(stone, 0, 0.042, 0, 1.06, 0.207, 1.28)
      pitchedRoof(0.988, 1.208, 0.966, 0.436, copper, navy)
      windowPane(0, 0.612, 0.61, 0.346, 0.351, navy, true)
      blossoms(0, 0.103, 0.707, 0.657)
      place(-0.497, 0, 0, -PI / 2, () => windowPane(0, 0.577, 0, 0.51, 0.37, navy))
      chimney(-0.273, 1.326, -0.242)
    })
    for (const s of sides) {
      cyl(oak, 1.074, 0.224, s * 0.45, 0.038, 0.038, 0.53, 7)
      cyl(oak, 1.453, 0.224, s * 0.45, 0.038, 0.038, 0.53, 7)
    }
    for (const y of [0.168, 0.361]) {
      box(cream, 1.455, y, 0, 0.048, 0.054, 0.915)
      for (const s of sides) box(cream, 1.263, y, s * 0.45, 0.405, 0.054, 0.054)
    }
    lifeRing(1.296, 0.329, 0.505, 0.166)
    blossoms(0.754, 0, 0.977, 0.541, 0xf58a3f)
    blossoms(-0.872, 0, 1.236, 0.686, gold)
  })
  chimneys.push(vec(-3.41, 5.99, -0.813))
  bake('灯塔与守塔屋')

  // Dutch gallery mill. The entire sail assembly rotates about one spindle.
  const millTurn = 0.095
  place(5, 2.8, -1.65, millTurn, () => {
    cyl(stone, 0, -0.122, 0, 0.914, 0.877, 0.501, 16)
    cyl(plaster, 0, 1.108, 0, 0.806, 0.468, 2.047, 16)
    cyl(cream, 0, 0.187, 0, 0.832, 0.816, 0.133, 16)
    door(0, 0.119, 0.733, navy)
    box(stone, 0, 0.051, 0.913, 0.691, 0.102, 0.312)
    for (const s of sides) {
      place(0, 0, s === 1 ? 0 : -0.02, 1.35 * s, () => {
        windowPane(0, 0.622, 0.689, 0.269, 0.331, copper)
        windowPane(0, 1.699, 0.513, 0.237, 0.321, copper)
      })
      blossoms(s * 0.589, 0.003, 0.812, 0.414, s === 1 ? gold : coral)
    }
    cyl(timber, 0, 1.067, 0, 0.862, 0.862, 0.115, 16)
    cyl(oak, 0, 1.151, 0, 1.023, 1.023, 0.093, 16)
    for (let j = 0; j < 12; j++)
      place(0, 0.734, 0, (TAU * j) / 12, () => {
        bar(timber, 0.041, [0, 0, 0.644], [0, 0.381, 0.961])
      })
    railing(0.973, 1.186, 0.313, 16, trim)
    cyl(navy, 0, 2.094, 0, 0.581, 0.581, 0.116, 16)
    cyl(copper, 0, 2.345, 0, 0.548, 0.435, 0.436, 16)
    cyl(0x245561, 0, 2.674, 0, 0.441, 0.166, 0.249, 16)
    cyl(navy, 0, 2.81, 0, 0.184, 0.175, 0.104, 16)
    bead(gold, 0, 2.912, 0, 0.089)
    disk(navy, 0, 2.47, 0.702, 0.146, 0.886)
    disk(gold, 0, 2.47, 1.065, 0.165, 0.054)
  })
  bake('风车磨坊')
  const spindle = new T.Group(),
    sails = new T.Group()
  spindle.position.set(5, 5.27, -1.65)
  spindle.rotation.y = millTurn
  sails.position.z = 1.13
  spindle.add(sails)
  village.add(spindle)
  for (let j = 0; j < 4; j++)
    place(0, 0, 0, rotation(0, (j * PI) / 2), () => {
      box(timber, 0, 0.839, 0, 0.082, 1.731, 0.063)
      box(oak, 0, 0.915, 0.035, 0.044, 1.565, 0.02)
      box(brick, 0, 1.673, 0.05, 0.088, 0.068, 0.036)
      box(trim, -0.179, 1.055, -0.008, 0.311, 1.211, 0.037)
      box(cream, -0.321, 1.055, 0.018, 0.035, 1.237, 0.019)
      box(coral, -0.18, 1.57, 0.017, 0.308, 0.094, 0.025)
      for (let i = 0; i < 8; i++) {
        const y = 0.462 + i * 0.17
        box(i === 0 || i === 7 ? timber : oak, -0.179, y, 0.025, 0.348, 0.018, 0.022)
      }
      bar(timber, 0.03, [-0.329, 0.455, 0], [0, 0.251, 0])
    })
  disk(iron, 0, 0, 0.042, 0.163, 0.126)
  disk(gold, 0, 0, 0.123, 0.117, 0.058)
  disk(coral, 0, 0, 0.168, 0.068, 0.046)
  bake('桨叶', sails)

  // Five little houses, with independent rooflines.
  function cottage(x, y, z, angle, w, d, h, roof, edge, paint, high, smoking = false) {
    const rise = 0.48 * w
    const chimneyHeight = h + rise - 0.091
    place(x, y, z, angle, () => {
      box(plaster, 0, h * 0.5, 0, w, h, d)
      box(stone, 0, -0.046, 0, w + 0.119, 0.348, d + 0.13)
      box(cream, 0, 0.131, 0, w + 0.065, 0.086, d + 0.082)
      for (const s of sides) {
        box(cream, s * (w / 2 - 0.025), h * 0.5, d / 2, 0.073, h, 0.039)
        place((s * w) / 2, 0, 0, (s * PI) / 2, () => {
          windowPane(0, 0.602, 0, 0.38, 0.367, paint, true)
          if (high) windowPane(0, h - 0.443, 0, 0.367, 0.334, paint)
        })
      }
      pitchedRoof(w, d, h, rise, roof, edge)
      chimney(-0.278 * w, chimneyHeight, -d * 0.208)
      place(0, 0, d / 2, 0, () => {
        door(-0.233 * w, 0.113, 0, paint)
        windowPane(0.194 * w, 0.626, 0, 0.333, 0.343, paint)
        blossoms(0.192 * w, 0.198, 0.094, 0.537, paint === brick ? gold : red)
        if (high) {
          box(cream, 0, 0.99, 0, w + 0.02, 0.056, 0.077)
          windowPane(0, h - 0.381, 0, 0.44, 0.367, paint, true)
          blossoms(0, h - 0.8, 0.104, 0.576, gold)
        }
        disk(paint, 0, h + 0.167, 0.026, 0.145, 0.041)
        disk(lit, 0, h + 0.167, 0.051, 0.093, 0.017)
        box(trim, 0, h + 0.167, 0.071, 0.027, 0.196, 0.008)
      })
      place(0, 0, -d / 2, PI, () => {
        windowPane(0, 0.616, 0, 0.458, 0.365, paint, true)
        if (high) windowPane(0, h - 0.402, 0, 0.458, 0.365, paint)
      })
    })
    if (smoking)
      chimneys.push(
        vec(-w * 0.278, chimneyHeight + 0.368, -d * 0.208)
          .applyAxisAngle(yAxis, angle)
          .add(vec(x, y, z)),
      )
  }
  cottage(-6.981, 2.05, 2.713, 0.273, 1.051, 1.283, 1.717, coral, brick, copper, true)
  cottage(-5.282, 2.05, 2.516, 0.095, 1.358, 1.394, 1.126, blue, navy, brick, false, true)
  cottage(-3.608, 2.05, 3.01, -0.17, 1.227, 1.48, 1.073, 0xee7646, brick, blue)
  cottage(2.916, 1.85, 2.805, 0.135, 1.398, 1.276, 1.173, coral, brick, copper, false, true)
  cottage(4.902, 1.85, 2.688, -0.156, 1.478, 1.31, 1.721, copper, navy, brick, true)

  // Laundry, pegged onto the sagging line.
  place(-6.138, 2.05, 4.058, 0.054, () => {
    const sag = (x) => 0.988 + 0.163 * x * x
    for (const s of sides) {
      cyl(oak, s, 0.648, 0, 0.032, 0.022, 1.296, 7)
      bead(trim, s, 1.292, 0, 0.04)
    }
    const laundry = [trim, blue, cream, coral, trim, sage]
    laundry.forEach((colour, i) => {
      const a = i / 3 - 1,
        b = (i + 1) / 3 - 1,
        m = (a + b) / 2
      bar(timber, 0.013, [a, sag(a), 0], [b, sag(b), 0])
      place(m, sag(m), 0, rotation(0, Math.atan(0.326 * m), -0.19), () => {
        const h = 0.299 + 0.109 * (i % 2)
        box(colour, 0, -h / 2, 0, 0.225, h, 0.018)
        if (i % 2) box(colour, 0, -0.046, 0, 0.302, 0.095, 0.015)
        else box(coral, 0, -h + 0.052, 0.011, 0.225, 0.02, 0.006)
        for (const s of sides) box(oak, s * 0.081, 0.005, 0, 0.022, 0.071, 0.04)
      })
    })
  })
  for (const [x, y, z] of [
    [-3.423, 2.05, 4.206],
    [4.886, 1.85, 3.854],
  ]) {
    blossoms(x, y, z - 0.139, 1.197, gold)
    box(cream, x, y + 0.233, z, 1.191, 0.057, 0.041)
    for (let i = -3; i <= 3; i++) {
      box(trim, x + i * 0.19, y + 0.188, z + 0.033, 0.105, 0.382, 0.041)
      part(gable, trim, x + i * 0.19, y + 0.379, z + 0.033, 0.105, 0.063, 0.041)
    }
  }
  bake('民居')

  // The railway platform follows the inner edge of the elliptical track.
  const platformY = 1.81
  for (let i = -23; i <= 23; i++) {
    const step = 6.2 / 47,
      x = i * step
    const outer = 8.4 * Math.sqrt(1 - Math.pow(x / 11, 2)) - 0.554
    const z = (outer + 5.35) / 2,
      d = outer - 5.35
    box(stone, x, 1.593, z, step + 0.001, 0.332, d)
    box(i % 2 ? 0xd99559 : 0xd68e52, x, 1.783, z, step - 0.002, 0.054, d)
    box(cream, x, 1.769, outer - 0.073, step, 0.094, 0.166)
    box(gold, x, 1.814, outer - 0.223, step, 0.013, 0.055)
  }
  function bench(x, z) {
    for (const s of sides) {
      box(iron, x + s * 0.326, 0.084, z, 0.046, 0.168, 0.189)
      box(iron, x + s * 0.326, 0.245, z - 0.084, 0.046, 0.282, 0.041)
    }
    box(oak, x, 0.173, z, 0.843, 0.059, 0.211)
    box(oak, x, 0.326, z - 0.093, 0.843, 0.112, 0.046)
  }
  function lamp(x, z) {
    cyl(navy, x, 0.071, z, 0.083, 0.067, 0.142, 10)
    cyl(iron, x, 0.678, z, 0.038, 0.029, 1.236, 9)
    cyl(gold, x, 1.174, z, 0.046, 0.046, 0.044, 10)
    cyl(iron, x, 1.304, z, 0.067, 0.114, 0.081, 8)
    cyl(lit, x, 1.421, z, 0.097, 0.142, 0.184, 8)
    cyl(navy, x, 1.564, z, 0.184, 0.031, 0.115, 8)
    bead(gold, x, 1.64, z, 0.035)
  }
  function suitcase(x, y, z, c) {
    box(c, x, y + 0.091, z, 0.269, 0.182, 0.145)
    for (const s of sides) box(cream, x + s * 0.084, y + 0.091, z, 0.019, 0.189, 0.156)
    box(timber, x, y + 0.194, z, 0.089, 0.027, 0.037)
  }
  place(0, platformY, 0, 0, () => {
    // A pair of wings flank the narrow clock hall.
    for (const s of sides)
      place(s * 1.219, 0, 6.126, 0, () => {
        box(plaster, 0, 0.552, 0, 1.316, 1.104, 1.174)
        box(cream, 0, 0.129, 0, 1.377, 0.258, 1.224)
        place(0, 0, 0, (s * PI) / 2, () => pitchedRoof(1.174, 1.316, 1.104, 0.485, copper, navy))
        for (const face of sides)
          place(0, 0, 0.591 * face, face === 1 ? 0 : PI, () => {
            windowPane(0, 0.62, 0, 0.815, 0.457, navy)
            box(timber, 0, 0.337, 0.044, 1.002, 0.066, 0.178)
          })
        place(0.661 * s, 0, 0, (s * PI) / 2, () => windowPane(0, 0.634, 0, 0.478, 0.371, copper, true))
      })
    box(plaster, 0, 0.94, 6.269, 1.183, 1.883, 1.409)
    place(0, 0, 6.269, 0, () => pitchedRoof(1.183, 1.409, 1.884, 0.604, coral, brick))
    for (const s of sides) {
      box(timber, s * 0.551, 0.942, 6.985, 0.075, 1.884, 0.081)
      box(cream, s * 0.604, 1.638, 6.258, 0.045, 0.045, 1.368)
      for (const e of sides) {
        box(navy, s * 0.452, 0.631, 6.262 + 0.729 * e, 0.082, 1.264, 0.097)
        box(copper, s * 0.196, 0.42, 6.262 + 0.729 * e, 0.358, 0.84, 0.074)
        box(lit, s * 0.196, 0.55, 6.262 + 0.77 * e, 0.266, 0.397, 0.029)
        box(trim, s * 0.196, 0.547, 6.262 + 0.79 * e, 0.261, 0.025, 0.018)
        bead(gold, s * 0.074, 0.324, 6.262 + 0.797 * e, 0.022)
      }
    }
    box(timber, 0, 1.824, 6.983, 1.141, 0.071, 0.068)
    disk(navy, 0, 2.02, 7.034, 0.218, 0.081, 24)
    disk(trim, 0, 2.02, 7.083, 0.183, 0.028, 24)
    for (let i = 0; i < 12; i++)
      place(0, 2.02, 7.101, rotation(0, (i * TAU) / 12), () => {
        box(navy, 0, 0.144, 0, 0.014, i % 3 ? 0.02 : 0.037, 0.015)
      })
    bar(iron, 0.021, [0, 2.02, 7.114], [-0.091, 2.079, 7.114])
    bar(iron, 0.016, [0, 2.02, 7.118], [0.118, 2.088, 7.118])
    disk(red, 0, 2.02, 7.13, 0.024, 0.027, 9)
    for (const s of sides) {
      for (const x of [0.582, 1.927]) {
        box(navy, x * s, 0.521, 7.218, 0.068, 1.042, 0.068)
        box(stone, x * s, 0.073, 7.218, 0.107, 0.146, 0.107)
        bar(navy, 0.048, [x * s, 0.746, 7.224], [x * s, 0.993, 6.923])
      }
      box(copper, s * 1.295, 1.027, 6.993, 1.489, 0.094, 0.738, rotation(0, 0, 0.191))
      box(navy, s * 1.295, 0.944, 7.349, 1.518, 0.091, 0.054)
      for (let i = 0; i <= 8; i++) {
        box(navy, s * (0.556 + i * 0.184), 1.086, 6.993, 0.024, 0.022, 0.754, rotation(0, 0, 0.191))
      }
      lamp(s * 2.832, 6.961)
    }
    box(navy, 0, 0.968, 7.152, 1.405, 0.093, 0.519, rotation(0, 0, 0.176))
    box(navy, 0, 1.397, 7.04, 1.446, 0.46, 0.132)
    box(gold, 0, 1.397, 7.112, 1.408, 0.43, 0.019)
    bench(-2.443, 6.19)
    bench(2.415, 6.191)
    suitcase(-2.337, 0, 6.76, red)
    suitcase(-2.337, 0.202, 6.762, timber)
    suitcase(-2.062, 0, 6.834, blue)
    blossoms(2.449, 0, 5.651, 0.921)
    blossoms(-2.449, 0, 5.651, 0.921, coral)
    // A vintage post box.
    cyl(iron, -1.738, 0.099, 6.935, 0.108, 0.061, 0.198)
    cyl(red, -1.738, 0.39, 6.935, 0.129, 0.129, 0.405)
    cyl(brick, -1.738, 0.592, 6.935, 0.154, 0.154, 0.051)
    cyl(red, -1.738, 0.651, 6.935, 0.148, 0.071, 0.085)
    box(iron, -1.738, 0.507, 7.061, 0.149, 0.048, 0.017)
    box(trim, -1.738, 0.389, 7.063, 0.12, 0.066, 0.011)

    // The stationmaster and the station cat.
    place(1.393, 0, 7.216, -0.481, () => {
      for (const s of sides) {
        box(iron, s * 0.041, 0.096, 0, 0.056, 0.184, 0.067)
        box(iron, s * 0.041, 0.029, 0.023, 0.067, 0.05, 0.114)
        const p = [0.144 * s, s === 1 ? 0.449 : 0.219, 0.043]
        bar(navy, 0.059, [s * 0.059, 0.346, 0], p)
        bead(cream, ...p, 0.038)
      }
      cyl(navy, 0, 0.277, 0, 0.097, 0.081, 0.211, 9)
      bead(0xf3b382, 0, 0.457, 0, 0.116, 0.119, 0.11)
      for (const s of sides) bead(iron, s * 0.039, 0.464, 0.095, 0.011)
      box(coral, 0, 0.37, 0.076, 0.142, 0.039, 0.056)
      cyl(navy, 0, 0.555, 0, 0.119, 0.131, 0.084, 12)
      cyl(iron, 0, 0.523, 0.042, 0.112, 0.126, 0.019, 12)
      bead(gold, 0, 0.563, 0.122, 0.021)
    })
    place(0.963, 0, 7.151, 0.135, () => {
      bead(0xee9145, 0, 0.089, 0, 0.074, 0.119, 0.086)
      bead(gold, 0, 0.203, 0.016, 0.1, 0.093, 0.091)
      for (const s of sides) {
        cyl(0xee9145, s * 0.053, 0.277, 0.011, 0.037, 0, 0.096, 6)
        bead(iron, s * 0.033, 0.214, 0.089, 0.011)
      }
      bar(0xee9145, 0.034, [0.015, 0.043, 0], [0.144, 0.041, 0], true)
      bar(0xee9145, 0.034, [0.144, 0.041, 0], [0.175, 0.123, 0], true)
    })
  })
  cyl(navy, -2.628, 3.026, 5.84, 0.033, 0.021, 2.436, 8)
  bead(gold, -2.628, 4.266, 5.84, 0.059)
  bake('洄声岛车站')

  const sign = document.createElement('canvas')
  sign.width = 768
  sign.height = 224
  const ctx = sign.getContext('2d')
  ctx.fillStyle = '#18384b'
  ctx.fillRect(0, 0, 768, 224)
  ctx.fillStyle = '#fff2d6'
  ctx.textAlign = 'center'
  ctx.font = 'bold 122px "PingFang SC","Microsoft YaHei",sans-serif'
  ctx.fillText('洄 声 岛', 384, 128)
  ctx.font = 'bold 48px sans-serif'
  ctx.fillStyle = '#ffc965'
  ctx.fillText('E C H O   I S L E', 384, 199)
  const signMap = new T.CanvasTexture(sign)
  signMap.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(new T.PlaneGeometry(1.358, 0.386), new T.MeshBasicMaterial({ map: signMap }))
  board.position.set(0, platformY + 1.397, 7.125)
  board.name = '站牌'
  village.add(board)

  const pennant = new T.Mesh(
    new T.PlaneGeometry(0.711, 0.362, 12, 2).translate(0.3555, 0, 0),
    new T.MeshLambertMaterial({ color: coral, side: T.DoubleSide }),
  )
  pennant.position.set(-2.628, 3.957, 5.84)
  pennant.castShadow = true
  pennant.name = '迎风的信号旗'
  village.add(pennant)

  const steam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({ color: 0xfff9eb, transparent: true, opacity: 0.48, depthWrite: false }),
    chimneys.length * 4,
  )
  steam.frustumCulled = false
  steam.name = '炊烟'
  village.add(steam)
  const puff = new T.Object3D()

  const glowMap = glow()
  function halo(x, y, z, size) {
    const light = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color: 0xffcc67,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    light.position.set(x, y, z)
    light.scale.setScalar(size)
    village.add(light)
    return light
  }
  const lens = halo(...beacon.toArray(), 3.7)
  const lamps = sides.map((s) => halo(2.832 * s, 3.25, 6.961, 0.97))
  const core = new T.Mesh(
    new T.CylinderGeometry(0.239, 0.239, 0.51, 20),
    new T.MeshBasicMaterial({ color: 0xffefb7 }),
  )
  core.position.copy(beacon)
  village.add(core)

  // A soft optical beam. Its sides fall off at grazing angles to avoid a hard cone.
  const beam = new T.Mesh(
    new T.CylinderGeometry(2.21, 0.183, 17.5, 48, 1, true).translate(0, 8.75, 0).rotateX(PI / 2),
    new T.ShaderMaterial({
      uniforms: { strength: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
        varying vec3 facing;
        varying vec3 sight;
        varying float distanceAlong;
        void main(){
          vec4 view = modelViewMatrix * vec4(position, 1.);
          facing = normalMatrix * normal;
          sight = -view.xyz;
          distanceAlong = uv.y;
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying vec3 facing;
        varying vec3 sight;
        varying float distanceAlong;
        uniform float strength;
        void main(){
          float a = abs(dot(normalize(facing),normalize(sight)));
          float v = 1. - distanceAlong;
          float density = smoothstep(.04,.68,a)*v*v;
          gl_FragColor=vec4(1.,.833,.514,density*strength);
        }`,
    }),
  )
  beam.position.copy(beacon)
  beam.rotation.order = 'YXZ'
  beam.rotation.x = 0.036
  beam.name = '旋转的灯束'
  village.add(beam)
  function update(t, night, dt, tilt = 0) {
    sails.rotation.z = 0.713 - 0.56 * t - 0.046 * Math.sin(t * 0.96)
    const pos = pennant.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      pos.setZ(i, x * 0.234 * Math.sin(10 * x - 5.6 * t))
    }
    pennant.geometry.computeVertexNormals()
    pos.needsUpdate = true
    lit.emissiveIntensity = night * 1.85
    lens.material.opacity = 0.16 + 0.84 * night
    for (const lamp of lamps) lamp.material.opacity = 0.69 * night
    core.visible = beam.visible = night > 0.005
    beam.material.uniforms.strength.value = night * 0.394
    beam.rotation.y = t * 0.457 + 1.2
    beam.rotation.x = 0.036 - (tilt * PI) / 180
    steam.material.opacity = 0.49 - night * 0.289
    chimneys.forEach((c, id) => {
      for (let i = 0; i < 4; i++) {
        const f = (t * 0.297 + i * 0.25 + id * 0.48) % 1
        puff.position.set(c.x + f * f * 0.682, c.y + f * 1.178, c.z + 0.056 * Math.sin(f * 6 + id))
        const r = (0.058 + f * 0.228) * Math.sin(f * PI) ** 0.57
        puff.scale.set(r * 1.16, r, r)
        puff.updateMatrix()
        steam.setMatrixAt(id * 4 + i, puff.matrix)
      }
    })
    steam.instanceMatrix.needsUpdate = true
  }
  update(0, 0)
  return { update }
}
