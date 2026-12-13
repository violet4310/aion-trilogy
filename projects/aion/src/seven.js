// 南纬七度 · SEVEN DEGREES SOUTH
// The two scores already share an eighth-note pulse. Here a dotted beat of
// Echo Isle (60 bpm) crosses a quarter beat of Aion (90 bpm) without a splice.
import { hz, instrument, random } from './sound.js'

const sampleRate = 44100,
  duration = 42
export function seven(ctx) {
  const rand = random(1107),
    bank = new Map()
  const output = ctx.createGain()
  output.gain.setValueAtTime(1, 39)
  output.gain.linearRampToValueAtTime(0, 41.94)
  output.connect(ctx.destination)
  const glue = ctx.createDynamicsCompressor()
  glue.threshold.value = -16
  glue.ratio.value = 2.73
  glue.attack.value = 0.008
  glue.knee.value = 13
  glue.release.value = 0.23
  glue.connect(output)
  const mix = ctx.createBiquadFilter()
  mix.type = 'highpass'
  mix.Q.value = -1.2
  mix.frequency.value = 26
  mix.connect(glue)
  const hall = ctx.createConvolver()
  const ir = ctx.createBuffer(2, sampleRate * 4, sampleRate)
  for (let side = 0; side < 2; side++) {
    const data = ir.getChannelData(side)
    let low = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / sampleRate
      low += (0.59 / (1 + t)) * (2 * rand() - 1 - low)
      data[i] = low * Math.max(0, Math.min(1, 22 * (t - 0.024))) * Math.exp(-1.48 * t)
    }
  }
  hall.buffer = ir
  hall.connect(mix)
  const air = ctx.createBuffer(1, 3 * 24000, 24000)
  const white = air.getChannelData(0)
  for (let i = 0; i < white.length; i++) white[i] = rand() * 2 - 1

  function voice(pan, send) {
    const v = ctx.createGain(),
      p = ctx.createStereoPanner(),
      wet = ctx.createGain()
    p.pan.value = pan
    wet.gain.value = send
    v.connect(p)
    p.connect(mix)
    p.connect(wet)
    wet.connect(hall)
    return v
  }
  function envelope(g, t, points) {
    g.setValueAtTime(0, t)
    for (const [offset, value] of points) g.linearRampToValueAtTime(value, t + offset)
  }
  function osc(v, start, len, f, shape) {
    const o = ctx.createOscillator()
    if (shape) o.setPeriodicWave(shape)
    o.frequency.value = f
    o.connect(v)
    o.start(start)
    o.stop(start + len)
    return o
  }
  const wave = (a) => ctx.createPeriodicWave(new Float32Array(a.length), Float32Array.from(a))
  const flute = wave([0, 1, 0.38, 0.07, 0.151, 0.026])
  const bow = wave([
    0, 1, 0.56, 0.34, 0.29, 0.19, 0.138, 0.122, 0.113, 0.089, 0.074, 0.057, 0.061, 0.05, 0.041, 0.029, 0.028,
    0.019, 0.017,
  ])
  const horn = wave([0, 1, 0.85, 0.64, 0.37, 0.31, 0.14, 0.074, 0.044, 0.028, 0.016])
  const organ = wave([0, 1, 0.51, 0.152, 0.184, 0.046, 0.069])
  function call(t, pan, f, level, curve, shape, send = 0.61) {
    const v = voice(pan, send)
    const o = osc(v, t, curve.at(-1)[0], f, shape)
    v.gain.setValueAtTime(0, t)
    o.frequency.setValueAtTime(f, t)
    for (const [x, shift, amp] of curve) {
      o.frequency.linearRampToValueAtTime(f * shift, t + x)
      v.gain.linearRampToValueAtTime(level * amp, t + x)
    }
  }
  function airSweep(t, len, level, pan, from, to, peak, send = 0.39, q = 0.56) {
    const v = voice(pan, send)
    envelope(v.gain, t, [
      [peak * len, level],
      [len, 0],
    ])
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + len)
    filter.connect(v)
    const src = ctx.createBufferSource()
    src.buffer = air
    src.loop = true
    src.connect(filter)
    src.start(t, rand() * 2)
    src.stop(t + len)
  }
  function key(t, n, amp, pan = 0, kind = 'piano', hold = 1.47) {
    const anchor = Math.round(n / 4) * 4,
      id = kind + anchor
    if (!bank.has(id)) bank.set(id, instrument(ctx, kind, anchor))
    const src = ctx.createBufferSource()
    src.buffer = bank.get(id)
    src.playbackRate.value = 2 ** ((n - anchor) / 12)
    src.detune.value = rand() * 1.9 - 0.95
    const v = voice(pan, kind === 'glass' ? 0.78 : kind === 'pulse' ? 0.29 : 0.51)
    v.gain.setValueAtTime(amp * (0.95 + rand() * 0.1), t)
    v.gain.setTargetAtTime(0, t + hold, 0.162)
    src.connect(v)
    src.start(t)
    src.stop(t + hold + 1.34)
  }
  function string(t, n, len, amp, pan, shape = bow, rise = 0.47, release = 0.72) {
    const strings = shape === bow
    const v = voice(pan, shape === organ ? 0.11 : 0.62)
    const end = len + release
    envelope(v.gain, t, [
      [Math.min(len * 0.72, rise), amp],
      [len, 0.81 * amp],
      [len + 0.49 * release, amp * 0.27],
      [end, 0],
    ])
    for (const j of strings ? [-1, 0, 1] : [0]) {
      const start = t + rand() * 0.023
      const o = osc(v, start, end, hz(n), shape)
      const detune = new Float32Array(Math.ceil(36 * end))
      for (let i = 0; i < detune.length; i++) {
        const x = i / 36
        detune[i] =
          j * 8 +
          (strings ? 6.2 : 1) * Math.sin((start + x) * (31 + j * 2.1)) -
          (shape === horn ? 14 * Math.exp(-24 * x) : 0)
      }
      o.detune.setValueCurveAtTime(detune, start, end)
    }
  }
  function thunder(t, root, level) {
    call(
      t,
      0,
      hz(root),
      level,
      [
        [0.007, 2.5, 1],
        [0.046, 1.28, 0.88],
        [0.126, 1, 0.75],
        [0.5, 0.986, 0.17],
        [1.46, 0.94, 0],
      ],
      organ,
      0.13,
    )
    airSweep(t, 0.36, 0.21 * level, 0.08, 3200, 750, 0.064, 0.32)
    airSweep(t, 0.81, 0.72 * level, -0.23, 386, 106, 0.03, 0.36)
    call(
      t + 0.007,
      0.18,
      hz(root + 12),
      0.59 * level,
      [
        [0.008, 1.27, 1],
        [0.043, 1.08, 0.81],
        [0.41, 1, 0],
      ],
      flute,
      0.43,
    )
  }

  // The station gives one position in Morse. --... = 7.
  function radio() {
    airSweep(0, 2.94, 0.047, -0.28, 3300, 1090, 0.19, 0.16)
    airSweep(0.037, 0.74, 0.065, 0.43, 1920, 4170, 0.72, 0.21)
    call(0.09, 0.11, 1480, 0.026, [
      [0.047, 1, 1],
      [0.39, 0.42, 0],
    ])
    for (const [tick, length] of [
      [0, 3],
      [4, 3],
      [8, 1],
      [10, 1],
      [12, 1],
    ]) {
      const d = length * 0.113
      call(
        0.434 + tick * 0.113,
        -0.53,
        hz(79),
        0.137,
        [
          [0.009, 1, 1],
          [d - 0.015, 1, 0.87],
          [d, 1, 0],
        ],
        flute,
        0.14,
      )
    }
    airSweep(1.85, 0.22, 0.09, -0.54, 2140, 1070, 0.27, 0.24)
    key(2.13, 84, 0.049, 0.51, 'glass')
    key(2.93, 79, 0.029, 0.47, 'glass')
  }
  function uplift() {
    for (const side of [-1, 1]) {
      airSweep(9.6, 2.26, 0.145, 0.74 * side, 136, 3100, 0.91)
      airSweep(12 + rand() * 0.03, 3.47, 0.511, 0.67 * side, 278, 62, 0.036, 0.37, 0.31)
      airSweep(12, 0.84, 0.155, 0.51 * side, 4600, 617, 0.046)
      airSweep(12.11, 4.32, 0.136, 0.7 * side, 1110, 138, 0.23)
    }
    call(
      9.58,
      0.08,
      49,
      0.069,
      [
        [0.63, 1, 0.41],
        [1.8, 3.27, 0.9],
        [2.19, 8.37, 0],
      ],
      flute,
    )
    thunder(12, 29, 0.57)
    thunder(12.103, 34, 0.36)
    thunder(12.259, 29, 0.24)
    call(
      12,
      0,
      45,
      0.161,
      [
        [0.23, 0.94, 0.92],
        [1.21, 1, 0.66],
        [3.89, 0.79, 0],
      ],
      organ,
      0.09,
    )
    for (let i = 0; i < 27; i++) {
      const t = 12.07 + rand() * 2.65
      airSweep(
        t,
        0.09 + rand() * 0.17,
        (0.15 * (15 - t)) / 3,
        rand() * 1.66 - 0.83,
        756 + rand() * 2800,
        233,
        0.093,
        0.35,
      )
    }
  }
  function island() {
    // Through the clouds. The pitch of the tiny train's whistle falls away
    // just as the lighthouse and the whale take over in the other channel.
    for (const p of [-1, 1]) {
      airSweep(21.57, 2.47, 0.108, p * 0.71, 237, 4420, 0.92)
      airSweep(24, 1.68, 0.069, p * 0.72, 6170, 1200, 0.036, 0.69)
      airSweep(24.03, 6.26, 0.024, p * 0.69, 1560, 314, 0.4)
      airSweep(34.97, 6.43, 0.025, p * 0.68, 416, 1630, 0.47)
    }
    const whistle = [
      [0.05, 0.92, 0.71],
      [0.119, 1, 0.94],
      [0.24, 0.996, 0.77],
      [0.332, 0.975, 0],
      [0.466, 0.959, 0],
      [0.53, 0.991, 0.87],
      [0.76, 1, 1],
      [1.03, 1, 0.87],
      [1.42, 0.973, 0.65],
      [1.59, 0.946, 0],
    ]
    for (const [n, vol] of [
      [76, 0.144],
      [81, 0.097],
      [85, 0.028],
    ])
      call(26.25, -0.46, hz(n), vol, whistle, flute, 0.71)
    airSweep(26.22, 1.79, 0.096, -0.37, 1860, 930, 0.13, 0.49, 1.2)
    for (let i = 0; i < 13; i++) {
      airSweep(25.93 + i * 0.151, 0.066, 0.023, -0.63 + 0.07 * i, 1230, 310, 0.09)
    }
    for (const [j, n] of [74, 81, 86, 90].entries()) key(30 + j * 0.224, n, 0.157, 0.38, 'glass')
    const whale = [
      [0.17, 0.78, 0.42],
      [0.54, 0.891, 0.76],
      [0.95, 1, 1],
      [1.27, 1.031, 0.88],
      [1.69, 0.981, 0.74],
      [2.02, 0.851, 0.64],
      [2.59, 0.752, 0.48],
      [3.64, 0.58, 0],
    ]
    call(32, 0.35, hz(55), 0.132, whale, flute, 0.83)
    call(32.08, 0.37, hz(67), 0.12, whale, flute, 0.78)
    call(32.54, -0.45, hz(74), 0.057, whale, null, 0.94)
    for (const [i, n] of [45, 50, 57, 62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 90].entries()) {
      key(
        31.73 + 0.066 * i + 0.0018 * i * i,
        n,
        i < 7 ? 0.139 : 0.074,
        -0.65 + i * 0.095,
        i < 7 ? 'piano' : 'glass',
      )
    }
  }

  // Ab/C -> Am/C -> Dm -> Em7 -> A7. The inner voices rise by one
  // semitone while C remains under them, then fall into the island's D major.
  const chords = [
    [29, 48, 53, 56, 60, 67],
    [37, 44, 53, 56, 60, 63],
    [39, 46, 51, 55, 58, 65],
    [29, 48, 53, 56, 60, 67],
    [37, 44, 53, 56, 60, 65],
    [36, 43, 52, 55, 58, 64],
    [29, 48, 53, 56, 60, 65],
    [37, 44, 53, 56, 60, 65],
    [36, 48, 51, 56, 60, 63],
    [38, 45, 53, 57, 62, 65],
    [40, 47, 55, 59, 62, 67],
    [33, 45, 52, 55, 61, 64],
    [38, 45, 54, 57, 62, 64],
    [37, 45, 52, 57, 61, 64],
    [35, 42, 50, 57, 59, 66],
    [30, 45, 50, 57, 62, 66],
    [31, 50, 55, 59, 62, 66],
    [33, 45, 52, 55, 61, 64],
    [38, 45, 54, 57, 62, 64],
    [38, 45, 54, 57, 62, 69],
  ]
  const swell = [
    0.17, 0.22, 0.32, 0.53, 0.67, 0.84, 0.64, 0.29, 0.26, 0.36, 0.57, 0.74, 1, 0.78, 0.76, 0.81, 0.97, 0.88,
    0.38, 0.08,
  ]
  const melody = [
    [
      [0, 72],
      [4, 67],
    ],
    [
      [0, 68],
      [2, 72],
      [4, 70],
    ],
    [
      [0, 68],
      [4, 67],
    ],
    [
      [0, 72],
      [4, 67],
    ],
    [
      [0, 68],
      [2, 72],
      [4, 77],
    ],
    [
      [0, 76],
      [2, 72],
      [3, 67],
    ],
    [],
    [
      [0, 72],
      [4, 67],
    ],
    [
      [0, 68],
      [3, 69],
      [5, 72],
    ],
    [
      [0, 69],
      [2, 74],
      [3, 76],
      [5, 77],
    ],
    [
      [0, 76],
      [2, 71],
      [4, 67],
    ],
    [
      [1, 64],
      [2, 69],
      [3, 71],
      [5, 73],
    ],
    [
      [1, 69],
      [2, 74],
      [3, 76],
      [5, 78],
    ],
    [
      [0, 76],
      [2, 73],
      [3, 71],
      [5, 69],
    ],
    [
      [0, 71],
      [4, 74],
      [5, 71],
    ],
    [
      [0, 69],
      [4, 66],
      [5, 64],
    ],
    [
      [0, 62],
      [2, 66],
      [2.5, 69],
      [3, 71],
      [5, 73],
    ],
    [
      [0, 74],
      [2, 78],
      [3, 76],
      [5, 73],
    ],
    [
      [0, 74],
      [3, 69],
      [4, 64],
    ],
    [
      [0, 66],
      [2, 62],
    ],
  ]

  function measure(i) {
    const c = chords[i],
      t = i * 2,
      end = i === 19
    const focus = i === 13 ? 0.59 : i === 16 ? 0.78 : i === 0 ? 0.68 : 1
    const power = swell[i] * focus
    const len = i === 5 ? 1.59 : i === 8 ? 0.92 : end ? 1.27 : 1.94
    const time = (k) => t + k / 3
    const loud = i >= 11 && i <= 17
    const bass = c[0] < 34 ? c[0] + 12 : c[0]
    string(t, c[0], len, 0.069 + 0.111 * power, 0, organ, 0.149, 0.54)
    key(t, bass, (0.129 + 0.104 * power) * focus, -0.15, 'piano', 2.1)
    for (let k = 1; k < (end ? 4 : 6); k++) {
      const pan = [-0.42, 0.63, -0.61, 0.21, 0.39][k - 1]
      const volume = (0.013 + power * 0.066) * (k === 5 ? 0.73 : 1)
      string(t + k * 0.014, c[k], len, volume, pan, bow, loud ? 0.242 : 0.57, i === 5 ? 0.28 : 0.83)
      if (i === 8)
        string(17 + k * 0.009, c[k] + ([2, 3, 5].includes(k) ? 1 : 0), 0.927, volume, pan, bow, 0.34, 0.74)
    }
    if (i === 8) string(17, 36, 0.94, 0.087, 0, organ, 0.16, 0.72)
    if ((i >= 3 && i <= 5) || (i >= 9 && i <= 17)) {
      const step = power > 0.59 ? 0.5 : 1
      for (let k = 0; k < (i === 5 ? 4.5 : 6); k += step) {
        const row = [2, 4, 3, 5, 4, 3, 2, 4, 5, 3, 4, 2][2 * k]
        const pitch = c[row] + (k % 1 === 0 ? 0 : 12)
        key(
          time(k) + 0.012 * rand(),
          pitch,
          (0.092 + 0.099 * power) * (k % 1 === 0 ? 1 : 0.51),
          -0.38 + 0.13 * Math.cos(k),
          'pulse',
        )
      }
    }
    if (i === 3 || i === 4 || i === 5 || i === 10 || loud) {
      thunder(t, c[0], 0.14 * power + 0.076)
      if (loud) thunder(t + 1, c[0] + 12, 0.14 * power)
    }
    if (i === 3 || i === 11 || i === 15) {
      airSweep(t, 2.07, 0.044, 0.64, 247, 3060, 0.93, 0.47)
    }
    if (loud) {
      string(t + 0.029, c[3] + 12, len, 0.045, -0.37, bow, 0.63)
      key(t + 0.023, c[4] + 12, 0.066, 0.24, 'glass')
    }
    for (const [j, [k, n]] of melody[i].entries()) {
      const length = ((melody[i][j + 1]?.[0] ?? 6) - k) / 3
      const start = time(k) + 0.017 + (i === 0 && k === 0 ? 0.199 : 0)
      const vel = 0.214 + 0.069 * power + (k === 0 ? 0.034 : 0)
      key(start, n, vel * focus, 0.09, 'piano', length + 0.48)
      if (power > 0.51 && length > 0.4) {
        string(start + 0.024, n - 12, length, 0.118 * power, -0.24, horn, 0.118, 0.32)
        string(start + 0.03, n, length, 0.078 * power, 0.34, bow, 0.17, 0.39)
      }
    }
    // The orchestral theme, now transposed, becomes a countermelody under the train.
    if (i === 12 || i === 16) {
      for (const [k, n, d] of [
        [0, 57, 4],
        [4, 52, 2],
        [6, 54, 2],
        [8, 57, 2],
        [10, 55, 2],
      ]) {
        string(time(k), n, d / 3, 0.127, -0.39, horn, 0.19, 0.51)
      }
    }
    if (i === 18) key(36.04, 86, 0.056, 0.46, 'glass')
    if (end) key(38.67, 74, 0.061, 0.249, 'glass', 2.65)
  }
  return function queue(first) {
    if (first === 0) radio()
    if (first === 4) uplift()
    if (first === 8) island()
    for (let i = first; i < Math.min(20, first + 4); i++) measure(i)
  }
}

export async function renderSeven() {
  const ctx = new OfflineAudioContext(2, sampleRate * duration, sampleRate)
  const queue = seven(ctx),
    blocks = []
  for (let i = 0; i < 20; i += 4) {
    if (!i || !ctx.suspend) queue(i)
    else
      blocks.push(
        ctx.suspend(i * 2 - 0.5).then(() => {
          queue(i)
          return ctx.resume()
        }),
      )
  }
  const [render] = await Promise.all([ctx.startRendering(), ...blocks])
  const pcm = new Float32Array(render.length * 2)
  for (let ch = 0; ch < 2; ch++) {
    const data = render.getChannelData(ch)
    for (let i = 0; i < render.length; i++) pcm[2 * i + ch] = data[i]
  }
  return new Blob([pcm])
}
