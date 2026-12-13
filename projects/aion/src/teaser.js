import { createView, orbitTarget } from './view.js'
import { Timeline } from './timeline.js'
const globe = document.createElement('canvas'),
  view = createView(globe)
const screen = document.createElement('canvas')
const w = 896,
  h = 504
screen.width = w
screen.height = h
const c = screen.getContext('2d')
c.imageSmoothingQuality = 'high'
const line = new Timeline({ year: 80 })
view.resize(2256, 1008)
view.reset(line.grid, line.faces)
const first = line.now,
  ground = first.state.height[2187]
const home = orbitTarget(line.grid[2187])
line.change({ type: 'comet', cell: 2187 })
const second = line.now
let previous
function label(text, x, y, size, family, hue, weight, space = 0) {
  c.save()
  c.font = weight + ' ' + size + 'px ' + family
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.letterSpacing = space + 'px'
  c.fillStyle = hue
  c.shadowBlur = 9
  c.shadowColor = '#071326'
  c.fillText(text, x + space / 2, y)
  c.restore()
}
const tau = 2 * Math.PI
function orbit(x, y, theta) {
  c.save()
  c.translate(x, y)
  c.rotate(-0.29)
  const a = 137,
    b = 54
  c.strokeStyle = '#d5ae6859'
  c.lineWidth = 0.95
  c.beginPath()
  c.ellipse(0, 0, a, b, 0, 0, tau)
  c.stroke()
  c.beginPath()
  c.ellipse(0, 0, a, b, 0, theta - 0.38, theta)
  c.strokeStyle = '#ffdb9da3'
  c.stroke()
  c.fillStyle = '#ffe6b1'
  c.shadowColor = '#ffad49'
  c.shadowBlur = 8
  c.beginPath()
  c.arc(a * Math.cos(theta), b * Math.sin(theta), 2.7, 0, tau)
  c.fill()
  c.restore()
}
window.cover = (phase, still) => {
  const theta = phase * tau,
    u = 0.5 - 0.5 * Math.cos(theta)
  const age = 5.78 * u - 2.53
  const active = age >= 0
  const entry = active ? second : first
  const impact = age > 0 ? Math.exp(-4 * age) : 0
  const event = age < -1.4 ? null : { cell: 2187, type: 'comet', age, ground }
  const cam = {
    ...home,
    yaw: home.yaw + 0.235 - 0.53 * u,
    pitch: home.pitch + 0.216 - 0.298 * u,
    d: 36.9 - 3.64 * u + 0.63 * impact,
    event,
  }
  view.render(3.7 + u * 5.93, [{ ...entry, dirty: entry !== previous, view: cam }])
  previous = entry
  c.drawImage(globe, 0, 0, 1128, 504)
  const g = c.createLinearGradient(0, 0, 414, 0)
  g.addColorStop(0, '#010815b8')
  g.addColorStop(0.63, '#01081533')
  g.addColorStop(1, '#01081500')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  orbit(171, 213, theta - 1.01)
  label('星衍', 172, 216, 76, '"Songti SC",serif', '#fff1d7', 800, 12)
  label('AION', 171, 287, 17, 'Georgia,serif', '#f7cd85', 500, 10)
  c.fillStyle = '#ffcf7a9c'
  c.fillRect(80, 285, 34, 1)
  c.fillRect(229, 285, 34, 1)
  return screen.toDataURL(still ? 'image/jpeg' : 'image/webp', still ? 0.95 : 0.78).split(',')[1]
}
