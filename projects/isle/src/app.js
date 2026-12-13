import { createTheater } from './theater.js'
import { icon } from './icons.js'
import { V, PI, min, max, mix, clamp, smooth } from './model.js'
import { createWorld, orbit } from './world.js'
import { createMusic } from './music.js'
import { createPost } from './post.js'

const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]
const on = (selector, fn) => $(selector).addEventListener('click', fn)
const canvas = $('#world'),
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const music = createMusic()
let world
try {
  world = createWorld(canvas)
} catch (e) {
  $('#startup p').textContent = '无法开启 3D，请用支持 WebGL 2 的浏览器打开。'
  throw e
}
const { rail, camera } = world
const weather = { night: 0, sunset: 0, rain: 0, finale: 0, flight: 0, tilt: 0 }
let view = 'island',
  sky = 'day',
  started = false,
  muted = false,
  paused = false
let t = 0,
  entered = 0,
  elapsed = 0,
  lastAudio = -1,
  angle = 0.36,
  altitude = 0.263,
  zoom = 1,
  aim = 0.36,
  elevation = 0.263,
  scale = 1,
  adjusted = false
let lastTime = 0,
  selected = 0,
  follow = false,
  autoTime = 0
let aspect = 1,
  lastPose,
  flightAnnounced = false,
  rememberedSky = 'day'
const found = new Set()
const stories = [
  {
    id: 'train',
    title: '车站的汽笛',
    name: '环岛车站',
    text: '小时候，我常趴在车站的售票窗前，问父亲「岛上只有一条环线，为什么还卖单程票？」',
    mark: V(0, 4.07, 7.07),
    shot: [-0.35, 0.164, 10.2, 0, 2.32, 6.94],
  },
  {
    id: 'mill',
    title: '风车上的铃铛',
    name: '山坡风车',
    text: '父亲笑着指了指风车。风一吹，叶片上的小铃铛就响了。「有些乘客，回去的时候坐风。」',
    mark: V(5, 7.05, -1.58),
    shot: [0.52, 0.153, 13.5, 4.42, 3.94, -1.3],
  },
  {
    id: 'light',
    title: '灯塔的夜钟',
    name: '守望灯塔',
    text: '很多年后，我接替父亲，成了岛上的守塔人。第一次值夜，我在灯座上摸到了一行小字。',
    mark: V(-2, 10.33, -1),
    shot: [0.426, 0.19, 14.5, -1.77, 6.36, -1],
  },
]
let hintTimeout, angleTimeout, loadCue
function say(text, ms = 2600) {
  const cue = $('#cue')
  clearTimeout(hintTimeout)
  cue.textContent = text
  cue.classList.toggle('active', !!text)
  hintTimeout = setTimeout(() => cue.classList.remove('active'), ms)
}
function audioToggle() {
  if (started) muted = !muted
  if (!started) {
    music.start()
    started = true
  }
  music.setMuted(muted)
  $('#audio').setAttribute('aria-pressed', String(!muted))
  $('#audio').setAttribute('aria-label', muted ? '开启音乐和环境声' : '关闭音乐和环境声')
  $('.track').innerHTML = muted
    ? '听见小岛<small>SOUND OFF</small>'
    : '鲸背上的晚风<small>ORIGINAL SCORE</small>'
}
function sound(id) {
  if (!started) audioToggle()
  music.play(id)
}
on('#audio', audioToggle)
function season(name) {
  sky = name
  for (const b of $$('[data-season]')) b.setAttribute('aria-pressed', String(b.dataset.season === name))
}
for (const button of $$('[data-season]'))
  button.onclick = () => {
    sound('click')
    season(button.dataset.season)
    say('')
  }
function blendSky(dt) {
  const a = 1 - Math.exp(-(reduced ? 26 : 2.6) * dt)
  for (const k of ['rain', 'sunset', 'night']) weather[k] = mix(weather[k], sky === k ? 1 : 0, a)
  weather.finale = mix(weather.finale, view === 'flight' || view === 'after' ? 1 : 0, a * 0.56)
  weather.tilt = mix(
    weather.tilt,
    view === 'tune' ? +$('#angle').value : view === 'flight' || view === 'after' ? 7 : 0,
    min(1, a * 3),
  )
  document.body.classList.toggle('dim', weather.night + weather.rain * 0.8 > 0.45)
}
function setView(name) {
  clearTimeout(angleTimeout)
  clearTimeout(loadCue)
  say('')
  view = name
  entered = t
  elapsed = 0
  document.body.dataset.view = name
  if (!reduced && name !== 'after')
    $('#curtain').animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' })
}
function home() {
  aim = 0.36
  elevation = 0.263
  scale = 1
  adjusted = false
  $('#reset').hidden = true
}
function back() {
  const old = view
  if (old === 'island') {
    home()
    return
  }
  if (old === 'story' || old === 'tune') season(rememberedSky)
  if (old === 'flight' || old === 'after') {
    season('night')
    weather.flight = 0
  }
  setView('island')
  home()
  angle = aim
  altitude = elevation
  zoom = 1
}
on('#home', back)
on('#reset', home)
for (const b of $$('[data-back]')) b.onclick = back
function ride() {
  if (view === 'ride') {
    back()
    return
  }
  if (view !== 'island') return
  sound('train')
  follow = false
  $('#window').innerHTML = icon('view') + '跟拍'
  setView('ride')
}
on('#ride', ride)
on('#leave', back)
on('#horn', () => sound('train'))
function changeSeat() {
  follow = !follow
  sound('click')
  $('#window').innerHTML = icon(follow ? 'train' : 'view') + (follow ? '前方' : '跟拍')
}
on('#window', changeSeat)
function openDialog(id) {
  say('')
  clearTimeout(loadCue)
  const el = $(id)
  el.showModal()
}
for (const d of $$('dialog')) {
  d.querySelector('.close').onclick = () => d.close()
  d.addEventListener('click', (e) => {
    if (e.target !== d) return
    const rect = d.getBoundingClientRect()
    if (e.clientX < rect.x || e.clientX > rect.right || e.clientY < rect.y || e.clientY > rect.bottom)
      d.close()
  })
}
on('#guide', () => openDialog('#manual'))
on('#explore', () => {
  $('#manual').close()
  sound('click')
})
function entry(index) {
  if (view === 'island') rememberedSky = sky
  if (view !== 'island' && view !== 'story') return
  selected = index
  const s = stories[index]
  setView('story')
  sound(s.id)
  season(['day', 'sunset', 'night'][index])
  $('#chapter').textContent = '0' + (index + 1) + '　/　' + s.title
  $('#story').textContent = s.text
  $('#collect').innerHTML = (found.has(index) ? '返回小岛' : '收下回声') + icon('arrow')
}
function updateEntries() {
  const done = found.size === 3
  $('#ticket b').textContent = found.size + ' / 3'
  $('#ticket').classList.toggle('ready', done)
  $('#entries').replaceChildren()
  stories.forEach(({ id, name, title }, i) => {
    const el = document.createElement('button')
    el.classList.toggle('stamped', found.has(i))
    el.innerHTML =
      '<span>' +
      icon(id) +
      '</span>0' +
      (i + 1) +
      '　' +
      (found.has(i) ? title : name) +
      '<small>' +
      (found.has(i) ? '重听' : '去寻声　→') +
      '</small>'
    el.onclick = () => {
      $('#book').close()
      entry(i)
    }
    $('#entries').append(el)
  })
  $('#proceed').textContent = done ? '回到灯塔，读那行字' : '寻找下一段回声'
}
for (const [index, s] of stories.entries()) {
  const el = document.createElement('button')
  el.className = 'spot'
  el.setAttribute('aria-label', s.name)
  el.innerHTML = icon('note') + '<small>' + s.name + '</small>'
  el.onclick = () => entry(index)
  s.button = el
  $('#spots').append(el)
}
function tuning() {
  if (view === 'island') rememberedSky = sky
  setView('tune')
  season('night')
  $('#angle').value = 0
  $('#degrees').textContent = '0°'
}
on('#ticket', () => {
  sound('click')
  openDialog('#book')
})
on('#proceed', () => {
  $('#book').close()
  if (found.size === 3) tuning()
  else entry(stories.findIndex((s, i) => !found.has(i)))
})
on('#relisten', () => sound(stories[selected].id))
on('#collect', () => {
  const newEntry = !found.has(selected)
  found.add(selected)
  stories[selected].button.hidden = true
  sound('stamp')
  updateEntries()
  if (found.size === 3 && newEntry) {
    tuning()
    return
  }
  back()
  if (newEntry) say('已收下「' + stories[selected].title + '」　' + found.size + ' / 3')
})
$('#angle').oninput = (e) => {
  clearTimeout(angleTimeout)
  const degrees = +e.target.value
  $('#degrees').textContent = degrees + '°'
  sound('click')
  if (degrees === 7) angleTimeout = setTimeout(beginFlight, 720)
}
function beginFlight() {
  weather.flight = 0
  setView('flight')
  flightAnnounced = false
  autoTime = 0
  sound('whale')
  weather.tilt = 7
}
on('#again', beginFlight)
updateEntries()
const mark = V()
function trackMarkers() {
  if (view !== 'island') return
  const short = innerHeight < 530
  for (const [i, s] of stories.entries()) {
    const el = s.button
    mark.copy(s.mark).project(camera)
    const x = ((1 + mark.x) * innerWidth) / 2,
      y = ((1 - mark.y) * innerHeight) / 2 - (short ? 25 : innerWidth < 550 ? 30 : 39)
    el.hidden =
      found.has(i) ||
      mark.z > 1 ||
      mark.z < 0 ||
      y < 25 ||
      x < 21 ||
      x > innerWidth - 21 ||
      y > innerHeight - 90
    if (!el.hidden) {
      el.style.left = x + 'px'
      el.style.top = y + 'px'
    }
  }
}
function getPose(dt) {
  const easing = 1 - Math.exp(-10 * dt),
    narrow = aspect < 0.9,
    short = innerHeight < 530
  function panorama(yaw, pitch, d, look, visibleAspect) {
    const stretch = max(1, visibleAspect / aspect),
      expand = min(2.5, stretch)
    const fov = (2 * Math.atan(Math.tan((39 * PI) / 360) * expand) * 180) / PI
    return orbit(yaw, pitch, (d * stretch) / expand, look, fov)
  }
  if (view === 'ride') {
    if (follow) {
      const { position, rotation } = rail.train
      const local = (x, y, z) => V(x, y, z).applyEuler(rotation).add(position)
      return { pos: local(-4.85, 2.76, 6.55), target: local(-0.53, 0.72, -0.55), fov: narrow ? 72 : 46 }
    }
    const { position, target } = rail.ridePose()
    return { pos: position, target, fov: narrow ? 76 : 64 }
  }
  if (view === 'tune' || view === 'story') {
    const [a, b, d, x, y, z] =
      view === 'tune' ? [0.025, 0.064, 15.6, -2, 7.51, -1] : stories[selected].shot
    const u = reduced ? 0 : min(1, elapsed / 12)
    const offset = short ? 1.93 : 0
    return orbit(
      a + u * 0.132,
      b,
      d * (1 + (narrow ? 0.21 : 0)),
      V(x + offset, y - (short ? -0.65 : 0), z),
      39,
    )
  }
  if (view === 'flight' || view === 'after') {
    if (view === 'flight') {
      autoTime = elapsed * 0.88
      if (elapsed > 9.2 && !flightAnnounced) {
        say('「爸，你的票。」', 3200)
        flightAnnounced = true
      }
      if (elapsed >= 13.1) setView('after')
    } else autoTime += dt * 0.48
    const u = smooth(0, 6, autoTime),
      rot = 0.26 - 0.36 * smooth(0, 9, autoTime) - 0.145 * max(0, autoTime - 9)
    return panorama(rot, 0.1 - 0.078 * u, 35 + u * 0.86, V(0, 5.77 + 2.08 * u, 0), 1.12)
  }
  angle = mix(angle, aim, easing)
  altitude = mix(altitude, elevation, easing)
  zoom = mix(zoom, scale, easing)
  const distance = 31.7 * zoom
  const y = mix(3.13, 1.27, smooth(0.3, 1.18, altitude))
  return panorama(
    angle,
    altitude + (narrow ? 0.08 : 0),
    distance,
    V(0, y, 0),
    mix(1.044, 1.42, smooth(0.62, 1.25, aspect)),
  )
}
function resize() {
  if (theater.active()) return
  aspect = innerWidth / innerHeight
  const ratio = min(devicePixelRatio || 1, Math.sqrt(2550000 / innerWidth / innerHeight), 2)
  world.resize(innerWidth, innerHeight, ratio)
}
window.addEventListener('resize', resize)
function tick(now) {
  requestAnimationFrame(tick)
  if (theater.active()) {
    theater.tick()
    lastTime = now
    return
  }
  if (document.hidden || paused) {
    lastTime = now
    return
  }
  if (lastTime && now - lastTime < 1000 / 61) return
  const dt = lastTime ? min(0.085, (now - lastTime) * 0.001) : 0
  lastTime = now
  t += dt
  elapsed = t - entered
  blendSky(dt)
  if (t - lastAudio > 0.18) {
    music.setScene(weather)
    lastAudio = t
  }
  world.render(t, dt, weather, () => {
    lastPose = getPose(dt)
    if (view === 'flight' || view === 'after') weather.flight = autoTime
    return lastPose
  })
  trackMarkers()
}
function snapshot() {
  const pic = document.createElement('canvas'),
    quality = min(2560 / innerWidth, 2240 / innerHeight)
  world.resize(innerWidth, innerHeight, quality)
  world.render(t, 0, weather, () => lastPose)
  pic.width = canvas.width
  pic.height = canvas.height
  pic.getContext('2d').drawImage(canvas, 0, 0)
  resize()
  world.render(t, 0, weather, () => lastPose)
  return pic
}
const post = createPost({
  mute: () => music.setMuted(true),
  unmute: () => music.setMuted(muted || theater.active()),
  close: () => {
    paused = false
    music.setMuted(muted || document.hidden || theater.active())
  },
})
const theater = createTheater(
  world,
  () => {
    resize()
    music.setMuted(muted || document.hidden)
    rail.seek(t)
  },
  (pic) => {
    post.show(pic)
    openDialog('#post')
  },
)
function watch() {
  if (view !== 'island' || theater.active()) return
  say('')
  clearTimeout(loadCue)
  music.setMuted(true)
  theater.start()
}
on('#movie', watch)
function photograph() {
  if (!lastPose || view === 'flight' || view === 'tune') return
  sound('stamp')
  paused = true
  try {
    post.show(snapshot())
    openDialog('#post')
  } catch (e) {
    paused = false
    console.error(e)
    say('无法生成明信片，请重试')
  }
}
on('#camera', photograph)
on('#souvenir', photograph)
function adjust() {
  adjusted = true
  $('#reset').hidden = false
  say('')
}
function changeZoom(factor) {
  const lo = 0.45
  scale = clamp(scale * factor, lo, 1.53)
  adjust()
}
const pointers = new Map()
const span = () => {
  const [a, b] = [...pointers.values()]
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.onpointerdown = (e) => {
  if (view !== 'island') return
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
}
canvas.onpointermove = (e) => {
  const prev = pointers.get(e.pointerId)
  if (!prev || view !== 'island') return
  const dist = pointers.size === 2 ? span() : 0
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (dist > 0) {
    changeZoom(dist / max(1, span()))
    return
  }
  aim -= (e.clientX - prev.x) * 0.006
  elevation = clamp(elevation + (e.clientY - prev.y) * 0.004, 0.041, 1.39)
  adjust()
}
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
canvas.onwheel = (e) => {
  if (view === 'island') {
    e.preventDefault()
    changeZoom(Math.exp(clamp(e.deltaY, -160, 160) * 0.0015))
  }
}
document.addEventListener('visibilitychange', () => {
  if (theater.active()) {
    if (document.hidden) theater.pause(true)
    return
  }
  music.setMuted(muted || document.hidden || post.playing())
  lastTime = performance.now()
})
document.addEventListener('keydown', (e) => {
  if ($('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.target.type === 'range' && e.key.startsWith('Arrow')) return
  const k = e.key.toLowerCase()
  if (theater.active()) {
    if (k === 'escape') theater.stop()
    if (k === ' ') {
      e.preventDefault()
      theater.pause()
    }
    if (k === 'c') $('#still').click()
    return
  }
  if (k === 'escape') {
    back()
    return
  }
  if (k === 'v') {
    watch()
    return
  }
  if (k === ' ') {
    if (e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return
    e.preventDefault()
    audioToggle()
    return
  }
  if (k === 'c') photograph()
  if (k === 'f') {
    const p = document.fullscreenElement
      ? document.exitFullscreen?.()
      : document.documentElement.requestFullscreen?.()
    p?.catch(() => say('此浏览器不支持全屏'))
  }
  if (k === 't') ride()
  if (view !== 'island') return
  if (k === '?') openDialog('#manual')
  if (k === 'h') home()
  if (/^[123]$/.test(k)) entry(Number(k) - 1)
  if (k === '+' || k === '=') changeZoom(0.91)
  if (k === '-') changeZoom(1.1)
  if (k.startsWith('arrow')) {
    aim += k === 'arrowleft' ? 0.1 : k === 'arrowright' ? -0.1 : 0
    elevation = clamp(elevation + (k === 'arrowup' ? 0.08 : k === 'arrowdown' ? -0.08 : 0), 0.041, 1.39)
    adjust()
  }
})
resize()
tick(performance.now())
$('#startup').style.opacity = 0
$('#startup').style.pointerEvents = 'none'
setTimeout(() => $('#startup').remove(), 620)
loadCue = setTimeout(() => {
  if (view === 'island' && !adjusted) say('拖动环游　·　点亮三枚音符，拾取回声', 5100)
}, 1100)
