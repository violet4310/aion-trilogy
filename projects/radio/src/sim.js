import { hash, clamp, smooth } from './grid.js'

// An invented, dimensionless ecology. All durable state lives in the snapshot.
// Weather is keyed to seed and year, so parallel histories see the same weather.
const { abs, floor, min, max, round, sqrt, sin, cos } = Math
const names =
  '澄湾 霁川 枕潮 鸣沙 寻鹿 溪桥 白栖 逐日 海榆 云埠 晚晴 星垂 鹿鸣 暖屿 风眠 汐渡 月桂 归帆 银杏 松烟 晨钟 雪汀 远山 望海 洞庭 竹深 兰浦 雨燕 枫津 芦洲 青鸟 灵泉 眠鲸 海棠 暮鼓 采星 铃木 南歌 橘野 燕归 麦浪 悬灯 白鹭 拾贝 蒹葭 星浦 鸠鸣 回声 栎园 萤火 青霭 澜庭 鹤舞 听海 锦溪 天池 夏禾 秋瓷 落霞 雾港 玄石 晴岚 北斗 风铃'.split(
    ' ',
  )
const stages = [0, 820, 1680, 5850]
const maxNatural = 38
const viable = 350

function record(s, cell, kind, text) {
  s.events.push({ year: s.year, cell, kind, text })
  if (s.events.length > 25) s.events.shift()
}

function cover(w, alt, lat) {
  return (
    (0.025 + 0.93 * smooth(0.18, 0.78, w)) *
    (1 - 0.95 * smooth(0.43, 0.97, alt)) *
    (1 - 0.98 * smooth(0.65, 0.985, lat))
  )
}

function tier(pop) {
  return pop >= stages[3] ? 3 : pop >= stages[2] ? 2 : pop >= stages[1] ? 1 : 0
}

export function createSimulation(grid, seed) {
  const n = grid.length,
    float = () => new Float32Array(n)
  const X = float(),
    Y = float(),
    Z = float(),
    wet = float(),
    lat = float(),
    soil = float(),
    nextWater = float()
  const scale = sqrt(14.51 / n)
  const phase = hash(seed, 331) * 6.28,
    phase2 = hash(seed, 551) * 6.28
  const dot = (i, j) => X[i] * X[j] + Y[i] * Y[j] + Z[i] * Z[j]
  for (let i = 0; i < n; i++) {
    const g = grid[i]
    X[i] = g.x
    Y[i] = g.y
    Z[i] = g.z
    wet[i] = g.wet
    lat[i] = abs(g.y)
    soil[i] = 0.76 + 0.24 * hash(seed + 80, i)
  }

  // First pass supplies runoff from last year's neighbours. No update-order bias.
  function weather(s) {
    const { height: h, water: w, forest: f, year: y } = s
    let trees = 0,
      pop = 0
    for (let i = 0; i < n; i++) trees += f[i]
    for (const t of s.towns) pop += t.pop
    const anomaly = 1.25 * sin(0.098 * y + phase) + 0.53 * sin(0.231 * y + phase2)
    s.temp = 14.4 + anomaly + (0.188 - trees / n) * 8 + min(3, pop / 108000) - s.dust
    s.dust *= 0.84
    // A wandering rain shadow and a slower cycle of planet-wide dry years.
    const angle = 0.128 * y + phase,
      tilt = 0.82 * sin(0.097 * y + phase2)
    const a = sin(angle) * cos(tilt),
      b = sin(tilt),
      c = cos(angle) * cos(tilt)
    const drought = 0.235 * smooth(0.54, 1, sin(0.138 * y + phase2)) + 0.023 * max(0, s.temp - 15)
    const ocean = clamp(1 - s.landMean, 0.05, 0.75)
    for (let i = 0; i < n; i++) {
      if (h[i] <= 0) continue
      let near = 0
      const nb = grid[i].neighbors
      for (let j = 0; j < nb.length; j++) near += w[nb[j]]
      const wind = X[i] * a + Y[i] * b + Z[i] * c
      const target =
        0.073 +
        0.74 * wet[i] +
        0.174 * f[i] -
        0.091 * h[i] +
        0.33 * (ocean - 0.535) +
        0.06 * wind -
        0.51 * smooth(0.54, 0.98, -wind) -
        drought
      nextWater[i] = clamp(w[i] + 0.17 * (target - w[i]) + 0.106 * (near / nb.length - w[i]))
    }
    for (let i = 0; i < n; i++) {
      if (h[i] <= 0) continue
      const u = (w[i] = nextWater[i])
      const canopy = cover(u, h[i], lat[i]) * soil[i]
      f[i] = clamp(f[i] + (canopy - f[i]) * (0.046 + 0.137 * max(0, 1 - u / 0.36)))
    }
    // Storm tracks are independent of settlement placement.
    if (hash(seed + 19, y) < 0.22) {
      const center = floor(n * hash(seed + 20, y)),
        power = 0.61 + 0.39 * hash(seed + 21, y)
      const intensity = (i) => power * smooth(0.811, 0.992, dot(i, center))
      let worst = null,
        damage = 0,
        affected = 0,
        total = 0
      for (let i = 0; i < n; i++) {
        if (h[i] <= 0) continue
        const wind = intensity(i)
        w[i] = min(1, w[i] + wind * 0.39)
        f[i] *= 1 - wind * 0.38
      }
      for (const t of s.towns) {
        const wind = intensity(t.cell)
        if (wind < 0.08) continue
        const lost = round(t.pop * wind * (0.26 - 0.026 * t.stage))
        affected++
        total += lost
        t.pop -= lost
        t.stores *= 1 - 0.83 * wind
        if (lost > damage) {
          damage = lost
          worst = t
        }
      }
      if (worst && total >= 100) {
        const report =
          affected > 1
            ? `风暴横穿 ${affected} 座聚落，${worst.name}损失最重，少了 ${damage} 人。`
            : `${worst.name}在风暴中失去 ${damage} 人，粮仓只剩 ${round(100 * worst.stores)}%。`
        record(s, worst.cell, 'storm', report)
      }
    }
  }

  function habitat(s, i) {
    const nb = grid[i].neighbors
    let moisture = 0,
      trees = 0,
      coast = false
    for (const j of nb) {
      if (s.height[j] <= 0) {
        coast = true
        moisture += 0.45
      } else {
        moisture += s.water[j]
        trees += s.forest[j]
      }
    }
    return {
      w: 0.49 * s.water[i] + (0.51 * moisture) / nb.length,
      f: 0.35 * s.forest[i] + (0.65 * trees) / nb.length,
      coast,
    }
  }

  function assess(s, t) {
    const i = t.cell,
      h = s.height[i],
      { w, f, coast } = habitat(s, i)
    const climate = 1 - 0.73 * smooth(0.63, 1.02, lat[i] + 0.018 * (14 - s.temp))
    const terrain = (1 - 0.68 * smooth(0.25, 0.91, h)) * (coast ? 1.07 : 1)
    const winter = clamp(1 - max(0, 12.7 - s.temp) * 0.13, 0.18, 1)
    const irrigation = 0.017 * t.stage
    const need = 0.411 - irrigation + 0.051 * min(1.3, t.pop / 6500)
    t.stress = clamp((need - w) / 0.24)
    const yieldFactor = (0.19 + min(0.77, w) + 0.16 * f) * (1 - 0.86 * t.stress)
    t.capacity = round(11100 * terrain * climate * winter * yieldFactor * (0.685 + 0.119 * t.stage))
    return t.capacity
  }

  function addTown(s, cell, pop, parent) {
    const id = s.nextId++
    const slot = (id + floor(hash(seed, 35) * names.length)) % names.length
    let name = names[slot]
    if (id > names.length) name = '新上北东西南小长云青'[floor((id - 1) / names.length - 1) % 10] + name
    if (s.towns.some((t) => t.name === name)) name += id
    const t = {
      id,
      cell,
      name,
      pop,
      born: s.year,
      origin: parent?.name || '',
      stage: tier(pop),
      stores: 0.56,
      stress: 0,
      capacity: 0,
      peak: pop,
      growth: 0,
      hardship: 0,
      bestStage: tier(pop),
    }
    assess(s, t)
    s.towns.push(t)
    return t
  }

  // Greedy site choice with distance constraints and deterministic variation.
  function site(s, key, parent, front, minGap) {
    let best = -Infinity,
      cell = -1
    for (let i = 0; i < n; i++) {
      const h = s.height[i]
      if (h <= 0.012 || h > 0.69 || lat[i] > 0.91 || s.water[i] < 0.315) continue
      if (front !== null && (front ? Z[i] < 0.4 : Z[i] > 0.18)) continue
      const d = parent ? dot(i, parent.cell) : 0
      if (parent && d < 0.765 - 0.026 * parent.stage) continue
      let near = -1
      for (const t of s.towns) near = max(near, dot(i, t.cell))
      if (near > minGap) continue
      const score =
        1.19 * min(0.71, s.water[i]) +
        0.145 * s.forest[i] -
        0.46 * h -
        0.27 * lat[i] +
        0.53 * hash(key, i) +
        0.2 * d -
        0.3 * max(0, near - 0.75)
      if (score > best) {
        cell = i
        best = score
      }
    }
    return cell
  }

  function initial() {
    const s = {
      year: 0,
      height: float(),
      forest: float(),
      water: float(),
      towns: [],
      events: [],
      nextId: 1,
      temp: 14.4,
      dust: 0,
      landMean: 0,
      nextFound: 0,
      peak: 0,
      lastAid: -9,
      lastDry: -9,
    }
    for (let i = 0; i < n; i++) {
      const h = (s.height[i] = grid[i].h)
      if (h <= 0) {
        s.water[i] = 1
        continue
      }
      s.landMean++
      const u = (s.water[i] = clamp(0.139 + 0.753 * wet[i] - 0.1 * h))
      s.forest[i] = cover(u, h, lat[i]) * soil[i]
    }
    s.landMean /= n
    for (let j = 0; j < 9; j++) {
      const key = seed + 97 * j
      let i = site(s, key, null, j < 4, 0.866)
      if (i < 0) i = site(s, key, null, null, 0.931)
      if (i < 0) break
      const count = j === 0 ? 1880 : j === 4 ? 1720 : 560 + floor(hash(seed + 391, j) * 905)
      addTown(s, i, count)
      s.peak += count
    }
    if (s.towns.length) {
      const first = s.towns[0]
      const pairs = links(s)
      if (pairs.length) {
        const [a, b] = pairs[0].map((i) => s.towns[i])
        record(s, b.cell, 'trade', `${a.name}向${b.name}发出通航信号。全球已有 ${pairs.length} 条商路。`)
      }
      record(
        s,
        first.cell,
        'found',
        `${first.name}率先亮灯。第一份人口普查记录了 ${s.towns.length} 座聚落，${s.peak} 人。`,
      )
    }
    return s
  }

  // Each town seeks its nearest partners. Trading hubs can reach across seas.
  function links(s) {
    const towns = s.towns,
      pairs = []
    for (let i = 0; i < towns.length; i++) {
      const a = towns[i]
      let closest = -1,
        second = -1,
        u = 0.72 - 0.054 * a.stage,
        v = u
      for (let j = 0; j < towns.length; j++) {
        if (i === j) continue
        const score = dot(a.cell, towns[j].cell)
        if (score > u) {
          v = u
          second = closest
          u = score
          closest = j
        } else if (score > v) {
          v = score
          second = j
        }
      }
      function connect(j) {
        if (j < 0) return
        if (j < i && pairs.some((p) => p[0] === j && p[1] === i)) return
        pairs.push(i < j ? [i, j] : [j, i])
      }
      connect(closest)
      if (a.stage >= 1) connect(second)
    }
    return pairs
  }

  function routes(s) {
    return links(s).map(([a, b]) => [s.towns[a].id, s.towns[b].id])
  }

  // Each unit of grain supports one person for a year. Towns send part of
  // their surplus to hungry neighbours before drawing on local reserves.
  function economy(s) {
    const towns = s.towns
    const harvest = []
    for (const t of towns) {
      const food = assess(s, t) * (0.93 + 0.14 * hash(seed + s.year * 97, t.cell))
      harvest.push({ surplus: food - t.pop, moving: 0 })
    }
    let largest = 0,
      source,
      dest,
      migrants = 0
    for (const [i, j] of links(s)) {
      const [a, b] = harvest[i].surplus > harvest[j].surplus ? [i, j] : [j, i]
      const from = harvest[a],
        to = harvest[b]
      if (from.surplus <= 0 || to.surplus >= 0) continue
      const sent = min(from.surplus * 0.52, -to.surplus, 0.26 * towns[b].pop)
      from.surplus -= sent
      to.surplus += sent
      const count = towns[b].stress > 0.22 ? floor(0.064 * towns[b].pop * towns[b].stress) : 0
      to.moving -= count
      from.moving += count
      if (sent > largest) {
        largest = sent
        source = towns[a]
        dest = towns[b]
        migrants = count
      }
    }
    if (largest >= 280 && s.year - s.lastAid >= 10) {
      const report = migrants
        ? `${source.name}送来救济粮，${migrants} 名${dest.name}居民随船迁走。`
        : `${source.name}运粮到${dest.name}，够 ${round(largest)} 人吃一年。`
      record(s, dest.cell, 'trade', report)
      s.lastAid = s.year
    }
    let driest = null,
      relief = null,
      yearsDry = 0
    for (let i = 0; i < towns.length; i++) {
      const t = towns[i],
        { surplus, moving } = harvest[i]
      const buffer = t.stores * 1.45 * t.pop
      const shortage = clamp((-surplus - buffer) / t.pop)
      t.stores = clamp((buffer + surplus * 0.98) / (t.pop * 1.45))
      const births = round(t.pop * (0.063 - 0.016 * t.stress))
      const deaths = round(
        t.pop *
          (0.014 +
            0.038 * clamp(t.pop / max(1, t.capacity), 0, 1.5) ** 2 +
            0.215 * shortage +
            0.062 * t.stress),
      )
      t.pop = max(0, t.pop + births - deaths + moving)
      t.peak = max(t.peak, t.pop)
      if (t.stress > 0.36) {
        t.hardship++
        if (!driest || t.stress > driest.stress) driest = t
      } else if (t.stress < 0.12) {
        if (t.hardship >= 5 && t.hardship > yearsDry && t.pop >= viable) {
          relief = t
          yearsDry = t.hardship
        }
        t.hardship = 0
      }
      const stage = tier(t.pop)
      if (stage > t.stage || t.pop < stages[t.stage] * 0.65) {
        t.stage = stage
        if (stage > t.bestStage) {
          t.bestStage = stage
          const works = [
            '',
            '第一座风力泵站接入水网',
            '蓄水塔开始给农田供水',
            '塔顶的光环亮起，远航商队启程',
          ][stage]
          if (stage === 3 || s.year < 85) record(s, t.cell, 'growth', `${t.name}已有 ${t.pop} 人。${works}。`)
        }
      }
      // Household water use and clearing are shared across the catchment.
      const use = t.pop / 6200
      s.water[t.cell] = max(0, s.water[t.cell] - 0.034 * use)
      s.forest[t.cell] = max(0, s.forest[t.cell] - 0.026 * use)
      for (const j of grid[t.cell].neighbors)
        if (s.height[j] > 0) {
          s.water[j] = max(0, s.water[j] - 0.012 * use)
          s.forest[j] = max(0, s.forest[j] - 0.008 * use)
        }
    }
    if (relief) {
      const { name, cell, pop } = relief
      const report =
        pop < relief.peak * 0.5
          ? `${name}的水井恢复供水，城里还剩鼎盛时的 ${round((100 * pop) / relief.peak)}% 人口。`
          : `${name}终于解除了限水令。这次缺水持续了 ${yearsDry} 年。`
      record(s, cell, 'recover', report)
    }
    if (driest && s.year - s.lastDry >= 6) {
      s.lastDry = s.year
      const { name, stores, cell } = driest
      const report =
        stores > 0.55
          ? `${name}开始限水，所幸粮仓还有 ${round(100 * stores)}% 的储备。`
          : stores > 0.01
            ? `${name}井水告急，粮仓还剩 ${round(100 * stores)}%。`
            : `${name}在干旱中耗尽了存粮，迫切需要邻城接济。`
      record(s, cell, 'drought', report)
    }
  }

  function expansion(s) {
    if (s.towns.length >= maxNatural || s.year < s.nextFound) return
    let parent = null,
      best = 0.915
    for (const t of s.towns) {
      if (t.pop < 2480 || s.year - t.born < 12 || t.stress > 0.63) continue
      const score = hash(seed + s.year * 383, t.cell) + 0.076 * min(1.4, t.pop / max(t.capacity, 1))
      if (score > best) {
        best = score
        parent = t
      }
    }
    if (!parent) return
    const cell = site(s, seed + s.year * 389, parent, null, 0.959)
    if (cell < 0) return
    const count = min(
      1640,
      round(parent.pop * (0.19 + 0.12 * parent.stress + 0.075 * hash(seed + s.year, cell))),
    )
    parent.pop -= count
    const child = addTown(s, cell, count, parent)
    const place = habitat(s, cell).coast ? '海岸' : s.forest[cell] > 0.5 ? '林间' : '内陆'
    const report =
      parent.stress > 0.22
        ? `避旱的 ${count} 名${parent.name}人找到水源，新家取名${child.name}。`
        : parent.origin
          ? `${parent.origin}的移民曾建起${parent.name}。如今又有 ${count} 人从这里出发，建起${child.name}。`
          : `${count} 人离开${parent.name}，在${place}建起${child.name}。`
    record(s, cell, 'found', report)
    s.nextFound = s.year + 3 + floor(hash(seed + 77, s.year) * 5)
  }

  function removeEmpty(s) {
    s.towns = s.towns.filter((t) => {
      if (s.height[t.cell] > 0 && t.pop >= viable) return true
      let closest = null,
        best = 0.64
      for (const other of s.towns) {
        if (other === t || s.height[other.cell] <= 0 || other.pop < viable) continue
        const d = dot(t.cell, other.cell)
        if (d > best) {
          best = d
          closest = other
        }
      }
      const survivors = round(t.pop * (s.height[t.cell] <= 0 ? 0.55 : 1))
      if (closest) {
        closest.pop += survivors
        closest.peak = max(closest.peak, closest.pop)
      }
      const end = closest && survivors ? `${survivors} 人迁往${closest.name}。` : '最后一盏灯熄灭了。'
      record(s, t.cell, 'loss', `${t.name}从地图上消失。${end}`)
      return false
    })
  }

  function step(s) {
    s.year++
    for (const t of s.towns) t.growth = -t.pop
    weather(s)
    economy(s)
    removeEmpty(s)
    expansion(s)
    let pop = 0
    for (const t of s.towns) {
      pop += t.pop
      t.growth += t.pop
    }
    if (pop > s.peak) {
      for (const mark of [20000, 50000, 100000, 150000, 200000, 250000, 300000]) {
        if (s.peak < mark && pop >= mark)
          record(
            s,
            s.towns[0].cell,
            'growth',
            `全球人口首次达到 ${mark / 10000} 万，分住在 ${s.towns.length} 座聚落里。`,
          )
      }
      s.peak = pop
    }
    return s
  }

  function apply(s, action) {
    const { type, cell } = action
    if (!Number.isInteger(cell) || cell < 0 || cell >= n) return false
    const { height: h, forest: f, water: w } = s
    if (type === 'settle') {
      if (h[cell] <= 0 || s.towns.length >= 64 || s.towns.some((t) => dot(t.cell, cell) > 0.988)) return false
      const t = addTown(s, cell, 860)
      record(s, cell, 'action', `860 名旅人在这里落脚，为新家取名${t.name}。`)
      return true
    }
    const radii = { raise: 2.7, sink: 2.7, rain: 3.15, forest: 2.85, comet: 3.35 }
    if (!Object.hasOwn(radii, type)) return false
    const r = radii[type] * scale
    let touched = 0,
      changed = 0,
      victims = 0
    for (let i = 0; i < n; i++) {
      const d = i === cell ? 0 : sqrt(max(0, 2 - 2 * dot(cell, i))) / r
      if (d >= 1) continue
      const strength = 1 - smooth(0.14, 1, d),
        old = h[i]
      if (type === 'raise') h[i] = clamp(old + strength * max(0.4, 0.36 - old), -1, 1)
      if (type === 'sink') h[i] = clamp(old - strength * max(0.4, 0.36 + old), -1, 1)
      if (type === 'comet') {
        h[i] = clamp(old - strength * 1.35 + 0.18 * smooth(0.5, 0.77, d) * (1 - smooth(0.77, 1, d)), -1, 1)
        f[i] *= 1 - min(1, 1.47 * strength)
        w[i] *= 1 - 0.95 * strength
      }
      if (h[i] <= 0) {
        f[i] = 0
        w[i] = 1
        if (old > 0) changed++
      } else {
        if (old <= 0) {
          w[i] = 0.19 + 0.55 * wet[i]
          f[i] = 0.01
          changed++
        }
        if (type === 'forest') f[i] = min(1, f[i] + strength * 0.85)
        if (type === 'rain') w[i] = min(1, w[i] + strength * 0.79)
        touched++
      }
    }
    if ((type === 'rain' || type === 'forest') && !touched) return false
    if (type === 'comet') {
      s.dust = min(13, s.dust + 5.5)
      s.temp = max(-2, s.temp - 5.5)
      for (const t of s.towns) {
        const d = sqrt(max(0, 2 - 2 * dot(cell, t.cell))) / r
        const loss = round(t.pop * (1 - smooth(0.23, 1.36, d)))
        victims += loss
        t.pop -= loss
        t.growth -= loss
      }
    }
    let land = 0
    for (const elevation of h) if (elevation > 0) land++
    s.landMean = land / n
    removeEmpty(s)
    for (const t of s.towns) assess(s, t)
    record(
      s,
      cell,
      'action',
      {
        raise: changed ? `地层隆起，海面上多了 ${changed} 格陆地。` : '高地隆起，山脊改变了轮廓。',
        sink: changed ? `潮水越过海岸，淹没了 ${changed} 格陆地。` : '地层下沉，盆地更深了。',
        forest: `${touched} 格土地种下新林，树根会留住雨水。`,
        rain: `雨落在 ${touched} 格陆地上，土壤重新蓄水。`,
        comet: `彗星撞出深坑，${victims ? '当地损失 ' + victims + ' 人，' : ''}尘埃将遮蔽阳光数年。`,
      }[type],
    )
    return true
  }

  function stats(s) {
    let forest = 0,
      water = 0,
      land = 0,
      pop = 0,
      stress = 0,
      stage = 0
    for (let i = 0; i < n; i++)
      if (s.height[i] > 0) {
        land++
        forest += s.forest[i]
        water += s.water[i]
      }
    for (const t of s.towns) {
      pop += t.pop
      stress += t.stress * t.pop
      stage = max(stage, t.stage)
    }
    return {
      pop,
      forest: forest / (land || 1),
      water: water / (land || 1),
      land: land / n,
      temp: s.temp,
      towns: s.towns.length,
      routes: links(s).length,
      stress: stress / (pop || 1),
      stage,
    }
  }
  return { initial, step, apply, stats, routes }
}
