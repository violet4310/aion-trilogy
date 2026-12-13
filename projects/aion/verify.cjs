// Offline end-to-end smoke test. Run after building with node verify.cjs.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

async function main() {
  const qa = path.join(__dirname, 'qa')
  await fs.mkdir(qa, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
      offline: true,
      serviceWorkers: 'block',
    })
    const errors = []
    ctx.on('weberror', (e) => errors.push(e.error().message))
    ctx.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await ctx.route('**/*', (route) => {
      const url = route.request().url()
      if (/^(file|blob|data):/.test(url)) return route.continue()
      errors.push('unexpected request ' + url)
      return route.abort()
    })
    await ctx.routeWebSocket('**/*', (ws) => {
      errors.push('unexpected socket ' + ws.url())
      ws.close()
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(25000)
    const el = (selector) => page.locator(selector)
    const click = (selector) => el(selector).click()
    const text = (selector) => el(selector).innerText()
    const pops = () => el('.pairPop').allTextContents()
    const ready = async (file) => {
      await page.goto(pathToFileURL(file).href)
      await el('#loading').waitFor({ state: 'detached' })
    }
    async function reached(year) {
      await page.waitForFunction(
        (y) =>
          Number(document.querySelector('#year').textContent) === y &&
          document.querySelector('#play').getAttribute('aria-label') === '播放时间',
        year,
        { timeout: 90000 },
      )
    }
    async function download(id, suffix) {
      await click('#save')
      const [file] = await Promise.all([page.waitForEvent('download'), click(id)])
      assert.equal(path.extname(file.suggestedFilename()), suffix)
      const dest = path.join(qa, 'archive' + suffix)
      await file.saveAs(dest)
      return dest
    }
    const check = (label) => {
      assert.deepEqual(errors, [])
      console.log('✓', label)
    }

    await ready(path.join(__dirname, 'dist/星衍.html'))
    assert.equal(await text('#worldname'), '风铃星')
    assert.equal(await text('#year'), '051')
    const initial = await text('#pop')
    assert.match(initial, /^[1-9][\d,]+$/)
    for (const [layer, key] of [
      [1, '林地'],
      [2, '湿润'],
      [0, ''],
    ]) {
      await click('[data-layer="' + layer + '"]')
      assert.equal(await el('#legend').isVisible(), !!key)
      if (key) assert.ok((await text('#legend')).includes(key))
    }
    for (const state of ['true', 'false']) {
      await click('#sound')
      assert.equal(await el('#sound').getAttribute('aria-pressed'), state)
    }
    check('冷启动、图层和声音')

    await click('#people')
    await el('#bookList button').first().click()
    const city = await text('#placeDetail h2')
    await click('#tour')
    assert.notEqual(await text('#placeDetail h2'), city)
    await page.waitForFunction(
      (name) => document.querySelector('#placeDetail h2').textContent !== name,
      await text('#placeDetail h2'),
    )
    await click('#tour')
    await click('#unfocus')
    for (const rate of ['4×', '12×']) {
      await click('#speed')
      assert.equal(await text('#speed'), rate)
    }
    await click('#play')
    await page.waitForFunction(() => Number(document.querySelector('#year').textContent) >= 54)
    await click('#play')
    await click('#speed')
    await el('#cursor').fill('51')
    await reached(51)
    assert.equal(await text('#pop'), initial)
    await click('[data-action="raise"]')
    const news = await text('#news')
    await page.mouse.click(720, 426)
    assert.notEqual(await text('#news'), news)
    assert.equal(await el('#undo').isEnabled(), true)
    await click('#undo')
    assert.equal(await text('#news'), news)
    assert.equal(await el('#undo').isEnabled(), false)
    await click('[data-action="raise"]')
    check('城市自动巡游、12 倍速、回拨、画笔和撤销')

    await click('#predict')
    await el('#result').waitFor({ timeout: 180000 })
    assert.equal(await text('#count'), '1,000 / 1,000')
    const control = (await text('#planlead')).match(/对照组 ([\d,]+) 人/)[1]
    for (const goal of ['forest', 'balanced', 'pop']) await click('[data-goal="' + goal + '"]')
    const prediction = (await text('#outcome')).match(/人口\s*([\d,]+)/)[1]
    const expected = [control, prediction]
    await click('#applyPlan')
    await reached(101)
    assert.deepEqual(await pops(), expected)
    assert.match(await text('#toast'), /推演吻合/)
    check('1,000 次推演与第 101 年复现一致  ' + expected.join(' / '))

    const archive = await download('#copy', '.html')
    const csv = await fs.readFile(await download('#csv', '.csv'), 'utf8')
    const rows = csv
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((row) => row.split(','))
    assert.equal(rows.length, 204)
    rows.forEach((r, i) => assert.deepEqual(r.slice(0, 3), ['6312', i < 102 ? 'A' : 'B', String(i % 102)]))
    assert.deepEqual(
      [101, 203].map((i) => Number(rows[i][3]).toLocaleString('en-US')),
      expected,
    )
    const frame = await el('#space').boundingBox()
    const photoHeight = Math.round((3200 * frame.height) / frame.width)
    const png = await fs.readFile(await download('#photo', '.png'))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [3200, photoHeight])
    assert.ok(png.length > 100000)
    await ready(archive)
    await reached(101)
    assert.deepEqual(await pops(), expected)
    check('双线网页回读、204 条逐年记录、3200 × ' + photoHeight + ' 照片')

    await click('#split')
    await click('#chooseB')
    assert.equal(await text('#pop'), prediction)
    await click('#split')
    assert.deepEqual(await pops(), [prediction, prediction])
    await click('#diff')
    await click('#chooseA')
    assert.equal(await text('#pop'), prediction)
    await click('#guide')
    await click('#research')
    const report = page.frameLocator('#paper iframe')
    await report.locator('#yearInput').waitFor()
    assert.equal(await report.locator('h1').textContent(), '消失的风铃城')
    await report.locator('#prev').click()
    assert.equal(await report.locator('#yearInput').inputValue(), '139')
    await click('#paper .close')
    check('存档内嵌报告与交互数据')
    await click('#guide')
    await click('#case')
    await reached(140)
    assert.deepEqual(await pops(), ['176,918', '182,028'])
    assert.equal(await text('#diff b'), '+5,110')
    await click('#backWorld')
    await reached(101)
    assert.equal(await text('#pop'), prediction)
    check('两侧合并、风铃案例、返回原星球')

    await click('#seed')
    await click('[data-seed="6315"]')
    await click('#create')
    await reached(0)
    assert.equal(await text('#worldname'), '千屿星')
    await click('#premiere')
    await el('#cinema').waitFor()
    await page.waitForFunction(() => !document.querySelector('#timecode').textContent.startsWith('00'))
    await click('#screen')
    await click('#return')
    await el('#cinema').waitFor({ state: 'hidden' })
    assert.equal(await text('#worldname'), '千屿星')
    check('切换种子、序章播放与关闭、离线运行')
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
