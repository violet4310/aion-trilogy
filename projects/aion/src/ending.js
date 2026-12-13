import { orbitTarget } from './view.js'
import { smooth, lerp, clamp } from './grid.js'
import { radius } from './surface.js'
import { fmt } from './ui.js'

const W = 1920,
  H = 1080,
  top = 88,
  frameH = 904
const stations = [2530, 2187],
  gold = '#ffd787',
  aqua = '#8de5f5'
const start = [
  [72, 88, 96, 112, 128, 136, 152],
  [168, 176, 184, 200, 216, 224, 240, 248],
]
const lengths = [
  [12, 4, 12, 4, 4, 12, 12],
  [4, 4, 12, 4, 4, 12, 4, 4],
]
const gate = (a, b, t, f = 0.55) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t))
const serif = '"Songti SC","STSong","Noto Serif CJK SC",serif'

export function ending(view, canvas, line) {
  const ctx = canvas.getContext('2d', { alpha: false }),
    ratio = canvas.width / W
  const { grid, faces, now } = line
  view.reset(grid, faces)
  view.resize(canvas.width, 2 * Math.round((frameH * ratio) / 2))
  const [bay, home] = stations.map((i) => orbitTarget(grid[i]))
  const [a, b] = stations.map((i) => now.state.towns.find((t) => t.cell === i))
  let dirty = true
  function text(x, y, s, size, hue = 'white', alpha = 1, mono = false) {
    if (alpha <= 0) return
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = hue
    ctx.font = (mono ? '500 ' : '600 ') + size + 'px ' + (mono ? 'Menlo,monospace' : serif)
    ctx.letterSpacing = (mono ? 2 : 5) + 'px'
    ctx.globalAlpha = alpha
    ctx.shadowColor = '#030718'
    ctx.shadowBlur = 13
    ctx.fillText(s, x, y)
    ctx.restore()
  }
  function drawPulse(t, k) {
    const { x, y } = view.worlds[0].project(stations[k], 0.39)
    const u = x * W,
      v = top + y * frameH,
      color = k ? gold : aqua
    const frame = t * 24
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    let glow = 0
    start[k].forEach((n, i) => {
      const age = (frame - n) / 24
      if (age < 0 || age > 1.8) return
      const length = lengths[k][i]
      glow = Math.max(glow, 1 - smooth(n + length - 2, n + length + 6, frame))
      ctx.globalAlpha = (1 - age / 1.8) ** 2
      ctx.beginPath()
      ctx.arc(u, v, 19 + age * 255, 0, 2 * Math.PI)
      ctx.strokeStyle = color
      ctx.lineWidth = length > 5 ? 3 : 1.4
      ctx.stroke()
    })
    const g = ctx.createRadialGradient(u, v, 0, u, v, 135)
    g.addColorStop(0, 'white')
    g.addColorStop(0.09, color)
    g.addColorStop(1, color + '00')
    ctx.fillStyle = g
    ctx.globalAlpha = glow * 0.72
    ctx.fillRect(u - 135, v - 135, 270, 270)
    ctx.fillStyle = 'white'
    ctx.globalAlpha = glow * 0.84
    ctx.fillRect(u - 103, v - 1.1, 206, 2.2)
    ctx.restore()
  }
  function signal(t, k) {
    const st = start[k],
      len = lengths[k],
      y = 800
    const x = 960 - (st.at(-1) + len.at(-1) - st[0]) * 4.2
    const color = k ? gold : aqua
    st.forEach((n, i) => {
      const size = len[i] * 8.4 * clamp((24 * t - n) / len[i])
      if (!size) return
      ctx.save()
      ctx.globalAlpha = 1 - smooth(k ? 10.5 : 6.84, k ? 10.98 : 7.12, t)
      ctx.fillStyle = color
      ctx.shadowBlur = 11
      ctx.shadowColor = color
      ctx.beginPath()
      ctx.roundRect(x + (n - st[0]) * 8.4, y, size, 6, 3)
      ctx.fill()
      ctx.restore()
    })
  }
  return (t) => {
    ctx.save()
    ctx.scale(ratio, ratio)
    ctx.fillStyle = '#020610'
    ctx.fillRect(0, 0, W, H)
    ctx.beginPath()
    ctx.rect(0, top, W, frameH)
    ctx.clip()
    let cam
    if (t < 11) {
      const x = t / 11,
        k = smooth(5.32, 8.9, t)
      cam = {
        yaw: lerp(bay.yaw + 0.12, home.yaw - 0.11, k) - 0.1 + 0.2 * x,
        pitch: lerp(bay.pitch, home.pitch, k),
        d: 33 - 12 * x,
        tilt: 0.3 * x,
      }
    } else if (t < 16 + 1 / 3) {
      const x = (t - 11) / (16 / 3),
        r = radius(now.state.height[2187]) + 0.27
      cam = {
        yaw: home.yaw - 0.078 + x * 0.164,
        pitch: home.pitch + 0.018 - 0.017 * x,
        d: r + 3.45 + 0.98 * x,
        anchor: r,
        tilt: 1.152 - x * 0.243,
        fov: 39,
      }
    } else {
      const x = clamp((t - 16 - 1 / 3) / 7.667)
      cam = {
        yaw: home.yaw - 0.15 - 0.78 * x,
        pitch: home.pitch + 0.319 * x,
        d: 32.4 + 37 * x,
        tilt: 0.26 * (1 - x),
      }
    }
    view.render(40 + t, [{ ...now, dirty, view: cam }])
    dirty = false
    ctx.drawImage(view.renderer.domElement, 0, top, W, frameH)
    const grad = ctx.createLinearGradient(0, 495, 0, 998)
    grad.addColorStop(0, '#02081400')
    grad.addColorStop(1, '#010517de')
    ctx.fillStyle = grad
    ctx.fillRect(0, top, W, frameH)
    if (t < 11) {
      ctx.fillStyle = 'rgba(2,10,26,' + (0.63 - 0.43 * smooth(6.9, 11, t)) + ')'
      ctx.fillRect(0, top, W, frameH)
      for (let k = 0; k < 2; k++) {
        drawPulse(t, k)
        signal(t, k)
      }
      text(960, 539, '第 140 年　·　第三条时间线', 48, '#f9eacf', gate(0, 3, t, 0.7))
      text(960, 884, '「澄湾呼叫风铃，听得见吗？」', 46, '#fff4dd', gate(3, 7.04, t))
      text(960, 884, '「澄湾，稍等。让我把音量调大一点。」', 43, '#fff4dd', gate(7.06, 11, t))
      text(960, 185, 'CW   /   ' + fmt(a.pop), 24, aqua, gate(3, 7, t, 0.36), true)
      text(960, 185, 'FL   /   ' + fmt(b.pop), 24, gold, gate(7, 11, t, 0.36), true)
    } else if (t < 16 + 1 / 3) {
      text(960, 878, '风铃城。' + fmt(b.pop) + ' 人。', 48, '#fff8e4', gate(11, 13.77, t))
      text(960, 878, '他们把电台，搬到了屋顶。', 45, '#fff8e4', gate(13.67, 16.34, t))
    } else {
      text(
        960,
        876,
        '「这里是风铃。' + (t > 20.333 ? '我们听得见。' : '') + '」',
        49,
        '#fff5d8',
        gate(18.8, 23.6, t),
      )
    }
    const alpha = 1 - smooth(0.06, 1.7, t) + smooth(22, 24, t)
    if (alpha > 0) {
      ctx.fillStyle = 'rgba(2,6,16,' + alpha + ')'
      ctx.fillRect(0, top, W, frameH)
    }
    ctx.restore()
  }
}
