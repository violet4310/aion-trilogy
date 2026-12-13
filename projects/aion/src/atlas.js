// AION · 星球图志
// Art is drawn at print resolution. All maps sample the same spherical mesh as the globe.
import { name, fmt, sign, pct } from './ui.js'
import { coordinates, tools } from './timeline.js'
import { random, clamp, smooth, lerp } from './grid.js'

const { PI, sin, cos, asin, atan2, abs, sqrt, hypot, min, max, floor, round } = Math
const tau = 2 * PI,
  rad = PI / 180
const ink = '#12323a',
  pine = '#145c59',
  sienna = '#b43925',
  brass = '#ad7336',
  paper = '#f8f0dc'
const song = '"Songti SC","STSong","Noto Serif CJK SC",serif'
const sans = '"PingFang SC","Microsoft YaHei",sans-serif'
const roman = '"Baskerville","Times New Roman",serif'
const mono = 'Menlo,"SFMono-Regular",monospace'
const CX = 1200,
  CY = 1140,
  R = 1056

function pen(c) {
  function text(
    s,
    x,
    y,
    size,
    font = song,
    color = ink,
    align = 'center',
    spacing = 0,
    weight = 500,
    outline,
  ) {
    c.font = weight + ' ' + size + 'px ' + font
    c.letterSpacing = spacing + 'px'
    c.textAlign = align
    c.textBaseline = 'middle'
    const dx = align === 'center' ? spacing / 2 : align === 'right' ? spacing : 0
    if (outline) {
      c.strokeStyle = outline
      c.lineWidth = size * 0.19
      c.strokeText(s, x + dx, y)
    }
    c.fillStyle = color
    c.fillText(s, x + dx, y)
  }
  function route(points, stroke = ink, w = 1.5, fill = null) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (fill) {
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function line(x, y, X, Y, col = ink, w = 1.45) {
    route(
      [
        [x, y],
        [X, Y],
      ],
      col,
      w,
    )
  }
  function oval(x, y, r, h, stroke = ink, w = 1.45, fill = null, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, r, h, angle, 0, tau)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function dot(x, y, r, color) {
    oval(x, y, r, r, null, 0, color)
  }
  function diamond(x, y, r, col = brass) {
    route(
      [
        [x, y - r],
        [x + 0.62 * r, y],
        [x, y + r],
        [x - 0.62 * r, y],
      ],
      null,
      0,
      col,
    )
  }
  return { text, route, line, oval, dot, diamond }
}

// Inverse barycentric traversal. Successive pixels usually share one face, so only
// edge crossings need a search. The same routine serves the two polar insets.
function sampler({ grid, faces, now: { state } }) {
  const basis = new Float64Array(faces.length * 9),
    across = new Int32Array(faces.length * 3)
  const links = new Map()
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i]
    for (let j = 0; j < 3; j++) {
      const a = f[(j + 1) % 3],
        b = f[(j + 2) % 3],
        k = 3 * i + j
      const u = grid[a],
        v = grid[b]
      basis[3 * k] = u.y * v.z - u.z * v.y
      basis[3 * k + 1] = u.z * v.x - u.x * v.z
      basis[3 * k + 2] = u.x * v.y - u.y * v.x
      const key = min(a, b) * grid.length + max(a, b)
      if (links.has(key)) {
        const q = links.get(key)
        across[q] = i
        across[k] = floor(q / 3)
      } else links.set(key, k)
    }
  }
  const { height, water, forest } = state
  let face = 0
  const result = new Float64Array(3)
  return function at(x, y, z) {
    for (let tries = 0; tries < 256; tries++) {
      const k = 9 * face
      const a = basis[k] * x + basis[k + 1] * y + basis[k + 2] * z
      const b = basis[k + 3] * x + basis[k + 4] * y + basis[k + 5] * z
      const d = basis[k + 6] * x + basis[k + 7] * y + basis[k + 8] * z
      if (min(a, b, d) < -1e-11) {
        face = across[3 * face + (a < b && a < d ? 0 : b < d ? 1 : 2)]
        continue
      }
      const f = faces[face],
        i = f[0],
        j = f[1],
        l = f[2],
        inv = 1 / (a + b + d)
      result[0] = (a * height[i] + b * height[j] + d * height[l]) * inv
      result[1] = (a * forest[i] + b * forest[j] + d * forest[l]) * inv
      result[2] = (a * water[i] + b * water[j] + d * water[l]) * inv
      return result
    }
    throw Error('星图采样失败')
  }
}

function relief(ctx, sample, x0, y0, w, pole, seed) {
  const h = pole ? w : w / 2
  const map = ctx.createImageData(w, h),
    pixels = map.data
  const elev = new Float32Array(w * h),
    forest = new Float32Array(w * h),
    wet = new Float32Array(w * h)
  const rng = random(seed + 731),
    grain = new Float32Array(65536)
  for (let i = 0; i < grain.length; i++) grain[i] = rng() - 0.5
  function noise(x, y) {
    const a = floor(x),
      b = floor(y),
      u = x - a,
      v = y - b,
      k = (b << 8) + a
    return lerp(
      lerp(grain[k & 65535], grain[(k + 1) & 65535], u),
      lerp(grain[(k + 256) & 65535], grain[(k + 257) & 65535], u),
      v,
    )
  }
  for (let j = 0; j < h; j++) {
    const v = 1 - ((j + 0.5) * 2) / h,
      span = sqrt(1 - v * v)
    const y = (2 * (asin(v) + v * span)) / PI
    const radius = sqrt(max(0, 1 - y * y))
    for (let i = Math.ceil(((1 - span) * w) / 2 - 0.5); i <= ((1 + span) * w) / 2 - 0.5; i++) {
      const k = j * w + i,
        u = ((i + 0.5) * 2) / w - 1
      let s
      if (pole) s = sample(u, pole * sqrt(max(0, 1 - u * u - v * v)), -v * pole)
      else {
        const lon = (PI * u) / span
        s = sample(sin(lon) * radius, y, cos(lon) * radius)
      }
      const n =
        noise(i * 0.033, j * 0.033) +
        0.56 * noise(i * 0.086, j * 0.086) +
        0.32 * noise(i * 0.211, j * 0.211) +
        0.21 * noise(i * 0.427, j * 0.427)
      elev[k] = s[0] + (pole ? 0.012 : 0.017 + 0.126 * smooth(0.08, 0.63, s[0])) * n
      forest[k] = s[1]
      wet[k] = s[2]
      pixels[4 * k + 3] = 255
    }
  }
  // Hypsometric inks, highlights from the northwest and engraved depth contours.
  let r, g, b
  function blend(x, y, z, t) {
    r += (x - r) * t
    g += (y - g) * t
    b += (z - b) * t
  }
  for (let j = 0; j < h; j++) {
    const v = 1 - ((j + 0.5) * 2) / h,
      lat = abs((2 * (asin(v) + v * sqrt(1 - v * v))) / PI)
    for (let i = 0; i < w; i++) {
      const k = j * w + i,
        p = 4 * k
      if (!pixels[p + 3]) continue
      const a = elev[k]
      const dx = elev[k + 1] - elev[k - 1] || 0,
        dy = elev[k + w] - elev[k - w] || 0
      const slope = 0.51 * (abs(dx) + abs(dy))
      const tone = (rng() - 0.5) * 12
      const d = abs(a)
      const step = a < 0 ? 0.071 : 0.088
      const contour = abs(d - step * round(d / step)) / max(0.0014, slope)
      const width = pole ? 0.48 : 1
      const isoline = 1 - smooth(0.1 * width, 1.18 * width, contour)
      if (a < 0) {
        r = 8
        g = 44
        b = 67
        blend(22, 105, 130, 1 - smooth(0.084, 0.637, d))
        blend(79, 175, 170, 1 - smooth(0.016, 0.206, d))
        blend(176, 213, 181, 1 - smooth(0.012, 0.058, d))
        const glow = isoline * (d < 0.012 ? 0.47 : 0.217)
        blend(195, 237, 222, glow)
        if (!pole) {
          const streak = sin(j * 1.46 + noise(i * 0.028, j * 0.046) * 4.3)
          blend(101, 173, 193, 0.081 * smooth(0.45, 1, streak))
        }
      } else {
        const f = clamp(forest[k] * 0.857 + wet[k] * 0.21)
        r = 217
        g = 165
        b = 94
        blend(227, 203, 134, smooth(0.016, 0.162, f))
        blend(144, 170, 106, smooth(0.08, 0.435, f))
        blend(30, 112, 83, smooth(0.244, 0.867, f))
        blend(8, 73, 65, smooth(0.727, 1, f))
        blend(203, 137, 77, smooth(0.177, 0.542, a))
        blend(126, 79, 60, smooth(0.45, 0.789, a))
        blend(244, 224, 177, smooth(0.588, 0.759, a))
        blend(245, 242, 217, max(smooth(0.693, 0.871, a), pole ? 0 : smooth(0.865, 0.984, lat)))
        const light = clamp((dx + dy) * (pole ? 7 : 17), -0.46, 0.41)
        if (light > 0) blend(255, 248, 214, light)
        else blend(9, 42, 44, -light)
        blend(70, 40, 16, 0.228 * isoline)
        if (!pole) {
          const hatch = sin(i * 0.965 + j * 1.439 + noise(i * 0.042, j * 0.042) * 2.5)
          blend(21, 30, 26, smooth(0.59, 0.99, hatch) * clamp(0.052 - 0.31 * light))
        }
        blend(247, 214, 147, 0.812 * (1 - smooth(0.0, 0.065, a)))
      }
      const shore = d / max(0.00072, min(0.027, slope))
      blend(10, 58, 58, 0.78 * (1 - smooth(1.36 * width, 2.57 * width, shore)))
      blend(255, 244, 186, 1 - smooth(0.33 * width, 1.544 * width, shore))
      pixels[p] = r + tone
      pixels[p + 1] = g + tone
      pixels[p + 2] = b + tone
    }
  }
  const tmp = document.createElement('canvas')
  tmp.width = w
  tmp.height = h
  tmp.getContext('2d').putImageData(map, 0, 0)
  ctx.drawImage(tmp, x0 - w / 2, y0 - h / 2)
}

function point(lon, lat) {
  // Mollweide auxiliary latitude. Closed-form inverse is used in relief().
  let theta = lat
  if (abs(lat) < PI / 2 - 1e-7)
    for (let i = 0; i < 9; i++) {
      theta -= (2 * theta + sin(2 * theta) - PI * sin(lat)) / (2 + 2 * cos(2 * theta))
    }
  return [CX + (R * lon * cos(theta)) / PI, CY - R * sin(theta) * 0.5]
}
function project(p) {
  return point(atan2(p.x, p.z), asin(clamp(p.y, -1, 1)))
}

function frame(c, p, { seed, year, base }) {
  const { line, oval, route, text, diamond, dot } = p
  c.fillStyle = paper
  c.fillRect(0, 0, 2400, 3200)
  c.strokeStyle = ink
  c.lineWidth = 3.7
  c.strokeRect(49, 49, 2302, 3102)
  c.strokeStyle = brass
  c.lineWidth = 1.6
  c.strokeRect(61, 61, 2278, 3078)
  for (const x of [49, 2351])
    for (const y of [49, 3151]) {
      c.save()
      c.translate(x, y)
      c.scale(x === 49 ? 1 : -1, y === 49 ? 1 : -1)
      route(
        [
          [1, 69],
          [37, 37],
          [69, 1],
        ],
        ink,
        2.3,
      )
      route(
        [
          [12, 70],
          [42, 42],
          [70, 12],
        ],
        brass,
        1.8,
      )
      dot(24, 24, 5.72, sienna)
      c.restore()
    }
  line(128, 194, 2272, 194, ink, 1.83)
  line(128, 201, 2272, 201, brass, 0.92)
  oval(169, 132, 24, 24, ink, 2, ink)
  oval(169, 132, 47, 11, brass, 3.8, null, -0.386)
  text('星衍', 223, 132, 44, song, ink, 'left', 5, 700)
  text('AION', 376, 131, 36, roman, ink, 'left', 8, 600)
  text('P L A N E T A R Y     A T L A S', 1200, 131, 29, roman, pine, 'center', 4, 500)
  text('星图编号', 1831, 132, 29, sans, ink, 'left', 6, 500)
  text(String(seed).padStart(6, '0'), 2268, 131, 35, mono, ink, 'right', 4, 500)
  const title = name(seed)
  const size = title.length < 6 ? 187 : min(166, 1470 / title.length)
  text(
    title,
    1198,
    343,
    size,
    title.startsWith('X-') ? roman : song,
    ink,
    'center',
    title.length < 6 ? 41 : 9,
    700,
  )
  const caption = (year ? '第 ' + year + ' 年' : '元 年') + (base ? '　·　时间线 B' : '')
  text(caption, 1200, 493, 36, song, sienna, 'center', 7, 600)
  const len = c.measureText(caption).width / 2 + 45
  for (const s of [-1, 1]) {
    diamond(1200 + s * len, 493, 10)
    line(1200 + s * (len + 18), 493, 1200 + s * (len + 180), 493, brass, 1.65)
  }
}

function instruments(c, p) {
  const { line, route, oval, text, dot } = p
  // Eight-wind rose, with a copper north point.
  const x = 295,
    y = 611
  oval(x, y, 132, 132, brass, 1.8)
  oval(x, y, 116, 116, ink, 1.4)
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72,
      r = i % 3 ? 122 : 117
    line(x + sin(a) * r, y + cos(a) * r, x + sin(a) * 132, y + cos(a) * 132, brass, 1.61)
  }
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      q = (f, l) => [x + cos(a) * l + sin(a) * f, y + sin(a) * l - cos(a) * f]
    const L = i % 2 ? 86 : 142
    route([q(0, 0), q(15, -14), q(L, 0)], ink, 1.5, i === 0 ? sienna : ink)
    route([q(0, 0), q(15, 14), q(L, 0)], ink, 1.5, paper)
  }
  dot(x, y, 12, ink)
  dot(x, y, 7, brass)
  text('北', x, y - 177, 32, song, sienna, 'center', 0, 700)
  for (const [letter, X, Y] of [
    ['E', x + 164, y],
    ['S', x, y + 166],
    ['W', x - 171, y],
  ])
    text(letter, X, Y, 29, roman)
  // The planet's orbital motif, engraved into the opposite corner.
  const X = 2104
  for (let j = 0; j < 2; j++) oval(X, y, 122 + j * 9, 122 + j * 9, brass, 1.1)
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72
    line(
      X + cos(a) * 101,
      y + sin(a) * 101,
      X + cos(a) * (i % 3 ? 109 : 118),
      y + sin(a) * (i % 3 ? 109 : 118),
      brass,
      1.56,
    )
  }
  oval(X, y, 81, 81, ink, 2, pine)
  c.save()
  c.clip()
  for (let i = -11; i <= 11; i++) {
    const a = i * 6.74
    oval(
      X + a * 0.034,
      y + sin(a * 0.014) * 87,
      81 * cos(a * 0.014),
      12 * cos(a * 0.014),
      paper,
      1.35,
      null,
      -0.189,
    )
  }
  c.restore()
  for (const [w, col] of [
    [8.8, paper],
    [4.6, ink],
    [1.24, brass],
  ])
    oval(X, y, 168, 34, col, w, null, -0.443)
  dot(X + 109, y - 105, 11, sienna)
  text('摩尔威德等积投影', X, y - 177, 29, song, ink, 'center', 3, 600)
}

function pin(c, p, x, y, rank, pop = 0) {
  if (rank < 5) {
    p.oval(x, y, 22, 22, ink, 2, paper)
    p.dot(x, y, 17.5, sienna)
    p.text(String(rank + 1), x, y + 1, 24, mono, paper, 'center', 0, 700)
  } else {
    const size = 6.65 + min(5, pop / 2000)
    p.oval(x, y, size, size, ink, 3, paper)
    p.dot(x, y, size * 0.48, pine)
  }
}

function geography(c, p, timeline, order) {
  const { text, line, oval, route } = p
  const {
    grid,
    now: { routes, state },
  } = timeline
  const sample = sampler(timeline)
  oval(CX, CY, R + 22, R / 2 + 22, brass, 1.65)
  oval(CX, CY, R + 12, R / 2 + 12, ink, 2)
  for (let i = 0; i < 360; i++) {
    const angle = i * rad,
      l = i % 5 === 0 ? 23 : 17
    line(
      CX + (R + 12) * cos(angle),
      CY + (R / 2 + 12) * sin(angle),
      CX + (R + l) * cos(angle),
      CY + (R / 2 + l) * sin(angle),
      ink,
      1.23,
    )
  }
  relief(c, sample, CX, CY, 2 * R, 0, timeline.seed)
  oval(CX, CY, R, R / 2, ink, 3.4)
  c.save()
  c.clip()
  for (let i = -5; i <= 5; i++) {
    const pts = []
    for (let k = -90; k <= 90; k += 2) pts.push(point(i * 30 * rad, k * rad))
    route(pts, i ? '#fff8cd5f' : '#ffebc795', i ? 1.34 : 2.23)
    const [x, y] = point(-PI, i * 15 * rad),
      [X, Y] = point(PI, i * 15 * rad)
    line(x, y, X, Y, i ? '#fff8cd62' : '#ffebc7a8', i ? 1.2 : 2.2)
  }
  const byId = new Map(state.towns.map((t) => [t.id, grid[t.cell]])),
    lanes = []
  for (const [a, b] of routes) {
    const from = byId.get(a),
      to = byId.get(b)
    if (!from || !to) continue
    let path = []
    const draw = () => {
      route(path, '#052b38ab', 6.75)
      route(path, '#f4c173', 3.9)
      c.setLineDash([2.3, 9.1])
      route(path, '#fffad4', 2.8)
      c.setLineDash([])
    }
    for (let i = 0; i <= 84; i++) {
      const f = i / 84,
        x = lerp(from.x, to.x, f),
        y = lerp(from.y, to.y, f),
        z = lerp(from.z, to.z, f)
      const next = point(atan2(x, z), asin(clamp(y / hypot(x, y, z), -1, 1)))
      if (path.length && abs(next[0] - path.at(-1)[0]) > R * 0.75) {
        draw()
        path = []
      }
      if (i % 4 === 0) lanes.push(next)
      path.push(next)
    }
    draw()
  }
  c.restore()
  for (let i = -2; i <= 2; i++) {
    const lat = i * 30
    const [x, y] = point(PI, lat * rad)
    const shift = (x - CX) / R
    for (const s of [-1, 1]) {
      const t = abs(lat) + '°' + (lat > 0 ? 'N' : lat < 0 ? 'S' : '')
      text(
        t,
        CX + (x - CX + 39 * shift) * s,
        y + (y - CY) * 0.082,
        21,
        mono,
        ink,
        s > 0 ? 'left' : 'right',
        0,
        400,
      )
    }
  }
  const sites = order.map((t) => project(grid[t.cell]))
  const boxes = sites.map(([x, y], i) => [x, y, i < 5 ? 23 : 14, i < 5 ? 23 : 14])
  for (let i = 0; i < sites.length; i++) {
    const [x, y] = sites[i]
    pin(c, p, x, y, i, order[i].pop)
  }
  for (let i = 0; i < min(sites.length, 15); i++) {
    const [x, y] = sites[i],
      name = order[i].name,
      size = i < 5 ? 35 : 28
    const tw = (name.length * size) / 2 + 9,
      th = size * 0.61
    const dx = tw + (i < 5 ? 29 : 21),
      dy = th + (i < 5 ? 26 : 19)
    const candidates = [
      [dx, 0],
      [-dx, 0],
      [0, -dy],
      [0, dy],
      [dx * 0.764, -dy],
      [dx * 0.764, dy],
      [-dx * 0.764, -dy],
      [-dx * 0.764, dy],
    ]
    for (let j = 0; j < 16; j++) candidates.push([cos(j * 0.3927) * (tw + 67), sin(j * 0.3927) * (th + 59)])
    let best,
      cost = Infinity
    for (const [u, v] of candidates) {
      const X = x + u,
        Y = y + v
      if (hypot((abs(CX - X) + tw) / R, (abs(CY - Y) + th) / (R / 2)) > 0.99) continue
      if (boxes.some(([a, b, w, h]) => abs(X - a) < w + tw && abs(Y - b) < h + th)) continue
      const cuts = lanes.reduce((n, [a, b]) => n + (abs(X - a) < tw && abs(Y - b) < th), 0)
      const score = cuts * 16 + hypot(u, v) + 0.9 * abs(v)
      if (score < cost) {
        best = [X, Y]
        cost = score
      }
    }
    if (best) {
      const [X, Y] = best
      if (hypot(X - x, Y - y) > tw + 48) line(lerp(x, X, 0.26), lerp(y, Y, 0.26), X, Y, paper, 2.15)
      text(name, X, Y, size, song, paper, 'center', 1, 700, '#0c3035ee')
      boxes.push([X, Y, tw, th])
    }
  }
  // The latest dated intervention gives a point of reference on a changed globe.
  const edit = timeline.b.edits
    .filter((e) => e.year <= timeline.year && e.year >= (timeline.fork || 0))
    .at(-1)
  if (edit && grid[edit.cell]) {
    const [x, y] = project(grid[edit.cell])
    const label = edit.year + ' 年 · ' + tools[edit.type]
    const w = label.length * 11 + 18,
      h = 25
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1,
        t = i % 4 < 2 ? 1 : -1
      const X = x + s * (w + 56 + 26 * floor(i / 4)),
        Y = y + t * (62 + 34 * floor(i / 4))
      if (hypot((abs(CX - X) + w) / R, (abs(CY - Y) + h) / (R / 2)) > 0.98) continue
      if (boxes.some(([a, b, W, H]) => abs(X - a) < W + w && abs(Y - b) < H + h)) continue
      const c0 = '#fff5cc'
      route(
        [
          [x, y],
          [X - s * w, Y],
          [X + s * w, Y],
        ],
        ink,
        5.1,
      )
      route(
        [
          [x, y],
          [X - s * w, Y],
          [X + s * w, Y],
        ],
        c0,
        2.7,
      )
      oval(x, y, 27, 27, c0, 1.98)
      oval(x, y, 23, 23, sienna, 2.63)
      if (!order.some((t) => t.cell === edit.cell)) p.diamond(x, y, 13, c0)
      c.fillStyle = c0
      c.fillRect(X - w, Y - h, w * 2, h * 2)
      text(label, X, Y, 24, sans, sienna, 'center', 1.1, 600)
      break
    }
  }
  for (const pole of [-1, 1]) {
    const x = pole === 1 ? 289 : 2111,
      y = 1623,
      r = 122
    relief(c, sample, x, y, r * 2, pole, timeline.seed)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 6
      line(x + r * sin(a), y + r * cos(a), x - r * sin(a), y - r * cos(a), '#fcf5d17d', 1.3)
    }
    for (const u of [0.5, 0.866]) oval(x, y, u * r, u * r, '#fcf5d17d', 1.4)
    oval(x, y, r, r, ink, 2.36)
    oval(x, y, r + 7, r + 7, brass, 2)
    text((pole === 1 ? '北' : '南') + '极俯视', x, y + 173, 28, song, ink, 'center', 5, 600)
  }
  pin(c, p, 654, 1746, 0)
  text('人口前五城', 693, 1747, 29, sans, ink, 'left', 2)
  pin(c, p, 944, 1746, 8, 1700)
  text('聚落', 981, 1747, 29, sans, ink, 'left', 2)
  line(1125, 1747, 1201, 1747, ink, 6)
  line(1125, 1747, 1201, 1747, '#ffcb74', 3.78)
  text('通航线', 1224, 1747, 29, sans, ink, 'left', 2)
  text('·', 1371, 1746, 32, song, brass)
  text('格网 ' + fmt(grid.length) + ' 点', 1430, 1747, 28, sans, ink, 'left', 1)
  const inks = [
    ['深海', '#103953'],
    ['浅海', '#57a89f'],
    ['林地', '#2b7459'],
    ['平原', '#d8bb74'],
    ['山地', '#b46b41'],
    ['冰雪', '#f5ecd0'],
  ]
  inks.forEach(([label, color], i) => {
    const x = 661 + 194 * i
    c.fillStyle = color
    c.fillRect(x, 1812, 62, 24)
    c.strokeStyle = ink
    c.lineWidth = 1
    c.strokeRect(x, 1812, 62, 24)
    text(label, x + 83, 1824, 28, song, ink, 'left', 1, 600)
  })
}

function tables(c, p, timeline, order) {
  const { line, text, route, dot, diamond } = p
  const {
    year,
    base,
    now: { stats },
    grid,
  } = timeline
  line(126, 1892, 2274, 1892, ink, 3)
  line(126, 1900, 2274, 1900, brass, 1.15)
  const metrics = [
    ['总人口', fmt(stats.pop)],
    ['聚落', fmt(stats.towns)],
    ['航线', fmt(stats.routes)],
    ['森林覆盖', pct(stats.forest)],
    ['陆地占比', pct(stats.land)],
    ['平均气温', stats.temp.toFixed(1) + '°C'],
  ]
  metrics.forEach(([k, v], i) => {
    const x = 306 + 358 * i
    text(k, x, 1961, 31, sans, pine, 'center', 6, 500)
    text(v, x, 2036, 67, roman, ink, 'center', 1, 600)
    if (i) diamond(x - 179, 2003, 9, brass)
  })
  line(126, 2112, 2274, 2112, ink, 1.8)
  line(1263, 2167, 1263, 2624, '#b1926b', 1.32)

  const data = timeline.b.frames.slice(0, year + 1).map((f) => f.stats.pop)
  const comparison = base ? timeline.a.frames.slice(0, year + 1).map((f) => f.stats.pop) : []
  const peak = max(...data),
    limit = max(100, max(peak, ...comparison))
  const unit = 10 ** (floor(Math.log10(limit)) - 1)
  const scale = Math.ceil(limit / (4 * unit)) * 4 * unit
  const xAt = (i) => (year ? 267 + (917 * i) / year : 724)
  const yAt = (v) => 2528 - (240 * v) / scale
  if (year === 0 && !base && order.length) {
    text('元年人口分布', 139, 2191, 51, song, ink, 'left', 5, 700)
    text('按建城顺序', 1184, 2192, 30, song, pine, 'right', 2, 600)
    const group = timeline.now.state.towns.slice(0, 10)
    const stride = 1028 / group.length,
      top = max(...group.map((t) => t.pop))
    line(142, 2518, 1170, 2518, ink, 1.46)
    group.forEach((town, i) => {
      const x = 142 + stride * (i + 0.5),
        h = (204 * town.pop) / top
      c.fillStyle = town.pop === top ? sienna : pine
      c.fillRect(x - 27, 2518 - h, 54, h)
      text(fmt(town.pop), x, 2491 - h, 23, mono)
      text(town.name, x, 2555, 26, song, ink, 'center', 1.5, 600)
    })
    text('元年  ' + fmt(stats.towns) + ' 座聚落', 140, 2632, 29, sans, pine, 'left', 1)
    text('人口最多   ' + order[0].name + '   ' + fmt(top) + ' 人', 1191, 2632, 29, sans, ink, 'right', 1)
  } else {
    text('人口演变', 139, 2191, 51, song, ink, 'left', 5, 700)
    if (base) {
      text('第 ' + timeline.fork + ' 年分岔', 566, 2194, 29, sans, ink, 'center', 1)
      line(814, 2192, 868, 2192, pine, 5)
      text('A  对照', 892, 2194, 29, sans, pine, 'left')
      line(1017, 2192, 1071, 2192, sienna, 5)
      text('B  干预', 1094, 2194, 29, sans, sienna, 'left')
    } else {
      text('元年 — 第 ' + year + ' 年', 1184, 2192, 30, song, pine, 'right', 2, 600)
    }
    for (let i = 0; i <= 4; i++) {
      const value = (i * scale) / 4,
        y = yAt(value)
      line(267, y, 1184, y, i ? '#b99e7277' : ink, i ? 1.2 : 1.65)
      text(fmt(value), 245, y, 23, mono, ink, 'right')
    }
    const steps = min(5, year)
    for (let i = 0; i <= steps; i++) {
      const n = steps ? round((i * year) / steps) : 0,
        x = xAt(n)
      line(x, 2528, x, 2539, ink, 1.55)
      text(n + ' 年', x, 2565, 24, sans)
    }
    if (base) {
      const x = xAt(timeline.fork)
      c.setLineDash([6, 7])
      line(x, 2288, x, 2527, brass, 2)
      c.setLineDash([])
    }
    function series(values, color, alpha) {
      const pts = values.map((n, i) => [xAt(i), yAt(n)])
      const tint = c.createLinearGradient(0, 2287, 0, 2528)
      tint.addColorStop(0, color + alpha)
      tint.addColorStop(1, color + '05')
      if (year > 0) route([...pts, [1184, 2528], [267, 2528]], null, 0, tint)
      route(pts, color, 4.3)
      const [x, y] = pts.at(-1)
      dot(x, y, 10, paper)
      dot(x, y, 7.28, color)
    }
    if (base) series(comparison, pine, '46')
    series(data, base ? sienna : pine, base ? '33' : '47')
    if (base) {
      text('A  ' + fmt(base.stats.pop) + ' 人', 140, 2632, 29, sans, pine, 'left', 1)
      text('B  ' + fmt(stats.pop) + ' 人', 503, 2632, 29, sans, sienna, 'left', 1)
      text('B − A   ' + sign(stats.pop - base.stats.pop) + ' 人', 1191, 2632, 29, sans, ink, 'right', 1)
    } else {
      text('元年  ' + fmt(data[0]) + ' 人', 140, 2632, 29, sans, pine, 'left', 1)
      text(
        '人口峰值  ' + fmt(peak) + ' 人   ·   第 ' + data.indexOf(peak) + ' 年',
        1191,
        2632,
        29,
        sans,
        ink,
        'right',
        1,
      )
    }
  }

  text('主要聚落', 1329, 2191, 51, song, ink, 'left', 5, 700)
  text('按当年人口排列', 2261, 2193, 30, song, pine, 'right', 2, 600)
  const cols = [
    ['聚落', 1339, 'left'],
    ['人口', 1712, 'right'],
    ['经纬位置', 1935, 'center'],
    ['建立年份', 2262, 'right'],
  ]
  for (const [s, x, a] of cols) text(s, x, 2285, 27, sans, pine, a, 1, 500)
  line(1327, 2320, 2262, 2320, ink, 1.55)
  if (!order.length) {
    text('这一年，星球上没有聚落。', 1802, 2464, 36, song, ink)
  }
  order.slice(0, 5).forEach((town, i) => {
    const y = 2350 + i * 64
    pin(c, p, 1352, y, i, 0)
    text(town.name, 1396, y, town.name.length > 4 ? 29 : 34, song, ink, 'left', 2, 700)
    text(fmt(town.pop), 1712, y, 29, mono, ink, 'right')
    text(coordinates(grid[town.cell]), 1938, y, 25, mono, ink)
    text(town.born ? '第 ' + town.born + ' 年' : '元年', 2262, y, 27, sans, ink, 'right')
    line(1327, y + 32, 2262, y + 32, '#b99e7280', 1.1)
  })
}

// An engraved capriccio of the largest city. The coastline is decorative,
// whereas the three maps above are georeferenced to the simulation.
function landscape(c, p, timeline, capital) {
  const { line, oval, dot, route, text } = p
  const rng = random(timeline.seed + 338 + (capital?.cell || 0))
  const x0 = 128,
    x1 = 2272,
    y0 = 2701,
    y1 = 3017,
    water = 2944
  c.save()
  c.beginPath()
  c.rect(x0, y0, x1 - x0, y1 - y0)
  c.clip()
  const sky = c.createLinearGradient(0, y0, 0, water)
  sky.addColorStop(0, '#e7d7b0')
  sky.addColorStop(1, '#fce8b6')
  c.fillStyle = sky
  c.fillRect(x0, y0, x1 - x0, y1 - y0)
  const sunset = 621
  for (let i = 0; i < 93; i++) {
    const a = ((i + 0.5) * PI) / 93
    line(
      sunset + 102 * cos(a),
      2886 - 102 * sin(a),
      sunset + 1530 * cos(a),
      2886 - 1530 * sin(a),
      '#d999524e',
      0.8,
    )
  }
  dot(sunset, 2886, 91, '#d06a39')
  for (let i = 0; i < 20; i++) line(x0, 2868 + 3.5 * i, x1, 2868 + 3.5 * i, '#fbe7b176', 1.94)
  for (let i = 0; i < 84; i++) {
    const x = x0 + rng() * (x1 - x0),
      y = y0 + 8 + rng() * 149,
      w = 36 + rng() * 263
    line(x, y, x + w, y, '#fff5dbb0', 1.71)
    if (i % 3 === 0) line(x + 18, y - 3.6, x + 0.8 * w, y - 3.6, '#fff5dbc0', 1)
  }
  for (let i = 0; i < 4; i++) {
    const silhouette = []
    for (let x = x0; x < x1 + 10; x += 8) {
      const elevation =
        28 +
        23 * sin(x / 332 + i) +
        31 * sin(x / 128 + i * 0.37) +
        8 * sin(x * 0.045 + i) +
        5 * cos(x * 0.1) +
        6 * rng()
      silhouette.push([x, 2887 + i * 24 - elevation])
    }
    const paint = ['#cba676', '#ab9167', '#849069', '#4e7d67'][i]
    const shape = [...silhouette, [x1, water + 3], [x0, water + 3]]
    route(shape, null, 0, paint)
    c.save()
    c.clip()
    for (let x = x0; x < x1 + 160; x += 6.2) line(x, y0, x - 177, water, '#05364243', 1)
    c.restore()
  }
  function tower(x, y, r, h, type) {
    const shade = type % 2 ? '#205461' : '#153f48'
    const side = (a, b, w) => {
      c.fillStyle = shade
      c.fillRect(x - w, a, w * 2, b - a)
    }
    side(y, y + h, r)
    c.fillStyle = '#e7bb78'
    c.fillRect(x - r, y, r * 0.34, h)
    c.fillStyle = '#377776'
    c.fillRect(x - 0.414 * r, y, r * 0.45, h)
    for (let j = 6; j < h; j += 7) line(x - 0.89 * r, y + j, x + 0.845 * r, y + j, '#ebd29e', 1.11)
    for (const f of [0.14, 0.64]) {
      oval(x, y + f * h, r * 1.165, r * 0.199, ink, 1.28, '#e0b36a')
      oval(x, y + f * h + 0.19 * r, r * 1.17, r * 0.18, ink, 1.32, shade)
    }
    oval(x, y, r, r * 0.64, ink, 1.5, '#efe0ab')
    side(y, y + 9, r)
    oval(x, y + 6, 1.058 * r, r * 0.185, ink, 1.65, '#e5bd7e')
    if (type === 1 || type === 2) {
      line(x, y - 0.5 * r, x, y - 1.69 * r, ink, 2.5)
      dot(x, y - 1.69 * r, 4.45, sienna)
      oval(x, y + 0.15 * r, r * 1.88, 0.317 * r, ink, 2.34, null, -0.209)
      dot(x + 1.849 * r, y - 0.264 * r, 3.01, sienna)
    }
  }
  if (capital) {
    const skyline = 1580
    const buildings = 15 + capital.stage * 4
    for (let i = 0; i < buildings; i++) {
      const x = skyline + sin(i * 31.128) * 273
      const h = 29 + rng() * 69
      tower(x, water - h, 5 + 14 * rng(), h, i % 4)
    }
    tower(skyline - 98, water - 125, 23, 125, 3)
    tower(skyline + 123, water - 134, 19, 134, 1)
    tower(skyline, water - 169, 33, 169, 2)
    for (let i = 0; i < 3; i++) {
      const x = 1058 + 91 * i,
        y = 2847 + sin(i * 2.4) * 20
      route(
        [
          [x - 6, water],
          [x + 6, water],
          [x + 1, y],
          [x - 1, y],
        ],
        ink,
        1.3,
        pine,
      )
      for (let j = 0; j < 3; j++) {
        const a = i + (tau * j) / 3
        route(
          [
            [x, y],
            [x + 36 * cos(a + 0.15), y + 36 * sin(a + 0.15)],
            [x + 58 * cos(a), y + 58 * sin(a)],
          ],
          ink,
          0.8,
          pine,
        )
      }
      dot(x, y, 4.4, sienna)
    }
  }
  c.fillStyle = '#336f72'
  c.fillRect(x0, water, x1 - x0, y1 - water)
  for (let j = 0; j < 370; j++) {
    const x = x0 + rng() * (x1 - x0),
      y = water + rng() * 75
    line(x, y, x + 12 + 148 * rng(), y, j % 3 ? '#f6d89282' : '#102f4186', 1.7)
  }
  for (let i = 0; i < 52; i++) {
    const x = sunset + 125 * (rng() - 0.5),
      y = water + rng() * 72
    line(x - 43 * rng(), y, x + 57 * rng(), y, '#fce4a6', 2.67)
  }
  for (let j = 0; j < 2; j++) {
    const x = j ? x1 : x0,
      s = j ? -1 : 1
    const ground = (u) => 2773 + 221 * Math.pow(u, 0.57) + 32 * sin(u * 4.26)
    const points = []
    for (let i = 0; i <= 92; i++) {
      const f = i / 92,
        X = x + s * f * (j ? 606 : 474),
        y = ground(f) + rng() * 12
      points.push([X, y])
      const h = 10 + 64 * (1 - f) * rng()
      for (let k = 0; k < 3; k++) {
        const t = h * (1 - k * 0.214)
        route(
          [
            [X, y - t],
            [X - 0.192 * t, y - t * 0.226],
            [X + 0.192 * t, y - t * 0.226],
          ],
          null,
          0,
          ink,
        )
      }
      line(X, y, X, y - h * 0.54, ink, 2.3)
    }
    route([...points, [x + s * 758, y1], [x, y1]], ink, 2, ink)
  }
  for (let j = 0; j < 12; j++) {
    const x = 798 + rng() * 274,
      y = 2749 + rng() * 65,
      r = 3 + rng() * 9
    route(
      [
        [x - r, y - r * 0.42],
        [x, y],
        [x + r, y - r * 0.619],
      ],
      ink,
      1.65,
    )
  }
  c.restore()
  c.strokeStyle = ink
  c.lineWidth = 2.45
  c.strokeRect(x0, y0, x1 - x0, y1 - y0)
  text(
    capital ? '卷尾绘景　·　' + capital.name : '卷尾绘景　·　无人之境',
    132,
    3077,
    31,
    song,
    ink,
    'left',
    2,
    600,
  )
  text('星衍   /   虚构世界模拟', 1200, 3077, 28, song, pine, 'center', 5, 600)
  text(
    'A I O N     ✦     ' + String(timeline.year).padStart(3, '0'),
    2264,
    3076,
    29,
    roman,
    ink,
    'right',
    3,
    600,
  )
}

export function atlas(timeline) {
  const canvas = document.createElement('canvas')
  canvas.width = 2400
  canvas.height = 3200
  const c = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const p = pen(c)
  const order = timeline.now.state.towns.slice().sort((a, b) => b.pop - a.pop || a.id - b.id)
  frame(c, p, timeline)
  instruments(c, p)
  geography(c, p, timeline, order)
  tables(c, p, timeline, order)
  landscape(c, p, timeline, order[0])
  // Deterministic fine paper tooth, added after linework.
  const image = c.getImageData(0, 0, canvas.width, canvas.height)
  const rng = random(timeline.seed ^ 131),
    data = image.data
  for (let i = 0; i < data.length; i += 4) {
    const grain = (rng() - 0.5) * 6
    data[i] += grain
    data[i + 1] += grain
    data[i + 2] += grain
  }
  c.putImageData(image, 0, 0)
  return canvas
}
