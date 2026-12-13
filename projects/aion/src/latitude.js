// 南纬七度 / Seven Degrees South
// Reconstruct the settlement of the new coastline from the live simulation.
import { Timeline, coordinates } from './timeline.js'
import { orbitTarget } from './view.js'
import { smooth, lerp, clamp, random } from './grid.js'
import { radius } from './surface.js'
import { createWorld, orbit } from '../echo/world.js'
import { V } from '../echo/model.js'

const W = 1920,
  H = 1080,
  top = 68,
  h = H - top * 2,
  midnight = '#010711'
const pearl = '#fff6dc',
  gold = '#ffd48d'
const { sin, cos, PI } = Math
const gate = (t, a, b, f = 0.56) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t))
const easy = (t) => 0.35 * t + 0.65 * smooth(0, 1, t)

function histories() {
  const line = new Timeline({ year: 80 })
  const sea = line.now
  line.change({ type: 'raise', cell: 1107 })
  const coast = line.now
  const year = line.seek(105)
  const town = year.state.towns.find((t) => t.cell === 1109)
  if (!town || town.name !== '竹深' || town.pop !== 1640 || town.origin !== '晚晴' || town.born !== 105)
    throw Error('星图与影片不符')
  if (sea.state.height[town.cell] > 0) throw Error('初始条件已更改')
  return { line, sea, coast, year, town }
}
export function createLatitude(view, film) {
  const { line, sea, coast, town, year } = histories()
  const { grid, faces } = line
  const cell = 1107
  const reference = orbitTarget(grid[cell]),
    arrival = orbitTarget(grid[town.cell])
  const label = coordinates(grid[cell]).replace('  ', '   /   ')
  const anchor = radius(year.state.height[town.cell]) + 0.196
  const scale = film.width / W,
    c = film.getContext('2d', { alpha: false })
  view.reset(grid, faces)
  view.resize(film.width, Math.round(h * scale))
  const atmosphere = clouds()
  let w, previous, t
  function text(
    s,
    x,
    y,
    size,
    color = pearl,
    alpha = 1,
    space = 4,
    face = '"Songti SC","STSong",serif',
    weight = 600,
  ) {
    if (alpha <= 0) return
    c.save()
    c.fillStyle = color
    c.globalAlpha = alpha
    c.shadowBlur = 19
    c.shadowColor = '#041124'
    c.shadowOffsetY = 2
    c.font = weight + ' ' + size + 'px ' + face
    c.letterSpacing = space + 'px'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(s, x + space * 0.5, y)
    c.restore()
  }
  function wash(alpha, color) {
    if (!alpha) return
    c.save()
    c.globalAlpha = alpha
    c.fillStyle = color
    c.fillRect(0, 0, W, H)
    c.restore()
  }
  function fade(x, y, u, v, level) {
    const g = c.createLinearGradient(x, y, u, v)
    g.addColorStop(0, 'rgba(0,6,14,0)')
    g.addColorStop(1, 'rgba(0,6,14,' + level + ')')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
  }
  function title(a, b, s, f = 0.56) {
    const level = gate(t, a, b, f)
    if (level <= 0) return
    fade(0, 710, 0, H - top, 0.66 * level)
    text(s, 960, 906, 44, '#fff9ec', level, 3)
  }
  function space(cam, entry, fx) {
    view.render(t + 6, [{ ...entry, dirty: previous !== entry, view: { ...cam, event: fx } }])
    previous = entry
    c.drawImage(view.renderer.domElement, 0, top, W, h)
  }
  function map() {
    const alpha = gate(t, 5.86, 12, 0.65)
    if (!alpha) return
    const p = view.worlds[0].project(cell)
    if (!p.visible) return
    const x = W * p.x,
      y = top + p.y * h
    c.save()
    c.globalAlpha = alpha
    c.fillStyle = '#030c1dcc'
    c.beginPath()
    c.roundRect(x + 92, y - 169, 416, 65, 9)
    c.fill()
    c.strokeStyle = '#ffe7aecc'
    c.lineWidth = 1.55
    c.shadowBlur = 12
    c.shadowColor = '#171827'
    c.beginPath()
    c.arc(x, y, 22, 0, 2 * PI)
    c.stroke()
    c.fillStyle = gold
    c.beginPath()
    c.arc(x, y, 5, 0, 2 * PI)
    c.fill()
    c.beginPath()
    c.arc(x, y, 36 + 8 * sin(3.7 * t), 0, 2 * PI)
    c.stroke()
    c.beginPath()
    c.moveTo(x + 35, y - 24)
    c.lineTo(x + 112, y - 103)
    c.lineTo(x + 490, y - 103)
    c.stroke()
    c.restore()
    text(label, x + 300, y - 138, 32, gold, alpha, 1, 'Menlo,monospace', 500)
  }
  function planet() {
    const a = reference,
      b = arrival
    if (t < 6) {
      const f = t / 6
      space({ yaw: -0.08 + f * 0.53, pitch: 0.24 - 0.25 * f, d: 94 - 39 * easy(f) }, sea)
      wash(0.43 - 0.12 * f, midnight)
      title(0.61, 5.9, '「想我了，就把灯往上抬七度。」', 0.88)
      wash(1 - smooth(0, 2, t), midnight)
      return
    }
    if (t < 18) {
      const f = (t - 6) / 12,
        k = easy(f)
      const fadeIn = smooth(12, 15.3, t)
      const pos = smooth(6, 10.85, t)
      const rumble = t < 12 ? 0 : Math.exp(-1.42 * (t - 12))
      const cam = {
        yaw: a.yaw - 0.285 * (1 - pos) + 0.087 * fadeIn + 0.008 * rumble * sin(61 * t),
        pitch: a.pitch + 0.06 * (1 - pos) + 0.004 * rumble * cos(47 * t),
        d: 40.7 - 21 * k,
        tilt: 0.63 * smooth(11, 18, t),
      }
      let scene = sea
      if (t >= 12 && fadeIn < 1) {
        const state = { ...coast.state }
        for (const key of ['height', 'forest', 'water']) {
          state[key] = sea.state[key].map((v, i) => lerp(v, coast.state[key][i], fadeIn))
        }
        scene = { ...coast, state }
      } else if (fadeIn === 1) scene = coast
      space(cam, scene, t >= 12 && t < 13.97 ? { type: 'raise', cell, age: t - 12, ground: 0 } : null)
      map()
      wash(0.26 * rumble, '#ffe1bf')
      title(6.2, 11.91, '后来，我在一张星图上，又看见了这个数字。')
      title(12.65, 17.93, '第八十年，有人在南纬七度，抬起了海床。')
      return
    }
    const f = (t - 18) / 6,
      v = 0.69 * f + 0.31 * f ** 6
    space(
      {
        yaw: b.yaw - 0.146 + 0.149 * v,
        pitch: b.pitch + 0.088 * (1 - v),
        anchor,
        d: 23.7 - 11.61 * v,
        tilt: 0.72 - 0.41 * v,
      },
      year,
    )
    title(18.1, 23.51, '二十五年后，晚晴的 1,640 个人在这里建起竹深。')
  }
  function island() {
    if (!w) {
      w = createWorld(document.createElement('canvas'))
      w.resize(film.width, Math.round(scale * h))
    }
    let cam
    if (t < 27.75) {
      const f = clamp((t - 24) / 3.75)
      cam = orbit(0.85 - 0.51 * f, 1.006 - 0.75 * smooth(0, 1.2, f), 45 - 17 * easy(f), V(0, 2.36, 0), 39)
    } else if (t < 30.75) {
      const f = (t - 27.75) / 3
      cam = orbit(-0.44 + 0.57 * f, 0.187 - 0.05 * f, 11.5 - 2.5 * easy(f), V(0.2, 2.48, 6.54), 34)
    } else if (t < 33) {
      const f = (t - 30.75) / 2.25
      cam = orbit(0.57 - 0.8 * f, 0.097 - 0.18 * f, 13 - 1.7 * f, V(-1.77, 7.92, -1), 33)
    } else {
      const f = (t - 33) / 9
      cam = orbit(0.286 - 0.75 * f, 0.047 - 0.126 * f, 34 + 5.5 * f, V(0, 7.76 + f * 1.04, 0), 41)
    }
    const night = smooth(27.65, 31.2, t),
      sunset = smooth(24.35, 27.44, t) * (1 - night)
    w.rail.seek(t - 28.1)
    w.render(
      t + 14,
      0,
      {
        sunset,
        night,
        rain: 0,
        flight: t < 31 ? 0 : 3.7 + (t - 31) * 0.93,
        tilt: 7 * smooth(30, 33, t),
        boatTime: t + 15,
        finale: smooth(31, 34, t),
      },
      () => cam,
    )
    c.drawImage(w.renderer.domElement, 0, top, W, h)
    title(24.49, 27.69, '有个年轻人，去了岸外的小岛。', 0.42)
    title(27.76, 30.73, '他在那里卖了一辈子车票。', 0.39)
    title(31.23, 33.77, '我叫他爸爸。', 0.42)
    title(34.35, 38.59, '原来，他也曾是个拿着单程票的人。', 0.69)
    wash(smooth(37.9, 39.71, t), midnight)
    const a = gate(t, 38.8, 42, 0.73)
    text('南纬七度', 960, 507, 83, '#fff8e5', a, 21)
    text('洄 声 岛     ×     星 衍', 960, 608, 25, gold, a, 5)
  }
  function clouds() {
    const r = random(1977),
      spots = []
    for (let i = 0; i < 186; i++)
      spots.push({ x: (r() - 0.5) * 2.35, y: (r() - 0.5) * 1.34, radius: 0.16 + r() * 0.46, z: r() * 1.6 })
    return () => {
      if (t < 23.1 || t > 24.96) return
      const k = t - 24
      c.save()
      const strength = smooth(23.1, 23.93, t) * (1 - smooth(24.08, 24.96, t))
      c.globalAlpha = 0.48 * strength
      for (const p of spots) {
        const z = p.z - k
        if (z < 0.09) continue
        const x = (p.x / z + 0.5) * W,
          y = (p.y / z) * W + H * 0.5,
          r = (W * p.radius) / z
        if (x < -r || x > W + r || y < -r || y > H + r) continue
        const g = c.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, '#f3fcff')
        g.addColorStop(0.52, '#e5f6ffad')
        g.addColorStop(1, '#c5e9ff00')
        c.fillStyle = g
        c.fillRect(x - r, y - r, 2 * r, 2 * r)
      }
      c.restore()
      wash(0.95 * smooth(23.58, 23.98, t) * (1 - smooth(24, 24.51, t)), '#effbff')
    }
  }
  function draw(seconds) {
    t = seconds
    c.save()
    c.scale(scale, scale)
    wash(1, midnight)
    c.beginPath()
    c.rect(0, top, W, h)
    c.clip()
    if (t < 24) planet()
    else island()
    atmosphere()
    c.restore()
  }
  draw.prepare = () => {
    islandPreview()
    draw(0)
  }
  function islandPreview() {
    t = 25.5
    c.save()
    c.scale(scale, scale)
    island()
    c.restore()
  }
  draw.dispose = () => {
    if (w) {
      w.renderer.dispose()
      w.renderer.forceContextLoss()
      w = null
    }
  }
  return draw
}
