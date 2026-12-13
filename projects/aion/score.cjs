// Run with node score.cjs. Requires local Chromium, Playwright and esbuild.
const { chromium } = require('playwright')
const { buildSync } = require('esbuild')
const { writeFileSync, mkdirSync } = require('node:fs')
const { join } = require('node:path')

function encode(float, seconds) {
  const size = float.length * 2,
    wav = Buffer.alloc(size + 44)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(size + 36, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(2, 22)
  wav.writeUInt32LE(44100, 24)
  wav.writeUInt32LE(44100 * 4, 28)
  wav.writeUInt16LE(4, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size, 40)
  let peak = 0
  for (const sample of float) peak = Math.max(peak, Math.abs(sample))
  if (!peak || float.length !== seconds * 44100 * 2) throw Error('Invalid offline score')
  let seed = 1107
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  const scale = (0.866 * 32767) / peak
  for (let i = 0; i < float.length; i++)
    wav.writeInt16LE(Math.round(float[i] * scale + rand() - rand()), 44 + i * 2)
  return wav
}
async function main() {
  const content = buildSync({
    entryPoints: [join(__dirname, 'src/recording.js')],
    globalName: 'recording',
    bundle: true,
    write: false,
  }).outputFiles[0].text
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--disable-gpu', '--mute-audio'],
  })
  try {
    const page = await b.newPage()
    await page.addScriptTag({ content })
    mkdirSync(join(__dirname, 'dist'), { recursive: true })
    const tracks = [
      ['renderScore', 90, '时间开花之处.wav'],
      ['renderReply', 24, 'reply.wav'],
      ['renderSeven', 42, 'seven.wav'],
    ]
    for (const [method, seconds, file] of tracks) {
      const encoded = await page.evaluate(async (key) => {
        const pcm = await globalThis.recording[key]()
        const reader = new globalThis.FileReader()
        return new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.onerror = reject
          reader.readAsDataURL(pcm)
        })
      }, method)
      const buf = Buffer.from(encoded, 'base64')
      const wav =
        method === 'renderScore'
          ? buf
          : encode(new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), seconds)
      if (wav.length !== seconds * 44100 * 4 + 44) throw Error('Length mismatch')
      writeFileSync(join(__dirname, 'dist', file), wav)
      console.log(file, seconds + ' s')
    }
  } finally {
    await b.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
