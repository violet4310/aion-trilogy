import * as T from 'three'
import { cos, sin, random, glow, batch, mesh } from './model.js'
function gull() {
  const body = new T.Group(),
    wings = [],
    b = batch()
  b.put('round', 0xfff8e5, 0, 0, 0, 0.21, 0.073, 0.068)
  b.put('round', 0xfff8ee, 0.137, 0.051, 0, 0.083, 0.082, 0.069)
  b.put('bough', 0xffb321, 0.236, 0.047, 0, 0.033, 0.103, 0.036, 0, 0, -1.6)
  b.put('bough', 0xfff8e5, -0.218, 0.027, 0, 0.019, 0.167, 0.11, 0.01, 0, -1.35)
  for (const sign of [-1, 1]) {
    b.put('gem', 0x26343c, 0.172, 0.073, sign * 0.061, 0.012, 0.012, 0.012)
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          0.1, 0, 0.032, -0.094, 0, 0.046, 0.044, 0.11, 0.293, -0.102, 0.074, 0.285, -0.043, 0.087,
          0.419, -0.143, 0.059, 0.421, -0.272, -0.026, 0.608,
        ],
        3,
      ),
    )
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6])
    g.addGroup(0, 12, 0)
    g.addGroup(12, 3, 1)
    g.computeVertexNormals()
    const w = mesh(
      body,
      g,
      [0xfffdee, 0x394554].map((color) => new T.MeshLambertMaterial({ side: T.DoubleSide, color })),
    )
    w.scale.z = sign
    wings.push(w)
  }
  b.add(body)
  return { body, wings }
}
export function createAir(scene) {
  const birds = [],
    r = random(154)
  for (let i = 0; i < 7; i++) {
    const g = gull()
    birds.push(g)
    scene.add(g.body)
    g.body.scale.setScalar(i < 3 ? 0.81 : 0.63)
  }
  const n = 1900,
    buf = new Float32Array(6 * n),
    rainGeo = new T.BufferGeometry()
  const attr = new T.BufferAttribute(buf, 3)
  rainGeo.setAttribute('position', attr)
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xdcf3ff, transparent: true, opacity: 0.3, depthWrite: false }),
  )
  scene.add(rain)
  rain.frustumCulled = false
  const drops = Array.from({ length: n }, () => [r(-23, 23), r(0, 20), r(-23, 23), r(12, 20)])
  const lightGeo = new T.BufferGeometry(),
    dots = new Float32Array(3 * 112)
  lightGeo.setAttribute('position', new T.BufferAttribute(dots, 3))
  const fly = new T.Points(
    lightGeo,
    new T.PointsMaterial({
      color: 0xffda46,
      map: glow(),
      size: 0.21,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
  )
  scene.add(fly)
  fly.frustumCulled = false
  return (t, s) => {
    birds.forEach(({ body, wings }, i) => {
      const j = i < 3 ? i : i - 3,
        a = (i < 3 ? -0.83 + t * 0.122 : 1.35 + t * 0.098) + 0.109 * j,
        R = (i < 3 ? 12.2 : 17) - 0.77 * j
      body.position.set(
        sin(a) * R,
        (i < 3 ? 7.3 : 4.8) + 0.43 * j + sin(a * 3.1 + j * 0.65) * 0.8,
        cos(a) * R * 0.85,
      )
      body.rotation.set(0.16 * sin(t * 0.33 + i), a, 0.035 + 0.093 * cos(a * 3.1 + j * 0.65), 'YXZ')
      wings.forEach(
        (w, k) =>
          (w.rotation.x =
            (k ? 1 : -1) *
            (0.1 + 0.43 * Math.sin(t * 6.8 + i * 1.3) * Math.max(0.0, sin(t * 0.89 + i)))),
      )
    })
    rain.visible = s.rain > 0.01
    if (rain.visible) {
      rain.material.opacity = 0.274 * s.rain
      drops.forEach(([x, y, z, v], i) => {
        const h = 20 - ((y + t * v) % 20),
          k = i * 6
        buf[k] = x - h * 0.19
        buf[k + 1] = h
        buf[k + 2] = z
        buf[k + 3] = buf[k] - 0.061
        buf[k + 4] = h + 0.32
        buf[k + 5] = z
      })
      attr.needsUpdate = true
    }
    fly.visible = s.night + s.sunset > 0.05
    if (fly.visible) {
      fly.material.opacity = s.night * 0.94 + s.sunset * 0.34
      for (let i = 0; i < 112; i++) {
        const a = i * 4.76 + 0.04 * t,
          R = 4.8 + 3.63 * sin(i * 1.52)
        dots[3 * i] = R * cos(a)
        dots[3 * i + 1] = 2.5 + 1.17 * sin(t * 0.77 + i) + 0.65 * sin(i * 0.25)
        dots[3 * i + 2] = 0.8 * R * sin(a)
      }
      lightGeo.attributes.position.needsUpdate = true
    }
  }
}
