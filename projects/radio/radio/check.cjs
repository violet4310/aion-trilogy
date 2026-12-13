const {chromium}=require('playwright')
const {pathToFileURL}=require('url')
const path=require('path'),fs=require('fs')
;(async()=>{
 fs.mkdirSync('temp',{recursive:true})
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900},offline:true})
 const errors=[]
 p.on('pageerror',err=>{console.log('ERR',err);errors.push(err)})
 p.setDefaultTimeout(8000)
 const open=f=>p.goto(pathToFileURL(path.resolve(f)).href)
 const click=id=>p.click('#'+id)
 const shot=async id=>{await p.waitForTimeout(410);await p.screenshot({path:'temp/'+id+'.jpg',quality:95});console.log(id,await p.innerText('#title'))}
 await open('dist/第七频率.html')
 await shot('home')
 await click('music')
 for(let i=1;i<7;i++){await click('next');await shot('station'+i)}
 await click('list');await shot('book');await p.keyboard.press('Escape')
 await click('load');await click('demo');await shot('special')
 await p.setViewportSize({width:390,height:844});await shot('phone')
 await click('write');await p.fill('#reply','给你。\n测试 < / > 与 </script> 及 & 🌠')
 const dl=async id=>{const wait=p.waitForEvent('download');await click(id);const d=await wait;await d.saveAs('temp/'+id+(id==='gift'?'.html':'.png'))}
 await dl('gift')
 if(process.argv[2])await dl('print')
 await open('temp/gift.html');await click('music');await click('write');await shot('response')
 console.log(await p.innerText('#body'))
 if(errors.length)throw Error('page errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
