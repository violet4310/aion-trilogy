const fs = require('fs'),
  esbuild = require('esbuild')
const read = (path) => fs.readFileSync(path, 'utf-8')
const code = esbuild.buildSync({
  entryPoints: ['src/app.js'],
  bundle: true,
  minify: true,
  write: false,
  legalComments: 'none',
  target: 'es2022',
}).outputFiles[0].text
const page = read('src/page.html')
  .replace(
    '/* STYLE */',
    () => esbuild.transformSync(read('src/style.css'), { loader: 'css', minify: true }).code,
  )
  .replace('/* APP */', () => code.replace(/<\/script/gi, '<\\/script'))
  .replace('</html>', () => '<!-- Three.js\n' + read('node_modules/three/LICENSE') + '-->\n</html>')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/洄声岛.html', page)
console.log('Offline build:', Buffer.byteLength(page), 'bytes')
