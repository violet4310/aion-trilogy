import { ending } from './ending.js'
import { answerClock } from './answer.js'
import { createFilm } from './film.js'
import { createScoreClock } from './sound.js'
import { createLatitude } from './latitude.js'
import { seven } from './seven.js'
import { $, click } from './ui.js'
import { icon } from './icons.js'

function sevenClock() {
  const ctx = new AudioContext({ sampleRate: 44100 })
  const queue = seven(ctx)
  let next = 0
  function ahead() {
    while (next < 20 && next * 2 < ctx.currentTime + 3) {
      queue(next)
      next += 4
    }
  }
  ahead()
  const timer = setInterval(ahead, 200)
  if (ctx.state !== 'running') ctx.resume()
  return {
    time: () => ctx.currentTime,
    pause: (hold) => (hold ? ctx.suspend() : ctx.resume()),
    dispose() {
      clearInterval(timer)
      ctx.close()
    },
  }
}
export function theater(before, after) {
  const stage = $('#cinema'),
    screen = $('#screen')
  let draw, clock, paused, last, timer, total, onEnd
  function show() {
    stage.classList.add('showUI')
    clearTimeout(timer)
    if (!paused) timer = setTimeout(() => stage.classList.remove('showUI'), 2200)
  }
  function stop(finished = false) {
    if (!clock) return
    clock.dispose()
    clock = null
    stage.hidden = true
    clearTimeout(timer)
    draw.dispose?.()
    draw = null
    after()
    if (onEnd) {
      const done = onEnd
      onEnd = null
      done()
    } else if (finished === true && total === 90) $('#letter').showModal()
  }
  function toggle() {
    if (!clock) return
    paused = !paused
    clock.pause(paused)
    $('#hold').innerHTML = icon(paused ? 'play' : 'pause')
    show()
  }
  function play(line = null, callback = null) {
    if (clock) return
    const projector = before()
    screen.width = innerWidth > 960 ? 1440 : 1024
    screen.height = (screen.width * 9) / 16
    const south = line === 'south'
    total = south ? 42 : line ? 24 : 90
    onEnd = callback
    draw = south
      ? createLatitude(projector, screen)
      : line
        ? ending(projector, screen, line)
        : createFilm(projector, screen)
    if (draw.prepare) draw.prepare()
    else draw(0)
    last = 0
    paused = false
    stage.hidden = false
    $('#hold').innerHTML = icon('pause')
    $('#runningtime').style.transform = 'scaleX(0)'
    $('#timecode').textContent = '00 / ' + total
    clock = south ? sevenClock() : line ? answerClock() : createScoreClock()
    show()
  }
  function frame() {
    if (!clock || paused) return
    const t = clock.time()
    if (t >= total) {
      stop(true)
      return
    }
    const index = Math.floor(t * 24)
    if (index === last) return
    last = index
    draw(index / 24)
    $('#timecode').textContent = String(Math.floor(t)).padStart(2, '0') + ' / ' + total
    $('#runningtime').style.transform = 'scaleX(' + t / total + ')'
  }
  click('#south', () => {
    $('#info').close()
    play('south')
  })
  click('#seeFilm', () => {
    $('#letter').close()
    play()
  })
  click('#premiere', () => play())
  click('#return', stop)
  click('#hold', toggle)
  stage.onpointermove = show
  screen.onclick = toggle
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && clock && !paused) toggle()
  })
  return {
    play,
    stop,
    toggle,
    frame,
    get active() {
      return !!clock
    },
  }
}
