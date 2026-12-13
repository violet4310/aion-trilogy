import { createSimulation } from './sim.js'
import { makeGrid, clamp } from './grid.js'
export const LIMIT = 360
export const tools = {
  raise: '隆起',
  sink: '沉降',
  rain: '降雨',
  forest: '植林',
  settle: '建城',
  comet: '彗星',
}
export const eventKinds = {
  growth: '成长',
  storm: '风暴',
  drought: '干旱',
  found: '新城',
  action: '干预',
  recover: '复苏',
  loss: '消逝',
  trade: '通航',
}
export function coordinates({ x, y, z }) {
  const lat = (Math.asin(y) * 180) / Math.PI,
    lon = (Math.atan2(x, z) * 180) / Math.PI
  return (
    Math.abs(lat).toFixed(1) +
    '°' +
    (lat < 0 ? 'S' : 'N') +
    '  ' +
    Math.abs(lon).toFixed(1) +
    '°' +
    (lon < 0 ? 'W' : 'E')
  )
}
// Every stored frame is immutable. Only its successor is ever passed to step().
class Track {
  constructor(sim, edits = [], prefix = []) {
    this.sim = sim
    this.frames = prefix
    this.edits = edits.slice()
  }
  snapshot(state) {
    return { state, stats: this.sim.stats(state), routes: this.sim.routes(state) }
  }
  at(index) {
    while (this.frames.length <= index) {
      const prev = this.frames.at(-1)
      const state = prev ? this.sim.step(structuredClone(prev.state)) : this.sim.initial()
      for (const edit of this.edits) if (edit.year === state.year) this.sim.apply(state, edit)
      this.frames.push(this.snapshot(state))
    }
    return this.frames[index]
  }
  copy(y) {
    this.at(y)
    return new Track(
      this.sim,
      this.edits.filter((a) => a.year <= y),
      this.frames.slice(0, y + 1),
    )
  }
  change(year, action) {
    const state = structuredClone(this.at(year).state)
    if (!this.sim.apply(state, action)) return false
    this.edits = this.edits.filter((a) => a.year <= year)
    this.edits.push({ year, type: action.type, cell: action.cell })
    this.frames.length = year
    this.frames.push(this.snapshot(state))
    return true
  }
  undo(year, minEdit) {
    const prev = this.edits.filter((e) => e.year <= year)
    if (prev.length <= minEdit) return false
    const { year: first } = prev.pop()
    this.edits = prev
    this.frames.length = first
    this.at(year)
    return true
  }
}
export class Timeline {
  constructor({ seed = 6312, year = 51, ref = null, edits = [], fork = null } = {}) {
    this.seed = seed
    Object.assign(this, makeGrid(seed))
    const sim = (this.sim = createSimulation(this.grid, seed))
    this.b = new Track(sim, edits)
    this.a = ref ? new Track(sim, ref) : null
    this.fork = fork
    this.seek(year)
  }
  seek(year) {
    this.year = clamp(Math.round(year), this.fork || 0, LIMIT)
    this.now = this.b.at(this.year)
    this.base = this.a?.at(this.year)
    return this.now
  }
  split() {
    // Discard scheduled later edits: either future starts with the same present.
    this.a = this.b.copy(this.year)
    this.b = this.a.copy(this.year)
    this.fork = this.year
    this.seek(this.year)
  }
  choose(keepB) {
    if (!keepB && this.a) this.b = this.a
    this.a = null
    this.fork = null
    this.seek(this.year)
  }
  change(action) {
    if (!this.b.change(this.year, action)) return false
    this.seek(this.year)
    return true
  }
  get canUndo() {
    return this.b.edits.filter((e) => e.year <= this.year).length > (this.a?.edits.length || 0)
  }
  undo() {
    if (!this.b.undo(this.year, this.a?.edits.length || 0)) return false
    this.seek(this.year)
    return true
  }
  save() {
    return {
      seed: this.seed,
      year: this.year,
      edits: this.b.edits,
      ref: this.a?.edits || null,
      fork: this.fork,
    }
  }
}
