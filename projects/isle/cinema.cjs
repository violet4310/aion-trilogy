require('node:fs').mkdirSync('dist', { recursive: true })
const { chromium } = require('playwright'),
  path = require('path'),
  { pathToFileURL } = require('url')
const { strict: assert } = require('node:assert')
;(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 780 }, acceptDownloads: true })
    const errors = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (m) => console.log(m.type(), m.text().slice(0, 600)))
    await page.goto(pathToFileURL(path.resolve('dist/洄声岛.html')).href)
    const shot = async (name, wait) => {
      await page.waitForTimeout(wait)
      await page.screenshot({ path: 'dist/cut' + name + '.jpg', quality: 96 })
      console.log('shot', name, await page.locator('#timecode').textContent())
    }
    await shot('home', 1050)
    await page.click('#movie')
    await shot('movie', 3450)
    await page.keyboard.press('Space')
    await shot('paused', 850)
    const at = await page.locator('#timecode').textContent()
    await page.keyboard.press('c')
    await shot('post', 1500)
    await page.keyboard.press('Escape')
    assert.equal(at, await page.locator('#timecode').textContent())
    await page.keyboard.press('Space')
    await shot('station', 6200)
    await page.mouse.move(240, 300)
    await shot('now', 550)
    await shot('driver', 9200)
    await shot('sunset', 8750)
    await shot('light', 7770)
    await shot('sky', 15700)
    await shot('end', 10620)
    await page.waitForSelector('#theater[hidden]', { state: 'attached', timeout: 19000 })
    await shot('return', 560)
    assert.equal(errors.length, 0)
    console.log('Playback complete')
  } finally {
    await browser.close()
  }
})()
