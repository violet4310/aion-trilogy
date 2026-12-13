const fs = require('node:fs')
const { buildSync } = require('esbuild')
const read = (f) => fs.readFileSync(f, 'utf-8')
function pack(file, define = {}) {
  return buildSync({
    entryPoints: ['src/' + file + '.js'],
    charset: 'utf8',
    target: 'es2022',
    bundle: true,
    write: false,
    minify: true,
    define,
  }).outputFiles[0].text
}
if (!fs.existsSync('analysis/fengling.html'))
  require('node:child_process').execFileSync(process.execPath, ['analysis/reproduce.mjs'])
const script = pack('app', {
  ESSAY: JSON.stringify(read('analysis/fengling.html')),
  WORKER_SOURCE: JSON.stringify(pack('worker')),
})
const license = '/*\nThree.js\n' + read('node_modules/three/LICENSE') + '*/\n'
const html = read('src/index.html')
  .replace('/* STYLE */', () => read('src/style.css'))
  .replace('/* BUNDLE */', () => license + script.replace(/<\/script/gi, '<\\/script'))
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/星衍.html', html)
console.log('构建完成', Math.round(Buffer.byteLength(html) / 1024), 'KiB')
