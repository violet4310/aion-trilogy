import { LIMIT, tools } from '../src/timeline.js'
import { makeGrid } from '../src/grid.js'
import { createSimulation } from '../src/sim.js'

const fail = (message='这份存档有些数字对不上，请从《星衍》重新保存。') => { throw new Error(message) }
const integer = (n, max, min=0) => Number.isSafeInteger(n) && n>=min && n<=max
const record = o => o !== null && typeof o==='object' && !Array.isArray(o)
const keys = (o,list) => record(o) && Object.keys(o).length===list.length && list.every(k=>Object.hasOwn(o,k))

// Read only the inert data block. The bundle further down the page contains
// the same opening tag in a string literal. Never parse the page into a DOM.
function extract(html) {
  if(typeof html!=='string' || html.length>4*1024*1024) fail('请选择小于四兆的《星衍》网页存档。')
  const open=/(?:^|>)\s*<script\s+(?:id\s*=\s*(?:"archive"|'archive')\s+type\s*=\s*(?:"application\/json"|'application\/json')|type\s*=\s*(?:"application\/json"|'application\/json')\s+id\s*=\s*(?:"archive"|'archive'))\s*>/gi
  const first=open.exec(html)
  if(!first)fail('没有找到星球档案，请在《星衍》中保存网页再导入。')
  const start=open.lastIndex
  if(open.test(html))fail('这里有不止一颗星球，请导入单独保存的网页。')
  const block=html.slice(start,start+131072)
  const end=block.search(/<\/script\s*>/i)
  if(end<0)fail('星球档案过长或不完整，请重新保存。')
  const raw=block.slice(0,end).trim()
  let data
  try {
    data=JSON.parse(raw)
    // Only canonical save tokens are accepted, so keys cannot be shadowed.
    if(JSON.stringify(data)!==raw.replace(/\s+/g,''))fail()
  } catch {fail('读不清这份星球档案，请用《星衍》保存的原始网页。')}
  if(!record(data))fail()
  if(!Object.keys(data).length)return {seed:6312,year:51,edits:[],ref:null,fork:null}
  if(!keys(data,['seed','year','edits','ref','fork']))fail()
  const {seed,year,edits,ref,fork}=data
  if(!integer(seed,999999,1)||!integer(year,LIMIT))fail()
  function check(actions,last) {
    if(!Array.isArray(actions)||actions.length>1024)fail('这条时间线的操作记录不完整或太长了。')
    let previous=0
    for(const a of actions){
      if(!keys(a,['year','type','cell'])||!integer(a.year,last,previous)||!integer(a.cell,2561)
        ||typeof a.type!=='string'||!Object.hasOwn(tools,a.type))fail()
      previous=a.year
    }
  }
  check(edits,LIMIT)
  if(ref===null){if(fork!==null)fail()}
  else {
    if(!integer(fork,year))fail()
    check(ref,fork)
    for(const [i,a] of ref.entries())if(!edits[i] || ['year','type','cell'].some(k=>edits[i][k]!==a[k]))fail()
    if(edits[ref.length]?.year<fork)fail()
  }
  return data
}

function readWorld({year,seed,edits,ref}){
  const {grid}=makeGrid(seed)
  const sim=createSimulation(grid,seed)
  function replay(actions){
    let s=sim.initial(),index=0
    const notes=[]
    for(let y=0;y<=year;y++){
      if(y)sim.step(s)
      while(actions[index]?.year===y){
        const a=actions[index++],before=s.towns.slice()
        const former=a.type==='raise'?s.height.slice():null
        if(!sim.apply(s,a))fail('有一笔干预无法重现，请检查存档是否完整。')
        const raised=former?grid.filter(g=>former[g.id]<=0&&s.height[g.id]>0).map(g=>g.id):[]
        const lost=before.find(t=>!s.towns.includes(t))
        notes.push({...a,lost,raised,settled:s.towns.find(t=>t.cell===a.cell)})
      }
    }
    // A rewound save may retain later edits. Validate them without revealing
    // the future to the letter writer.
    if(index<actions.length){
      const future=structuredClone(s)
      for(const a of actions.slice(index)){
        while(future.year<a.year)sim.step(future)
        if(!sim.apply(future,a))fail()
      }
    }
    return {s,notes,stats:sim.stats(s)}
  }
  return {...replay(edits),other:ref?replay(ref):null,grid}
}

export function memory(htmlString) {
  const archive=extract(htmlString)
  const {s,notes,stats,other,grid}=readWorld(archive)
  const {year,fork}=archive
  const last=notes.at(-1)
  const residents=s.towns
  const featured=last?.cell??residents[0]?.cell??0
  const loc=grid[featured]
  const latitude=(loc.y<0?'南纬':'北纬')+Math.round(Math.abs(Math.asin(loc.y))*180/Math.PI)+'度'
  const town=residents.reduce((near,t)=>{
    const dot=a=>grid[a.cell].x*loc.x+grid[a.cell].y*loc.y+grid[a.cell].z*loc.z
    return !near||dot(t)>dot(near)?t:near
  },null)
  const stamp=`第${year}年　${stats.pop}人　${residents.length}座城`
  const diff=other?stats.pop-other.stats.pop:0
  const parallel=other && (diff===0
    ? `第${fork}年分开的两份名册，今天人数竟还一样。`
    : `第${fork}年分开后，我们这边比那边${diff>0?'多':'少'}了${Math.abs(diff)}个人。`)
  function letter(title,from,begin,middle,end){
    const lines=[begin,middle,end]
    const length=()=>lines.join('\n').length
    if(length()>115)lines[2]='你收到这封信，就给我回个音吧。'
    if(length()<80)lines[2]+='我今晚还在这里等你。'
    return {title,from,body:lines.join('\n'),stamp}
  }
  const loss=notes.findLast(a=>a.lost)
  if(loss){
    const name=loss.lost.name
    const there=other?.s.towns.find(t=>t.cell===loss.lost.cell&&t.id===loss.lost.id)
    return letter('空白的那一行','旧址抄表员',
      `第${loss.year}年${loss.type==='comet'?'天上亮了一下':'海水漫上来'}，${name}从地图上消失了。我抄名册时，还是给它空了一行。`,
      there?`第${year}年，另一边的${name}还住着${there.pop}人。我把这个数写在了手心。`:parallel||'每次有人念到下一座城，我总会慢半拍才答应。',
      '如果那边听得见，能不能让我听一次，你们傍晚收摊的声音？')
  }
  if(!town)return letter('无人接听','自动值班机',
    `我是${latitude}的值班机。今天第${year}年，名册翻到了底，一个名字也找不到。`,
    parallel||'原先每报完一座城，都有人敲两下话筒，表示听见了。',
    '我把这两下留在了录音带的末尾。你听完别急着关。')
  const name=town.name
  const rains=notes.filter(a=>a.type==='rain')
  const island=last?.type==='raise'&&residents.find(t=>t.born>last.year&&last.raised.includes(t.cell)&&t.origin)
  if(island){
    return letter('门牌背面的鱼',island.name+'刻字匠',
      `第${last.year}年，你在${latitude}托起了${last.raised.length}格新陆。第${island.born}年，我们从${island.origin}出发，在从前的海上建起${island.name}。`,
      parallel||`我一直给新邻居刻门牌。今天这里已经住了${island.pop}人。`,
      '我在每块门牌背面都刻了条鱼。怕孩子们忘了，脚下原本是什么。')
  }
  if(last?.type==='rain'&&rains.length===2&&rains[0].year===last.year&&rains[0].cell!==last.cell){
    const bell=residents.find(t=>t.name==='晨钟'&&t.born>last.year)
    const detail=bell?`我给晨钟寄过信。第${year}年，那里已经有${bell.pop}个人了。`:`我在${name}值夜班。第${year}年了，那张雨量纸我还留着。`
    return letter('落在两处的雨',name+'雨量站',
      `第${last.year}年，你让雨落在两个地方。我们把两段雨声接在一卷磁带上，中间没有留白。`,
      detail,parallel||'有时候听到一半，我会忘记哪一阵雨离家更近。')
  }
  if(last){
    const memory={
      raise:'你把地面抬高了。我得重新画一张图，铅笔头都磨秃了。',
      sink:'你让地面沉下去。我把旧图压在新图下面，对着灯看了半宿。',
      rain:'你送来一阵雨。我拿了只搪瓷杯去接，雨声听起来像一串短电码。',
      forest:'你种下那片林子时，我把第一棵树的位置，画在了信封背面。',
      settle:`你给${last.settled?.name}安了家。我记得最初那张名单，正好八百六十人。`,
      comet:'天上划过一道光。台里所有人都站起来，只有录音机还在转。'
    }[last.type]
    return letter({raise:'重画的地图',sink:'两层海岸',rain:'搪瓷杯',forest:'信封背面',settle:'第一张名单',comet:'录音机还在转'}[last.type],
      name+'夜班员',`第${last.year}年，${latitude}。${memory}`,
      parallel||`我在${name}念第${year}年的名册，整座城共有${town.pop}个人。`,
      '轮到我报自己的名字，耳机里竟然传来了一声很轻的“到”。')
  }
  const child=residents.find(t=>t.origin===name)
  return letter('最后一班信',name+'邮递员',
    `我是${latitude}${name}的邮递员。第${year}年了，城里有${town.pop}个人，我还认得最早那几户的门。`,
    parallel||(child?`去${child.name}的那批人从这里出发。今天，我又收到一封寄回老家的信。`:'有一封信，地址只写了这颗星球的名字。邮戳都快磨掉了。'),
    '信里只有一句话。“你那边，天黑的时候也会开收音机吗？”')
}
