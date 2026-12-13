const { chromium } = require('playwright'),
  fs = require('node:fs'),
  { Image } = require('node-webpmux')
;(async () => {
  fs.mkdirSync('qa', { recursive: true })
  fs.mkdirSync('dist', { recursive: true })
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await b.newPage()
    const code = require('esbuild').buildSync({ entryPoints: ['src/teaser.js'], bundle: true, write: false })
      .outputFiles[0].text
    await page.addScriptTag({ content: code })
    const frame = async (p, s) =>
      Buffer.from(await page.evaluate(([p, s]) => window.cover(p, s), [p, s]), 'base64')
    const phases = [0, 0.19, 0.224, 0.231, 0.24, 0.275, 0.36, 0.5]
    for (const [i, p] of phases.entries()) fs.writeFileSync('qa/pre' + i + '.jpg', await frame(p, true))
    if (process.argv.includes('proof')) return
    const frames = []
    for (let i = 0; i < 160; i++) {
      const buffer = await frame(i / 160, false)
      frames.push(await Image.generateFrame({ buffer, delay: 62 + (i % 2), blend: false }))
    }
    const path = 'dist/星衍.webp'
    await Image.save(path, { frames, width: 896, height: 504, loops: 0 })
    const check = new Image()
    await check.load(path)
    console.log(check.width, check.height, check.frames.length)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
