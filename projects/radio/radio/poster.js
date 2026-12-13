import {paint} from './sky.js'

const ink='#252d45',red='#b54637',teal='#346670',muted='#706653'
const serif='"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif'
const pen='"Kaiti SC","STKaiti","KaiTi","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",'+serif
const sans='"PingFang SC","Microsoft YaHei",sans-serif'
const mono='"Menlo","Consolas",monospace'
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null

function canvas(w,h) {
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el
}

// Keep combining marks and joined emoji together. Chinese closing punctuation
// is allowed to hang into the right margin instead of starting another line.
function wrap(ctx,text,width) {
  const rows=[]
  const split=t=>segmenter?Array.from(segmenter.segment(t),g=>g.segment):Array.from(t)
  const close=/^[，。、！？：；…）》】」』”’!?.,;:]/u
  for(const paragraph of text.split('\n')) {
    const units=split(paragraph)
    const start=rows.length
    let row=''
    const append=()=>{rows.push({text:row.trim(),end:false});row=''}
    for(const g of units){
      if(row && ctx.measureText(row+g).width>width && (!close.test(g)||ctx.measureText(row).width>width)){
        const tail=row.match(/[「『“‘（【《(]$|[a-zA-Z0-9_-]{1,18}$/u)?.[0]
        if(tail && tail!==row && (/^\w/.test(g)||!/\w/.test(tail[0]))){
          row=row.slice(0,-tail.length)
          append();row=tail
        } else append()
      }
      row+=g
    }
    // Move a short orphan line back to a natural pause when possible.
    if(rows.length>start && ctx.measureText(row).width<width*.56 && /[\u3400-\u9fff]/u.test(row)){
      const previous=rows.at(-1),tail=split(previous.text+row)
      let best=Infinity
      for(let k=1;k<tail.length-1;k++){
        if(close.test(tail[k])||/[「『“‘（【《(]$/.test(tail[k-1]))continue
        if(/\w/.test(tail[k-1])&&/\w/.test(tail[k]))continue
        const a=tail.slice(0,k).join(''),b=tail.slice(k).join('')
        const w=ctx.measureText(a).width,h=ctx.measureText(b).width
        if(Math.max(w,h)>width)continue
        const score=Math.abs(w-h)+(close.test(tail[k-1])?0:.34*width)
        if(score<best){best=score;previous.text=a.trim();row=b}
      }
    }
    append();rows.at(-1).end=true
  }
  return rows
}

export function poster(letter,reply='') {
  const paper=canvas(1600,2100),c=paper.getContext('2d')
  const art=canvas(640,360)
  const index=Math.max(0,Math.min(6,letter.index|0))
  const freq=Number.isFinite(letter.freq)?letter.freq.toFixed(1):'107.0'
  paint(art.getContext('2d'),index,3)
  reply=String(reply||'').replace(/\r\n?/g,'\n').split('\n').map(t=>t.trim()).filter(Boolean).join('\n')
  if(reply.split('\n').length>5)reply=reply.replaceAll('\n','　')
  const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)}
  const rule=(x,y,w,col=ink,t=2)=>box(x,y,w,t,col)
  function label(text,x,y,font,col=ink,align='left',max=1400){
    c.font=font;c.textAlign=align;c.fillStyle=col;c.fillText(text,x,y,max)
  }
  function border(x,y,w,h,col,t=2){
    c.strokeStyle=col;c.lineWidth=t;c.strokeRect(x,y,w,h)
  }

  // A small seeded grain tile avoids a multi-megabyte full-page noise bitmap.
  const wash=c.createLinearGradient(0,0,1250,2100)
  wash.addColorStop(0,'#f0e6cc');wash.addColorStop(.5,'#fcf4dd');wash.addColorStop(1,'#f1e5c9')
  box(0,0,1600,2100,wash)
  const tile=canvas(247,229),tc=tile.getContext('2d')
  let seed=733
  for(let i=0;i<20000;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    tc.fillStyle=i%2?'#52381813':'#ffffff59'
    tc.fillRect(seed%247,(seed>>>11)%229,i%9===0?4:1,1)
  }
  box(0,0,1600,2100,c.createPattern(tile,'repeat'))
  for(const y of [0,2080]) {
    c.save();c.translate(0,y);c.transform(1,0,-.69,1,0,0)
    for(let i=0;i<17;i++)box(i*102,0,68,20,i%2?red:ink)
    c.restore()
  }
  // Station masthead, waveform, and a real frequency scale.
  for(let k=0;k<7;k++){
    const h=[12,32,57,75,54,31,14][k]
    box(151+14*k,101-h/2,6,h,red)
  }
  label('第七频率',275,117,'600 49px '+serif)
  label('RADIO  SEVEN',508,112,'26px '+mono,muted)
  for(let j=0;j<=100;j++){
    const h=j%10===0?27:j%5===0?17:9
    box(821+j*6.15,113-h,2,h,j%5===0?ink:'#998e77')
  }
  const needle=821+(Number(freq)-88)*30.75
  box(needle-3,73,6,48,red)
  label('88',821,141,'18px '+mono,muted)
  label('108',1438,141,'18px '+mono,muted,'right')
  c.imageSmoothingEnabled=false
  box(153,181,1294,734,'#2c233019')
  box(148,172,1304,744,'#fffbe8')
  c.drawImage(art,160,184,1280,720)
  border(148,172,1304,744,'#6b59395c',2)

  // Two engraved rings and a mail cancellation, just over the photo edge.
  c.save();c.translate(1315,937);c.rotate(-.19)
  c.globalAlpha=.94
  for(const r of [119,109]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2)
    if(r===119){c.fillStyle='#fbefd1';c.fill()}
    c.strokeStyle=red;c.lineWidth=r===119?5:2;c.stroke()
  }
  for(const y of [-29,28])rule(-104,y,208,red,3)
  label('星际邮局',0,-49,'600 27px '+serif,red,'center')
  label('FM '+freq,0,12,'bold 34px '+mono,red,'center')
  label('已 收 听',0,69,'25px '+sans,red,'center')
  c.restore()
  c.save();c.strokeStyle=red;c.globalAlpha=.68;c.lineWidth=3
  for(let j=0;j<4;j++){
    c.beginPath()
    for(let x=0;x<214;x++)c.lineTo(1036+x,935+15*j+9*Math.sin(x*.047))
    c.stroke()
  }
  c.restore()

  const answered=reply.length>0
  label(letter.title,153,1045,'600 88px '+serif,ink,'left',838)
  label('来信　'+letter.from,162,1118,'35px '+sans,red,'left',660)
  label(letter.stamp,1438,1117,'30px '+serif,muted,'right',589)
  rule(160,1152,1280,'#75695092')

  function manuscript(text,start,finish,size,color,width,indent,gap) {
    let lines,leading
    do {
      c.font=size+'px '+pen
      lines=wrap(c,text,width-size*.72)
      leading=Math.min(size*1.8,(finish-start-gap*(text.split('\n').length-1))/lines.length)
      if(leading>=size*1.29||size<=20)break
      size-=1
    }while(true)
    const block=leading*lines.length+gap*(text.split('\n').length-1)
    let y=start+(finish-start-block)*.42+leading*.72
    for(const line of lines){
      rule(indent,y+size*.34,width,'#68583337',1.6)
      label(line.text,indent,y,size+'px '+pen,color,'left',width)
      y+=leading+(line.end?gap:0)
    }
  }
  manuscript(letter.body,1177,answered?1585:1895,answered?46:54,ink,1272,164,answered?7:18)
  if(answered){
    box(150,1612,1300,343,'#3e78620b')
    box(150,1612,5,343,teal)
    label('我的回信',188,1664,'600 34px '+serif,teal)
    label('RETURN  SIGNAL',1414,1661,'22px '+mono,teal,'right')
    manuscript(reply,1673,1936,42,teal,1220,190,5)
  }else{
    c.save();c.translate(1425,1934);c.rotate(-.055)
    label('——  '+letter.from,0,0,'46px '+pen,teal,'right',860)
    c.restore()
  }
  rule(160,1990,1280,ink,2)
  label('平行宇宙广播电台',160,2042,'29px '+serif,ink)
  const count=letter.freq===108?8:7
  for(let k=0;k<count;k++)box(795+(k-(count-1)/2)*22,2022,11,11,k===(count===8?7:index)?red:'#aea38a')
  label('FM  '+freq+'  MHz',1440,2041,'28px '+mono,ink,'right')
  return paper
}
