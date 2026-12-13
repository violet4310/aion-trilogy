import { atlas } from './atlas.js'
import { mission } from './mission.js'
import { icons, icon } from './icons.js'
import { Timeline, tools, coordinates, LIMIT } from './timeline.js'
import { $, $$, click, fmt, sign, yr, pct, metric, name, lineLabels, file, exportCSV } from './ui.js'
import { createSound } from './sound.js'
import { createPlanner } from './planner.js'
import { theater } from './cinema.js'
import { orbit, shades } from './orbit.js'

const source = '<!doctype html>\n' + document.documentElement.outerHTML
const archive = $('#archive')
const lineData = JSON.parse(archive.textContent)
icons()
const music = createSound(),
  chime = music.play
let line,
  clock = 0,
  playing = false,
  rate = 1,
  ticks = 0,
  scenario = null,
  beat = null
let instrument = null,
  enabled = false,
  place = null,
  cruise = false,
  nextStop = 0,
  previous = null
const paths = {
  raise: '抬升海床与山脊',
  sink: '降低地势，海水会淹没低地',
  rain: '滋润土壤',
  forest: '在陆地种植新林',
  settle: '在远离城市的陆地安置 860 人',
  comet: '改变地形，尘埃将遮蔽阳光',
}
let timer
function tell(text, ms = 2900) {
  const el = $('#toast')
  el.textContent = text
  el.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => el.classList.remove('show'), ms)
}
function show(id) {
  pause()
  $(id).showModal()
}
for (const dialog of $$('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.addEventListener('click', (e) => {
    const box = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    )
      dialog.close()
  })
}
const cinema = theater(
  () => {
    pause()
    music.setMuted(true)
    return scene.projector
  },
  () => {
    scene.resize()
    scene.frame(0, beat)
    music.setMuted(!enabled)
  },
)
let scene
try {
  scene = orbit($('#space'), selectCell, () => leave(false))
} catch (e) {
  $('#loading').innerHTML =
    '<div>星 衍<small>A I O N</small></div><span>无法打开 WebGL 2。请使用支持硬件加速的浏览器。</span>'
  throw e
}
function audio() {
  music.setState({
    ...line.now.stats,
    year: line.year,
    duality: !!line.a,
    speed: playing ? rate : 0,
    zoom: scene.zoom,
  })
}
function sound() {
  enabled = !enabled
  music.setMuted(!enabled)
  if (enabled) {
    audio()
    music.start()
    chime('tap')
  }
  const el = $('#sound')
  el.innerHTML = icon(enabled ? 'music' : 'mute')
  el.title = enabled ? '关闭音乐 (M)' : '开启音乐 (M)'
  el.setAttribute('aria-pressed', enabled)
  el.setAttribute('aria-label', el.title)
}
function update() {
  scene.change()
  document.body.classList.toggle('dual', !!line.a)
  $('#worldname').textContent = name(line.seed)
  $('#seed').title = '更换星球 · ' + line.seed
  $('#split span').textContent = line.a ? '选择时间线' : '分岔时间'
  $('#predict').disabled = !!line.a || line.year > LIMIT - 50
  $('#predict').title = line.a
    ? '先保留一条时间线'
    : line.year > LIMIT - 50
      ? '回到第 310 年或更早'
      : '对照 1,000 个不同的未来'
  $('#split').disabled = !line.a && line.year === LIMIT
  $('#split').title = line.a
    ? '保留其中一颗星球'
    : line.year === LIMIT
      ? '请先回到更早的年份'
      : '锁定当前时刻，创建两条时间线'
  lineLabels(line, !!line.a)
  details()
  audio()
}
function playStatus() {
  $('#play').innerHTML = icon(playing ? 'pause' : 'play')
  $('#play').setAttribute('aria-label', playing ? '暂停时间' : '播放时间')
  $('#speed').textContent = (scenario ? scenario.speed : rate) + '×'
  audio()
}
function pause() {
  if (beat?.incoming) change(beat)
  scenario = null
  playing = false
  ticks = 0
  playStatus()
}
function toggle() {
  if (playing) {
    pause()
    return
  }
  if (line.year === LIMIT) jump(line.fork || 0)
  playing = true
  ticks = 0
  chime('tap')
  playStatus()
}
function jump(year) {
  pause()
  beat = null
  if (year < line.year) chime('rewind')
  line.seek(year)
  update()
}
function advance() {
  const begin = line.now.stats.towns
  line.seek(line.year + 1)
  const end = line.now.stats.towns
  if (end > begin) chime('found')
  if (end < begin) chime('loss')
  if (scenario && line.year >= scenario.end) {
    const { pop, forest } = scenario
    pause()
    const equal =
      pop === undefined || (pop === line.now.stats.pop && Math.abs(forest - line.now.stats.forest) < 1e-8)
    const result = equal ? (pop === undefined ? '第 ' + line.year + ' 年' : '推演吻合') : '推演出现偏差'
    tell(result + '　·　B 比 A ' + sign(line.now.stats.pop - line.base.stats.pop) + ' 人', 5500)
    chime('solved')
  } else if (line.year >= LIMIT) {
    pause()
    tell('已抵达第 360 年。拖动时间轴可回到过去。')
  }
  update()
}
const quest = mission({
  scene,
  tell,
  chime,
  answer: cinema.play,
  open(data) {
    pause()
    if (data) {
      leave(false)
      tool(null)
      layer(0)
      beat = null
      scene.set(data)
    }
  },
  restore() {
    scene.set(line)
    if (line.a) scene.aim(line.b.edits.at(-1)?.cell ?? 2187)
    update()
  },
  keep(data) {
    if (!previous) previous = line.save()
    world(data.save())
    scene.aim(data.b.edits[0].cell)
    tell('A 为未干预的世界，B 为你的选择。', 4000)
  },
})
click('#play', toggle)
click('#speed', () => {
  if (scenario) scenario = null
  rate = rate === 1 ? 4 : rate === 4 ? 12 : 1
  chime('tap')
  playStatus()
})
$('#cursor').oninput = (e) => jump(+e.target.value)
click('#sound', sound)
click('#guide', () => show('#info'))
let paperURL
click('#research', () => {
  $('#info').close()
  show('#paper')
  paperURL = URL.createObjectURL(new Blob([ESSAY], { type: 'text/html;charset=utf-8' }))
  $('#paper iframe').src = paperURL
})
$('#paper').onclose = () => {
  $('#paper iframe').removeAttribute('src')
  URL.revokeObjectURL(paperURL)
}
function layer(index) {
  scene.layer = index
  for (const el of $$('[data-layer]')) {
    el.classList.toggle('chosen', +el.dataset.layer === index)
    el.setAttribute('aria-pressed', +el.dataset.layer === index)
  }
  $('#legend').hidden = !index
  $('#legend').classList.toggle('wet', index === 2)
  const spans = $$('#legend span')
  spans[0].textContent = index === 1 ? '裸地' : '干旱'
  spans[1].textContent = index === 1 ? '林地' : '湿润'
}
for (const el of $$('[data-layer]'))
  el.onclick = () => {
    layer(+el.dataset.layer)
    chime('tap')
  }

// City inspection and archive
const tiers = ['村庄', '集镇', '城市', '都会']
function details() {
  if (place === null) return
  const s = line.now.state,
    t = s.towns.find((t) => t.cell === place)
  if (!t) {
    leave()
    tell('这一年，这里没有聚落。')
    return
  }
  $('#placeDetail').innerHTML =
    '<div class="kicker">' +
    tiers[t.stage] +
    '　 /　 ' +
    yr(t.born) +
    ' 年建立</div>' +
    '<h2>' +
    t.name +
    '</h2><small>' +
    coordinates(line.grid[place]) +
    '</small>' +
    '<div class="numbers">' +
    fmt(t.pop) +
    ' <small>人</small></div>' +
    '<div class="faint">' +
    (t.origin ? '移民来自' + t.origin : '独立聚落') +
    '　·　峰值 ' +
    fmt(t.peak) +
    '</div>' +
    metric('粮仓', pct(t.stores)) +
    metric('受旱压力', pct(t.stress)) +
    metric('承载量', fmt(t.capacity))
  $('#tour').innerHTML = icon(cruise ? 'pause' : 'play') + (cruise ? '暂停巡游' : '巡游城市')
  for (const sel of ['#next', '#previous', '#tour']) $(sel).disabled = s.towns.length <= 1
}
function leave(move = true) {
  cruise = false
  place = null
  document.body.classList.remove('focused')
  $('#place').hidden = true
  if (move) scene.wide()
}
function visit(cell) {
  if (line.a) return
  tool(null)
  layer(0)
  place = cell
  $('#place').hidden = false
  document.body.classList.add('focused')
  scene.aim(place, true)
  details()
  chime('focus')
}
function city(direction) {
  const towns = line.now.state.towns
  if (!towns.length) {
    leave()
    return
  }
  const index = towns.findIndex((t) => t.cell === place)
  visit(towns[(index + direction + towns.length) % towns.length].cell)
  nextStop = clock + 6.2
}
function home() {
  leave(false)
  tool(null)
  scene.wide(true)
  chime('tap')
}
click('#previous', () => city(-1))
click('#next', () => city(1))
click('#tour', () => {
  cruise = !cruise
  if (cruise) city(1)
  else details()
})
click('#unfocus', () => leave())
click('#home', home)
click('#reset', home)
function book(mode) {
  const towns = mode === 'towns',
    s = line.now.state
  const rows = towns ? s.towns.slice().sort((a, b) => b.pop - a.pop) : s.events.slice().reverse()
  const list = $('#bookList')
  for (const b of $$('[data-book]')) b.classList.toggle('chosen', b.dataset.book === mode)
  list.innerHTML =
    rows
      .map(
        (e) =>
          '<button>' +
          (towns
            ? '<span>' + e.name + '</span><small>' + tiers[e.stage] + '</small><b>' + fmt(e.pop) + '</b>'
            : '<b>' + yr(e.year) + '</b><span>' + e.text + '</span>') +
          icon('arrow') +
          '</button>',
      )
      .join('') || '<p>这一年暂无记录。</p>'
  if (!towns && rows.length)
    list.insertAdjacentHTML('beforeend', '<p class="faint">保留最近 25 条记录。点选一条可回到发生时。</p>')
  Array.from(list.children)
    .slice(0, rows.length)
    .forEach(
      (el, i) =>
        (el.onclick = () => {
          $('#drawer').close()
          const e = rows[i]
          if (towns) visit(e.cell)
          else {
            tool(null)
            jump(e.year)
            if (line.grid[e.cell]) scene.aim(e.cell)
            tell(e.text)
          }
        }),
    )
  list.scrollTop = 0
  if (!$('#drawer').open) show('#drawer')
}
for (const el of $$('[data-book]')) el.onclick = () => book(el.dataset.book)
click('#people', () => book('towns'))
click('#events', () => book('news'))

// Interventions take effect once, on the current snapshot.
function tool(type) {
  instrument = type
  scene.brush = type
  document.body.classList.toggle('drawing', !!type)
  for (const el of $$('[data-action]')) {
    el.classList.toggle('picked', el.dataset.action === type)
    el.setAttribute('aria-pressed', el.dataset.action === type)
  }
  $('#toolhint').hidden = !type
  if (type)
    $('#toolhint').innerHTML =
      '<b>' + tools[type] + '</b>　' + (line.a ? '点右侧 B　' : '点星球　') + paths[type]
}
$('#toolrows').innerHTML = Object.entries(tools)
  .map(
    ([k, v]) =>
      '<button data-action="' +
      k +
      '" aria-pressed="false" aria-label="' +
      v +
      '" title="' +
      v +
      ' · ' +
      paths[k] +
      '" style="--tint:' +
      shades[k] +
      '">' +
      icon(k) +
      '<span>' +
      v +
      '</span></button>',
  )
  .join('')
for (const b of $$('[data-action]'))
  b.onclick = () => {
    pause()
    tool(instrument === b.dataset.action ? null : b.dataset.action)
    chime('tap')
  }
function change(action, lead = 0) {
  const { cell, type } = action,
    ground = line.now.state.height[cell]
  if (lead > 0) {
    beat = { cell, type, age: -lead, ground, incoming: true }
    $('#undo').disabled = false
    return true
  }
  if (!line.change(action)) {
    tell(
      type === 'settle'
        ? line.now.stats.towns >= 64
          ? '已达到 64 座城市的上限'
          : '请选远离其他城市的陆地'
        : '这里没有陆地。请靠近海岸或内陆。',
    )
    return false
  }
  beat = { cell, type, age: 0, ground }
  update()
  chime(type, (1 + line.grid[cell].y) / 2)
  return true
}
function selectCell(cell, ref) {
  if (quest.active) {
    quest.pick(cell)
    return
  }
  if (instrument) {
    if (ref) {
      tell('左侧 A 只作对照，请在右侧 B 施加干预。')
      return
    }
    pause()
    if (change({ cell, type: instrument }, instrument === 'comet' ? 0.72 : 0)) {
      if (instrument === 'comet') tool(null)
    }
    return
  }
  const s = (ref ? line.base : line.now).state
  const city = s.towns.find((t) => t.cell === cell)
  if (city && !line.a) {
    visit(cell)
    return
  }
  if (place !== null) {
    leave()
    return
  }
  const detail = city
    ? city.name + '　' + fmt(city.pop) + ' 人'
    : s.height[cell] > 0
      ? '林 ' + pct(s.forest[cell]) + '　水 ' + pct(s.water[cell])
      : '海洋'
  tell((line.a ? (ref ? 'A · ' : 'B · ') : '') + cell + '　' + coordinates(line.grid[cell]) + '　' + detail)
}
function undo() {
  if (beat?.incoming) {
    beat = null
    pause()
    update()
    chime('rewind')
    return
  }
  if (!line.canUndo) return
  pause()
  beat = null
  line.undo()
  update()
  chime('rewind')
  tell('已撤销上一次干预，并重新推演至当前年份。')
}
click('#undo', undo)
function split() {
  pause()
  leave(false)
  tool(null)
  beat = null
  line.split()
  scene.wide()
  chime('fork')
  update()
}
function compare() {
  pause()
  const a = line.base.stats,
    b = line.now.stats
  const rows = [
    ['第 ' + line.year + ' 年', 'A　对照', 'B　干预'],
    ['人口', fmt(a.pop), fmt(b.pop)],
    ['城市', a.towns, b.towns],
    ['航线', a.routes, b.routes],
    ['森林', pct(a.forest), pct(b.forest)],
    ['水分', pct(a.water), pct(b.water)],
    ['均温', a.temp.toFixed(1) + '°', b.temp.toFixed(1) + '°'],
  ]
  let integral = 0
  for (let y = line.fork + 1; y <= line.year; y++)
    integral += line.b.frames[y].stats.pop - line.a.frames[y].stats.pop
  $('#comparison').innerHTML =
    rows
      .map(([k, a, b]) => '<div class="metric"><span>' + k + '</span><b>' + a + '</b><b>' + b + '</b></div>')
      .join('') +
    (line.year > line.fork
      ? '<p>从分岔后的第 1 年算起，逐年累加 B 与 A 的人口差，合计为 ' + sign(integral) + ' 人年。</p>'
      : '')
  show('#merge')
}
click('#split', () => {
  if (line.a) compare()
  else {
    split()
    tell('两颗星球起点相同。选一个工具，点右侧 B，然后播放时间。', 4800)
  }
})
click('#diff', compare)
function choose(b) {
  $('#merge').close()
  line.choose(b)
  beat = null
  tool(null)
  scene.wide()
  update()
  chime('solved')
}
click('#chooseA', () => choose(false))
click('#chooseB', () => choose(true))
function replay(action, years = 50) {
  split()
  scene.aim(action.cell)
  layer(0)
  if (!change(action, action.type === 'comet' ? 1.32 : 0)) {
    line.choose(false)
    scene.wide()
    update()
    return
  }
  const end = line.year + years
  scenario = { ...action, end, speed: years === 50 ? 9 : 6, delay: action.type === 'comet' ? 2.7 : 1.45 }
  playing = true
  playStatus()
  tell('B · ' + tools[action.type] + '　／　区域 ' + action.cell + '　将自动停在第 ' + end + ' 年', 3100)
}
const plan = createPlanner(replay, chime)
click('#predict', () => {
  pause()
  leave()
  tool(null)
  plan(line)
})

// Bookmarks are self-contained. Replaying a list of edits reconstructs all arrays.
function world(data) {
  const fresh = new Timeline(data)
  beat = null
  line = fresh
  pause()
  leave(false)
  tool(null)
  layer(0)
  scene.set(line)
  $('#backWorld').hidden = !previous
  update()
}
click('#case', () => {
  $('#info').close()
  if (!previous) previous = line.save()
  world({ seed: 6312, year: 80 })
  replay({ type: 'comet', cell: 2187 }, 60)
})
click('#backWorld', () => {
  if (!previous) return
  const data = previous
  previous = null
  world(data)
  tell('已返回原星球')
})
function bookmark() {
  const json = JSON.stringify(line.save()).replaceAll('<', '\\u003c')
  const copy = source.replace(
    archive.outerHTML,
    () => '<script id="archive" type="application/json">' + json + '</script>',
  )
  file(
    new Blob([copy], { type: 'text/html;charset=utf-8' }),
    '星衍-' + line.seed + '-' + yr(line.year) + '.html',
  )
}
click('#keepBoth', bookmark)
click('#save', () => show('#vault'))
click('#print', async () => {
  const el = $('#print'),
    span = el.querySelector('span'),
    old = span.textContent
  el.disabled = true
  span.textContent = '正在绘制星球图志…'
  const selected = line
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  try {
    const canvas = atlas(selected)
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw Error('星球图志未能导出')
    file(blob, name(selected.seed) + '图志-' + yr(selected.year) + '.png')
    $('#vault').close()
  } catch {
    $('#vault').close()
    tell('图志导出失败。请尝试在桌面浏览器打开。')
  } finally {
    el.disabled = false
    span.textContent = old
  }
})
click('#copy', () => {
  bookmark()
  $('#vault').close()
})
click('#photo', () => {
  scene.photo('星衍-' + name(line.seed) + '-' + yr(line.year), beat)
  $('#vault').close()
})
click('#csv', () => {
  exportCSV(line)
  $('#vault').close()
})
const number = $('#number')
click('#seed', () => {
  number.value = line.seed
  show('#new')
})
click('#random', () => {
  number.value = 1 + Math.floor(Math.random() * 999999)
  chime('tap')
})
for (const el of $$('[data-seed]'))
  el.onclick = () => {
    number.value = el.dataset.seed
    chime('tap')
  }
click('#create', () => {
  if (!number.reportValidity()) return
  $('#new').close()
  previous = null
  world({ seed: Number(number.value), year: 0 })
  chime('found')
  tell(name(line.seed) + '　·　第一座聚落诞生了')
})
number.onkeydown = (e) => {
  if (e.key === 'Enter') $('#create').click()
}
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey || e.repeat || $('dialog[open]')) return
  if (cinema.active) {
    if (e.code === 'Escape' || e.code === 'KeyV') cinema.stop()
    if (e.code === 'Space') {
      e.preventDefault()
      cinema.toggle()
    }
    return
  }
  if (quest.active) {
    if (e.code === 'Escape') quest.quit()
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    toggle()
  }
  if (e.code === 'KeyM') sound()
  if (e.code === 'KeyV') cinema.play()
  if (e.code === 'KeyH') home()
  if (e.code === 'KeyZ') undo()
  if (e.code === 'KeyF') {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => tell('此浏览器未允许全屏。'))
  }
  if (e.code === 'Escape') {
    if (instrument) tool(null)
    else if (place !== null) leave()
    else home()
  }
})
window.addEventListener('resize', () => {
  if (!cinema.active) scene.resize()
  lineLabels(line, !!line.a)
})
let last = 0
function animate(ms) {
  requestAnimationFrame(animate)
  const dt = Math.min(0.12, Math.max(0, (ms - last) / 1000))
  last = ms
  if (cinema.active) {
    cinema.frame()
    return
  }
  if ($('dialog[open]')) return
  if (quest.active) {
    scene.frame(dt, null)
    quest.mark()
    return
  }
  clock += dt
  if (cruise && clock >= nextStop) city(1)
  if (beat) {
    beat.age += dt
    if (beat.incoming && beat.age >= 0) change(beat)
    if (beat.age > (beat.type === 'comet' ? 5.8 : 1.97)) beat = null
  }
  if (playing) {
    if (scenario?.delay > 0) scenario.delay -= dt
    else if (!beat?.incoming) {
      ticks += dt * (scenario?.speed || rate)
      while (ticks >= 1 && playing) {
        ticks--
        advance()
      }
    }
  }
  scene.frame(dt, beat)
}
world(lineData)
scene.frame(0, null)
$('#loading').style.opacity = '0'
setTimeout(() => $('#loading').remove(), 850)
requestAnimationFrame(animate)
