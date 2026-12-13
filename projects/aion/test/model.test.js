import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Timeline, coordinates } from '../src/timeline.js'
import { candidates, evaluate } from '../src/search.js'

test('球面网格的每一条边双向相接，满足欧拉公式', () => {
  const { grid, faces } = new Timeline({ year: 0 })
  assert.equal(grid.length, 2562)
  let edges = 0
  for (const p of grid) {
    assert(Math.abs(Math.hypot(p.x, p.y, p.z) - 1) < 1e-10)
    for (const j of p.neighbors) {
      assert(grid[j].neighbors.includes(p.id))
      edges++
    }
  }
  assert.equal(grid.length - edges / 2 + faces.length, 2)
})

test('不改变世界的操作不会抹掉尚未重演的历史', () => {
  const l = new Timeline()
  const cell = l.now.state.towns[0].cell
  l.seek(63)
  l.change({ type: 'comet', cell })
  l.seek(111)
  const end = structuredClone(l.now)
  l.seek(51)
  assert.equal(l.change({ type: 'settle', cell }), false)
  assert.equal(l.b.edits.length, 1)
  l.seek(111)
  assert.deepEqual(l.now, end)
  l.seek(60)
  l.change({ type: 'rain', cell })
  assert.deepEqual(l.b.edits, [{ year: 60, cell, type: 'rain' }])
  l.seek(111)
  assert.notDeepEqual(l.now.stats, end.stats)
  assert.deepEqual(new Timeline(l.save()).now, l.now)
})

test('分岔实验可以独立回放、保存、撤销与合并', () => {
  const line = new Timeline({ year: 80 })
  const original = structuredClone(line.now)
  const home = original.state.towns[0]
  assert.equal(home.pop, 10221)
  assert.equal(home.name, '风铃')
  line.split()
  assert(line.change({ type: 'comet', cell: home.cell }))
  assert.deepEqual(line.base, original)
  line.seek(140)
  const delta = (y) => line.b.frames[y].stats.pop - line.a.frames[y].stats.pop
  assert.deepEqual([line.base.stats.pop, line.now.stats.pop], [176918, 182028])
  assert.equal(
    Array.from({ length: 61 }, (_, i) => i + 80).find((y) => delta(y) > 0),
    132,
  )
  let years = 0
  for (let y = 81; y <= 140; y++) years += delta(y)
  assert.equal(years, -391951)
  const copy = new Timeline(JSON.parse(JSON.stringify(line.save())))
  assert.deepEqual(copy.now, line.now)
  assert.deepEqual(copy.base, line.base)
  assert(line.undo())
  assert.deepEqual(line.now, line.base)
  assert(!line.undo())
  copy.choose(true)
  assert.equal(copy.now.stats.pop, 182028)
  assert.equal(copy.base, undefined)
  copy.seek(12)
  assert.equal(copy.year, 12)
})

test('南纬七度的海底与二十五年后的人口迁移', () => {
  const l = new Timeline({ year: 80 })
  assert.equal(coordinates(l.grid[1107]), '7.0°S  48.6°W')
  assert(l.now.state.height[1109] < 0)
  l.change({ cell: 1107, type: 'raise' })
  assert(l.now.state.height[1109] > 0)
  const t = l.seek(105).state.towns.find((t) => t.cell === 1109)
  assert.deepEqual([t.name, t.origin, t.born, t.pop], ['竹深', '晚晴', 105, 1640])
  assert.equal(l.seek(140).stats.pop, 182811)
})

test('千次推演的候选项有效且互异，部分结果逐帧复核', () => {
  const l = new Timeline(),
    baseline = structuredClone(l.now)
  const set = candidates(l.grid, l.now.state, l.seed)
  assert.equal(set.length, 1000)
  assert.equal(new Set(set.map((t) => t.type + '@' + t.cell)).size, 1000)
  assert.deepEqual(set, candidates(l.grid, l.now.state, l.seed))
  for (const a of set) assert(l.sim.apply(structuredClone(l.now.state), a))
  for (const type of new Set(set.map((r) => r.type))) {
    const a = set.find((r) => r.type === type)
    const forecast = evaluate(l.sim, l.now.state, a)
    const twin = new Timeline(l.save())
    twin.change(a)
    twin.seek(101)
    for (const k of Object.keys(twin.now.stats)) assert.equal(twin.now.stats[k], forecast[k])
  }
  assert.deepEqual(l.now, baseline)
})

test('不同种子走到第 360 年，城镇仍在陆地上，所有指标有限', () => {
  for (const seed of [1, 6312, 6313, 6315, 999999]) {
    const l = new Timeline({ seed, year: 360 })
    for (const { state, stats } of l.b.frames) {
      assert(Object.values(stats).every(Number.isFinite))
      assert.equal(
        state.towns.reduce((p, t) => p + t.pop, 0),
        stats.pop,
      )
      assert(state.towns.every((t) => t.pop >= 0 && state.height[t.cell] > 0))
    }
  }
})
