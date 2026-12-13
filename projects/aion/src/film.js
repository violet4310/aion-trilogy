// 星衍  /  AION
// Each 8-beat phrase lasts 16/3 seconds. All camera cuts land on 24 fps frames.
import { makeGrid, hash, lerp, smooth, clamp } from './grid.js'
import { createSimulation } from './sim.js'
import { orbitTarget } from './view.js'
import { radius } from './surface.js'

const P = 16 / 3,
  strike = 8 * P,
  split = 10 * P
const seed = 6312,
  city = 2187,
  landfall = 80,
  endYear = 140
const { sin, cos, PI, round, min, exp } = Math
const TAU = 2 * PI
const fmt = (n) => n.toLocaleString('en-US')
const gold = '#ffd387',
  ice = '#82ecf8',
  ivory = '#fff7e4',
  space = '#03060d'
const song = '"Songti SC","STSong","Noto Serif CJK SC",serif'
const sans = '"PingFang SC","Microsoft YaHei",sans-serif'
const mono = '"SFMono-Regular",Menlo,Consolas,monospace'
const gate = (t, from, to, fade = 0.58) => smooth(from, from + fade, t) * (1 - smooth(to - fade, to, t))
const drift = (x) => x * 0.42 + 0.58 * smooth(0, 1, x)

function histories(grid) {
  const sim = createSimulation(grid, seed)
  const snapshot = (s) => ({ state: structuredClone(s), links: sim.routes(s), ...sim.stats(s) })
  const A = [],
    B = []
  const a = sim.initial()
  for (let i = 0; i <= endYear; i++) {
    A.push(snapshot(a))
    sim.step(a)
  }
  const b = structuredClone(A[landfall].state)
  sim.apply(b, { cell: city, type: 'comet' })
  for (let i = landfall; i <= endYear; i++) {
    B[i] = snapshot(b)
    sim.step(b)
  }
  const empty = structuredClone(A[0])
  empty.state.towns = []
  empty.links = []
  const first = A[0].state.towns[0]
  const letter = A[35].state.towns.find((t) => t.name === '晚晴')
  const find = (history, y) => history[y].state.towns.find((t) => t.id === first.id)
  const delta = B[endYear].pop - A[endYear].pop
  const cross = B.findIndex((record, i) => record && record.pop > A[i].pop)
  if (first.cell !== city || !letter || !delta || find(B, endYear))
    throw Error('所选世界与分镜不符，请检查模拟种子和历史记录。')
  return { A, B, empty, first, letter, find, delta, cross }
}

export function createFilm(view, canvas2d) {
  const { grid, faces } = makeGrid(seed)
  const { A, B, empty, first, letter, find, delta, cross } = histories(grid)
  const home = orbitTarget(grid[city]),
    bay = orbitTarget(grid[2530]),
    newTown = orbitTarget(grid[letter.cell])
  const ground = grid[city].h,
    anchor = radius(ground)
  view.reset(grid, faces)
  view.twin(grid, faces)
  const canvas = view.renderer.domElement
  const w = canvas2d.width,
    h = canvas2d.height
  const W = 1920,
    H = 1080,
    M = 88,
    VH = H - 2 * M
  const c = canvas2d.getContext('2d', { alpha: false })
  view.resize(w, 2 * round((h * VH) / H / 2))
  const last = [null, null]
  let t,
    lettering = []
  function render(clock, cam, timeline, second, cam2) {
    const frames = (second ? [timeline, second] : [timeline]).map((entry, i) => {
      const dirty = entry !== last[i]
      last[i] = entry
      return { state: entry.state, routes: entry.links, view: i && cam2 ? cam2 : cam, dirty }
    })
    view.render(clock, frames)
    c.drawImage(canvas, 0, M, W, VH)
  }

  function text(value, x, y, size, opts = {}) {
    const { font = song, color = ivory, spacing = 0, align = 'center', weight = 500 } = opts
    c.save()
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px ' + font
    c.textAlign = align
    c.textBaseline = 'middle'
    c.letterSpacing = spacing + 'px'
    c.fillText(value, x + (align === 'center' ? spacing * 0.5 : 0), y)
    c.restore()
  }
  function thin(value, x, y, size = 21, color = ivory, align = 'center') {
    text(value, x, y, size, { font: mono, spacing: 2.6, color, align, weight: 400 })
  }
  function path(points, color, width = 1.3) {
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function circle(x, y, r, color, width = 1) {
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    if (width) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function fade(alpha, paint) {
    if (alpha <= 0) return
    c.save()
    c.globalAlpha *= clamp(alpha)
    paint()
    c.restore()
  }
  function wash(color, alpha) {
    fade(alpha, () => {
      c.fillStyle = color
      c.fillRect(0, M, W, VH)
    })
  }
  function gradient(x, y, u, v, stops) {
    const g = c.createLinearGradient(x, y, u, v)
    for (const [k, color] of stops) g.addColorStop(k, color)
    c.fillStyle = g
    c.fillRect(0, M, W, VH)
  }
  function softLight(x, y, r, alpha, color) {
    fade(alpha, () => {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(0.19, color + '48')
      g.addColorStop(1, color + '00')
      c.globalCompositeOperation = 'screen'
      c.fillStyle = g
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    })
  }
  function grade() {
    const vignette = c.createRadialGradient(960, 538, 229, 960, 538, 1120)
    vignette.addColorStop(0, '#01091700')
    vignette.addColorStop(1, '#02060c77')
    c.fillStyle = vignette
    c.fillRect(0, M, W, VH)
    gradient(0, M, 0, H - M, [
      [0, '#01071051'],
      [0.26, '#02071400'],
      [0.66, '#02071400'],
      [1, '#020610ce'],
    ])
  }
  function overlay(a, b, paint, f = 0.57) {
    lettering.push(() => fade(gate(t, a, b, f), paint))
  }
  function line(a, b, s) {
    overlay(a, b, () => {
      c.shadowColor = '#000d'
      c.shadowBlur = 16
      c.shadowOffsetY = 2
      text(s, 960, 903 + 7 * (1 - smooth(a, a + 0.83, t)), 45, { spacing: 4, weight: 600 })
    })
  }

  // The opening and closing radio calls are a matched visual phrase.
  function radio(a, b, words, reply = false) {
    overlay(
      a,
      b,
      () => {
        const f = t - a
        c.lineCap = 'round'
        for (let i = -38; i <= 38; i++) {
          const u = i * 0.15,
            envelope = exp(-u * u * 0.104)
          const wave =
            (0.31 + 0.69 * sin(u * 1.713 - f * 3.71) ** 2) * (0.4 + 0.6 * sin(4.815 * u - 1.734 * f) ** 2)
          const e = reply ? 1 - smooth(1.61, 2.624, f) : 1
          const h = 1.3 + 25 * wave * envelope * e
          fade(0.247 + 0.75 * envelope, () =>
            path(
              [
                [960 + i * 4.6, 813 - h],
                [960 + i * 4.6, 813 + h],
              ],
              gold,
              1.9,
            ),
          )
        }
        text(words, 960, 903, 48, { spacing: 5 })
      },
      0.65,
    )
  }
  function localName(start, end, name, count, year) {
    overlay(start, end, () => {
      const intro = smooth(start, start + 0.984, t)
      c.translate(-26 * (1 - intro), 0)
      c.shadowColor = '#000b'
      c.shadowBlur = 27
      text(year ? '第 ' + year + ' 年' : '元 年', 137, 611, 28, {
        font: sans,
        color: gold,
        align: 'left',
        weight: 500,
      })
      path(
        [
          [236, 611],
          [236 + 122 * intro, 611],
        ],
        gold,
        1.2,
      )
      circle(236 + 122 * intro, 611, 3.1, gold, 0)
      text(name, 127, 732, 126, { spacing: 16, weight: 600, align: 'left' })
      text(fmt(count), 135, 843, 45, { align: 'left', font: mono, weight: 400 })
      text('人', 148 + fmt(count).length * 27, 843, 27, { font: sans, align: 'left' })
    })
  }
  function dated(year) {
    fade(0.95, () => {
      c.shadowColor = '#050c15'
      c.shadowBlur = 12
      path(
        [
          [132, 165],
          [178, 165],
        ],
        gold,
        1.3,
      )
      text('第 ' + year + ' 年', 198, 166, 29, { font: sans, align: 'left', spacing: 3 })
    })
  }
  function locate(cell, color, name, side = 1) {
    const point = view.worlds[0].project(cell, 0.14)
    if (!point.visible) return
    const x = W * point.x,
      y = M + VH * point.y,
      X = x + side * 116,
      Y = y - 102
    c.shadowBlur = 18
    c.shadowColor = '#00111a'
    circle(x, y, 11, color, 2)
    path(
      [
        [x + side * 10, y - 10],
        [X, Y],
        [X + side * 122, Y],
      ],
      color,
      1.6,
    )
    text(name, X + side * 58, Y - 32, 34, { spacing: 4 })
  }
  function sequence(t) {
    // The first signal, before there is a city to receive it.
    if (t < P) {
      const f = t / P
      render(
        1.5 + t,
        { yaw: 1.167 - 0.24 * f, pitch: -0.21 + 0.081 * f, d: lerp(105, 74, drift(f)), fov: 43 },
        empty,
      )
      wash(space, 0.29)
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.268 + i / 3) % 1
        fade((1 - p) ** 2 * 0.53, () => circle(960, 540, 138 + 96 * f + 395 * p, gold, 1.14))
      }
      radio(0.74, 5.24, '「澄湾，听得见吗？」')
      lettering.push(() => wash(space, 1 - smooth(0, 2.12, t)))
      return
    }
    if (t < 2 * P) {
      const f = (t - P) / P
      render(
        t + 1.5,
        { yaw: 0.657 - 0.834 * f, pitch: 0.201 - 0.148 * f, d: 45.6 - 10 * f - 7.3 * f ** 4 },
        empty,
      )
      gradient(0, 592, 0, 981, [
        [0, '#03081400'],
        [1, '#030814be'],
      ])
      radio(P + 0.23, 2 * P - 0.1, '「这里是风铃。」')
      return
    }
    if (t < 3 * P) {
      const f = drift((t - 2 * P) / P)
      render(
        t + 3.22,
        {
          yaw: home.yaw + 0.177 - 0.112 * f,
          pitch: home.pitch + 0.025 - 0.015 * f,
          anchor: anchor + 0.461,
          d: 15.381 - 1.79 * f,
          tilt: 1.113 - 0.16 * f,
          fov: 39,
        },
        A[0],
      )
      gradient(0, 0, 1052, 0, [
        [0, '#030912df'],
        [0.7, '#03091242'],
        [1, '#03091200'],
      ])
      localName(2 * P + 0.11, 3 * P - 0.1, first.name, first.pop, 0)
      return
    }
    if (t < 4 * P) {
      const f = (t - 3 * P) / P
      const speed =
        3.18 +
        Math.acos(grid[city].x * grid[2530].x + grid[city].y * grid[2530].y + grid[city].z * grid[2530].z) *
          7.343
      const clock = (3.03 + 0.91 * f - hash(1, 2)) * speed
      render(
        clock,
        {
          yaw: lerp(home.yaw, bay.yaw, 0.39 + 0.16 * f),
          pitch: lerp(home.pitch, bay.pitch, 0.46 + 0.19 * f),
          d: 20.7 - 1.3 * f,
          tilt: 0.445 + 0.22 * f,
        },
        A[0],
      )
      overlay(3 * P + 0.1, 4 * P, () => {
        locate(city, gold, '风铃', -1)
        locate(2530, ice, '澄湾')
      })
      line(3 * P + 0.14, 4 * P - 0.06, '星球上的九座聚落，开始互相呼叫。')
      return
    }
    if (t < 5 * P) {
      const f = drift((t - 4 * P) / P),
        y = round(35 * min(1, f * 3.78))
      render(
        21.6 + 8.4 * f,
        { yaw: -0.367 + 0.654 * f, pitch: -0.188 - 0.17 * f, d: 32 + 5.3 * sin(PI * f) - 10.2 * f * f },
        A[y],
      )
      overlay(4 * P, 5 * P, () => dated(y))
      line(4 * P + 1.92, 5 * P - 0.06, fmt(letter.pop) + ' 人离开风铃，渡海向西。')
      return
    }
    if (t < 6 * P) {
      const f = drift((t - 5 * P) / P)
      const r = radius(grid[letter.cell].h)
      render(
        30 + 5 * f,
        {
          yaw: newTown.yaw - 0.126 + 0.07 * f,
          pitch: newTown.pitch + 0.003,
          anchor: r + 0.387,
          d: r + 3.537 - 0.851 * f,
          tilt: 1.179 - 0.304 * f,
        },
        A[35],
      )
      line(5 * P + 0.1, 6 * P - 0.12, '他们给新家取名「晚晴」。')
      return
    }
    if (t < 7 * P) {
      const f = (t - 6 * P) / P,
        y = round(35 + 45 * smooth(0, 0.967, f))
      render(
        35 + 6 * f,
        {
          yaw: lerp(newTown.yaw, home.yaw, drift(f)),
          pitch: lerp(newTown.pitch, home.pitch, drift(f)),
          d: 22.383 + 15.9 * sin(f * PI * 0.945),
          tilt: 0.28 * (1 - f),
        },
        A[y],
      )
      overlay(6 * P, 7 * P, () => dated(y))
      line(6 * P + 0.21, 7 * P - 0.11, '他们的孩子，也学会了呼叫风铃。')
      return
    }
    // The instant before the ocean moves. The same take can run backwards.
    const back = t >= 9 * P
    const time = back ? 18 * P - t : t
    const f = clamp((time - 7 * P) / P)
    const approach = smooth(0.59, 1, f)
    const age = time < strike ? (time - strike) * 0.437 : time - strike
    const hit = age >= 0
    const after = smooth(0.24, 5.23, age)
    const quake = hit ? 0.009 * exp(-age * 2.26) : 0
    const cam = {
      yaw: home.yaw + (0.021 + 0.04 * f) * (1 - approach) + quake * sin(time * 71) - after * 0.188,
      pitch: home.pitch + 0.004 + quake * cos(time * 55) + 0.043 * after,
      anchor: anchor + 0.569,
      tilt: (1.096 - f * 0.087) * (1 - approach) + 0.196 * after,
      d: 13.91 + 0.875 * f + 14.21 * approach - 11.24 * after,
      fov: 39 + 3 * approach,
    }
    if (age > -0.97) cam.event = { type: 'comet', cell: city, ground, age }
    const history = hit ? B[landfall] : A[landfall]
    render(1.97 + time, cam, history)
    if (hit) {
      wash('#fc9351', 0.31 * exp(-age * 1.14))
      wash('#fff6df', 0.91 * exp(-age * 8.59))
    }
    if (!back) {
      line(7 * P + 0.08, 7 * P + 3.53, '第八十年，风铃有 ' + fmt(find(A, landfall).pop) + ' 人。')
      line(8 * P + 2.21, 9 * P - 0.09, '风铃的灯，全熄了。')
    } else {
      const q = (t - 9 * P) / P
      wash('#192b41', 0.26 * sin(PI * q))
      overlay(9 * P + 0.12, 10 * P - 0.1, () => {
        const u = 1 - q
        const x = 960 - 216 + 432 * u
        path(
          [
            [744, 808],
            [1176, 808],
          ],
          '#ffe7c7a1',
        )
        for (let j = 0; j <= 48; j++) {
          const h = j % 4 === 0 ? 9 : 4
          path(
            [
              [744 + j * 9, 808 - h],
              [744 + j * 9, 808 + h],
            ],
            '#fff2e588',
          )
        }
        circle(x, 808, 6.4, gold, 0)
        softLight(x, 808, 53, 0.76, gold)
      })
      line(9 * P + 0.21, 10 * P - 0.1, '如果，时间能再走一遍呢？')
    }
  }

  function comparison() {
    const q = (t - split) / P
    const y =
      q < 2
        ? round(landfall + (cross - landfall) * drift(clamp((t - 56) / 8)))
        : round(cross + (endYear - cross) * drift(clamp(q - 2)))
    const through = smooth(0.09, 1.12, q),
      revolve = smooth(0.715, 3.478, q)
    const near = q >= 4
    const cam = near
      ? {
          ...home,
          anchor: anchor + 0.457,
          yaw: home.yaw + 0.042 - 0.086 * (q - 4),
          d: 15.18 - 0.695 * (q - 4),
          tilt: 0.967 + 0.17 * (q - 4),
        }
      : {
          yaw: home.yaw + 0.224 * sin(1.37 * revolve * PI) - TAU * revolve,
          pitch: home.pitch + 0.254 * sin(revolve * TAU),
          d: lerp(19.2, 48.8, through) - 1.334 * sin(PI * revolve),
          anchor: anchor + 0.34,
          tilt: 0.421 * (1 - through),
        }
    const other = q < 1 ? { ...cam, event: { type: 'comet', cell: city, ground, age: t - split } } : cam
    render(44.637 + t - split, cam, A[y], B[y], other)
    const blend = near ? 0.53 : 0.42
    gradient(0, M, 0, M + 249, [
      [0, '#000916dd'],
      [1, '#00091600'],
    ])
    if (!near)
      gradient(0, 646, 0, 913, [
        [0, '#01071600'],
        [1, '#010714a8'],
      ])
    fade(blend, () =>
      path(
        [
          [960, near ? M : 397],
          [960, H - M],
        ],
        ivory,
        1.6,
      ),
    )
    lettering.push(() => {
      const popA = A[y].pop,
        popB = B[y].pop
      for (const [x, id, label, color, n] of [
        [480, 'A', '彗星掠过', ice, popA],
        [1440, 'B', '彗星撞击', gold, popB],
      ]) {
        c.save()
        c.shadowBlur = 20
        c.shadowColor = '#000'
        text(id, x - 123, 168, 31, { font: mono, weight: 600, color })
        path(
          [
            [x - 82, 153],
            [x - 82, 183],
          ],
          color,
          1.4,
        )
        text(label, x + 34, 168, 33, { spacing: 7, weight: 600 })
        if (!near) {
          thin('全球人口', x - 191, 801, 22, color)
          text(fmt(n), x + 48, 801, 61, { font: mono, weight: 500, spacing: 1 })
        }
        c.restore()
      }
      if (!near) {
        const n = clamp((y - 80) / (endYear - 80)),
          x = lerp(777, 1143, n)
        const Y = 364
        c.save()
        c.shadowColor = '#000'
        c.shadowBlur = 12
        text('第 ' + y + ' 年', 960, 180, 34, { weight: 600, spacing: 3 })
        c.restore()
        fade(smooth(0.87, 1.12, q), () => {
          const yAt = (record) => Y - (132 * (record.pop - 110000)) / 90000
          c.shadowColor = '#040817'
          c.shadowBlur = 7
          for (const [color, history] of [
            [ice, A],
            [gold, B],
          ]) {
            const pts = []
            for (let j = 80; j <= y; j++) pts.push([777 + (366 * (j - 80)) / 60, yAt(history[j])])
            path(pts, color, 3)
            circle(x, pts.at(-1)[1], 4.7, color, 0)
          }
          if (y >= cross) {
            const u = 777 + (366 * (cross - 80)) / 60,
              v = yAt(A[cross])
            fade(1 - smooth(64.8, 68, t), () => {
              circle(u, v, 13 + 7 * (t - 64), ivory, 1.2)
              softLight(u, v, 28, 0.79, gold)
            })
          }
        })
      }
    })
    if (near) {
      line(14 * P + 0.01, 15 * P - 0.045, '可这个世界，再也没有人住在风铃。')
    } else {
      line(10 * P + 0.12, 11 * P - 0.08, '从同一刻出发，走向两个未来。')
      line(11 * P + 0.21, 12 * P - 0.13, '两个世界，经历了同样的旱季和风暴。')
      line(12 * P + 0.27, 13 * P - 0.085, '第 ' + cross + ' 年，两条人口曲线交叉了。')
      line(13 * P + 0.51, 14 * P - 0.03, '彗星落下的世界，反而多了 ' + fmt(delta) + ' 人。')
    }
  }
  function epilogue() {
    const f = (t - 15 * P) / P
    if (f < 1) {
      render(
        64 + t - 15 * P,
        { yaw: home.yaw - f * 0.34, pitch: home.pitch + 0.113 * f, d: 43.7 + 40.3 * drift(f) },
        B[endYear],
      )
      wash(space, 0.37 + 0.21 * f)
      radio(15 * P + 0.044, 16 * P - 0.01, '「澄湾呼叫风铃，听得见吗？」', true)
      lettering.push(() => wash(space, smooth(16 * P - 0.871, 16 * P + 0.09, t)))
    } else {
      const v = (t - 16 * P) / (90 - 16 * P)
      lettering.push(() => {
        c.fillStyle = space
        c.fillRect(0, M, W, VH)
        softLight(960, 548, 545, 0.189, '#174367')
        fade(smooth(0, 0.246, v) * (1 - smooth(0.829, 1, v)), () => {
          // One last orbit circles the title and fades with the score.
          c.save()
          c.translate(960, 493)
          c.rotate(-0.34)
          const a = 1.87 + 3.32 * drift(v)
          c.strokeStyle = '#a9c6d34a'
          c.lineWidth = 1.35
          c.beginPath()
          c.ellipse(0, 0, 435, 157, 0, 0, TAU)
          c.stroke()
          softLight(435 * cos(a), 157 * sin(a), 34, 0.62, gold)
          circle(435 * cos(a), 157 * sin(a), 4.6, gold, 0)
          c.restore()
          const spacing = 39 + 18 * drift(v)
          c.shadowBlur = 42
          c.shadowColor = '#e39d4e37'
          text('星衍', 960, 492, 182, { spacing, weight: 600 })
          thin('A  I  O  N', 960, 658, 34, gold)
          path(
            [
              [688, 657],
              [774, 657],
            ],
            '#ffd38788',
          )
          path(
            [
              [1146, 657],
              [1232, 657],
            ],
            '#ffd38788',
          )
          text('原创配乐   《时间开花之处》', 960, 836, 25, {
            font: sans,
            spacing: 4,
            color: '#ccdae2',
            weight: 400,
          })
        })
      })
    }
  }
  return function draw(seconds) {
    t = clamp(seconds, 0, 90)
    lettering = []
    c.save()
    c.scale(w / W, h / H)
    c.fillStyle = space
    c.fillRect(0, 0, W, H)
    c.beginPath()
    c.rect(0, M, W, VH)
    c.clip()
    if (t < split) sequence(t)
    else if (t < 15 * P) comparison()
    else epilogue()
    grade()
    for (const overlay of lettering) overlay()
    c.restore()
  }
}
