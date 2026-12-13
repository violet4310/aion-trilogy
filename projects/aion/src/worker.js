import { makeGrid } from './grid.js'
import { createSimulation } from './sim.js'
import { evaluate } from './search.js'
self.onmessage = ({ data: { state, seed, tasks } }) => {
  const sim = createSimulation(makeGrid(seed).grid, seed)
  const results = []
  for (const a of tasks) {
    results.push(evaluate(sim, state, a))
    if (results.length % 10 === 0) self.postMessage({ completed: results.length })
  }
  self.postMessage({ completed: results.length, results })
}
