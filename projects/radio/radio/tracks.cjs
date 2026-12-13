const {chromium}=require('playwright'),fs=require('node:fs')
;(async()=>{
 fs.mkdirSync('temp',{recursive:true})
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage()
 const content=require('esbuild').buildSync({entryPoints:['signal.js'],bundle:true,globalName:'synth',write:false}).outputFiles[0].text
 await p.addScriptTag({content})
 for(let i=0;i<7;i++){
 const track=await p.evaluate(async i=>{
 const audio=await window.synth.record(i)
 const r=new FileReader()
 return new Promise(resolve=>{r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(audio)})
 },i)
 fs.writeFileSync('temp/r'+i+'.wav',Buffer.from(track,'base64'))
 }
 }finally{await b.close()}
})()
