import { forecast } from './forecast.js'
import { tools, coordinates } from './timeline.js'
import { $, $$, click, setupCanvas, sign, fmt, metric } from './ui.js'
const colors = {
  raise: '#ffbc65',
  settle: '#ffdf94',
  forest: '#75de9b',
  rain: '#66d0fc',
  sink: '#8998fd',
  comet: '#ff7762',
}
export function createPlanner(replay, sound) {
  let query, base, items, rank, goal, index, points, cancel
  const dialog = $('#planner'),
    chart = $('#scatter')
  function paint() {
    if (!dialog.open || !items) return
    const { ctx, w, h } = setupCanvas(chart)
    const left = 46,
      right = w - 18,
      bottom = h - 28,
      top = 33
    const bounds = (k) => {
      const arr = items.concat(base).map((x) => x[k]),
        a = Math.min(...arr),
        b = Math.max(...arr)
      const pad = Math.max((b - a) * 0.044, k === 'pop' ? 1 : 0.0001)
      return [a - pad, b + pad - a + pad]
    }
    const [x0, dx] = bounds('forest'),
      [y0, dy] = bounds('pop')
    const point = (m) => [
      left + ((right - left) * (m.forest - x0)) / dx,
      bottom - ((bottom - top) * (m.pop - y0)) / dy,
    ]
    ctx.font = '11px -apple-system, sans-serif'
    ctx.fillStyle = '#bccbd6'
    ctx.fillText('人口 ↑', 3, 22)
    ctx.textAlign = 'right'
    ctx.fillText('森林覆盖率 →', right, h - 2)
    const [cx, cy] = point(base)
    ctx.strokeStyle = '#b2c5e733'
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.moveTo(cx, top)
    ctx.lineTo(cx, bottom)
    ctx.moveTo(left, cy)
    ctx.lineTo(right, cy)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#54e7bd0c'
    ctx.fillRect(cx, top, right - cx, cy - top)
    ctx.fillStyle = '#a1b3ca'
    ctx.font = '10px monospace'
    ctx.fillText(fmt(base.pop), left - 5, cy + 3)
    ctx.textAlign = 'center'
    ctx.fillText((base.forest * 100).toFixed(2) + '%', Math.min(cx, w - 129), bottom + 16)
    points = rank.map((m, i) => {
      const [x, y] = point(m)
      ctx.beginPath()
      ctx.arc(x, y, 2.15, 0, Math.PI * 2)
      ctx.fillStyle = colors[m.type] + 'ba'
      ctx.fill()
      return [x, y, i]
    })
    ctx.lineWidth = 1.7
    ctx.strokeStyle = '#f3ead9'
    ctx.strokeRect(cx - 3.7, cy - 3.7, 7.4, 7.4)
    const [x, y] = points[index]
    ctx.strokeStyle = colors[rank[index].type]
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, 7.2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fill()
  }
  function display() {
    const pick = rank[index],
      delta = pick.pop - base.pop,
      forest = (pick.forest - base.forest) * 100
    $('#outcome').innerHTML =
      '<div class="flex justify"><b style="color:' +
      colors[pick.type] +
      '">#' +
      (index + 1) +
      '　' +
      tools[pick.type] +
      ' · ' +
      pick.cell +
      '</b><small>' +
      coordinates(query.grid[pick.cell]) +
      '</small></div>' +
      metric('人口　' + fmt(pick.pop), sign(delta) + ' 人') +
      metric(
        '森林　' + (pick.forest * 100).toFixed(3) + '%',
        (forest > 0 ? '+' : '') + forest.toFixed(3) + ' 个百分点',
      )
    paint()
  }
  function choose(s) {
    goal = s
    index = 0
    const scaled = (k) => {
      const values = items.map((x) => x[k]),
        m = Math.min(...values),
        d = Math.max(...values) - m || 1
      return (x) => (x[k] - m) / d
    }
    const p = scaled('pop'),
      f = scaled('forest')
    const score = (x) => (goal === 'balanced' ? p(x) + f(x) : x[goal])
    rank = items.slice().sort((a, b) => score(b) - score(a) || b.pop - a.pop)
    for (const b of $$('[data-goal]')) b.classList.toggle('chosen', b.dataset.goal === goal)
    const both = items.filter((e) => e.pop > base.pop && e.forest > base.forest).length
    $('#planfoot').textContent =
      both +
      ' 个方案两项均高于对照。' +
      (goal === 'balanced' ? '兼顾排名将两项分别归一化后等权相加。' : '点击图中的点可以换方案。') +
      '结果限于本次采样。'
    display()
  }
  chart.onclick = (e) => {
    const rect = chart.getBoundingClientRect()
    let d = Infinity
    for (const [x, y, i] of points) {
      const r = (e.clientX - rect.x - x) ** 2 + (e.clientY - rect.y - y) ** 2
      if (r < d) {
        index = i
        d = r
      }
    }
    display()
  }
  click('#swapPlan', () => {
    index = (index + 1) % rank.length
    display()
  })
  for (const el of $$('[data-goal]')) el.onclick = () => choose(el.dataset.goal)
  click('#applyPlan', () => {
    const action = rank[index]
    dialog.close()
    replay(action)
  })
  dialog.onclose = () => {
    cancel?.()
    items = null
  }
  window.addEventListener('resize', paint)
  return (timeline) => {
    query = timeline
    items = null
    $('#result').hidden = true
    $('#running').hidden = false
    $('#running b').style.width = '0'
    $('#count').textContent = '0 / 1,000'
    $('#planlead').textContent = '从第 ' + timeline.year + ' 年出发。每个未来只改变一处，分别演化 50 年。'
    $('#planfoot').textContent = '正在本机计算。对照星球不作干预。'
    dialog.showModal()
    sound('search')
    cancel = forecast(
      timeline,
      (done, total) => {
        $('#count').textContent = fmt(done) + ' / ' + fmt(total)
        $('#running b').style.width = (done / total) * 100 + '%'
      },
      ({ data, control }) => {
        items = data
        base = control
        $('#planlead').textContent =
          '第 ' +
          timeline.year +
          ' → ' +
          (timeline.year + 50) +
          ' 年。对照组 ' +
          fmt(base.pop) +
          ' 人，森林 ' +
          (base.forest * 100).toFixed(3) +
          '%。'
        $('#result').hidden = false
        $('#running').hidden = true
        $('#count').textContent = fmt(items.length) + ' / 1,000'
        choose('pop')
        sound('solved')
      },
      () => {
        $('#planfoot').textContent = '推演中断。请关闭窗口后重新推演。'
      },
    )
  }
}
