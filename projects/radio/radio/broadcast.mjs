import {paint} from './sky.js'
import {letters} from './letters.js'
import {createCanvas} from '@napi-rs/canvas'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import ff from '@ffmpeg-installer/ffmpeg'
const fps=8
const lines=['另一把椅子，是给风的。','她说，明天见。','我还不知道，以后会把哪里叫作家。','那天她一个人，送了六个小朋友回家。','它吃那些没有寄出去的晚安。','头一班风，不能让它空着走。','我把世界寄给你。']
const music=Buffer.concat(letters.map((s,i)=>fs.readFileSync('temp/r'+i+'.wav').subarray(44)))
fs.writeFileSync('temp/songs.pcm',music)
const f=spawn(ff.path,['-y','-loglevel','error','-f','rawvideo','-s','640x360','-r',String(fps),'-pixel_format','rgba','-i','pipe:0','-f','s16le','-ar','44100','-ac','2','-i','temp/songs.pcm','-vf','scale=1280:720:flags=neighbor,format=yuv420p','-c:v','libx264','-r','24','-preset','veryfast','-crf','15','-c:a','aac','-b:a','224k','-movflags','+faststart','dist/七台联播.mp4'],{stdio:['pipe','ignore','inherit']})
const done=once(f,'close')
for(let i=0;i<7;i++){
 console.log(i,new Date())
 const s=letters[i],v=createCanvas(640,360),c=v.getContext('2d')
 for(let j=0;j<15*fps;j++){
  const t=j/fps
  paint(c,i,t)
  const g=c.createLinearGradient(0,216,0,360)
  g.addColorStop(0,'#050a1600');g.addColorStop(1,'#07071ee6');c.fillStyle=g;c.fillRect(0,216,640,144)
  c.save()
  c.shadowColor='#050b20';c.shadowBlur=5
  c.font='bold 12px Menlo, monospace';c.fillStyle='#ffdda1';c.fillText('FM  '+s.freq.toFixed(1)+'   /   0'+(i+1),35,280)
  c.globalAlpha=Math.min(1,Math.abs(t-5)*2)
  c.font='bold 21px "Songti SC",serif';c.fillStyle='#fff8e3';c.fillText(t<5?s.title:lines[i],34,315)
  c.restore()
  c.fillStyle='rgba(4,7,18,'+Math.max(0,1-t*2,(t-14.38)*1.8)+')';c.fillRect(0,0,640,360)
  if(j===25)fs.writeFileSync('temp/film'+i+'.png',v.toBuffer('image/png'))
  if(!f.stdin.write(v.data()))await once(f.stdin,'drain')
 }
}
f.stdin.end()
const [exit]=await done
process.exitCode=exit
