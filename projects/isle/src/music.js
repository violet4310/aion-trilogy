// 鲸背上的晚风 · An Evening on the Whale's Back
// Original score in D, 6/8. The live score and the stereo recording share a band.
const hz = (n) => 440 * 2 ** ((n - 69) / 12)
const midi = (note) =>
  ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[note[0]] +
  (note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0) +
  12 * (1 + Number(note.slice(-1)))
const seq = (notes) => notes.split(' ').map(midi)
function dice(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}

// Bass, fifth (or nearest open string), four fingerboard pitches.
const harmony = {
  D: 'D2 A2 F#3 A3 D4 E4',
  A: 'C#2 A2 E3 A3 B3 E4',
  B: 'B1 F#2 D3 A3 B3 F#4',
  F: 'F#2 A2 D3 A3 D4 F#4',
  G: 'G2 D3 G3 A3 B3 F#4',
  Em: 'E2 B2 G3 B3 D4 F#4',
  A7: 'A2 E3 G3 A3 C#4 E4',
  F7: 'A#1 F#2 E3 A#3 C#4 F#4',
  D7: 'D2 A2 E3 A3 C4 E4',
  Fa: 'A1 F#2 C#3 F#3 A3 E4',
  Gm: 'Bb1 G2 D3 G3 Bb3 E4',
  Da: 'A1 D3 F#3 A3 D4 E4',
  C: 'C2 G2 E3 A3 B3 E4',
  E7: 'G#2 B2 E3 G#3 B3 E4',
  Gd: 'D2 G2 D3 G3 B3 E4',
}
for (const name in harmony) harmony[name] = seq(harmony[name])

// A dash holds a pitch. The slash divides an eighth into two sixteenths.
const score = [
  ['D', '. A4 D5 E5 - F#5'],
  ['A', 'E5 - C#5 B4 - A4'],
  ['B', 'B4 - - . D5 B4'],
  ['F', 'A4 - - - F#4 E4'],
  ['G', 'D4 - F#4/A4 B4 - C#5'],
  ['Da', 'D5 - F#5 E5 - A4'],
  ['Em', 'B4 - F#4 G4 - E4'],
  ['A7', '. E4 A4 B4 - C#5'],

  ['D', 'D5 - A4 F#5 - E5'],
  ['F7', 'C#5 - A#4 E5 - C#5'],
  ['B', 'D5 - F#5 A5 - F#5'],
  ['D7', 'E5 - - - C5 A4'],
  ['G', 'B4 - G4 D5 - E5/F#5'],
  ['F', 'E5 - - A4 - D5'],
  ['Em', 'B4 - A4 F#4 - G4'],
  ['A7', 'A4 - - . . .'],

  ['B', '. F#4 B4 C#5 - D5'],
  ['Fa', 'C#5 - - . A4 F#4'],
  ['G', 'A4 - D5 B4 - A4'],
  ['F', 'F#4 - - . E4/F#4 A4'],
  ['Em', '. B4 D5 G5 - F#5'],
  ['F', 'E5 - C#5 A4 - F#4'],
  ['G', 'G4 - A4 B4 - C#5'],
  ['A7', 'D5 - E5/F#5 A5 - -'],

  ['D', '. A4 D5 E5 - F#5'],
  ['A', 'E5 - F#5 B5 - A5'],
  ['B', 'F#5 - E5 D5 - B4'],
  ['D7', 'E5 - - C5 - A4'],
  ['G', 'B4 - - A4 - D5'],
  ['Gm', 'A4 - Bb4 E5 - D5'],
  ['Da', 'F#4 - A4 E5 - C#5'],
  ['D', 'D5 - - - - -'],

  // Live interlude. The guitar carries a new melody one octave down.
  ['Gd', 'G3 - B3 E4 - D4'],
  ['D', 'F#3 - - . A3 B3'],
  ['C', 'G3 - A3 C4 - B3'],
  ['G', 'A3 - B3 G3 - .'],
  ['B', 'F#3 - A3 D4 E4/F#4 D4'],
  ['Fa', 'C#4 - A3 E4 - C#4'],
  ['E7', 'B3 - E4 F#4 - E4'],
  ['A7', 'C#4 - - A3 - .'],

  ['G', '. D4 G4 A4 - B4'],
  ['F', 'A4 - E4 D4 - F#4'],
  ['Em', 'G4 - B4 D5 - B4'],
  ['D', 'A4 - - . F#4/A4 D5'],
  ['G', 'B4 - A4 G4 - F#4'],
  ['Gm', 'E4 - G4 Bb4 - A4'],
  ['Da', 'F#4 - E4 A4 - E4'],
  ['D', 'D4 - - . . .'],
]
const rubato = [1, 0.985, 0.994, 1.025, 0.975, 0.98, 0.99, 1.04]
const duration = (i) => (120 / 59) * (i === 30 ? 1.22 : i === 31 ? 1.32 : rubato[i % 8])

// Create a tiny, local multisample bank. Each string is a sum of independently
// decaying modes. A damped recurrence avoids millions of per-sample trig calls.
function struckBuffer(ctx, key, guitar) {
  const rate = 24000,
    f = hz(key),
    rand = dice(key)
  const buffer = ctx.createBuffer(1, rate * (guitar ? 4 : 6), rate)
  const data = buffer.getChannelData(0)
  const modes = guitar
    ? [1, 0.48, 0.29, 0.17, 0.05, 0.07, 0.11, 0.074, 0.045, 0.018, 0.017, 0.03, 0.022, 0.013, 0.009]
    : [
        1, 0.56, 0.296, 0.15, 0.165, 0.125, 0.062, 0.048, 0.041, 0.027, 0.011, 0.018, 0.016, 0.013,
        0.012, 0.01,
      ]
  function add(freq, level, life, phase) {
    const w = (2 * Math.PI * freq) / rate,
      r = Math.exp(-1 / (life * rate))
    const a = 2 * r * Math.cos(w),
      b = r * r
    const len = Math.min(data.length, Math.floor(7 * life * rate))
    let prev = (level * Math.cos(phase - w)) / r,
      x = level * Math.cos(phase)
    for (let i = 0; i < len; i++) {
      data[i] += x
      const next = a * x - b * prev
      prev = x
      x = next
    }
  }
  const decay = Math.min(1.7, (guitar ? 0.81 : 1.24) * (350 / f) ** 0.28)
  for (let h = 1; h <= modes.length; h++) {
    const partial = f * h * Math.sqrt(1 + (guitar ? 0.000013 : 0.00016) * (h * h - 1))
    if (partial > 9600) break
    const phase = 0.7 + rand() * 2.5
    let amp = modes[h - 1] * (0.89 + 0.2 * rand())
    if (!guitar && h > 1) amp *= Math.min(1.42, (330 / f) ** 0.28)
    const life = decay / (1 + (h - 1) * (guitar ? 0.35 : 0.56))
    if (!guitar && h <= 5) {
      add(partial * 1.00135, amp * 0.26, life * 0.85, phase + 0.1)
      add(partial * 0.99913, amp * 0.23, life * 1.1, phase - 0.2)
      amp *= 0.51
    }
    add(partial, amp, life, phase)
    add(partial * 1.002, amp * (guitar ? 0.42 : 0.27), 0.025 + 0.025 * rand(), phase)
  }
  // Soft hammer or fingertip noise, plus a short soundboard resonance.
  add(guitar ? 99 : 164, 0.14, 0.027, 0)
  let n = 0
  for (let i = 0; i < data.length; i++) {
    if (i < 3600) {
      n = 0.69 * n + 0.31 * (rand() - 0.5)
      data[i] += n * (guitar ? 0.7 : 0.34) * Math.exp(-i / 490)
    }
    data[i] *= 0.48 * Math.min(1, i / (guitar ? 46 : 108), (data.length - i) / 3000)
  }
  return buffer
}

function band(ctx) {
  const rand = dice(20261211),
    cache = new Map()
  const gain = (value, destination) => {
    const node = ctx.createGain()
    node.gain.value = value
    node.connect(destination)
    return node
  }
  const filter = (type, frequency, q, destination) => {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = frequency
    node.Q.value = q
    node.connect(destination)
    return node
  }
  const master = gain(1, ctx.destination)
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -17
  glue.knee.value = 12
  glue.ratio.value = 2.8
  glue.attack.value = 0.009
  glue.release.value = 0.26
  glue.connect(gain(1.82, master))
  const mix = filter('highpass', 34, 0, glue)

  const hall = ctx.createConvolver()
  const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 3.35), ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    let n = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      n += (0.58 - 0.12 * t) * (2 * rand() - 1 - n)
      data[i] = n * Math.exp(-2.12 * t) * Math.min(1, Math.max(0, (t - 0.029) * 35))
    }
    for (const delay of [0.022, 0.037, 0.057, 0.08, 0.092]) {
      data[Math.floor((delay + rand() * 0.008) * ctx.sampleRate)] += 2.8
    }
  }
  hall.buffer = ir
  hall.connect(filter('highpass', 170, 0, mix))
  const far = gain(0.61, hall)
  far.connect(gain(0.84, mix))
  const near = gain(0.235, hall)
  near.connect(mix)

  function voice(destination, pan) {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    p.connect(destination)
    return gain(0, p)
  }
  function key(t, pitch, level, held, guitar = false, pan = 0) {
    const anchor = Math.round(pitch / 3) * 3
    const id = anchor + (guitar ? 128 : 0)
    if (!cache.has(id)) cache.set(id, struckBuffer(ctx, anchor, guitar))
    const s = ctx.createBufferSource(),
      amp = voice(near, pan)
    s.buffer = cache.get(id)
    s.playbackRate.value = 2 ** ((pitch - anchor) / 12)
    s.detune.setValueAtTime((guitar ? 5 : 1.8) + rand() * 1.5, t)
    s.detune.setTargetAtTime(rand() * 2 - 1, t + 0.007, 0.052)
    const volume = level * (0.94 + rand() * 0.12)
    amp.gain.setValueAtTime(volume, t)
    amp.gain.setTargetAtTime(0, t + held, guitar ? 0.075 : 0.135)
    s.connect(amp)
    s.start(t)
    s.stop(t + held + 1.1)
  }

  function tone(to, freq, t, duration, shape = 'sine') {
    const o = ctx.createOscillator()
    if (typeof shape === 'string') o.type = shape
    else o.setPeriodicWave(shape)
    o.frequency.setValueAtTime(freq, t)
    o.connect(to)
    o.start(t)
    o.stop(t + duration)
    return o
  }
  function bell(t, pitch, level, pan, len = 2.5) {
    const v = voice(far, pan)
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level, t + 0.006)
    v.gain.exponentialRampToValueAtTime(0.00001, t + len)
    const f = hz(pitch)
    tone(v, f, t, len)
    tone(gain(0.34, v), f * 2.003, t, len)
    tone(gain(0.12, v), f * 3.994, t, len)
  }
  const bow = ctx.createPeriodicWave(
    new Float32Array(11),
    Float32Array.from([0, 1, 0.38, 0.32, 0.28, 0.21, 0.15, 0.07, 0.1, 0.04, 0.023]),
  )
  function strings(t, note, level, pan, len) {
    const v = voice(far, pan)
    const body = filter('lowpass', 1200 + rand() * 700, -2, v)
    const end = t + len
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level * 0.6, t + len * 0.26)
    v.gain.linearRampToValueAtTime(level, t + len * 0.72)
    v.gain.linearRampToValueAtTime(level * 0.66, end)
    v.gain.linearRampToValueAtTime(0, end + 0.92)
    for (const part of [-1, 0, 1]) {
      const start = t + rand() * 0.07
      const o = tone(body, hz(note), start, len + 1, bow)
      const offset = part * 7 + rand() * 4 - 2
      for (let x = 0; x < len + 1; x += 0.106 + rand() * 0.01) {
        o.detune.linearRampToValueAtTime(offset + (rand() * 10 + 3) * Math.cos(29 * x), start + x)
      }
    }
  }

  // Two unsynchronised breakers. The position and colour of each crest move
  // independently of the beat. Rain has a separate continuous high-frequency bed.
  const air = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const noise = air.getChannelData(0)
  for (let i = 0; i < noise.length; i++) noise[i] = rand() * 2 - 1
  function breath(t, len, to) {
    const src = ctx.createBufferSource()
    src.buffer = air
    src.loop = true
    src.connect(to)
    src.start(t, rand() * 3.5)
    if (len) src.stop(t + len)
  }
  const rain = gain(0, mix)
  for (const p of [-0.77, 0.77]) {
    const side = voice(rain, p)
    side.gain.value = 0.021
    breath(0, 0, filter('bandpass', 2400, 0.38, side))
  }

  function sea(t, len, level, pan) {
    const v = voice(mix, pan)
    const low = filter('lowpass', 510, -2, v)
    const wash = filter('highpass', 85, -2, low)
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level * 0.65, t + len * 0.32)
    v.gain.linearRampToValueAtTime(level * 0.31, t + len * 0.59)
    v.gain.linearRampToValueAtTime(0, t + len)
    low.frequency.setValueAtTime(450, t)
    low.frequency.exponentialRampToValueAtTime(2150, t + len * 0.34)
    low.frequency.exponentialRampToValueAtTime(390, t + len)
    breath(t, len, wash)
  }
  function call(t, pan, freq, level, contour, brightness = 0) {
    const end = contour.at(-1)[0]
    const v = voice(far, pan)
    v.gain.setValueAtTime(0, t)
    const o = tone(v, freq, t, end)
    const h = tone(gain(brightness, v), freq * 2, t, end)
    for (const [x, ratio, amp] of contour) {
      o.frequency.linearRampToValueAtTime(freq * ratio, t + x)
      h.frequency.linearRampToValueAtTime(2 * freq * ratio, t + x)
      v.gain.linearRampToValueAtTime(level * amp, t + x)
    }
  }
  const gull = [
    [0.05, 0.83, 0.1],
    [0.145, 1, 1],
    [0.31, 0.94, 0.47],
    [0.45, 0.8, 0],
  ]
  const whale = [
    [0.19, 0.88, 0.3],
    [0.8, 1, 1],
    [1.72, 1.01, 0.69],
    [2.63, 0.75, 0.3],
    [3.7, 0.68, 0],
  ]
  const horn = [
    [0.06, 0.96, 0.72],
    [0.12, 1, 0.87],
    [0.26, 1, 0.8],
    [0.33, 0.99, 0.01],
    [0.47, 0.98, 0.01],
    [0.51, 0.985, 0.77],
    [0.61, 1, 1],
    [1.12, 1.001, 0.92],
    [1.39, 1, 0.69],
    [1.58, 0.98, 0],
  ]

  function play(id, t, volume = 1) {
    if (id === 'train') {
      for (const [note, vol] of [
        [69, 0.065],
        [74, 0.05],
        [76, 0.012],
      ]) {
        call(t, -0.38, hz(note), vol * volume, horn, 0.21)
      }
      const steam = voice(near, -0.32)
      steam.gain.setValueAtTime(0, t)
      steam.gain.linearRampToValueAtTime(0.065 * volume, t + 0.14)
      steam.gain.linearRampToValueAtTime(0, t + 1.67)
      breath(t, 1.7, filter('bandpass', 1470, 1.3, steam))
    } else if (id === 'mill') {
      ;[88, 83, 93, 81, 90, 86].forEach((n, j) =>
        bell(t + [0, 0.16, 0.26, 0.51, 0.73, 1.1][j], n, 0.038 * volume, 0.58 - rand() * 0.64),
      )
    } else if (id === 'light') {
      ;[62, 69, 78, 86].forEach((n, j) => bell(t + j * 0.21, n, 0.054 * volume, 0.15, 4))
    } else if (id === 'whale') {
      call(t, 0.27, hz(50), 0.094 * volume, whale, 0.39)
      call(t + 0.7, -0.36, hz(69), 0.022 * volume, whale, 0.08)
    } else if (id === 'stamp' || id === 'click') {
      const stamp = id === 'stamp'
      const v = voice(mix, 0)
      v.gain.setValueAtTime(volume * (stamp ? 0.19 : 0.052), t)
      v.gain.exponentialRampToValueAtTime(0.00001, t + (stamp ? 0.26 : 0.092))
      const wood = tone(v, stamp ? 175 : 748, t, 0.27)
      wood.frequency.exponentialRampToValueAtTime(stamp ? 70 : 460, t + 0.08)
      breath(t, 0.095, filter('lowpass', stamp ? 2800 : 5200, -1, v))
    }
  }

  let sky = false
  function weather(scene, t) {
    rain.gain.setTargetAtTime(scene.rain, t, 0.64)
    if (!sky && scene.finale > 0.055) {
      sky = true
      ;[45, 50, 57, 62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 90].forEach((n, i) => {
        const at = t + 0.068 * i + 0.002 * i * i
        if (i < 8) key(at, n, 0.109, 2.2, true, -0.58 + 0.076 * i)
        else bell(at, n, 0.045, 0.076 * i - 0.58, 4.7)
      })
    } else if (scene.finale < 0.025) sky = false
  }

  function bar(i, t, scene, closing = false) {
    const { night, sunset, rain, finale } = scene
    const [symbol, tune] = score[i],
      c = harmony[symbol]
    const len = duration(i),
      eighth = len / 6,
      j = i % 8
    const song = i < 32,
      solo = i >= 32 && i < 40
    const expression = [1, 1.05, 0.97, 0.88, 0.98, 1.03, 0.96, 0.84][j]
    const lift = [0, 0.35, 0.12, 0.78, 0.05, 0.24][i >> 3]
    const end = i === 31 || i === 47

    // Shifting six- and four-note patterns leave room around the melody.
    const at = (k) => t + eighth * k + rand() * 0.016
    const guitar = 0.149 * (1 - 0.27 * night - 0.19 * rain + 0.16 * sunset)
    const picking = [
      [2, 3, 4, 5, 3, 4],
      [2, 3, 5, 4, 3, 2],
      [1, 3, 4, 2, 5, 3],
      [2, 3, 4, 3, 2, 1],
    ][j % 4]
    key(t, c[0], 0.198 * expression, len * 0.97, false, -0.14)
    key(t + 0.019, c[1], 0.128, end ? 3 : len * 0.71, true, -0.36)
    if (end) {
      ;[2, 3, 5, 4].forEach((k, a) => key(t + 0.05 + a * 0.104, c[k], 0.137, 4, true, -0.32 + a * 0.12))
      key(t + 0.615, c[4] + 12, 0.074, 3.5, false, 0.27)
    } else if (solo) {
      key(at(0.1), c[2], 0.105, len * 0.92, false, -0.24)
      key(at(3), c[4], 0.149, len * 0.61, false, 0.26)
      key(at(4), c[5], 0.113, len * 0.56, false, 0.32)
    } else {
      for (let k = 0; k < 6; k++) {
        if ((k === 5 && i % 3 !== 1) || (k === 2 && j === 3) || (k === 4 && night > 0.8 && !finale))
          continue
        const row = (i === 30 || i === 46) && k >= 3 ? harmony.A7 : c
        const idx = picking[k]
        key(
          at(k) + 0.032,
          row[idx],
          guitar * [1, 0.66, 0.75, 0.83, 0.54, 0.6][k],
          eighth * 3.6,
          true,
          -0.37,
        )
      }
      if (j % 2 === 0 || lift > 0.3) key(at(3), c[1], 0.105, len * 0.55, false, -0.18)
      if (i % 8 === 7 && i !== 23) {
        ;[2, 3, 4].forEach((k, a) => key(at(3 + a * 0.8), c[k], 0.108, 1.25, false, 0.16))
      }
    }

    const notes = tune.split(' ')
    for (let k = 0; k < 6; k++) {
      if (notes[k] === '-' || notes[k] === '.') continue
      let hold = 1
      while (notes[k + hold] === '-') hold++
      const pitches = notes[k].split('/')
      pitches.forEach((name, q) => {
        const n = midi(name),
          start = at(k + q / pitches.length) + 0.018
        const vel =
          (0.26 + 0.055 * (k === 0 || k === 3) + 0.037 * (hold > 1)) * expression * (q ? 0.75 : 1)
        key(
          start,
          n,
          vel * (solo ? 1.13 : 1),
          end ? 5.5 : (eighth * (hold + 0.41)) / pitches.length,
          solo,
          0.135,
        )
        if (n >= 67 && (hold > 1 || k === 0 || k === 3)) {
          bell(start + 0.045, n + 12, 0.003 + night * 0.015 + finale * 0.013, 0.38, 3)
          if (finale > 0.5 && song) key(start + 0.016, n - 12, 0.115, 1.3, false, -0.06)
        }
      })
    }

    const depth = (0.022 + 0.029 * lift + 0.015 * sunset + 0.006 * night + 0.018 * finale) * expression
    if (i > 1 || night > 0.5) {
      const voices = [2, 4, 3]
      voices.forEach((idx, p) => {
        if (p === 2 && lift < 0.2 && sunset < 0.4 && finale < 0.5) return
        strings(
          t + rand() * 0.074,
          c[idx],
          depth * (p === 0 ? 1 : 0.8),
          [0.45, -0.52, 0.06][p],
          len * (closing ? 1.13 : 0.87),
        )
      })
      if ((lift > 0.6 || finale > 0.7) && !end) {
        strings(at(0.18), c[4] + 12, depth * 0.39, 0.32, len * 0.96)
      }
    }

    if (i % 2 === 0) sea(t, 6 + rand() * 2, 0.051 + rain * 0.015, -0.57 + rand() * 0.39)
    if (i % 3 === 0) sea(t + 0.47, 7 + rand(), 0.041, 0.61)
    if ((i === 3 || i === 38) && night < 0.3 && rain < 0.4) {
      call(t + 0.86, 0.65, 1120, 0.007, gull, 0.14)
      call(t + 1.54, 0.52, 1090, 0.0047, gull, 0.16)
    }
  }
  return { bar, weather, play, key, bell, master: master.gain }
}

const day = { night: 0, sunset: 0, rain: 0, finale: 0 }
export function createMusic() {
  let ctx,
    orchestra,
    timer,
    pause,
    next,
    index = 0,
    scene = day,
    muted = false
  function schedule() {
    if (ctx.state === 'closed' || muted) return
    if (next < ctx.currentTime) next = ctx.currentTime + 0.025
    while (next < ctx.currentTime + 0.46) {
      orchestra.bar(index, next, scene)
      next += duration(index)
      index = (index + 1) % score.length
    }
  }
  function start() {
    if (!ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      ctx = new Context()
      orchestra = band(ctx)
      next = ctx.currentTime + 0.12
      orchestra.weather(scene, ctx.currentTime)
      orchestra.master.value = muted ? 0 : 1
      timer = setInterval(schedule, 120)
      schedule()
    }
    if (!muted && ctx.state !== 'running') return ctx.resume()
  }
  function setMuted(value) {
    muted = value
    if (!ctx) return
    clearTimeout(pause)
    orchestra.master.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.048)
    if (muted) pause = setTimeout(() => ctx.suspend(), 300)
    else if (ctx.state !== 'running') ctx.resume()
  }
  function setScene(nextScene) {
    scene = { ...day, ...nextScene }
    if (ctx && !muted) orchestra.weather(scene, ctx.currentTime + 0.008)
  }
  function play(id) {
    if (ctx && !muted) orchestra.play(id, ctx.currentTime + 0.012)
  }
  function dispose() {
    clearTimeout(pause)
    clearInterval(timer)
    if (ctx) ctx.close()
    ctx = null
  }
  return { start, setMuted, setScene, play, dispose }
}

// A single-take arrangement with the lighthouse, whistle and whale as soloists.
export async function renderSong() {
  const rate = 44100,
    seconds = 70
  const ctx = new OfflineAudioContext(2, seconds * rate, rate)
  arrange(ctx)
  return stereoPCM(await ctx.startRendering())
}

export function arrange(ctx, offset = 0) {
  const orchestra = band(ctx)
  let t = 0.43 + offset
  for (let i = 0; i < 32; i++) {
    const scene = {
      ...day,
      sunset: Math.max(0, 1 - Math.abs(i - 15) / 8),
      night: Math.min(1, Math.max(0, (i - 16) / 6)),
      finale: i >= 24 ? 1 : 0,
    }
    orchestra.weather(scene, t)
    orchestra.bar(i, t, scene, i === 31)
    if (i === 7) orchestra.play('train', t + 0.38, 0.65)
    if (i === 15) orchestra.play('light', t + 0.78, 0.51)
    if (i === 22) orchestra.play('whale', t + 0.48, 0.61)
    t += duration(i)
  }
  orchestra.master.setValueAtTime(1, offset + 66)
  orchestra.master.linearRampToValueAtTime(0, offset + 69.85)
}

function stereoPCM(audio) {
  const { length, sampleRate } = audio
  const left = audio.getChannelData(0),
    right = audio.getChannelData(1)
  const bytes = new ArrayBuffer(44 + length * 4)
  const view = new DataView(bytes)
  const word = (offset, s) => [...s].forEach((ch, j) => view.setUint8(offset + j, ch.charCodeAt(0)))
  const dword = (offset, n) => view.setUint32(offset, n, true)
  const short = (offset, n) => view.setInt16(offset, n, true)
  word(0, 'RIFF')
  dword(4, 36 + length * 4)
  word(8, 'WAVE')
  word(12, 'fmt ')
  dword(16, 16)
  short(20, 1)
  short(22, 2)
  dword(24, sampleRate)
  dword(28, sampleRate * 4)
  short(32, 4)
  short(34, 16)
  word(36, 'data')
  dword(40, length * 4)
  let peak = 0.001
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  const norm = (0.88 * 32767) / peak,
    rand = dice(11)
  for (let i = 0; i < length; i++) {
    short(44 + i * 4, Math.round(norm * left[i] + rand() - rand()))
    short(46 + i * 4, Math.round(norm * right[i] + rand() - rand()))
  }
  return new Blob([bytes], { type: 'audio/wav' })
}

// A postcard is a miniature four-bar music box. Hash the whole inscription,
// then voice the strong beats from each chord and connect them pentatonically.
export function inscription(text) {
  let seed = 2166136261
  for (const ch of text.normalize('NFC')) seed = Math.imul(seed ^ ch.codePointAt(0), 16777619)
  const rand = dice(seed),
    pitches = seq('A3 B3 D4 E4 F#4 A4 B4 D5 E5 F#5 A5')
  const changes = rand() < 0.5 ? ['D', 'B', 'G', 'D'] : ['G', 'D', 'A', 'D']
  const notes = []
  let i = 4 + Math.floor(rand() * 4)
  changes.forEach((name, bar) => {
    const chord = harmony[name]
    const hits = rand() > 0.5 ? [0, 2, 3, 5] : [0, 1, 3, 4]
    for (const step of bar === 3 ? [0, 2, 3] : hits) {
      const strong = step % 3 === 0,
        time = (bar * 6 + step) * 0.339 + 0.19
      const options = pitches
        .map((p, idx) => idx)
        .filter(
          (j) =>
            j >= 2 &&
            Math.abs(i - j) <= 3 &&
            (!strong || chord.some((q) => (pitches[j] - q) % 12 === 0)),
        )
      i = options[Math.floor(rand() * options.length)] ?? i
      if (bar === 3 && step === 3) i = 7
      notes.push({ time, pitch: pitches[i], strong })
    }
  })
  return { serial: (seed >>> 0).toString(16).padStart(8, '0').toUpperCase(), changes, notes }
}
export async function renderLetter({ changes, notes }) {
  const rate = 24000,
    ctx = new OfflineAudioContext(2, rate * 10, rate)
  const { key, bell, master } = band(ctx)
  for (const [i, name] of changes.entries()) {
    const chord = harmony[name]
    ;[0, 1, 2, 3, 2, 1].forEach((f, k) =>
      key(0.18 + (i * 6 + k) * 0.339, chord[f], k ? 0.105 : 0.19, 1.7, true, -0.31),
    )
  }
  for (const { time, pitch, strong } of notes) {
    key(time, pitch, strong ? 0.39 : 0.275, 1.8, false, 0.18)
    bell(time + 0.028, pitch + 12, strong ? 0.044 : 0.023, 0.06, 2.36)
  }
  master.setValueAtTime(1, 8.32)
  master.linearRampToValueAtTime(0, 9.97)
  return stereoPCM(await ctx.startRendering())
}
