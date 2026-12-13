import { icon } from './icons.js'
export const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
export const click = (s, f) => $(s).addEventListener('click', f)
export const fmt = (n) => n.toLocaleString('en-US'),
  sign = (n) => (n > 0 ? '+' : '') + fmt(n)
export const yr = (n) => String(n).padStart(3, '0')
export const pct = (n) => (n * 100).toFixed(1) + '%'
export const name = (seed) => ({ 6312: '风铃星', 6315: '千屿星', 6313: '岭海星' })[seed] || 'X-' + seed
export const metric = (label, value, i) =>
  '<div class="metric"><span>' + (i ? icon(i) : '') + label + '</span><b>' + value + '</b></div>'
export function spark(data) {
  const points = data.slice(-65),
    top = Math.max(...points, 100),
    base = Math.min(...points) * 0.8
  const path = points
    .map(
      (x, i) =>
        (i ? 'L' : 'M') +
        ((i * 178) / Math.max(1, points.length - 1)).toFixed(1) +
        ' ' +
        (38 - (34 * (x - base)) / (top - base)).toFixed(2),
    )
    .join(' ')
  return (
    '<defs><linearGradient id="a0" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#67decd" stop-opacity=".34"/><stop offset="1" stop-color="#67decd" stop-opacity="0"/></linearGradient></defs><path d="' +
    path +
    'L178 42H0Z" fill="url(#a0)"/><path d="' +
    path +
    '" fill="none" stroke="#73e6d5" stroke-width="1.7"/>'
  )
}
export function setupCanvas(canvas) {
  const dpr = Math.min(devicePixelRatio || 1, 2)
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return null
  canvas.width = Math.ceil(w * dpr)
  canvas.height = Math.ceil(h * dpr)
  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  return { w, h, ctx }
}
export function drawRuler(line) {
  const canvas = setupCanvas($('#marks'))
  if (!canvas) return
  const { ctx, w, h } = canvas
  const a = +$('#cursor').min,
    b = +$('#cursor').max
  const x = (n) => (w * (n - a)) / Math.max(1, b - a)
  const mark = (from, to, color, thickness = 1) => {
    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.beginPath()
    ctx.moveTo(...from)
    ctx.lineTo(...to)
    ctx.stroke()
  }
  const mid = h * 0.62,
    X = x(line.year)
  mark([0, mid], [w, mid], '#9cc3e64d', 1.3)
  mark([0, mid], [X, mid], '#f9c67d', 1.7)
  const step = w > 490 ? 2 : 5
  for (let n = a; n <= b; n += step) {
    const px = x(n)
    mark(
      [px, mid - 4],
      [px, mid - (n % 20 === 0 ? 19 : n % 10 === 0 ? 13 : 9)],
      n <= line.year ? '#efc38399' : '#93a8c366',
      1,
    )
  }
  for (const e of line.b.edits)
    if (e.year >= a) {
      ctx.fillStyle = e.type === 'comet' ? '#f78152' : '#65ebd7'
      ctx.beginPath()
      ctx.arc(x(e.year), mid + 9, 2.75, 0, Math.PI * 2)
      ctx.fill()
    }
  ctx.shadowColor = '#ffe6a4'
  ctx.shadowBlur = 6
  mark([X, mid - 27], [X, mid + 7], '#fed28e', 1.8)
  ctx.fillStyle = '#ffe4a6'
  ctx.beginPath()
  ctx.arc(X, mid, 4.1, 0, Math.PI * 2)
  ctx.fill()
}
export function lineLabels(timeline, dual) {
  const s = timeline.now.stats
  if (dual) {
    $('#pairStats').innerHTML = [timeline.base.stats, s]
      .map(
        (p, i) =>
          '<div class="pair"><span>' +
          (i ? 'B　干预' : 'A　对照') +
          '</span><b class="pairPop">' +
          fmt(p.pop) +
          '</b><small>' +
          p.towns +
          ' 城 · ' +
          pct(p.forest) +
          ' 森林</small></div>',
      )
      .join('')
    $('#diff b').textContent = sign(s.pop - timeline.base.stats.pop)
  } else {
    $('#pop').textContent = fmt(s.pop)
    const past = timeline.b.frames[Math.max(0, timeline.year - 1)].stats.pop,
      d = s.pop - past
    $('#growth').style.color = d < 0 ? '#ff926a' : 'var(--aqua)'
    $('#growth').innerHTML = (d < 0 ? '↘ ' : '↗ ') + sign(d) + '<small>较上年</small>'
    $('#spark').innerHTML = spark(timeline.b.frames.slice(0, timeline.year + 1).map((r) => r.stats.pop))
    $('#metrics').innerHTML =
      metric('城市', s.towns, 'settle') +
      metric('森林', pct(s.forest), 'leaf') +
      metric('水分', pct(s.water), 'drop') +
      metric('均温', s.temp.toFixed(1) + '°C', 'heat')
    const e = timeline.now.state.events.at(-1)
    $('#news').innerHTML = e ? '<b>' + yr(e.year) + '</b>' + e.text : '暂无记录'
    $('#events').title = e?.text || ''
  }
  $('#cursor').min = timeline.fork || 0
  $('#startYear').textContent = timeline.fork || 0
  $('#cursor').value = timeline.year
  $('#year').textContent = yr(timeline.year)
  $('#undo').disabled = !timeline.canUndo
  drawRuler(timeline)
}
export const file = (blob, label) => {
  const u = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = u
  a.download = label
  a.click()
  setTimeout(() => URL.revokeObjectURL(u), 60000)
}
export function exportCSV(line) {
  const rows = [
    [
      '星球种子',
      '时间线',
      '年份',
      '人口',
      '城市数',
      '航线数',
      '森林覆盖率',
      '陆地水分',
      '陆地占比',
      '均温°C',
      '受旱压力',
      '干预与区域编号',
    ],
  ]
  for (const [tag, tr] of line.a
    ? [
        ['A', line.a],
        ['B', line.b],
      ]
    : [['原线', line.b]]) {
    tr.frames.slice(0, line.year + 1).forEach(({ state, stats: s }) => {
      rows.push([
        line.seed,
        tag,
        state.year,
        s.pop,
        s.towns,
        s.routes,
        s.forest,
        s.water,
        s.land,
        s.temp,
        s.stress,
        tr.edits
          .filter((e) => e.year === state.year)
          .map((e) => e.type + '@' + e.cell)
          .join(' | '),
      ])
    })
  }
  file(
    new Blob(['\ufeff' + rows.map((r) => r.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }),
    '星衍-' + line.seed + '-' + yr(line.year) + '.csv',
  )
}
