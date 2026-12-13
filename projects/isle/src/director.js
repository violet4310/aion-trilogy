import { V, smooth } from './model.js'
import { orbit } from './world.js'
export const duration = 70
export function createDirector(w, frame) {
  const ctx = frame.getContext('2d')
  const setup = (width) => {
    frame.width = width
    frame.height = Math.round((width * 9) / 16)
    w.resize(width, frame.height)
    ctx.setTransform(width / 1920, 0, 0, width / 1920, 0, 0)
  }
  const sea = (a, b, d, x, y, z, f) => orbit(a, b, d, V(x, y, z), f)
  const shots = [
    [0, (u) => sea(0.58 - 0.24 * u, 0.34 - 0.1 * u, 36.1 - 4 * u, -5.5 + 1.5 * u, 3.6, 1)],
    [7.35, (u) => sea(-0.49 + 0.42 * u, 0.18 - 0.11 * u, 8.24 - u * 0.76, 0.16, 2.93, 6.7, 33)],
    [12.56, (u) => sea(-0.67 + 0.78 * u, 0.18 + 0.05 * u, 13 + u, 0, 2.67, 6.76, 36)],
    [
      16.68,
      () => {
        const p = w.rail.ridePose()
        return { pos: p.position, target: p.target, fov: 63 }
      },
    ],
    [22.73, (u) => sea(0.68 - 0.51 * u, 0.11 - 0.13 * u, 11.2 + 1.1 * u, 4.5, 4.66, -1.25, 34)],
    [27, (u) => sea(0.22 + 0.23 * u, 0.23 - 0.085 * u, 28 + u * 2, 0, 3.56, 0, 39)],
    [32.93, (u) => sea(0.52 - 0.57 * u, 0.12 + 0.089 * u, 11.65 + u * 2, -1.6, 8.5, -1, 31)],
    [39.02, (u) => sea(0.02 + 0.17 * u, 0.19 - 0.04 * u, 30 + u * 2, 0, 3.65 + u * 0.66, 0)],
    [
      45.06,
      (u) => sea(0.31 - 0.33 * u, 0.1 - 0.091 * u, 34 + 1.25 * u, 0, 5.8 + 2.04 * smooth(0, 0.62, u), 0),
    ],
    [
      55.35,
      (u) =>
        sea(
          -0.16 - 0.59 * u,
          -0.08 + 0.13 * u,
          27.8 + u * 3,
          5.2 + 10.4 * u,
          15.97,
          -15.6 + 6.4 * u,
          35,
        ),
    ],
    [60.03, (u) => sea(-1.08 - 1.05 * u, 0.04 + 0.048 * u, 37 + 2 * u, 0, 7.34, 0, 41)],
    [70, () => null],
  ]
  function script(t) {
    let k = 0
    while (k < shots.length - 2 && shots[k + 1][0] <= t) k++
    const u = (t - shots[k][0]) / (shots[k + 1][0] - shots[k][0])
    const night = smooth(29.3, 40, t),
      sunset = smooth(13, 26, t) * (1 - night)
    const flight =
      t < 45.06
        ? 0
        : t < 55.35
          ? (t - 45.06) * 0.91
          : t < 60.03
            ? 9.36 + (t - 55.35) * 0.9
            : 14.4 + (t - 60.03) * 0.68
    w.rail.seek(k === 0 ? t - 3 : k < 5 ? t - 15 : t + 10)
    w.render(
      t,
      0,
      {
        night,
        sunset,
        rain: 0,
        flight,
        tilt: 7 * smooth(43.58, 45.94, t),
        boatTime: k === 0 ? t + 15 : t,
        finale: smooth(43.4, 50, t),
      },
      () => shots[k][1](u),
    )
    ctx.drawImage(w.renderer.domElement, 0, 0, 1920, 1080)
  }
  function type(text, x, y, px, color = 'white', font = '"Songti SC",serif', spacing = 3, weight = 600) {
    ctx.fillStyle = color
    ctx.font = weight + ' ' + px + 'px ' + font
    ctx.textAlign = 'center'
    ctx.letterSpacing = spacing + 'px'
    ctx.fillText(text, x + spacing / 2, y)
  }
  function veil(a, c = '#041827') {
    ctx.save()
    ctx.globalAlpha = a
    ctx.fillStyle = c
    ctx.fillRect(0, 0, 1920, 1080)
    ctx.restore()
  }
  const subtitles = [
    [7.46, 12.18, '小时候，我常趴在车站的售票窗前。'],
    [12.65, 16.74, '「爸，岛上只有一条环线，'],
    [16.81, 21.66, '为什么还卖单程票？」'],
    [22.79, 26.86, '父亲笑着指了指风车。'],
    [27.15, 32.26, '「有些乘客，回去的时候坐风。」'],
    [33.04, 37.42, '很多年后，我接替了他，成了守塔人。'],
    [37.55, 41.62, '第一次值夜，我在灯座上摸到一行小字。'],
    [41.75, 46.31, '「想我了，就把灯往上抬七度。」'],
    [61.44, 65.75, '「爸，你的票。」'],
  ]
  function overlay(t) {
    const fade = (start, end, d) => smooth(start, start + d, t) * (1 - smooth(end - d, end, t))
    ctx.save()
    if (t < 7.35) {
      ctx.globalAlpha = fade(0.2, 7.23, 1.34)
      ctx.translate(342, 387 - (17 * t) / 7.35)
      const ink = '#103e47'
      type('洄声岛', 0, 0, 114, ink, '"Songti SC",serif', 14, 800)
      type('ECHO ISLE', 0, 64, 28, ink, 'Baskerville,serif', 10, 500)
      ctx.fillStyle = ink
      ctx.fillRect(-167, 55, 49, 1.3)
      ctx.fillRect(118, 55, 49, 1.3)
      ctx.rotate(-0.07)
      ctx.fillStyle = '#be4938'
      ctx.fillRect(208, -87, 36, 62)
      type('七', 226, -62, 22, '#fff1db')
      type('度', 226, -35, 22, '#fff1db')
    }
    ctx.restore()
    for (const [a, b, line] of subtitles) {
      if (t < a || t > b) continue
      ctx.save()
      ctx.globalAlpha = fade(a, b, 0.42)
      const g = ctx.createLinearGradient(0, 827, 0, 1080)
      g.addColorStop(0, 'rgba(2,14,24,0)')
      g.addColorStop(1, 'rgba(2,14,24,.55)')
      ctx.fillStyle = g
      ctx.fillRect(0, 827, 1920, 253)
      ctx.shadowColor = 'rgba(0,12,20,.77)'
      ctx.shadowBlur = 13
      ctx.shadowOffsetY = 2
      type(line, 960, 986, 39, '#fff9ee', '"Songti SC",serif', 4, 600)
      ctx.restore()
    }
    veil(1 - smooth(0, 1.1, t), '#e6f8f7')
    veil(smooth(65.1, 67.25, t))
    if (t >= 66) {
      ctx.save()
      ctx.globalAlpha = fade(66.55, 70, 0.82)
      type('洄声岛', 960, 513, 54, '#fff4d9', '"Songti SC",serif', 17)
      type('原 创 配 乐    /    鲸 背 上 的 晚 风', 960, 581, 23, '#97c8c6', '"Songti SC",serif', 2, 400)
      ctx.restore()
    }
  }

  return {
    setup,
    draw(t, titles = true) {
      script(t)
      if (titles) overlay(t)
    },
  }
}
