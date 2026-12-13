// Use a seeded sky, an orthographic atlas and the actual score waveform.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createCanvas } from '@napi-rs/canvas'
import installer from '@ffmpeg-installer/ffmpeg'
import { Timeline } from './src/timeline.js'
import { random } from './src/grid.js'

const W = 1632,
  TAU = 2 * Math.PI
const trackList = [
  ['时间开花之处', 90, '时间开花之处.wav'],
  ['风铃的回信', 24, 'reply.wav'],
  ['南纬七度', 42, 'seven.wav'],
]
const { cos, sin } = Math,
  rand = random(6312)
const canvas = createCanvas(W, W),
  ctx = canvas.getContext('2d')
const linen = '#f9e5bc',
  gold = '#d4a368',
  cyan = '#80d2d8'
const g = ctx.createRadialGradient(875, 799, 105, 825, 850, 1020)
g.addColorStop(0, '#224765')
g.addColorStop(0.55, '#082337')
g.addColorStop(1, '#040d1c')
ctx.fillStyle = g
ctx.fillRect(0, 0, W, W)
function ring(a, b, hue, width = 1, angle = 0, offset = 0, arc = TAU) {
  ctx.strokeStyle = hue
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.ellipse(0, 0, a, b, angle, offset, offset + arc)
  ctx.stroke()
}
function dot(x, y, r, hue) {
  ctx.fillStyle = hue
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  ctx.fill()
}
function path(data, hue, w = 1, fill = false) {
  ctx.beginPath()
  for (const [i, p] of data.entries()) ctx[i ? 'lineTo' : 'moveTo'](...p)
  if (fill) {
    ctx.fillStyle = hue
    ctx.fill()
  } else {
    ctx.strokeStyle = hue
    ctx.lineWidth = w
    ctx.stroke()
  }
}
function label(str, x, y, size, font, spacing, hue, weight = 500) {
  ctx.font = weight + ' ' + size + 'px ' + font
  ctx.fillStyle = hue
  ctx.textAlign = 'center'
  const N = [...str].length
  ctx.textBaseline = 'middle'
  let ix = 0
  for (const s of str) ctx.fillText(s, x + (ix++ - (N - 1) / 2) * spacing, y)
}
for (let k = 0; k < 5500; k++) {
  ctx.globalAlpha = rand() * 0.74
  dot(rand() * W, rand() * W, 0.46 + rand() ** 6 * 1.64, k % 2 ? linen : cyan)
}
ctx.globalAlpha = 1
ctx.translate(W / 2, 884)
const planet = new Timeline({ year: 80 })
const positions = planet.grid.map(({ x, y, z }) => {
  const f = 0.346,
    t = -0.122,
    X = x * cos(f) - z * sin(f),
    Z = z * cos(f) + x * sin(f)
  return [X * 391, -391 * (y * cos(t) - Z * sin(t)), Z * cos(t) + y * sin(t)]
})
const tracks = trackList.map(([, d, file]) => {
  const raw = readFileSync('dist/' + file)
  return new Int16Array(raw.buffer, raw.byteOffset + 44, d * 88200)
})
const wave = tracks[0]
for (let i = 0; i < 1180; i++) {
  const a = (i * TAU) / 1180,
    lo = Math.floor((i * wave.length) / 1180),
    hi = Math.floor(((i + 1) * wave.length) / 1180)
  let rms = 0
  for (let j = lo; j < hi; j += 8) rms += wave[j] ** 2
  const r = 480 + Math.sqrt((rms * 8) / (hi - lo)) / 61
  path(
    [
      [466 * sin(a), -466 * cos(a)],
      [r * sin(a), -r * cos(a)],
    ],
    i % 2 ? '#cfa46995' : '#e1c19580',
    1.5,
  )
}
ring(457, 457, gold, 1.45)
ring(436, 436, gold, 1.1)
ring(412, 412, '#7bc7da5a')
for (let i = 0; i < 180; i++) {
  const a = (i * TAU) / 180,
    r = i % 5 ? 451 : 439
  path(
    [
      [457 * cos(a), 457 * sin(a)],
      [r * cos(a), r * sin(a)],
    ],
    gold,
    i % 5 ? 1 : 2,
  )
}
for (const [rx, ry] of [
  [808, 249],
  [701, 235],
  [756, 240],
])
  ring(rx, ry, '#eabb786e', 1.7, -0.425)
dot(0, 0, 393, '#041623')
ring(393, 393, '#7cebf5', 2.1)
const { height } = planet.now.state
for (const f of planet.faces) {
  const tri = f.map((i) => positions[i])
  if (tri.some((p) => p[2] < -0.01)) continue
  const avg = f.reduce((s, i) => s + height[i], 0) / 3
  const alt = Math.max(0, Math.min(1, avg))
  path(
    tri,
    avg > 0 ? 'rgb(' + [112 + alt * 132, 122 + alt * 85, 110 + alt * 44].join(',') + ')' : '#0b263c',
    1,
    true,
  )
  path(tri.concat([tri[0]]), avg > 0 ? '#fce4a349' : '#6fafbf42', 1.4)
}
for (const row of planet.now.state.towns) {
  const [x, y, z] = positions[row.cell]
  if (z < 0) continue
  ctx.shadowColor = '#ffb045'
  ctx.shadowBlur = 24
  dot(x, y, 5.8, linen)
  ctx.shadowBlur = 0
}
for (const [rx, ry] of [
  [808, 249],
  [701, 235],
  [756, 240],
])
  ring(rx, ry, gold, 2, -0.425, 0, Math.PI)
ctx.shadowBlur = 22
ctx.shadowColor = gold
dot(666, -171, 21, linen)
dot(-701, 197, 8, linen)
ctx.shadowBlur = 0
label('星衍', 0, -690, 172, '"Songti SC",serif', 211, linen, 800)
label('AION', 0, -550, 38, 'Georgia', 46, gold)
path(
  [
    [-186, -550],
    [-116, -550],
  ],
  gold,
  2,
)
path(
  [
    [116, -550],
    [186, -550],
  ],
  gold,
  2,
)
label('ORIGINAL SOUNDTRACK', 0, 627, 27, 'Georgia', 28, linen)
ctx.resetTransform()
ctx.strokeStyle = '#cb9c625d'
ctx.lineWidth = 2
ctx.strokeRect(35, 35, W - 70, W - 70)
writeFileSync('dist/cover.jpg', canvas.toBuffer('image/jpeg', 96))
let begin = 0
const meta = [';FFMETADATA1', 'title=星衍 · 原声带', 'album=星衍 AION', 'artist=AION', 'genre=Soundtrack']
for (const [title, duration] of trackList) {
  meta.push(
    '[CHAPTER]',
    'TIMEBASE=1/1000',
    'START=' + begin,
    'END=' + (begin + duration * 1000),
    'title=' + title,
  )
  begin += duration * 1000
}
writeFileSync('dist/album.txt', meta.join('\n') + '\n')
const audio = trackList.flatMap(([, d, file]) => ['-i', 'dist/' + file])
execFileSync(installer.path, [
  '-hide_banner',
  '-loglevel',
  'error',
  '-y',
  ...audio,
  '-i',
  'dist/cover.jpg',
  '-f',
  'ffmetadata',
  '-i',
  'dist/album.txt',
  '-filter_complex',
  '[0:a][1:a][2:a]concat=n=3:v=0:a=1[out]',
  '-map',
  '[out]',
  '-map',
  '3:v',
  '-map_metadata',
  '4',
  '-map_chapters',
  '4',
  '-c:a',
  'alac',
  '-c:v',
  'copy',
  '-disposition:v:0',
  'attached_pic',
  '-movflags',
  '+faststart',
  'dist/星衍原声带.m4a',
])
