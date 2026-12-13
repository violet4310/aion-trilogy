import * as T from 'three'
import { clamp, lerp, smooth, random } from './grid.js'
import { unit, radius } from './surface.js'
const palette = {
  comet: 0xff722f,
  forest: 0x72ffac,
  rain: 0x74dcff,
  settle: 0xffcc64,
  raise: 0xffdb90,
  sink: 0x559eff,
}
function spot() {
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const x = c.getContext('2d'),
    r = x.createRadialGradient(96, 96, 0, 96, 96, 96)
  ;[1, 0.92, 0.58, 0.234, 0.116, 0.056, 0.029, 0.011, 0].forEach((a, i) =>
    r.addColorStop(i / 8, 'rgba(255,255,255,' + a + ')'),
  )
  x.fillStyle = r
  x.fillRect(0, 0, 192, 192)
  return new T.CanvasTexture(c)
}
const spriteOpt = { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
export function effects(planet, grid) {
  const hit = new T.Group()
  planet.add(hit)
  const tex = spot(),
    makeGlow = (color) => {
      const sp = new T.Sprite(new T.SpriteMaterial({ ...spriteOpt, color, map: tex }))
      hit.add(sp)
      return sp
    }
  const flame = makeGlow(0xff7923),
    flash = makeGlow(0xfffadc),
    glint = makeGlow(0xffcc63)
  const rings = [0, 1, 2].map((i) => {
    const mesh = new T.Mesh(
      new T.RingGeometry(1 - (i === 1 ? 0.018 : 0.041), 1, 140),
      new T.MeshBasicMaterial({ ...spriteOpt, side: T.DoubleSide }),
    )
    hit.add(mesh)
    return mesh
  })
  const R = random(9132),
    N = 1550,
    seeds = Array.from({ length: N }, () => [R(), R() * Math.PI * 2, R(), R()])
  const geo = new T.BufferGeometry(),
    p = new Float32Array(N * 3),
    c = new Float32Array(N * 3),
    rgb = new T.Color()
  geo.setAttribute('position', new T.BufferAttribute(p, 3))
  geo.setAttribute('color', new T.BufferAttribute(c, 3))
  const spray = new T.Points(
    geo,
    new T.PointsMaterial({ ...spriteOpt, vertexColors: true, size: 0.32, map: tex }),
  )
  spray.frustumCulled = false
  hit.add(spray)
  const core = new T.Mesh(new T.DodecahedronGeometry(0.236, 1), new T.MeshBasicMaterial({ color: 0xfff1da }))
  hit.add(core)
  const localUp = new T.Vector3(0, 0, 1)
  return (ev) => {
    hit.visible = !!ev
    if (!ev) return
    const { type, cell, age, ground } = ev,
      blast = type === 'comet',
      r = radius(ground),
      color = palette[type]
    const seconds = blast ? 5.8 : 1.97,
      fade = 1 - smooth(0.4, seconds, age)
    hit.quaternion.setFromUnitVectors(localUp, unit(grid[cell]))
    const lead = -Math.min(0, age),
      v = clamp(age / seconds)
    const source = (a, pos) => pos.set(-a * 9.46, 9.73 * a + a * a * 1.66, r + 4.33 * a + 0.32)
    core.visible = age < 0.05
    source(lead, core.position)
    flame.position.copy(core.position)
    flash.position.copy(core.position)
    glint.position.copy(core.position)
    flame.material.color.set(color)
    const pop = age < 0 ? 0 : Math.exp(-age * 2.98)
    flame.scale.setScalar(blast ? 3 + pop * 20 + v * 9 : 2.7)
    flame.material.opacity = fade * (blast ? 1.34 : 0.89)
    flash.scale.setScalar(blast ? 1.72 + pop * 11.8 : 1.32)
    flash.material.opacity = fade
    glint.visible = blast
    glint.scale.set(14 + 38 * pop, 0.21 + 3.88 * pop, 1)
    glint.material.opacity = age < 0 ? 0.66 : 1.22 * pop
    rings.forEach((ring, i) => {
      const x = (age - 0.104 * i) / (blast ? 2.6 : 1.25)
      ring.visible = x > 0 && x < 1
      if (!ring.visible) return
      const a = lerp(0.014, blast ? 1.33 : 0.244, 1 - (1 - x) ** 2)
      ring.scale.setScalar((r + 0.28) * Math.sin(a))
      ring.position.z = (r + 0.34) * Math.cos(a)
      ring.material.color.set(i === 2 ? 0xfff9f0 : color)
      ring.material.opacity = (1 - x) * (0.51 + i * 0.22)
    })
    for (let i = 0; i < N; i++) {
      const [l, a, f, b] = seeds[i],
        j = i * 3
      const t = Math.max(0.0, age),
        fire = blast && i < 610
      if (age < 0) {
        const u = l * l * 0.92,
          k = (0.06 + l * 0.56) * f
        const m = lead + u
        p[j] = -9.46 * m + Math.sin(a) * k
        p[j + 1] = m * 9.73 + m * m * 1.66 + Math.cos(a) * k
        p[j + 2] = r + 0.32 + 4.33 * m + Math.cos(a) * k
        rgb.set(l < 0.27 ? 0xfff2bf : 0xff6419).multiplyScalar(1 - l)
      } else if (blast) {
        const t0 = fire ? Math.max(0.0, t - b * 0.43) : t
        const q = (fire ? 0.47 + f * 2.8 : 0.43 + 5 * f) * Math.pow(t0, 0.78)
        const h = t0 * (fire ? l * 5.84 : 1.06 + 2.64 * l) - 1.75 * t0 * t0
        p[j] = q * Math.cos(a)
        p[j + 1] = q * Math.sin(a)
        p[j + 2] = r + 0.23 + h - q * q * 0.056
        rgb.set(b < 0.31 ? 0xffeab0 : 0xff5b1a).multiplyScalar((1 - v) * (fire ? 0.78 : 1.22))
      } else {
        const q = (0.2 + 1.85 * Math.sqrt(l)) * (0.61 + 0.4 * v)
        p[j] = q * Math.cos(a)
        p[j + 1] = q * Math.sin(a)
        const drop = type === 'rain' || type === 'sink'
        p[j + 2] = r - q * q * 0.052 + (drop ? (b * 2.5 - 4 * t + 12) % 2.5 : t * (0.24 + b * 1.03))
        rgb.set(color).multiplyScalar(f * (1 - v))
      }
      c[j] = rgb.r
      c[j + 1] = rgb.g
      c[j + 2] = rgb.b
    }
    spray.material.size = age < 0.0 ? 0.41 : blast ? 0.28 : 0.137
    spray.material.opacity = fade
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true
  }
}
