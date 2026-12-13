import { inscription, renderLetter } from './music.js'
import { icon } from './icons.js'

function stamp(c, x, y) {
  c.save()
  c.translate(x, y)
  c.rotate(-0.21)
  c.strokeStyle = c.fillStyle = '#b44332'
  c.globalAlpha = 0.88
  c.lineWidth = 2
  for (const radius of [86, 78]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.stroke()
  }
  c.beginPath()
  for (let j = 0; j < 4; j++) {
    const v = j * 12 - 15
    c.moveTo(-214, v)
    for (let i = 0; i < 4; i++)
      c.bezierCurveTo(-207 + i * 37, v - 13, -192 + i * 37, v + 13, -177 + i * 37, v)
  }
  c.stroke()
  c.textAlign = 'center'
  c.font = '800 31px "Songti SC",serif'
  c.fillText('洄 声 岛', 0, -18)
  c.fillRect(-60, -5, 120, 1.5)
  const d = new Date()
  c.font = 'bold 18px Courier,monospace'
  c.fillText(
    [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((i) => String(i).padStart(2, '0')).join('.'),
    0,
    20,
  )
  c.font = '600 14px Georgia'
  c.fillText('E C H O   I S L E', 0, 48)
  c.restore()
}
function drawCard(card, pic, text, score) {
  const ctx = card.getContext('2d'),
    aspect = pic.width / pic.height
  const width = aspect < 0.87 ? 1280 : 2000,
    ratio = pic.width / width,
    pad = width * 0.027
  const h = (width - 2 * pad) / aspect,
    base = pad + h
  card.width = pic.width
  card.height = Math.round((base + 228) * ratio)
  ctx.scale(ratio, ratio)
  ctx.fillStyle = '#fff9e9'
  ctx.fillRect(0, 0, width, card.height / ratio)
  ctx.drawImage(pic, pad, pad, width - 2 * pad, h)
  ctx.fillStyle = '#183e41'
  ctx.font = '700 52px "Songti SC",STSong,serif'
  ctx.letterSpacing = '3px'
  ctx.fillText(text, pad, base + 95, width - 2 * pad - 302)
  ctx.fillStyle = '#577473'
  ctx.font = '600 20px Georgia,serif'
  ctx.letterSpacing = '4px'
  ctx.fillText('ECHO ISLE   /   Nº ' + score.serial, pad, base + 165)
  ctx.save()
  ctx.translate(pad + 437, base + 155)
  ctx.strokeStyle = '#9c968a'
  ctx.lineWidth = 1
  const w = Math.min(531, width - 2 * pad - 791)
  for (let j = -2; j <= 2; j++) {
    ctx.beginPath()
    ctx.moveTo(0, j * 9)
    ctx.lineTo(w, j * 9)
    ctx.stroke()
  }
  ctx.fillStyle = '#af563b'
  ctx.strokeStyle = '#af563b'
  ctx.lineWidth = 1.6
  for (const { pitch, time } of score.notes) {
    const x = 10 + (time / 7.98) * (w - 14),
      y = (72 - pitch) * 2.3
    ctx.beginPath()
    ctx.ellipse(x, y, 5.9, 3.7, -0.39, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x + 5, y)
    ctx.lineTo(x + 5, y - 23)
    ctx.stroke()
  }
  ctx.restore()
  stamp(ctx, width - pad - 104, base + 74)
}
function download(blob, name) {
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
const dataURL = (blob) =>
  new Promise((resolve, reject) => {
    const f = new FileReader()
    f.onload = () => resolve(f.result)
    f.onerror = reject
    f.readAsDataURL(blob)
  })
// Only the rasterized postcard and sound enter the exported page.
function letterPage(image, audio) {
  return `<!DOCTYPE html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>一张来自洄声岛的明信片</title>
 <style>body{margin:0;min-height:100dvh;display:grid;place-content:center;justify-items:center;gap:4vh;background:radial-gradient(ellipse at top left,#27636a,#082633);color:#fff5d7;font:15px Georgia,serif;letter-spacing:.23em}
 img{max-width:min(92vw,1040px);max-height:72vh;box-shadow:0 16px 60px #0005;transform:rotate(-1deg)}
 button{border:none;border-radius:100px;padding:14px 30px;background:#ffe1a3;color:#19363c;font:600 16px serif;letter-spacing:.08em;cursor:pointer}</style>
 <body>洄声岛 · ECHO ISLE<img alt="来自洄声岛的明信片" src="${image}"><audio id="tune" src="${audio}"></audio><button id="go">▶ 听这句话的旋律</button>
 <script>const a=document.getElementById('tune'),b=document.getElementById('go');b.onclick=()=>a.paused?a.play():a.pause();a.onplay=()=>b.textContent='Ⅱ 暂停';a.onpause=()=>b.textContent='▶ 听这句话的旋律';</script></body></html>`
}
export function createPost({ mute, unmute, close }) {
  const $ = (id) => document.getElementById(id)
  const player = new Audio(),
    card = $('print'),
    line = $('line'),
    listen = $('listen'),
    save = $('saveSound')
  const tip = '有声版为独立网页，离线也能播放。'
  let pic,
    score,
    rendered,
    request = 0,
    url
  function reset() {
    request++
    player.pause()
    if (url) {
      URL.revokeObjectURL(url)
      url = null
    }
    listen.disabled = false
    listen.innerHTML = icon('play') + '试听'
    unmute()
  }
  function refresh() {
    reset()
    rendered = null
    save.disabled = false
    const text = line.value.trim() || '风从洄声岛来。'
    score = inscription(text)
    drawCard(card, pic, text, score)
    $('postmsg').textContent = tip
  }
  line.oninput = refresh
  player.onended = reset
  const audio = () => (rendered ??= renderLetter(score))
  listen.onclick = async () => {
    if (!player.paused) {
      reset()
      return
    }
    const id = ++request
    listen.disabled = true
    listen.textContent = '谱曲中…'
    try {
      const wav = await audio()
      if (id !== request) return
      mute()
      url = URL.createObjectURL(wav)
      player.src = url
      await player.play()
      listen.innerHTML = icon('stop') + '停止'
    } catch {
      reset()
      $('postmsg').textContent = '请重新点击试听，或保存有声版后播放。'
    } finally {
      listen.disabled = false
    }
  }
  $('saveImage').onclick = () => card.toBlob((blob) => download(blob, '洄声岛明信片.png'))
  save.onclick = async () => {
    const current = score
    save.disabled = true
    $('postmsg').textContent = '正在装入画面与旋律…'
    try {
      const src = await dataURL(await audio())
      if (current !== score || !$('post').open) return
      const html = letterPage(card.toDataURL('image/jpeg', 0.97), src)
      download(new Blob([html], { type: 'text/html;charset=utf-8' }), '洄声岛来信.html')
      $('postmsg').textContent = '用浏览器打开下载的网页，就能听到这句留言。'
    } catch {
      $('postmsg').textContent = '未能导出旋律，请再试一次。'
    } finally {
      save.disabled = false
    }
  }
  $('post').onclose = () => {
    reset()
    close()
  }
  return {
    show(picture) {
      pic = picture
      refresh()
    },
    playing: () => !player.paused,
  }
}
