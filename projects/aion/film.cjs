// node film.cjs previews representative frames; node film.cjs render encodes the full score.
const fs = require('node:fs')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')

const south = process.argv.includes('seven')
const fps = 24,
  length = south ? 42 : 90,
  title = south ? '南纬七度' : '星衍'
const output = 'dist/' + title + '.mp4'
const music = south ? 'dist/seven.wav' : 'dist/时间开花之处.wav'
const reel = south ? 'south' : 'reel'
const frames = south
  ? [
      2.6, 5.1, 6.7, 9.1, 11.3, 12.17, 13.3, 15.1, 17.6, 18.6, 20.5, 22.4, 23.62, 24.45, 25.5, 26.7, 27.61,
      28.23, 29.6, 30.63, 31.5, 32.64, 33.44, 34.3, 35.6, 36.8, 37.9, 40.35,
    ]
  : [
      2.8, 4.8, 6.3, 10.4, 11.9, 15.46, 16.9, 20.18, 23.23, 26.4, 28.7, 31.2, 33.98, 36.9, 38.8, 40.93, 41.75,
      42.4, 42.8, 43.52, 45.323, 47.35, 50.14, 52.96, 53.53, 54.94, 57.51, 60.5, 63.95, 65.478, 67.19, 69.84,
      72.31, 75.2, 78.9, 82.94, 84.7, 87.4,
    ]
const customTimes = process.argv.slice(2).map(Number).filter(Number.isFinite)

async function preview(take) {
  fs.mkdirSync(reel, { recursive: true })
  const { createCanvas, loadImage } = require('@napi-rs/canvas')
  const times = customTimes.length ? customTimes : frames
  for (let j = 0; j < times.length; j += 12) {
    const shot = times.slice(j, j + 12)
    const sheet = createCanvas(1440, 270 * Math.ceil(shot.length / 3))
    const ctx = sheet.getContext('2d')
    for (let i = 0; i < shot.length; i++) {
      const t = shot[i],
        data = await take(t)
      fs.writeFileSync(reel + '/' + t + '.jpg', data)
      const x = (i % 3) * 480,
        y = Math.floor(i / 3) * 270
      ctx.drawImage(await loadImage(data), x, y, 480, 270)
      ctx.fillStyle = '#f4c788'
      ctx.font = '12px monospace'
      ctx.fillText(t + 's', x + 7, y + 16)
    }
    const file = reel + '/' + (customTimes.length ? 'test' : 'sheet') + j / 12 + '.jpg'
    fs.writeFileSync(file, sheet.toBuffer('image/jpeg', 96))
    console.log('preview', file)
  }
}

async function render(take) {
  fs.mkdirSync('dist', { recursive: true })
  fs.accessSync(music, fs.constants.R_OK)
  const ff = spawn(
    require('@ffmpeg-installer/ffmpeg').path,
    [
      '-v',
      'warning',
      '-y',
      '-thread_queue_size',
      '128',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-i',
      music,
      '-vf',
      'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'fast',
      '-c:a',
      'aac',
      '-b:a',
      '256k',
      '-t',
      String(length),
      '-movflags',
      '+faststart',
      output,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(ff, 'close')
  let error
  ff.stdin.on('error', (e) => {
    error = e
  })
  try {
    for (let i = 0; i < length * fps; i++) {
      if (error) throw error
      if (i % (2 * fps) === 0) console.log('s', i / fps, new Date().toISOString())
      const data = await take(i / fps)
      if (!ff.stdin.write(data)) await once(ff.stdin, 'drain')
    }
  } finally {
    ff.stdin.end()
  }
  const [status] = await done
  if (status) throw Error('ffmpeg exit ' + status)
  console.log(output)
}

async function main() {
  const full = process.argv.includes('render')
  const w = full ? 1920 : 960
  const code = buildSync({
    bundle: true,
    write: false,
    format: 'iife',
    stdin: {
      contents: `
      import {createView} from './src/view.js'
      ${south ? "import {createLatitude as createFilm} from './src/latitude.js'" : "import {createFilm} from './src/film.js'"}
      const view=createView(document.createElement('canvas'))
      const film=document.createElement('canvas')
      film.width=${w};film.height=${(w * 9) / 16};
      const draw=createFilm(view,film)
      window.take=t=>{draw(t); return film.toDataURL('image/jpeg',.978).split(',')[1]}
    `,
      resolveDir: __dirname,
    },
  }).outputFiles[0].text
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: w, height: (w * 9) / 16 } })
    page.on('pageerror', (e) => console.error(e))
    page.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text().slice(0, 1400))
    })
    await page.addScriptTag({ content: code })
    const take = async (t) => Buffer.from(await page.evaluate((seconds) => window.take(seconds), t), 'base64')
    if (full) await render(take)
    else await preview(take)
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
