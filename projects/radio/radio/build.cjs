const fs=require('fs'),{buildSync}=require('esbuild')
const read=f=>fs.readFileSync(f,'utf8')
const code=buildSync({entryPoints:['app.js'],minify:true,bundle:true,write:false,charset:'utf8'}).outputFiles[0].text
const result=read('index.html').replace('/* STYLE */',()=>read('style.css')).replace('/* APP */',()=>code.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/第七频率.html',result)
console.log(result.length)
