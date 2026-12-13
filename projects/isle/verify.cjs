require('node:fs').mkdirSync('dist', { recursive: true })
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path'),
  { pathToFileURL } = require('url')
const { strict: assert } = require('node:assert')
;(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (m) => console.log(m.type(), m.text().slice(0, 600)))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('nonlocal request ' + r.url())
    })
    const shot = async (name, wait = 250) => {
      await page.waitForTimeout(wait)
      await page.screenshot({ path: 'dist/ui' + name + '.jpg', quality: 96 })
      console.log('shot', name)
    }
    const click = async (id) => page.locator('#' + id).click({ timeout: 6000 })
    const save = async (id, path) => {
      const [download] = await Promise.all([page.waitForEvent('download'), click(id)])
      await download.saveAs(path)
      console.log('saved', path, fs.statSync(path).size)
    }
    const open = () => page.goto(pathToFileURL(path.resolve('dist/洄声岛.html')).href)
    await open()
    await shot('home', 1620)
    console.log(
      'fps',
      await page.evaluate(async () => {
        const start = performance.now()
        for (let i = 0; i < 32; i++) await new Promise(requestAnimationFrame)
        return 32000 / (performance.now() - start)
      }),
    )
    await click('audio')
    await page.locator('[data-season=sunset]').click()
    await shot('sun', 1670)
    await click('ride')
    await shot('drive')
    await click('window')
    await shot('side', 810)
    await click('horn')
    await click('leave')
    await click('ticket')
    await shot('ticket')
    await click('proceed')
    await shot('station', 1140)
    await click('collect')
    await page.locator('[aria-label=山坡风车]').first().click()
    await shot('mill', 1280)
    await click('collect')
    await page.locator('[aria-label=守望灯塔]').first().click()
    await shot('light', 1310)
    await click('collect')
    await shot('tune', 700)
    await page.locator('#angle').fill('7')
    await page.waitForSelector('body[data-view=flight]')
    await shot('flight', 8750)
    await page.waitForSelector('body[data-view=after]', { timeout: 25000 })
    await shot('after')
    await click('souvenir')
    await shot('post')
    await page.fill('#line', '写给十年后的我，见字如面。')
    await click('listen')
    await page.waitForFunction(() => document.querySelector('#listen').textContent.includes('停止'))
    await shot('composed')
    await save('saveImage', 'dist/sample.png')
    await save('saveSound', 'dist/sample.html')
    await page.keyboard.press('Escape')
    await page.locator('#endbar [data-back]').click()
    await page.locator('[data-season=rain]').click()
    await shot('wet', 1510)
    await open()
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('phone', 1700)
    await page.locator('.spot').first().click()
    await shot('mobileStory', 1240)
    await click('collect')
    await click('camera')
    await shot('mobilePost')
    await page.goto(pathToFileURL(path.resolve('dist/sample.html')).href)
    await click('go')
    await shot('letter', 600)
    const song = await page.locator('audio').evaluate((el) => [el.paused, el.currentTime, el.duration])
    console.log('audio', song)
    assert(!song[0] && song[1] > 0 && song[2] === 10)
    console.log('errors:', errors)
    assert(!errors.length)
  } finally {
    await browser.close()
  }
})()
