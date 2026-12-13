// Run with Node >= 20: node analysis/reproduce.mjs
// All observations are generated here directly from the shipped simulator.
// The article template is data-independent except for its explanatory prose.
import { makeGrid, hash } from '../src/grid.js'
import { createSimulation } from '../src/sim.js'
import { readFile, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'

const seed = 6312,
  impactYear = 80,
  cell = 2187,
  targetYear = 140
const copy = structuredClone
const sum = (towns) => towns.reduce((a, t) => a + t.pop, 0)
const rounded = (x) => +x.toFixed(6)
function until(sim, s, end) {
  while (s.year < end) sim.step(s)
  return s
}
function hit(sim, s, target) {
  const b = copy(s)
  assert.ok(sim.apply(b, { type: 'comet', cell: target }))
  return b
}

// Reference case and coordinate data for an orthographic locator.
const { grid, faces } = makeGrid(seed)
const sim = createSimulation(grid, seed)
const base = until(sim, sim.initial(), impactYear)
const struck = hit(sim, base, cell)
assert.equal(base.towns[0].cell, cell)
assert.equal(base.towns[0].name, '风铃')
assert.equal(base.towns[0].pop, 10221)
assert.deepEqual(
  struck.towns.map((t) => [t.id, t.pop]),
  base.towns.slice(1).map((t) => [t.id, t.pop]),
)
const landCount = (s) => s.height.reduce((a, h) => a + Number(h > 0), 0)
const lostLand = landCount(base) - landCount(struck)

// Keep the city and its own ground cell together; no impossible drowned
// town can persist in any of the six intermediate states. This is an artificial
// intervention on snapshots, not another interaction available in the app.
function hybrid(mask) {
  const q = copy(base)
  if (mask & 1) q.towns = copy(struck.towns)
  if (mask & 2) {
    q.dust = struck.dust
    q.temp = struck.temp
  }
  for (let i = 0; i < grid.length; i++)
    if (mask & (i === cell ? 1 : 4))
      for (const key of ['height', 'forest', 'water']) q[key][i] = struck[key][i]
  q.landMean = landCount(q) / grid.length
  assert(q.towns.every((t) => q.height[t.cell] > 0))
  return q
}
// Average each switch's marginal difference over every ordering.
function shapley(v) {
  const sums = [0, 0, 0]
  for (const [a, b, c] of [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]) {
    let k = 0
    for (const i of [a, b, c]) {
      sums[i] += v[k | (1 << i)] - v[k]
      k |= 1 << i
    }
  }
  assert.equal(
    sums.reduce((s, v) => s + v, 0),
    6 * (v[7] - v[0]),
  )
  return sums.map((x) => rounded(x / 6))
}
const scenarios = Array.from({ length: 8 }, (_, mask) => hybrid(mask))
const A = copy(base),
  B = copy(struck),
  series = []
let census = 0
for (let y = impactYear; y <= 180; y++) {
  const a = sim.stats(A),
    b = sim.stats(B),
    d = b.pop - a.pop
  const values = scenarios.map((z) => sum(z.towns) - a.pop)
  assert.equal(values[0], 0)
  assert.equal(values[7], d)
  const target = A.towns.find((t) => t.cell === cell)
  const original = (s) => sum(s.towns.filter((t) => t.born <= impactYear && t.cell !== cell))
  const newer = (s) => sum(s.towns.filter((t) => t.born > impactYear))
  const groups = [-target.pop, original(B) - original(A), newer(B) - newer(A)]
  assert.equal(
    groups.reduce((a, b) => a + b, 0),
    d,
  )
  if (y > impactYear) census += d
  series.push({
    y,
    a: a.pop,
    b: b.pop,
    d,
    c: census,
    groups,
    values,
    shap: shapley(values),
    stress: rounded(target.stress),
    food: rounded(target.stores),
    capacity: target.capacity,
    water: [rounded(a.water), rounded(b.water)],
    temp: [rounded(a.temp), rounded(b.temp)],
  })
  if (y === 81) {
    const c = [A, B].map((s) => s.towns.find((t) => t.name === '晨钟'))
    assert.deepEqual(
      c.map((t) => [t.cell, t.origin, t.pop]),
      [
        [1940, '风铃', 1640],
        [1142, '海榆', 1640],
      ],
    )
  }
  if (y === 180) break
  for (const world of [A, B, ...scenarios]) sim.step(world)
}
const primary = series[targetYear - impactYear]
assert.equal(primary.d, 5110)
assert.equal(primary.c, -391951)
assert.deepEqual(
  series.filter((t) => t.d > 0).map((t) => t.y),
  Array.from({ length: 26 }, (_, i) => i + 132),
)
assert(series.slice(1).every((t) => t.c < 0))
assert.equal(Math.max(...series.map((t) => -t.groups[0])), 11007)

// Inspect the actual pre-trade network at the crossover. With no storm in
// this year, the previous census is exactly the harvest's demand denominator.
const network = until(sim, copy(base), 131)
const peers = sim
  .routes(network)
  .filter((p) => p.includes(1))
  .map(([i, j]) => i + j - 1)
const harvest = sim.step(copy(network))
assert(hash(seed + 19, 132) >= 0.22)
const coverage = [1, ...peers].map((id) => {
  const t = harvest.towns.find((t) => t.id === id)
  const population = network.towns.find((t) => t.id === id).pop
  const food = t.capacity * (0.93 + 0.14 * hash(seed + 132 * 97, t.cell))
  assert(food < population)
  return { name: t.name, population, food: Math.round(food), pct: Math.round((100 * food) / population) }
})
assert.deepEqual(
  coverage.map((t) => t.pct),
  [43, 32, 35, 84],
)

// Same 60-year follow-up for every trial. Include all 256 seeds, even if
// their first settlement would have vanished before year 80.
function trial(engine, state, target) {
  const a = copy(state),
    b = hit(engine, state, target)
  const lost = sum(a.towns) - sum(b.towns)
  let c = 0,
    d = 0
  for (let k = 1; k <= 60; k++) {
    engine.step(a)
    engine.step(b)
    d = sum(b.towns) - sum(a.towns)
    c += d
  }
  return { d, c, lost }
}
const dates = [],
  natural = sim.initial()
for (let y = 60; y <= 100; y++) {
  until(sim, natural, y)
  dates.push({ y, ...trial(sim, natural, cell) })
}
assert.equal(dates[20].d, primary.d)
const seeds = []
for (let key = 1; key <= 256; key++) {
  const engine = createSimulation(makeGrid(key).grid, key)
  const s = engine.initial(),
    target = s.towns[0].cell
  until(engine, s, impactYear)
  seeds.push({ seed: key, cell: target, alive: s.towns.some((t) => t.id === 1), ...trial(engine, s, target) })
}

function globe() {
  const g = grid[cell],
    h = Math.hypot(g.x, g.z)
  function projection(v) {
    const east = (g.z * v.x - g.x * v.z) / h
    const north = h * v.y - (g.y * (g.x * v.x + g.z * v.z)) / h
    const depth = g.x * v.x + g.y * v.y + g.z * v.z
    return [Math.round(east * 1780) / 10, Math.round(-north * 1780) / 10, depth]
  }
  const land = [],
    levels = [0, 0.24, 0.5].map(() => [])
  for (const t of grid) {
    const [x, y, z] = projection(t)
    if (z > 0 && t.h > 0) land.push([x, y, Math.round(z * 10) / 10])
  }
  for (const f of faces) {
    const p = f.map((i) => projection(grid[i]))
    if (p.some((a) => a[2] < 0)) continue
    for (const [k, alt] of [0, 0.24, 0.5].entries()) {
      const pair = []
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3,
          a = grid[f[i]].h,
          b = grid[f[j]].h
        if (a < alt === b < alt) continue
        const r = (alt - a) / (b - a)
        pair.push([0, 1].map((dim) => Math.round(10 * (p[i][dim] + r * (p[j][dim] - p[i][dim]))) / 10))
      }
      if (pair.length === 2) levels[k].push('M' + pair[0].join(',') + 'L' + pair[1].join(','))
    }
  }
  const centers = base.towns
    .map((t) => [...projection(grid[t.cell]), t.name, t.pop, t.id])
    .filter((a) => a[2] > 0)
    .map(([x, y, , name, pop, id]) => [x, y, name, pop, id])
  return { land, levels: levels.map((s) => s.join('')), centers, links: sim.routes(base) }
}
const data = { seed, impactYear, cell, series, dates, seeds, lostLand, coverage, globe: globe() }
const stats = (xs) => ({
  trials: xs.length,
  positive: xs.filter((t) => t.d > 0).length,
  atLeastCase: xs.filter((t) => t.d >= primary.d).length,
  positiveCensus: xs.filter((t) => t.c > 0).length,
  min: Math.min(...xs.map((t) => t.d)),
  max: Math.max(...xs.map((t) => t.d)),
  absent: xs.filter((t) => t.alive === false).length,
})
assert.equal(stats(dates).positive, 27)
assert.equal(stats(dates).positiveCensus, 0)
assert.equal(stats(seeds).positive, 42)
assert.equal(stats(seeds).positiveCensus, 5)
assert.equal(stats(seeds).atLeastCase, 6)
assert.deepEqual(
  seeds.filter((t) => !t.alive).map((t) => t.seed),
  [197],
)
console.log('Endpoint', primary, '\nCoverage', coverage, '\nYears', stats(dates), '\nWorlds', stats(seeds))
const json = JSON.stringify(data).replaceAll('<', '\\u003c')
const here = (file) => new URL(file, import.meta.url)
const template = await readFile(here('essay.template.html'), 'utf8')
assert(template.includes('/*RUN_DATA*/'))
const html = template.replace('/*RUN_DATA*/', () => json)
await writeFile(here('fengling.html'), html)
console.log('Generated', fileURLToPath(here('fengling.html')), Buffer.byteLength(html), 'bytes')
