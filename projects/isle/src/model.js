import * as T from 'three'
export const V = (...a) => new T.Vector3(...a),
  C = (c) => new T.Color(c)
export const { sin, cos, PI, sqrt, pow, abs, min, max, hypot, exp } = Math,
  tau = PI * 2
export const clamp = (n, a = 0, b = 1) => max(a, min(b, n)),
  mix = (a, b, v) => a + (b - a) * v
export function smooth(a, b, v) {
  v = clamp((v - a) / (b - a))
  return v * v * (3 - 2 * v)
}
export function random(seed) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return mix(a, b, seed / 4294967296)
  }
}
export const pick = (r, list) => list[Math.floor(r(0, list.length))]
const shapes = {
  box: new T.BoxGeometry(),
  rock: new T.DodecahedronGeometry(),
  gem: new T.IcosahedronGeometry(),
  round: new T.IcosahedronGeometry(1, 1),
  point: new T.ConeGeometry(1, 1, 8),
  log: new T.CylinderGeometry(1, 1, 1, 9),
  bough: new T.CylinderGeometry(0.3, 1, 1, 8),
  tri: new T.ConeGeometry(1, 1, 5),
}
for (const key of ['rock', 'round', 'gem', 'bough', 'point', 'tri']) {
  const geo = shapes[key],
    pos = geo.attributes.position,
    colors = []
  for (let i = 0; i < pos.count; i++) {
    const v = clamp(0.82 + pos.getY(i) * 0.28, 0.48, 1.1)
    colors.push(v, v, 0.09 + v * 0.9)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
}
const plain = new T.MeshStandardMaterial({ roughness: 0.91, flatShading: true })
const tinted = plain.clone()
tinted.vertexColors = true
const axis = V(0, 1, 0)
export function batch() {
  const data = new Map(),
    temp = new T.Object3D()
  function put(key, color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    if (ry.isQuaternion) temp.quaternion.copy(ry)
    else temp.rotation.set(rx, ry, rz, 'YXZ')
    temp.updateMatrix()
    if (!data.has(key)) data.set(key, [])
    data.get(key).push([temp.matrix.clone(), C(color)])
  }
  function beam(p, q, r, color, key = 'log') {
    const delta = q.clone().sub(p),
      center = p.clone().lerp(q, 0.5),
      len = delta.length()
    put(
      key,
      color,
      ...center.toArray(),
      r,
      len,
      r,
      new T.Quaternion().setFromUnitVectors(axis, delta.normalize()),
    )
  }
  function add(group, shadows = true, material) {
    for (const [key, ar] of data) {
      const shape = shapes[key],
        mesh = new T.InstancedMesh(
          shape,
          material || (shape.attributes.color ? tinted : plain),
          ar.length,
        )
      ar.forEach(([mat, c], i) => {
        mesh.setMatrixAt(i, mat)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = mesh.receiveShadow = shadows
      group.add(mesh)
    }
    data.clear()
  }
  return { put, beam, add }
}
export function mesh(group, g, m, x = 0, y = 0, z = 0, shadows = true) {
  const obj = new T.Mesh(g, m)
  group.add(obj)
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = shadows
  return obj
}
export function surface(group, points, colors, indices, material) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  if (colors) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (indices) geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(
    group,
    geo,
    material || new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }),
  )
}
export function glow() {
  const el = document.createElement('canvas')
  el.width = el.height = 128
  const ctx = el.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[1, 0.72, 0.32, 0.16, 0.07, 0.035, 0].forEach((a, i) =>
    grad.addColorStop(i / 6, 'rgba(255,255,255,' + a + ')'),
  )
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(el)
}
