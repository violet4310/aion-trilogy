import { candidates, evaluate } from './search.js'
const source = WORKER_SOURCE
export function forecast(timeline, progress, finish, failure) {
  const { grid, seed, now, sim } = timeline,
    state = now.state
  const control = evaluate(sim, state, null)
  const tasks = candidates(grid, state, seed)
  const size = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 1))
  let pool = [],
    url,
    closed = false
  function cancel() {
    closed = true
    pool.forEach((w) => w.terminate())
    pool = []
    if (url) URL.revokeObjectURL(url)
  }
  function done(data) {
    cancel()
    finish({ data, control })
  }
  async function serial() {
    const data = []
    try {
      for (const action of tasks) {
        if (closed) return
        data.push(evaluate(sim, state, action))
        if (data.length % 7 === 0) {
          progress(data.length, tasks.length)
          await new Promise((resolve) => setTimeout(resolve, 0))
        }
      }
      done(data)
    } catch (e) {
      failure(e)
    }
  }
  let fallback = false
  function retry() {
    if (fallback || closed) return
    fallback = true
    cancel()
    closed = false
    serial()
  }
  const counts = Array(size).fill(0),
    buckets = []
  try {
    url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    for (let i = 0; i < size; i++) {
      const w = new Worker(url)
      pool.push(w)
      w.onerror = (e) => {
        e.preventDefault()
        retry()
      }
      w.onmessage = ({ data }) => {
        if (fallback || closed) return
        counts[i] = data.completed
        progress(
          counts.reduce((s, n) => s + n, 0),
          tasks.length,
        )
        if (data.results) {
          buckets[i] = data.results
          if (buckets.filter(Boolean).length === size) done(buckets.flat())
        }
      }
      w.postMessage({
        state,
        seed,
        tasks: tasks.slice(
          Math.floor((tasks.length * i) / size),
          Math.floor((tasks.length * (i + 1)) / size),
        ),
      })
    }
  } catch {
    retry()
  }
  return cancel
}
