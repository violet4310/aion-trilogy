require('node:fs').mkdirSync('dist', { recursive: true })
const { chromium } = require('playwright'),
  fs = require('fs')
;(async () => {
  const code = require('esbuild').buildSync({
    entryPoints: ['src/music.js'],
    bundle: true,
    globalName: 'music',
    write: false,
  }).outputFiles[0].text
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: code })
    const song = await page.evaluate(async () => {
      const reader = new FileReader(),
        url = new Promise((resolve) => (reader.onload = () => resolve(reader.result)))
      reader.readAsDataURL(await music.renderSong())
      return url
    })
    fs.writeFileSync('dist/鲸背上的晚风.wav', Buffer.from(song.split(',')[1], 'base64'))
  } finally {
    await browser.close()
  }
})()
