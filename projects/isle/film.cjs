require('node:fs').mkdirSync('dist', { recursive: true })
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  { spawn } = require('child_process')
const { once } = require('events')
;(async () => {
  const preview = !process.argv.includes('render')
  const code = require('esbuild').buildSync({ entryPoints: ['src/film.js'], bundle: true, write: false })
    .outputFiles[0].text
  fs.writeFileSync('dist/film.html', '<meta charset="UTF-8"><script>' + code + '</script>')
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  try {
    const page = await browser.newPage()
    page.on('console', (msg) => console.log(msg.text().slice(0, 1400)))
    page.on('pageerror', (e) => console.log('error', e))
    await page.goto('file://' + path.resolve('dist/film.html'))
    const take = async (t) => Buffer.from(await page.evaluate((t) => window.take(t), t), 'base64')
    if (preview) {
      await page.evaluate(() => window.setup(768))
      fs.mkdirSync('dist/reel', { recursive: true })
      const times = [
        1.6, 5.6, 7.7, 11.9, 13.4, 15.6, 17.6, 20.8, 23.6, 26.6, 28.2, 31.7, 33.7, 36.1, 38.6, 40, 43.6,
        45.9, 48.6, 51, 53, 55, 55.6, 57.1, 59.7, 60.6, 63.8, 65.35, 68.5,
      ]
      for (const t of times) fs.writeFileSync('dist/reel/' + t + '.jpg', await take(t))
      const { createCanvas, loadImage } = require('@napi-rs/canvas')
      for (let j = 0; j < times.length; j += 12) {
        const sheet = createCanvas(1440, 270 * 4),
          ctx = sheet.getContext('2d')
        for (let i = 0; i < 12 && j + i < times.length; i++) {
          const time = times[j + i],
            x = (i % 3) * 480,
            y = Math.floor(i / 3) * 270
          ctx.drawImage(await loadImage('dist/reel/' + time + '.jpg'), x, y, 480, 270)
          ctx.fillStyle = '#122131'
          ctx.fillRect(x, y, 52, 21)
          ctx.fillStyle = 'white'
          ctx.font = '15px sans-serif'
          ctx.fillText(time + '', x + 4, y + 16)
        }
        fs.writeFileSync('dist/sheet' + j + '.jpg', sheet.toBuffer('image/jpeg', 94))
      }
    } else {
      const fps = 24,
        ff = spawn(
          require('@ffmpeg-installer/ffmpeg').path,
          [
            '-v',
            'warning',
            '-y',
            '-f',
            'image2pipe',
            '-framerate',
            String(fps),
            '-c:v',
            'mjpeg',
            '-i',
            'pipe:0',
            '-i',
            'dist/鲸背上的晚风.wav',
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
            '-movflags',
            '+faststart',
            'dist/洄声岛.mp4',
          ],
          { stdio: ['pipe', 'ignore', 'inherit'] },
        )
      const done = once(ff, 'close')
      for (let i = 0; i < fps * 70; i++) {
        if (!ff.stdin.write(await take(i / fps))) await once(ff.stdin, 'drain')
        if (i % 48 === 0) console.log('s', i / fps, new Date().toISOString())
      }
      ff.stdin.end()
      const [code] = await done
      if (code) throw new Error('ffmpeg exit ' + code)
    }
  } finally {
    await browser.close()
  }
})()
