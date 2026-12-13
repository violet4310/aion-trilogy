// Render the same plate as the save menu, at the epilogue's coordinates.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const fs = require('node:fs')
async function render() {
  const { outputFiles } = buildSync({
    stdin: {
      contents: `
      import {Timeline} from './src/timeline.js'
      import {atlas} from './src/atlas.js'
      const world=new Timeline({year:80})
      world.split()
      world.change({type:'raise',cell:1107})
      world.seek(140)
      window.plate=atlas(world).toDataURL().split(',')[1]
    `,
      resolveDir: __dirname,
    },
    write: false,
    bundle: true,
  })
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: outputFiles[0].text })
    const image = await page.evaluate(() => window.plate)
    fs.mkdirSync('dist', { recursive: true })
    fs.writeFileSync('dist/风铃星图志.png', Buffer.from(image, 'base64'))
  } finally {
    await browser.close()
  }
}
render().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
