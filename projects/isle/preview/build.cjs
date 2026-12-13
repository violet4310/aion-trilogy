require('node:fs').mkdirSync('dist', { recursive: true })
const { chromium } = require('playwright'),
  fs = require('fs'),
  { Image } = require('node-webpmux')
;(async () => {
  const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true })
  try {
    const page = await b.newPage()
    const code = require('esbuild').buildSync({
      entryPoints: ['preview/loop.js'],
      bundle: true,
      write: false,
    }).outputFiles[0].text
    await page.addScriptTag({ content: code })
    for (let i = 0; i < 6; i++)
      fs.writeFileSync(
        'dist/p' + i + '.jpg',
        Buffer.from(await page.evaluate((t) => frameAt(t, true), i / 6), 'base64'),
      )
    const frames = []
    for (let i = 0; i < 160; i++) {
      const buffer = Buffer.from(await page.evaluate((t) => frameAt(t, false), i / 160), 'base64')
      frames.push(await Image.generateFrame({ buffer, delay: 62 + (i % 2), blend: false }))
    }
    await Image.save('dist/岛上的一天.webp', { frames, width: 864, height: 486, loops: 0 })
    const check = new Image()
    await check.load('dist/岛上的一天.webp')
    console.log(check.width, check.height, check.frames.length)
  } finally {
    await b.close()
  }
})()
