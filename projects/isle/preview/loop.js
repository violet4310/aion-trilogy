import { V, cos, sin, smooth, tau } from '../src/model.js'
import { createWorld, orbit } from '../src/world.js'
const canvas = document.createElement('canvas'),
  w = createWorld(canvas)
w.resize(1728, 972)
const el = document.createElement('canvas'),
  ctx = el.getContext('2d')
el.width = 864
el.height = 486
ctx.imageSmoothingQuality = 'high'
window.frameAt = (f, sample) => {
  const a = f * tau,
    t = f * 10.87,
    phase = 0.5 - 0.5 * cos(a)
  const night = smooth(0.53, 0.92, phase),
    sunset = smooth(0.05, 0.53, phase) * (1 - night)
  w.rail.seek(45 * f - 0.5)
  w.render(t, 0, { night, sunset, finale: 0.47 * night, rain: 0, boatTime: 16 + t }, () =>
    orbit(0.412 + 0.155 * sin(a), 0.294 - 0.144 * phase, 33, V(-4.85, 3.47, 0.92), 39),
  )
  ctx.drawImage(canvas, 0, 0, 864, 486)
  ctx.save()
  ctx.translate(150, 187)
  ctx.fillStyle =
    'rgb(' +
    [17, 57, 68]
      .map((v, i) => v + Math.round(([255, 249, 229][i] - v) * smooth(0.46, 0.64, night)))
      .join(',') +
    ')'
  ctx.textAlign = 'center'
  ctx.font = '900 57px "Songti SC",serif'
  ctx.letterSpacing = '6px'
  ctx.fillText('洄声岛', 3, 0)
  ctx.font = '600 13px Georgia,serif'
  ctx.letterSpacing = '4px'
  ctx.fillText('ECHO ISLE', 2, 31)
  ctx.fillRect(-82, 26, 23, 0.85)
  ctx.fillRect(59, 26, 23, 0.85)
  ctx.rotate(-0.064)
  ctx.fillStyle = '#bc432f'
  ctx.fillRect(97, -47, 17, 32)
  ctx.fillStyle = '#fff5db'
  ctx.font = '600 11px "Songti SC",serif'
  ctx.letterSpacing = '0px'
  ctx.fillText('七', 105.5, -34)
  ctx.fillText('度', 105.5, -21)
  ctx.restore()
  return el.toDataURL(sample ? 'image/jpeg' : 'image/webp', sample ? 0.95 : 0.805).split(',')[1]
}
