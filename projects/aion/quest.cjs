const fs = require('node:fs')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  fs.mkdirSync('qa', { recursive: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e)
      console.log('error', e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(0, 400))
        errors.push(m.text())
      }
    })
    await page.goto(pathToFileURL(path.resolve('dist/星衍.html')).href)
    const $ = (selector) => page.locator(selector)
    const click = (selector) => $(selector).click({ timeout: 12000 })
    const shot = async (name, ms = 380) => {
      await wait(ms)
      await page.screenshot({ path: 'qa/' + name + '.jpg', quality: 95 })
      console.log(name)
    }
    const hint = async () => {
      await click('#tips')
      for (let i = 0; i < 3; i++) await click('#moreTip')
    }
    await shot('main', 1200)
    await click('#signal')
    await shot('inbox')
    await click('#join')
    await shot('mission')
    await page.mouse.click(702, 401)
    await click('#runQ')
    await shot('failed')
    await click('#retry')
    await hint()
    await shot('signal', 1300)
    await click('#runQ')
    await shot('won')
    assert.match(await $('#quality').textContent(), /182,811/)
    await click('#retry')
    for (const n of [1, 4, 8, 12, 15, 18, 21]) {
      await page.waitForFunction(
        (n) => Number(document.querySelector('#timecode').textContent.split(' ')[0]) >= n,
        n,
        { timeout: 10000 },
      )
      await shot('end' + n, 270)
    }
    await $('#reviewQ').waitFor({ timeout: 6500 })
    await click('#bonus')
    for (const n of [7, 16, 26, 32, 36, 40]) {
      await page.waitForFunction(
        (n) => Number(document.querySelector('#timecode').textContent.split(' ')[0]) >= n,
        n,
        { timeout: 17000 },
      )
      await shot('south' + n, 320)
    }
    await $('#reviewQ').waitFor({ timeout: 8000 })
    await click('#keepQ')
    await shot('kept', 1300)
    assert.equal(await $('#diff b').textContent(), '+5,893')
    await click('#save')
    const dl = page.waitForEvent('download', { timeout: 16000 })
    await click('#print')
    await (await dl).saveAs('qa/atlas.png')
    const bytes = fs.readFileSync('qa/atlas.png')
    assert.equal(bytes.readUInt32BE(16), 2400)
    assert.equal(bytes.readUInt32BE(20), 3200)
    await click('#backWorld')
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('mobile')
    await click('#signal')
    await click('#green')
    await shot('green')
    await hint()
    await shot('firstRain', 1800)
    await click('#runQ')
    await shot('secondRain', 1800)
    await click('#runQ')
    await shot('greenWin')
    assert.match(await $('#quality').textContent(), /183,758/)
    await click('#retry')
    await wait(1200)
    await click('#return')
    await click('#anotherTry')
    await click('#quit')
    await shot('returned')
    assert.equal(await $('#pop').textContent(), '67,274')
    assert.deepEqual(errors, [])
    console.log('PASS')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
