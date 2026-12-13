import { clamp, hash, smooth } from './grid.js'

// Sampling budgets, not probabilities. Sparse or entirely flooded worlds can
// have fewer legal sites for a tool. Reallocate those slots in the final pass.
const quotas = { settle: 244, forest: 170, rain: 152, raise: 172, sink: 158, comet: 104 }
const tools = Object.keys(quotas)
const { abs, min, max, ceil, fround } = Math

export function candidates(grid, state, seed) {
  const { height, forest, water, towns, year } = state
  const sites = Object.fromEntries(tools.map((t) => [t, []]))
  const salt = seed ^ Math.imul(year, 0x7feb352d)
  for (const g of grid) {
    const i = g.id,
      h = height[i],
      land = h > 0
    let landCount = land ? 1 : 0,
      trees = land ? forest[i] : 0,
      rain = land ? water[i] : 0
    for (const j of g.neighbors)
      if (height[j] > 0) {
        landCount++
        trees += forest[j]
        rain += water[j]
      }
    const fraction = landCount / (1 + g.neighbors.length)
    const coast = 4 * fraction * (1 - fraction)
    const w = rain / (landCount || 1),
      f = trees / (landCount || 1)
    const mild = 1 - smooth(0.54, 0.95, abs(g.y))
    const flat = 1 - smooth(0.22, 0.8, h)
    const arable = mild * flat
    let nearest = -1,
      hub = 0,
      urgency = 0,
      access = 0
    // The simulator stores unit vectors at float32 precision. Use exactly the
    // same test for exclusion zones, including sites right at their boundary.
    const x = fround(g.x),
      y = fround(g.y),
      z = fround(g.z)
    for (const t of towns) {
      const u = grid[t.cell]
      const d = x * fround(u.x) + y * fround(u.y) + z * fround(u.z)
      nearest = max(nearest, d)
      const local = smooth(0.95, 0.9995, d)
      hub += local * (0.4 + 0.6 * clamp(t.pop / 6500))
      urgency += local * (0.6 * t.stress + 0.25 * (1 - t.stores) + 0.15)
      access = max(access, smooth(0.63, 0.9, d) * (1 - 0.5 * smooth(0.94, 1, d)))
    }
    hub = min(1, hub)
    urgency = min(1, urgency)
    const dry = 1 - w
    const score = {
      settle:
        land && towns.length < 64 && nearest <= 0.988 ? 2.5 * arable + 2 * w + f + 0.65 * coast + access : -1,
      forest:
        land && trees < landCount ? (1 - f) * (1.8 * arable + 0.8 * w + fraction) + 1.7 * hub + urgency : -1,
      rain: land && rain < landCount ? dry * (2.4 + arable + fraction) + 2.2 * hub + 1.7 * urgency : -1,
      raise: h < 1 ? 1.8 * coast + arable + hub + (land ? 0 : 1 + g.wet) : -1,
      sink: h > -0.99 ? 1.5 * fraction + dry + hub + urgency + (land ? 1 - f : 0) : -1,
      comet: 2.7 * hub + coast + fraction,
    }
    for (let k = 0; k < tools.length; k++) {
      const type = tools[k]
      if (score[type] < 0) continue
      // Always test direct aid or direct impact at a settlement.
      const direct = nearest > 0.9999 && type !== 'raise'
      const rank = score[type] + 1.7 * hash(salt + k * 65537, i) + (direct ? 10 : 0)
      sites[type].push({ cell: i, rank })
    }
  }

  // Reserve a geographically dispersed sample before fine-grained offsets
  // around the most promising sites. Each legal (tool, tile) appears once.
  const result = [],
    fallback = []
  for (const type of tools) {
    const ranked = sites[type].sort((a, b) => b.rank - a.rank || a.cell - b.cell)
    const blocked = new Uint8Array(grid.length),
      selected = new Set()
    const quota = quotas[type]
    for (const { cell } of ranked) {
      if (blocked[cell]) continue
      selected.add(cell)
      blocked[cell] = 1
      for (const j of grid[cell].neighbors) {
        blocked[j] = 1
        for (const k of grid[j].neighbors) blocked[k] = 1
      }
      if (selected.size >= ceil(0.45 * quota)) break
    }
    for (const { cell } of ranked) {
      if (selected.has(cell)) continue
      if (selected.size < quota) selected.add(cell)
      else fallback.push({ type, cell })
    }
    for (const cell of selected) result.push({ type, cell })
  }
  result.push(...fallback.slice(0, 1000 - result.length))
  // Mix tools across worker batches, with stable tie ordering.
  return result
    .map((a) => ({ ...a, rank: hash(salt + a.cell, tools.indexOf(a.type) + 1081) }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ type, cell }) => ({ type, cell }))
}

// Every branch starts from an isolated copy, including event history, buffers,
// city counters, and the remaining atmospheric dust from any past impact.
export function evaluate(sim, state, action, years = 50) {
  const future = structuredClone(state)
  if (action && !sim.apply(future, action)) throw new RangeError('该位置无法执行这项干预')
  let lowPop = Infinity,
    peakPop = 0
  for (let i = 0; i <= years; i++) {
    if (i) sim.step(future)
    let pop = 0
    for (const t of future.towns) pop += t.pop
    lowPop = min(lowPop, pop)
    peakPop = max(peakPop, pop)
  }
  const founded = future.nextId - state.nextId
  const lostTowns = state.towns.length + founded - future.towns.length
  return {
    type: action?.type ?? null,
    cell: action?.cell ?? null,
    ...sim.stats(future),
    lowPop,
    peakPop,
    founded,
    lostTowns,
  }
}
