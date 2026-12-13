import { createDirector, duration } from './director.js'
import { arrange } from './music.js'
import { icon } from './icons.js'

export function createTheater(world, onClose, onPhoto) {
  const $ = (id) => document.getElementById(id)
  const root = $('theater'),
    screen = $('screen'),
    director = createDirector(world, screen)
  let ctx,
    waiting = false,
    hide,
    playhead = 0,
    last = -1,
    offset = 0
  function controls() {
    root.classList.add('controls')
    clearTimeout(hide)
    if (!waiting) hide = setTimeout(() => root.classList.remove('controls'), 2300)
  }
  function pause(hold = !waiting) {
    waiting = hold
    if (waiting) ctx.suspend()
    else ctx.resume()
    $('pause').innerHTML = icon(waiting ? 'play' : 'pause')
    controls()
  }
  function stop() {
    if (!ctx) return
    ctx.close()
    ctx = undefined
    clearTimeout(hide)
    root.hidden = true
    onClose()
  }
  function start() {
    root.hidden = false
    waiting = false
    last = -1
    playhead = 0
    $('timecode').textContent = '0:00 / 1:10'
    $('progress').style.transform = 'scaleX(0)'
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext
    ctx = new Context()
    ctx.resume()
    director.setup(Math.min(1920, Math.max(1104, Math.ceil((innerWidth * devicePixelRatio) / 16) * 16)))
    director.draw(0)
    offset = ctx.currentTime + 0.25
    arrange(ctx, offset)
    pause(false)
  }
  function tick() {
    if (waiting || !ctx) return
    playhead = Math.max(0, ctx.currentTime - offset)
    if (playhead >= duration) {
      stop()
      return
    }
    const frame = Math.floor(playhead * 24)
    if (frame === last) return
    director.draw(frame / 24)
    last = frame
    $('timecode').textContent =
      Math.floor(playhead / 60) + ':' + String(Math.floor(playhead % 60)).padStart(2, '0') + ' / 1:10'
    $('progress').style.transform = 'scaleX(' + playhead / duration + ')'
  }
  $('pause').onclick = () => pause()
  $('stopfilm').onclick = stop
  $('still').onclick = () => {
    pause(true)
    const pic = document.createElement('canvas')
    pic.width = screen.width
    pic.height = screen.height
    director.draw(playhead, false)
    pic.getContext('2d').drawImage(screen, 0, 0)
    director.draw(playhead)
    onPhoto(pic)
  }
  screen.onclick = () => pause()
  root.onpointermove = controls
  return { start, stop, tick, pause, active: () => !!ctx }
}
