import { Timeline, coordinates, tools } from './timeline.js'
import { $, $$, click, fmt, sign } from './ui.js'
import { icon } from './icons.js'
const hints = [
  [
    '当水离开一片土地，移民会找新的海岸。你能让未来的远航者多一个落脚点吗？',
    '风铃以西，霁川以南。那里有大片海床，离赤道很近。试试「隆起」。',
    '已收到霁川的坐标。西经 49°，南纬 7° 附近，有一处可以浮出海面的岛。',
  ],
  [
    '第一场雨并非为了今天的居民。把它送给一片来年可能有人定居的海岸。',
    '第二场雨可以落在银杏西南。雨水改变收成，也影响下一代移民能走多远。',
    '第一处在北纬 45°、东经 32° 的海岸附近。第二处在北纬 25°、西经 50°，霁川正北方。',
  ],
]
const census = (track) => track.frames.slice(81, 141).reduce((sum, f) => sum + f.stats.pop, 0)
const percent = (n) => (n * 100).toFixed(5) + '%'
function summarize(track) {
  const final = track.frames[140]
  const first = final.state.towns.find((t) => t.id === 1 && t.cell === 2187)
  return { pop: final.stats.pop, census: census(track), forest: final.stats.forest, home: first?.pop || 0 }
}
export function mission({ scene, open, restore, keep, answer, tell, chime }) {
  let line,
    result,
    ref,
    impact,
    rain,
    choices,
    cell,
    type,
    clue,
    trial,
    success,
    active = false
  const dialog = $('#reviewQ')
  function start(two) {
    rain = two
    trial = 0
    clue = -1
    $('#letter').close()
    line = new Timeline({ year: 80 })
    line.split()
    line.change({ type: 'comet', cell: 2187 })
    line.seek(140)
    ref = summarize(line.a)
    impact = summarize(line.b)
    line.choose(false)
    line.seek(80)
    active = true
    open(line)
    document.body.classList.add('solving')
    $('#mission').hidden = false
    $('#taskTitle').textContent = rain ? '只用两场雨' : '让风铃回答'
    $('#taskIntro').textContent = rain
      ? '彗星掠过。第 80 年，你只能降下两场雨。六十年后，四件事必须同时成立。'
      : '彗星掠过。第 80 年，你可以隆起地表、植林或降雨。只能选一处。六十年后，能做到这三件事吗？'
    const targets = ['原来的风铃城还在', '人口超过 ' + fmt(impact.pop), '累计人年超过未干预的世界']
    if (rain) targets.push('森林覆盖率也要高于原来')
    $('#targetList').innerHTML = targets.map((t, i) => '<div><b>0' + (i + 1) + '</b>' + t + '</div>').join('')
    $('#actionsQ').hidden = rain
    $('#tipQ').hidden = true
    clear()
    select(rain ? 'rain' : 'raise')
    chime('fork')
  }
  function clear() {
    cell = null
    choices = []
    refresh()
  }
  function select(t) {
    type = t
    scene.brush = t
    for (const el of $$('[data-q]')) el.classList.toggle('chosen', el.dataset.q === type)
    refresh()
  }
  function refresh() {
    const prefix = rain ? '第 ' + (choices.length + 1) + ' 场雨　·　' : ''
    let detail = '点选地表，拖动可旋转'
    if (cell !== null)
      detail =
        cell +
        '　' +
        coordinates(line.grid[cell]) +
        '　' +
        (line.now.state.height[cell] > 0 ? '陆地' : '海洋')
    $('#targetRead').textContent = prefix + detail
    $('#clearQ').disabled = !choices.length && cell === null
    $('#runQ').disabled = cell === null
    $('#runQ').innerHTML = (rain && !choices.length ? '记住这场雨' : '推演六十年') + icon('next')
  }
  function pick(id) {
    cell = id
    refresh()
    chime('tap', line.grid[cell].y * 0.5 + 0.5)
  }
  function validate() {
    const action = { type, cell }
    const test = structuredClone(line.now.state)
    if (!line.sim.apply(test, action)) {
      tell('雨水与树木需要陆地。请再靠近海岸一些。')
      return
    }
    if (rain && !choices.length) {
      choices.push(action)
      cell = null
      chime('rain')
      refresh()
      if (clue === 3) guide(3)
      return
    }
    trial++
    result = new Timeline(line.save())
    result.split()
    for (const act of [...choices, action]) result.change(act)
    result.seek(140)
    const c = summarize(result.b)
    const scores = [
      [c.home > 0, '风铃常住人口', fmt(c.home)],
      [c.pop > impact.pop, '人口 ' + fmt(c.pop), sign(c.pop - impact.pop) + ' 人'],
      [c.census > ref.census, '累计人年差', sign(c.census - ref.census)],
    ]
    if (rain) scores.push([c.forest > ref.forest, '森林覆盖率', percent(c.forest)])
    success = scores.every((r) => r[0])
    $('#tryNum').textContent =
      '第 ' + trial + ' 次尝试　 /　 ' + result.b.edits.map((e) => tools[e.type] + ' ' + e.cell).join(' + ')
    $('#verdict').textContent = success
      ? '电台有回应了'
      : scores.filter((r) => r[0]).length + ' 项达成，信号微弱'
    $('#quality').innerHTML = scores
      .map(
        ([yes, k, v]) =>
          '<div class="metric"><span><em class="' +
          (yes ? 'pass' : '') +
          '">' +
          (yes ? '✓' : '×') +
          '</em>' +
          k +
          '</span><b>' +
          v +
          '</b></div>',
      )
      .join('')
    $('#whyQ').textContent =
      '人口与撞击线比。第 81 到 140 年的累计人年' +
      (rain ? '和森林覆盖率' : '') +
      '与未干预的世界比。' +
      (rain ? '原森林覆盖率为 ' + percent(ref.forest) + '。' : '') +
      (success ? '现在，听听来自那一年的声音。' : '可通过「接收线索」缩小范围。')
    $('#retry').innerHTML = success ? icon('signal') + '接通电台　·　24 秒' : icon('undo') + '回到第 80 年'
    $('#bonus').hidden = true
    $('#anotherTry').hidden = !success
    $('#tipQ').hidden = true
    scene.brush = null
    dialog.showModal()
    chime(success ? 'solved' : 'tap')
  }
  function retry() {
    scene.change()
    scene.brush = type
    choices = []
    cell = null
    refresh()
  }
  function exit(take) {
    active = false
    $('#mission').hidden = true
    document.body.classList.remove('solving')
    if (dialog.open) dialog.close()
    if (take) keep(result)
    else restore()
  }
  function guide(i) {
    clue = Math.min(3, i)
    const idx = rain ? 1 : 0
    $('#tipQ').hidden = false
    $('#tipIndex').textContent = clue < 3 ? '线索  0' + (clue + 1) + '   /   03' : '电台定位'
    $('#moreTip').textContent = clue < 2 ? '下一条线索' : clue === 2 ? '帮我精确定位' : '收起线索'
    if (clue < 3) {
      $('#tipText').textContent = hints[idx][clue]
      if (clue > 0) scene.aim(rain ? (choices.length ? 118 : 630) : 1107)
    } else {
      const position = rain ? (choices.length ? 118 : 630) : 1107
      select(rain ? 'rain' : 'raise')
      pick(position)
      scene.aim(position)
      $('#tipText').textContent =
        '已选中 ' +
        position +
        ' 号区域。' +
        (rain && !choices.length ? '记住这场雨后，将定位第二处。' : '点击「推演六十年」来检验。')
    }
  }
  click('#tips', () => guide(Math.max(clue, 0)))
  click('#moreTip', () => {
    if (clue === 3) $('#tipQ').hidden = true
    else guide(clue + 1)
  })
  click('#closeTip', () => ($('#tipQ').hidden = true))
  click('#signal', () => {
    open()
    $('#letter').showModal()
  })
  click('#join', () => start(false))
  click('#green', () => start(true))
  for (const el of $$('[data-q]'))
    el.onclick = () => {
      select(el.dataset.q)
      chime('tap')
    }
  click('#quit', () => exit(false))
  click('#runQ', validate)
  click('#clearQ', clear)
  dialog.onclose = () => {
    if (active && !dialog.hidden) retry()
  }
  click('#keepQ', () => exit(true))
  function film(target) {
    dialog.hidden = true
    dialog.close()
    answer(target, () => {
      $('#bonus').hidden = false
      dialog.hidden = false
      dialog.showModal()
    })
  }
  click('#retry', () => (success ? film(result) : dialog.close()))
  click('#bonus', () => film('south'))
  click('#anotherTry', () => dialog.close())
  function mark() {
    const el = $('#aimPin'),
      point = cell === null ? null : scene.project(cell)
    el.hidden = !point?.visible
    if (!el.hidden) {
      el.style.left = point.x * 100 + '%'
      el.style.top = point.y * $('#space').clientHeight + 'px'
    }
  }
  return {
    pick,
    mark,
    quit: () => exit(false),
    get active() {
      return active
    },
  }
}
