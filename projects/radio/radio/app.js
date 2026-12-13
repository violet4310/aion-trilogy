import {letters} from './letters.js'
import {paint} from './sky.js'
import {radio,record} from './signal.js'
import {memory} from './memory.js'
import {poster} from './poster.js'
const $=s=>document.getElementById(s)
const raw='<!doctype html>'+document.documentElement.outerHTML
const gift=JSON.parse($('payload').textContent)
const paths={
 play:'M7 4l12 8-12 8Z',pause:'M8 5v14M16 5v14',
 pen:'M5 15 17 3l4 4L9 19l-6 2zM14 6l4 4',
 next:'M6 5l10 7L6 19ZM19 5v14',prev:'M18 5 8 12l10 7ZM5 5v14',
 down:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
 menu:'M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2',
 in:'M3 5h18v14H3zM3 6l9 7 9-7',download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5'
}
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="'+(k==='play'?'currentColor':'none')+'" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'
for(const el of document.querySelectorAll('[data-i]'))el.outerHTML=icon(el.dataset.i)
letters.forEach((l,i)=>l.index=i)
if(gift)letters.splice(0,letters.length,gift.letter)
const audio=radio(),player=gift?new Audio(gift.track):null
let current=0,freq=letters[0].freq,strength=1,playing=false,timeout,turning=false,reverse=false,busy=false
const seen=new Set()
const canvas=$('sky'),c=canvas.getContext('2d'),nc=$('noise').getContext('2d'),noise=nc.createImageData(480,270)
function notice(msg){$('toast').textContent=msg;$('toast').classList.add('on');clearTimeout(timeout);timeout=setTimeout(()=>$('toast').classList.remove('on'),3700)}
function file(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function message(l){
 $('title').textContent=l.title
 $('from').textContent=l.from
 $('body').replaceChildren(...l.body.split('\n').map(line=>{const p=document.createElement('p');p.textContent=line;return p}))
 $('stamp').textContent=l.stamp
 $('no').textContent='FM '+l.freq.toFixed(1)
}
function musicLabel(){
 $('music').innerHTML=icon(playing?'pause':'play')+(playing?'暂停收听':gift?'播放音乐':'播放电台')
}
function active(state=true){
 playing=state
 if(player){
  if(playing)player.play().catch(()=>{playing=false;musicLabel()})
  else player.pause()
 }else{
  if(state){audio.start();audio.mute(false);audio.tune(freq,letters[current].index,strength)}
  else audio.mute(true)
 }
 musicLabel()
}
$('music').onclick=()=>active(!playing)
if(player)player.onended=()=>{playing=false;musicLabel()}
function meter(){
 const el=$('scale'),r=Math.min(2,devicePixelRatio),w=el.clientWidth,h=el.clientHeight
 if(!w)return
 el.width=w*r;el.height=h*r
 const x=el.getContext('2d')
 x.scale(r,r);x.textAlign='center';x.font='11px Menlo,monospace'
 for(let k=0;k<=200;k++){
   const major=k%10===0
   if(w<600&&k%2)continue
   const pos=Math.min(w-1,Math.round(w*k/200))
   x.fillStyle=major?'#f5d29c':'#9a98a6'
   x.fillRect(pos,23,major?1.5:1,major?h-44:k%5===0?14:8)
   if(k%(w<460?40:20)===0)x.fillText(88+k/10,Math.min(w-11,Math.max(10,pos)),h-5)
 }
}
function pinboard(){
 $('pins').replaceChildren(...letters.map((l,i)=>{
 const b=document.createElement('button')
 b.title=l.freq.toFixed(1)+' · '+l.title;b.setAttribute('aria-label',b.title)
 b.style.left=(l.freq-88)*5+'%';b.onclick=()=>go(i);b.classList.toggle('lit',seen.has(i))
 return b
 }))
}
function collect(){
 if(gift||seen.has(current))return
 seen.add(current);pinboard()
 const received=[...seen].filter(i=>i<7).length
 $('total').textContent=received+' / 7'
 if(received===7&&current<7)notice('七台接通　·　我 把 世 界 寄 给 你')
}
function tune(f,lock=false){
 freq=Math.max(88,Math.min(108,f))
 const diff=i=>Math.abs(freq-letters[i].freq)
 let i=0
 letters.forEach((l,j)=>{if(diff(j)<diff(i))i=j})
 const d=diff(i)
 strength=Math.max(0,1-d/.84)
 if(i!==current){
  current=i;message(letters[i])
  if(lock){
    $('letter').animate([{opacity:0,filter:'blur(5px)'},{opacity:1,filter:'none'}],{duration:420})
    $('noise').animate([{opacity:.38},{opacity:0}],{duration:350})
  }
 }
 if(playing&&!gift)audio.tune(freq,letters[i].index,strength)
 $('freq').textContent=freq.toFixed(1)
 $('needle').style.left=(freq-88)*5+'%'
 $('knob').setAttribute('aria-valuenow',freq)
 $('knob').firstChild.style.transform='rotate('+((freq-88)*16-160)+'deg)'
 $('letter').style.opacity=String(strength)
 $('search').hidden=d<.45
 $('noise').style.opacity=.56*(1-strength)
 $('status').textContent=d<.4?'FM　STEREO':'FM　SEEK'
 $('dial').value=Math.round(freq*10)
 if(lock&&!gift)collect()
}
function go(i){
 if(gift)return
 const target=letters[(i+letters.length)%letters.length]
 tune(target.freq,true);active();audio.ping()
}
function step(d){go(current+d)}
$('next').onclick=()=>step(1)
$('prev').onclick=()=>step(-1)
$('dial').oninput=e=>{active();tune(+e.target.value/10)}
$('dial').onchange=()=>go(current)
const knob=$('knob')
knob.onpointerdown=e=>{
 knob.setPointerCapture(e.pointerId);turning={x:e.clientX,y:e.clientY,f:freq};active()
}
knob.onpointermove=e=>{if(turning)tune(turning.f+(e.clientX-turning.x+turning.y-e.clientY)/15)}
knob.onpointerup=()=>{if(turning&&Math.abs(turning.f-freq)<.04)step(1);else go(current);turning=false}
knob.onpointercancel=()=>{turning=false;go(current)}
let wheel
$('tuner').parentElement.onwheel=e=>{
 if(gift)return
 e.preventDefault();active();tune(freq+Math.sign(e.deltaY||e.deltaX)*.16)
 clearTimeout(wheel);wheel=setTimeout(()=>go(current),300)
}
let last=-100
function draw(ms){
 requestAnimationFrame(draw)
 if(ms-last<50||document.hidden)return
 last=ms
 const t=ms/1000
 c.save();paint(c,letters[current].index,t);c.restore()
 if(strength<.99){
  const data=new Uint32Array(noise.data.buffer)
  for(let k=0;k<data.length;k++)data[k]=0xff000000+(Math.random()*255|0)*65793
  nc.putImageData(noise,0,0)
 }
 const bars=$('bars').getContext('2d');bars.clearRect(0,0,100,20)
 bars.fillStyle='#ffd387'
 for(let k=0;k<13;k++)bars.fillRect(k*8,20,4,playing?-5-14*Math.sin(6*t+k*2.4)**2:-4)
}
window.onresize=meter
window.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(['ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()
 if(e.code==='ArrowLeft')step(-1)
 if(e.code==='ArrowRight')step(1)
 if(e.code==='Space')active(!playing)
}
for(const d of document.querySelectorAll('dialog')){
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)d.close()}}
}
$('logo').onclick=()=>$('about').showModal()
$('begin').onclick=()=>{$('about').close();active()}
$('list').onclick=()=>{
 $('stations').replaceChildren(...letters.map((l,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<b>'+l.freq.toFixed(1)+'</b><span></span><small>'+(seen.has(i)?'●':'○')+'</small>'
 b.querySelector('span').textContent=l.title
 b.onclick=()=>{$('library').close();go(i)}
 return b
 }))
 $('clue').textContent=letters.slice(0,7).every((_,i)=>seen.has(i))?'我把世界寄给你。':'七封信的第一个字，连在一起会说什么？'
 $('library').showModal()
}
function load(html){
 try{
 const l=memory(html)
 letters[7]={...l,freq:108,index:6}
 $('import').close();go(7);pinboard()
 }catch(e){$('error').textContent=e.message}
}
$('load').onclick=()=>{$('error').textContent='';$('import').showModal()}
$('browse').onclick=()=>$('source').click()
$('source').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 if(f.size>4194304){$('error').textContent='存档不能超过 4 MB。';return}
 load(await f.text())
}
$('demo').onclick=()=>load('<script id="archive" type="application/json">'+JSON.stringify({seed:6312,year:140,edits:[{year:80,type:'raise',cell:1107}],ref:[],fork:80})+'</script>')
$('save').onclick=$('write').onclick=()=>{
 $('recipient').textContent='正在收藏《'+letters[current].title+'》'
 $('compose').showModal()
}
$('reply').oninput=()=>$('words').textContent=$('reply').value.length+' / 108'
$('print').onclick=()=>{
 const l=letters[current],reply=$('reply').value.trim()
 poster(l,reply).toBlob(b=>file(b,l.title+'-明信片.png'))
}
$('gift').onclick=async()=>{
 if(busy)return
 busy=true;$('gift').disabled=true
 const l=letters[current],reply=$('reply').value.trim()
 $('progress').textContent='正在把电波刻进这封信…'
 try{
 const blob=await record(l.index)
 const reader=new FileReader()
 const track=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})
 const data=JSON.stringify({letter:l,reply,track}).replaceAll('<','\\u003c')
 const result=raw.replace($('payload').outerHTML,()=>'<script id="payload" type="application/json">'+data+'</script>')
 file(new Blob([result],{type:'text/html;charset=utf-8'}),'第七频率-'+l.title+'.html')
 $('progress').textContent='有声信笺已生成，可独立离线打开。'
 }catch(e){$('progress').textContent='生成失败，请重试。'}
 finally{busy=false;$('gift').disabled=false}
}
if(gift){
 document.body.classList.add('card')
 document.title=gift.letter.title+' · 第七频率'
 $('write').hidden=!gift.reply
 $('write').innerHTML=icon('in')+'读回信'
 $('write').onclick=()=>{
   reverse=!reverse
   message(reverse?{...gift.letter,from:'给你的回信',title:'见字如面',body:gift.reply,stamp:'第七频率 · 私人信笺'}:gift.letter)
   $('write').innerHTML=icon('in')+(reverse?'读原信':'读回信')
 }
}
message(letters[0]);meter();tune(freq,true);musicLabel();draw(0)
