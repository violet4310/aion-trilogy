export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function hash(a, b = 0) {
  let j = (a ^ Math.imul(b + 7, 0x9e3779b9)) | 0
  j = Math.imul(j ^ (j >>> 16), 0x7feb352d)
  j = Math.imul(j ^ (j >>> 15), 0x846ca68b)
  return ((j ^ (j >>> 16)) >>> 0) / 4294967296
}
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const lerp = (a, b, v) => a + (b - a) * v
export function smooth(a, b, x) {
  const v = clamp((x - a) / (b - a))
  return v * v * (3 - 2 * v)
}
const { hypot, floor, abs } = Math
function noise(seed) {
  const cells = Array.from({ length: 32768 }, (_, i) => hash(i, seed) * 2 - 1)
  const s = (x) => x * x * x * (x * (x * 6 - 15) + 10)
  return function (x, y, z, f) {
    x = x * f + 3.46
    y = y * f + 14.54
    z = z * f + 17.71
    const i = floor(x),
      j = floor(y),
      k = floor(z),
      u = s(x - i),
      v = s(y - j),
      w = s(z - k)
    const row = (a, b) => {
      const p = ((a & 31) << 5) | ((b & 31) << 10)
      return lerp(cells[p | (i & 31)], cells[p | ((i + 1) & 31)], u)
    }
    return lerp(lerp(row(j, k), row(j + 1, k), v), lerp(row(j, k + 1), row(j + 1, k + 1), v), w)
  }
}
export function makeGrid(seed = 6312) {
  const grid = [],
    g = (1 + Math.sqrt(5)) / 2
  function push(x, y, z) {
    const f = hypot(x, y, z),
      id = grid.length
    grid.push({ x: x / f, y: y / f, z: z / f, id, neighbors: [] })
    return id
  }
  for (const a of [-1, 1])
    for (const b of [-g, g]) {
      push(a, b, 0)
      push(0, a, b)
      push(b, 0, a)
    }
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
  let faces = []
  for (const a of grid)
    for (const b of grid)
      for (const c of grid) {
        if (a.id >= b.id || b.id >= c.id || Math.min(dot(a, b), dot(a, c), dot(b, c)) < 0.4) continue
        const cross =
          (a.y * b.z - a.z * b.y) * c.x + (a.z * b.x - a.x * b.z) * c.y + (a.x * b.y - a.y * b.x) * c.z
        faces.push(cross > 0 ? [a.id, b.id, c.id] : [a.id, c.id, b.id])
      }
  for (let level = 0; level < 4; level++) {
    const cache = new Map(),
      next = []
    const midpoint = (i, j) => {
      const key = i < j ? i * 4096 + j : j * 4096 + i
      if (!cache.has(key)) {
        const a = grid[i],
          b = grid[j]
        cache.set(key, push(a.x + b.x, a.y + b.y, a.z + b.z))
      }
      return cache.get(key)
    }
    for (const [a, b, c] of faces) {
      const d = midpoint(a, b),
        e = midpoint(b, c),
        f = midpoint(c, a)
      next.push([a, d, f], [d, b, e], [e, c, f], [d, e, f])
    }
    faces = next
  }
  for (const [a, b, c] of faces) {
    grid[a].neighbors.push(b)
    grid[b].neighbors.push(c)
    grid[c].neighbors.push(a)
  }
  const n = noise(seed),
    w = noise(seed + 99),
    m = noise(seed + 543)
  for (const v of grid) {
    let { x, y, z } = v
    const bend = 0.26 * m(x, y, z, 2.4),
      u = x + bend,
      vv = y + 0.18 * n(y, x, z, 3.3)
    v.h =
      0.84 * n(u, vv, z, 2.53) +
      0.4 * n(u, vv, z, 5.2) +
      0.224 * n(x, y, z, 10.1) +
      0.14 * n(x, y, z, 19) +
      0.05 * abs(v.y)
    v.wet = clamp(
      0.57 + 0.33 * w(x, y, z, 2.41) + 0.28 * w(x, y, z, 4.8) + 0.2 * w(x, y, z, 10.56) - 0.09 * abs(y),
    )
  }
  const levels = grid.map((g) => g.h).sort((a, b) => a - b)
  const sea = levels[Math.floor(grid.length * 0.535)]
  for (const v of grid) {
    let h = v.h - sea
    if (h > 0) h = h * 0.84 + 0.19 * (1 - abs(m(v.x, v.y, v.z, 6.5))) * smooth(0.3, 0.82, h)
    v.h = clamp(h, -1, 1)
  }
  return { grid, faces }
}
