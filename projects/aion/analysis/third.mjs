// node analysis/third.mjs           全部单次干预 + 两场雨
// node analysis/third.mjs --quick   只复算已知解及其邻域
import { Worker, parentPort, workerData } from 'node:worker_threads'
import { strict as assert } from 'node:assert'
import { makeGrid } from '../src/grid.js'
import { createSimulation } from '../src/sim.js'

const seed = 6312,
  { grid } = makeGrid(seed)
const sim = createSimulation(grid, seed),
  base = sim.initial()
while (base.year < 80) sim.step(base)
const home = base.towns[0].cell
const types = ['forest', 'rain', 'raise']
const lift = [285, 75, 286, 1102, 1107, 1121, 2177, 1136]

function run(actions) {
  const s = structuredClone(base)
  for (const a of actions) if (!sim.apply(s, a)) return null
  let census = 0
  while (s.year < 140) {
    sim.step(s)
    for (const t of s.towns) census += t.pop
  }
  const { pop, forest } = sim.stats(s)
  return { pop, census, forest, home: s.towns.find((t) => t.id === 1 && t.cell === home)?.pop ?? 0 }
}

const A = run([]),
  B = run([{ type: 'comet', cell: home }])
const pass = (r) => r && r.home > 0 && r.pop > B.pop && r.census > A.census
const rain = (a, b) =>
  run([
    { type: 'rain', cell: a },
    { type: 'rain', cell: b },
  ])
const around = (cell) => [cell, ...grid[cell].neighbors]

// 单次扫描穷举全部格点。两次降雨只验证给定的局部邻域，不声称全局最优。
function scan(offset) {
  const counts = { forest: 0, rain: 0, raise: 0 },
    wins = []
  for (let cell = offset; cell < grid.length; cell += 2) {
    for (const type of types) {
      const result = run([{ type, cell }])
      if (!result) continue
      counts[type]++
      if (pass(result)) wins.push({ type, cell, ...result })
    }
  }
  return { counts, wins }
}

if (parentPort) parentPort.postMessage(scan(workerData))
else {
  const C = rain(630, 118)
  assert.deepEqual(C, rain(118, 630))
  assert(pass(C) && C.forest > A.forest)
  assert.deepEqual([C.pop, C.census, C.home], [183758, 9702103, 2707])
  console.table({ A, B, C })
  const pairs = around(630).flatMap((a) => around(118).map((b) => rain(a, b)))
  const valid = pairs.filter(pass)
  console.log('两场雨邻域', {
    pairs: pairs.length,
    wins: valid.length,
    greener: valid.filter((r) => r.forest > A.forest).length,
  })

  if (process.argv.includes('--quick')) {
    const results = lift.map((cell) => ({ cell, ...run([{ type: 'raise', cell }]) }))
    assert(results.every(pass))
    console.table(results)
  } else {
    const other = new Promise((resolve, reject) =>
      new Worker(new URL(import.meta.url), { workerData: 1 }).once('message', resolve).once('error', reject),
    )
    const a = scan(0),
      b = await other
    const counts = Object.fromEntries(types.map((k) => [k, a.counts[k] + b.counts[k]]))
    const legal = Object.values(counts).reduce((s, n) => s + n, 0)
    const wins = a.wins.concat(b.wins).sort((x, y) => y.pop - x.pop)
    assert.equal(legal, 7165)
    assert(wins.every((r) => r.type === 'raise' && r.forest <= A.forest))
    assert.deepEqual(
      wins.map((r) => r.cell),
      lift,
    )
    console.log('全部合法单次选择', counts, { legal, wins: wins.length })
    console.table(wins)
  }
}
