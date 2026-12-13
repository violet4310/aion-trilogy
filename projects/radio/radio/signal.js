// 第七频率 · seven small scores for seven possible skies
import { hz, instrument, random } from '../src/sound.js'

const chords = {
  D:[38,50,54,57,62,64], A:[37,45,52,57,61,64], Bm:[35,47,54,57,62,66],
  G:[31,50,55,59,62,66], Em:[40,47,55,59,62,66], A7:[33,45,52,55,61,64],
  C:[36,48,52,55,60,64], Am:[33,45,52,57,60,64], F:[29,48,53,57,60,67],
  G7:[31,43,50,55,59,65], Dm:[38,45,53,57,62,65], B:[35,47,54,57,63,66],
  Fm:[29,48,53,56,60,67], Db:[37,44,53,56,60,65], Eb:[39,46,51,55,58,65],
  Bb:[34,46,53,58,62,65], C7:[36,43,52,55,58,64], Ab:[32,44,51,56,60,63]
}
// Six pulses per bar. Zero leaves a little space for the harmony to breathe.
const scores = [
  ['D A Bm G Em A7 G D',1.71,[
    [0,69,74,76,0,78],[76,0,73,71,0,69],[71,0,0,0,74,71],[67,0,69,71,0,74],
    [76,0,71,67,0,66],[64,0,69,71,0,73],[74,0,78,76,0,71],[74,0,0,0,0,0]]],
  ['Em C G D Am C B Em',1.75,[
    [76,0,0,71,0,67],[72,0,0,0,71,0],[74,0,71,67,0,0],[66,0,69,74,0,0],
    [76,0,79,81,0,0],[79,0,76,72,0,71],[75,0,71,66,0,0],[64,0,0,0,0,0]]],
  ['C G7 Am F C Dm G7 C',1.55,[
    [67,0,64,67,69,72],[71,0,67,62,0,0],[64,0,67,69,72,76],[77,0,76,72,0,69],
    [67,0,72,76,0,79],[77,0,74,69,0,65],[67,69,71,74,0,71],[72,0,0,0,0,67]]],
  ['Fm Db Eb Ab Db Fm C7 Fm',1.62,[
    [72,0,0,67,0,68],[72,0,70,68,0,0],[75,0,0,70,0,72],[79,0,75,72,0,0],
    [77,0,0,75,0,73],[72,0,68,67,0,65],[64,0,67,70,0,67],[65,0,0,0,0,0]]],
  ['G D Em C Am Bm C G',1.75,[
    [0,62,67,69,0,71],[69,0,0,66,0,62],[64,0,67,71,0,74],[76,0,0,72,0,0],
    [69,0,72,76,0,79],[78,0,74,71,0,69],[67,0,64,60,0,62],[67,0,0,0,0,0]]],
  ['F C Dm Bb G7 Am C7 F',1.58,[
    [65,69,72,77,0,76],[72,0,67,64,0,0],[65,69,74,77,0,81],[82,0,81,77,0,74],
    [71,0,74,77,0,74],[72,0,69,64,0,0],[67,0,70,69,0,64],[65,0,0,0,0,0]]],
  ['Fm Db Ab Am Dm A7 G D',1.72,[
    [72,0,0,67,0,68],[72,0,70,68,0,0],[75,0,72,68,0,67],[69,0,72,76,0,0],
    [0,69,74,76,0,77],[76,0,73,71,0,69],[71,0,74,78,0,76],[74,0,0,0,0,0]]]
].map(([names,len,melody])=>({changes:names.split(' ').map(k=>chords[k]),len,melody}))

function studio(ctx){
  const rand=random(7107), bank=new Map()
  const gain=(to,x=1)=>{const g=ctx.createGain();g.gain.value=x;g.connect(to);return g}
  const master=gain(ctx.destination)
  const comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-17;comp.ratio.value=2.66;comp.attack.value=.008;comp.release.value=.24
  comp.connect(master)
  const music=ctx.createBiquadFilter()
  music.type='lowpass';music.frequency.value=17000;music.Q.value=-1.2;music.connect(comp)
  const hall=ctx.createConvolver()
  const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*3.23),ctx.sampleRate)
  for(let s=0;s<2;s++){
    const data=ir.getChannelData(s)
    let low=0
    for(let i=0;i<data.length;i++){
      const t=i/ctx.sampleRate
      low+=(.51/(1+t))*(rand()*2-1-low)
      data[i]=low*Math.exp(-1.94*t)*Math.max(0,Math.min(1,(t-.022)*28))
    }
  }
  hall.buffer=ir
  hall.connect(music)
  const noise=ctx.createBuffer(1,24000*4,24000)
  const white=noise.getChannelData(0)
  for(let i=0;i<white.length;i++)white[i]=rand()*2-1
  function hiss(to,frequency,q,t=0,length=0){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    src.buffer=noise;src.loop=true
    filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q
    src.connect(filter);filter.connect(to)
    src.start(t,rand()*3)
    if(length)src.stop(t+length)
    return filter
  }
  const wave=a=>ctx.createPeriodicWave(new Float32Array(a.length),Float32Array.from(a))
  const string=wave([0,1,.51,.33,.29,.18,.13,.086,.113,.069,.055,.042,.031,.022])
  const flute=wave([0,1,.29,.064,.123,.021]),pipe=wave([0,1,.52,.19,.22,.07,.064,.021])
  const chip=wave([0,1,0,.25,0,.091,0,.039,0,.016])

  function channel(id){
    const {changes,len,melody}=scores[id]
    const bus=gain(music),wet=gain(hall,[.51,.87,.23,.41,.76,.37,.66][id])
    bus.connect(wet)
    function voice(pan){
      const p=ctx.createStereoPanner()
      p.pan.value=pan;p.connect(bus)
      return gain(p,0)
    }
    function key(t,n,level,pan,type='piano',hold=1){
      const base=Math.round(n/4)*4,tag=type+base
      if(!bank.has(tag))bank.set(tag,instrument(ctx,type,base))
      const src=ctx.createBufferSource(), v=voice(pan)
      src.buffer=bank.get(tag)
      src.playbackRate.value=2**((n-base)/12)
      src.detune.value=rand()*1.6-.8
      v.gain.setValueAtTime(level,t);v.gain.setTargetAtTime(0,t+hold,.113)
      src.connect(v);src.start(t);src.stop(t+hold+.87)
    }
    function sing(t,n,d,level,pan,shape,attack=.18,tail=.47,bend=0){
      const v=voice(pan),g=v.gain
      g.setValueAtTime(0,t);g.linearRampToValueAtTime(level,t+Math.min(d*.63,attack))
      g.linearRampToValueAtTime(.74*level,t+d);g.linearRampToValueAtTime(0,t+d+tail)
      for(const offset of shape===string?[-7,0,7]:[0]){
        const o=ctx.createOscillator()
        o.setPeriodicWave(shape);o.frequency.value=hz(n)
        const curve=new Float32Array(Math.max(6,Math.ceil((d+tail)*36)))
        for(let j=0;j<curve.length;j++){
          const x=j/curve.length
          curve[j]=offset+4.6*Math.sin((31+offset*.34)*(x*(d+tail)+t))+bend*Math.sin(Math.PI*x)
        }
        o.detune.setValueCurveAtTime(curve,t,d+tail)
        o.connect(v);o.start(t);o.stop(t+d+tail)
      }
    }
    function wind(t,d,amp,pan,f,next,peak=.41){
      const v=voice(pan)
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(amp,t+d*peak)
      v.gain.linearRampToValueAtTime(0,t+d)
      const b=hiss(v,f,.71,t,d)
      b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(next,t+d)
    }
    function bar(index,t,end=false){
      const i=index%8,c=changes[i],line=melody[i], at=x=>t+x*len/6
      const strength=[.93,.95,1,1.02,1.07,1.13,1.04,.8][i]
      const distance=1+Math.floor(index/8)%3
      const lead=[.28,.212,.241,.225,.177,.172,.28][id]*strength
      const wide=id===4||id===6
      const pad=wide||id===1
      const bass=c[0]+(c[0]<34?12:0)
      key(t,bass,.19,-.13,'piano',len)
      sing(t,c[0],len*.85,wide?.104:.073,0,pipe,.091,.33)
      if(id!==2&&id!==5){
        const depth=(wide?.063:pad?.045:.033)*strength
        sing(t,c[2],len*.9,depth,.51,string,.47)
        sing(t+.032,c[3],len*.87,depth,-.55,string,.61)
        if(wide)sing(t+.07,c[4],len*.86,depth*.79,.14,string,.41)
      }
      for(let j=0;j<6;j++){
        const n=line[j]
        if(!n||end&&i===7&&j>2)continue
        let cells=1
        while(line[j+cells]===0)cells++
        const d=cells*len/6, start=at(j)+.014+rand()*.009
        if(id===1)key(start,n+12,lead,.27,'glass',d+.44)
        if(id===4||id===5)sing(start,n,d*.89,lead*.72,.17,flute,.059,.19)
        if(id===3)sing(start,n,d*.69,.093,-.12,chip,.024,.112)
        key(start,n,lead*(id===1?.55:id===4?.73:1),.068,'piano',d+.27)
        if(id===6&&j===0)sing(start,n-12,d,.098,-.31,string,.16)
        if(i===7&&j===0)key(start+.24,n+12,.082,-.4,'glass',1.87)
      }
      if(!end){
        if(id===0||id===4||id===6){
          const notes=[1,3,4,2,5,3]
          notes.forEach((k,j)=>key(at(j)+.026,c[k],j%3?.087:.136,-.35,id===4?'glass':'pulse'))
          if(id===0&&i%2===0)wind(t,3.86,.034,.57,1360,428)
          if(id===4&&i===3){
            sing(t,55,1.93,.079,.46,flute,.64,.82,497)
            sing(t+.46,67,1.76,.056,-.47,flute,.55,.74,483)
          }
          if(id===6&&i===5){
            [45,52,55,61,64,69,73,76,81].forEach((n,j)=>key(t+.098*j,n,.105,(j-4)*.16,'glass'))
          }
        }
        if(id===1){
          if(i%2===0)wind(t,4.04,.041,-.48,1867,376)
          key(at(3),c[4],.146,-.36)
          if(i===2||i===6){
            [5,4,3,2].forEach((k,j)=>key(t+j*.097,c[k]+24,.089-j*.009,.63-j*.31,'glass'))
            wind(t,.94,.046,.4,5700,760,.17)
          }
        }
        if(id===2||id===5){
          for(const j of [0,3]){
            key(at(j),j?c[1]:bass,.172,-.14,'pulse')
            for(const k of [2,3,4])key(at(j+1)+k*.009,c[k],.087,-.36,id===5?'pulse':'piano',.18)
            if(id===2){
              wind(at(j),.113,.062,.39,2440,650,.063)
              wind(at(j+2),.097,.048,-.29,3180,923,.079)
            }
          }
          if(id===2&&i===4){
            for(const n of [72,79]){
              sing(t,n,.2,.059,-.53,flute,.061,.083,39)
              sing(t+.412,n,.66,.062,-.44,flute,.071,.22,53)
            }
          }
          if(id===5&&i%2===0)wind(t,2.95,.023,.42,751,2670)
        }
        if(id===3){
          wind(t,len*1.86,.047,i%2?.61:-.61,3110,2010,.45)
          for(let j=0;j<12;j++){
            const k=[2,4,3,5,4,3][(j+distance)%6]
            key(at(j*.5),c[k],j%3?.098:.151,.42*Math.cos(j),'pulse')
          }
          for(const j of [0,3]){
            sing(at(j),c[0],.109,.142,.02,pipe,.009,.16,183)
            wind(at(j+1.54),.118,.057,.32,5630,781,.09)
          }
        }
      }
    }
    return {bar,len,gain:bus.gain,ping:t=>{
      const root=changes[7][4]
      key(t,root+12,.123,-.29,'glass')
      key(t+.16,root+19,.102,.31,'glass')
    }}
  }
  return {channel,master:master.gain,comp,music,hiss,gain}
}

export function radio(){
  let ctx,studioBus,timer,paused,voice,active=-1,index=0,next=0,muted=false
  let freq=88,station=0,strength=0
  let staticGain,carrier,whistle,filter,drift
  function schedule(){
    if(!ctx||muted||ctx.state==='closed')return
    const t=ctx.currentTime
    if(active!==station){
      if(voice)voice.gain.setTargetAtTime(0,t,.039)
      active=station
      voice=studioBus.channel(active)
      voice.gain.value=0
      next=t+.068;index=0
      voice.gain.setTargetAtTime(strength**1.42,t,.053)
    }
    if(next<t)next=t+.027
    if(next<t+.29&&strength>.016){
      voice.bar(index++,next)
      next+=voice.len
    }
  }
  function tune(f,s,k){
    const delta=Math.abs(f-freq)
    freq=f;station=Math.max(0,Math.min(6,s|0));strength=Math.max(0,Math.min(1,k))
    if(!ctx)return
    const t=ctx.currentTime,off=1-strength
    if(active===station)voice.gain.setTargetAtTime(strength**1.42,t,.043)
    else if(voice)voice.gain.setTargetAtTime(0,t,.039)
    staticGain.gain.setTargetAtTime(.001+.089*off,t,.046)
    filter.frequency.setTargetAtTime(810+(f-88)*104+off*830,t,.043)
    whistle.frequency.setTargetAtTime(215+off*917+113*Math.sin(f*1.6),t,.058)
    carrier.gain.setTargetAtTime(.018*off*(.21+.79*strength)+Math.min(.012,delta*.004)*off,t,.039)
    studioBus.music.frequency.setTargetAtTime(430+16700*strength**2.76,t,.058)
    drift.gain.setTargetAtTime(1.5+35*off,t,.12)
  }
  function start(){
    if(!ctx){
      const Context=globalThis.AudioContext||globalThis.webkitAudioContext
      if(!Context)return
      ctx=new Context()
      studioBus=studio(ctx)
      const {comp,gain,hiss}=studioBus
      staticGain=gain(comp,0)
      filter=hiss(staticGain,1250,.63)
      hiss(gain(staticGain,.39),4910,.52)
      whistle=ctx.createOscillator();carrier=gain(comp,0)
      whistle.connect(carrier);whistle.start()
      const wobble=ctx.createOscillator()
      wobble.frequency.value=.49
      drift=ctx.createGain();drift.gain.value=.013
      wobble.connect(drift);drift.connect(whistle.detune)
      const flutter=gain(staticGain.gain,.00094)
      wobble.connect(flutter);wobble.start()
      studioBus.master.value=muted?0:1
      tune(freq,station,strength)
      schedule();timer=setInterval(schedule,79)
    }
    if(!muted&&ctx.state!=='running')return ctx.resume()
  }
  function mute(value){
    muted=!!value
    if(!ctx)return
    clearTimeout(paused)
    studioBus.master.setTargetAtTime(muted?0:1,ctx.currentTime,.036)
    if(muted)paused=setTimeout(()=>ctx?.suspend(),288)
    else if(ctx.state!=='running')ctx.resume()
  }
  function ping(){
    if(!ctx||muted)return
    if(active!==station)schedule()
    voice?.ping(ctx.currentTime+.012)
  }
  function dispose(){
    clearTimeout(paused);clearInterval(timer)
    if(ctx)ctx.close()
    ctx=voice=studioBus=null;active=-1
  }
  return {start,tune,mute,ping,dispose}
}

export async function record(station){
  const rate=44100,n=rate*15
  const ctx=new OfflineAudioContext(2,n,rate)
  const {channel,master}=studio(ctx),band=channel(Math.max(0,Math.min(6,station|0)))
  for(let i=0;i<8;i++)band.bar(i,.108+i*band.len,i===7)
  master.setValueAtTime(1,13.18)
  master.linearRampToValueAtTime(0,14.93)
  const audio=await ctx.startRendering()
  const l=audio.getChannelData(0),r=audio.getChannelData(1)
  const bytes=new ArrayBuffer(44+n*4),v=new DataView(bytes)
  const text=(p,s)=>[...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)))
  const int=(p,x)=>v.setUint32(p,x,true),short=(p,x)=>v.setInt16(p,x,true)
  text(0,'RIFF');int(4,n*4+36);text(8,'WAVE');text(12,'fmt ')
  int(16,16);short(20,1);short(22,2);int(24,rate);int(28,rate*4)
  short(32,4);short(34,16);text(36,'data');int(40,n*4)
  let peak=.001
  for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
  const scale=28400/peak,rand=random(18)
  for(let i=0;i<n;i++){
    short(44+i*4,Math.round(scale*l[i]+rand()-rand()))
    short(46+i*4,Math.round(scale*r[i]+rand()-rand()))
  }
  return new Blob([bytes],{type:'audio/wav'})
}
