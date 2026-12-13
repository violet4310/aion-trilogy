// 时间开花之处 · WHERE TIME FLOWERS
// A four-movement score in F. Every sound, including the room, is synthesised.
// The two timelines share the harmony, but their counterpoints run in opposite directions.

const beat = 2 / 3 // 90 bpm
const bar = 4 * beat
const clamp = (x) => Math.max(0, Math.min(1, x))
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12)
const pitchClass = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const note = (n) => 12 * (1 + Number(n.at(-1))) + pitchClass[n[0]] + (n[1] === 'b' ? -1 : 0)
function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}

// Two pedal registers, three string parts, two colours for the moving figures.
const chords = {
  f: 'F1 C2 F3 Ab3 C4 F4 G4',
  db: 'Db2 Ab2 F3 Ab3 C4 Db4 Eb4',
  ae: 'Eb2 Ab2 Eb3 Ab3 C4 Eb4 Bb4',
  bd: 'D2 Bb2 F3 Bb3 D4 F4 C5',
  eb: 'Eb2 Bb2 G3 Bb3 Eb4 F4 G4',
  ac: 'C2 Ab2 Eb3 Ab3 C4 Eb4 Bb4',
  b: 'Bb1 F2 F3 Bb3 Db4 F4 Ab4',
  c: 'C2 G2 G3 Bb3 C4 E4 G4',
  x: 'F1 C2 F3 C4 F4 G4 C5',
  a: 'Ab1 Eb2 Eb3 Ab3 C4 Eb4 Bb4',
  eg: 'G1 Eb2 G3 Bb3 Eb4 F4 G4',
  fa: 'Ab1 F2 F3 Ab3 C4 F4 G4',
  F: 'F1 C2 F3 A3 C4 F4 G4',
  B: 'Bb1 F2 F3 Bb3 D4 F4 C5',
  FC: 'C2 F2 F3 A3 C4 F4 G4',
  FA: 'A1 F2 F3 A3 C4 F4 G4',
  CG: 'G1 C2 E3 G3 C4 D4 G4',
  d: 'D2 A2 F3 A3 C4 D4 E4',
  g: 'G1 D2 G3 Bb3 D4 F4 A4',
  C: 'C2 G2 G3 C4 E4 G4 A4',
  cm: 'C2 G2 G3 C4 Eb4 G4 Bb4',
  BS: 'Bb1 F2 F3 Bb3 C4 F4 G4',
}
for (const k in chords) chords[k] = chords[k].split(' ').map(note)

// Each row is a bar, eight eighth-note cells. Dashes sustain a note; dots leave space.
const chart = [
  // I · The first sea
  ['f', 'C5 - - . G4 - Ab4 -'],
  ['db', 'C5 - Bb4 - Ab4 - - .'],
  ['ae', 'Eb5 - - . Bb4 - C5 -'],
  ['bd', 'F5 - - C5 - - Bb4 -'],
  ['db', 'Ab4 - . Eb5 - F5 - .'],
  ['eb', 'G5 - - . F5 - Eb5 -'],
  ['f', 'C5 - Bb4 - Ab4 - G4 -'],
  ['ac', 'Eb4 - - . . . . .'],
  // II · The towers and the fire
  ['db', 'F4 - - C5 Eb5 - F5 -'],
  ['eb', 'G5 - Bb5 - F5 - - Eb5'],
  ['f', 'C5 - - G5 - Ab5 G5 -'],
  ['ac', 'Eb5 - C5 - Bb4 - Eb5 -'],
  ['b', 'F5 - - C5 Db5 - - Ab4'],
  ['c', 'G4 - F4 - E4 - - .'],
  ['db', 'F4 - C5 - Db5 - - .'],
  ['c', 'G4 - - . . . . .'],
  // III · Two possible worlds
  ['x', '. . . . . . . .'],
  ['f', '. . . . C5 - - -'],
  ['db', 'Ab4 - . C5 - Eb5 - F5'],
  ['eb', 'G5 - . Bb5 - - - .'],
  ['a', 'Eb5 - - Bb4 - C5 - Eb5'],
  ['eg', 'F5 - G5 - Bb5 - - .'],
  ['f', 'Ab5 - - Eb5 - F5 G5 -'],
  ['db', 'C6 - - Ab5 - Eb5 F5 -'],
  ['b', 'Db5 - - F5 Ab5 - C6 -'],
  ['fa', 'G5 - F5 - C5 - - .'],
  ['db', 'Ab5 - - C6 Bb5 - Ab5 -'],
  ['eb', 'G5 - - F5 Eb5 - G5 -'],
  ['F', 'A5 - C6 - G5 - - .'],
  ['B', 'F5 - - C5 - - . .'],
  ['F', 'C5 - - . G4 - A4 -'],
  ['F', 'F4 - - - - - - -'],
  // IV · After the credits. A quieter, longer variation for the living world.
  ['B', '. D4 - F4 A4 - C5 -'],
  ['FA', 'A4 - - G4 F4 - - .'],
  ['CG', 'E4 - - . G4 - D5 -'],
  ['d', 'C5 - - A4 - - . .'],
  ['B', 'D5 - - A4 - F4 G4 -'],
  ['FC', 'C5 - - F5 - - . .'],
  ['g', 'D5 - . Bb4 A4 - G4 -'],
  ['C', 'E4 - - - . . . .'],
  ['d', '. . A4 - C5 - D5 -'],
  ['FA', 'F5 - - . E5 - C5 -'],
  ['B', 'D5 - A4 Bb4 - - . .'],
  ['g', 'F4 - - . G4 - A4 -'],
  ['db', 'Ab4 - - . C5 - Db5 -'],
  ['ae', 'Eb5 - C5 - Bb4 - - .'],
  ['b', 'F5 - - Db5 C5 - Ab4 -'],
  ['c', 'G4 - - . . . . .'],
  ['f', 'Ab4 - . C5 - G4 - .'],
  ['cm', 'Eb4 - G4 - Bb4 - - .'],
  ['db', 'C5 - - Ab4 F4 - Eb4 -'],
  ['a', 'C4 - - . Bb3 - C4 -'],
  ['b', 'Db4 - - . F4 - Ab4 -'],
  ['ac', 'Bb4 - C5 - Eb5 - Bb4 -'],
  ['db', 'Ab4 - F4 - C5 - - .'],
  ['eb', 'Bb4 - - . . . . .'],
  ['fa', 'C5 - - . Ab4 - C5 -'],
  ['eg', 'Bb4 - Eb5 - G5 - - .'],
  ['db', 'F5 - Ab5 - Eb5 - C5 -'],
  ['ac', 'Bb4 - - Ab4 - - . .'],
  ['BS', 'G4 - - C5 - F5 - C5'],
  ['b', 'Db5 - - . C5 - Ab4 -'],
  ['c', 'G4 - - E4 - G4 - C5'],
  ['c', 'C5 - - - . . . .'],
]
const harmony = (i) => chords[chart[i % chart.length][0]]

// A small bank of resonating bodies. The modes of a stiff string ring at
// slightly more than integral multiples. Each mode has its own decay time.
const rate = 24000
function mode(out, f, amplitude, tau, phase = 0) {
  if (f > rate * 0.43) return
  const w = (2 * Math.PI * f) / rate,
    r = Math.exp(-1 / (tau * rate))
  const a = 2 * r * Math.cos(w),
    b = r * r
  const end = Math.min(out.length, Math.ceil(8 * tau * rate))
  let y = amplitude * Math.sin(phase),
    prev = (amplitude * Math.sin(phase - w)) / r
  for (let i = 0; i < end; i++) {
    out[i] += y
    const next = a * y - b * prev
    prev = y
    y = next
  }
}
function instrument(ctx, name, n) {
  const rand = random(n * 123457)
  const f = hz(n),
    piano = name === 'piano',
    glass = name === 'glass'
  const sample = ctx.createBuffer(1, rate * (piano ? 6 : glass ? 4 : 1.25), rate)
  const out = sample.getChannelData(0)
  if (piano) {
    const spectrum = [
      1, 0.58, 0.3, 0.22, 0.16, 0.15, 0.087, 0.061, 0.062, 0.041, 0.023, 0.029, 0.031, 0.012, 0.018, 0.011,
      0.013, 0.009, 0.011,
    ]
    const ring = Math.min(1.72, 1.36 * (300 / f) ** 0.29)
    spectrum.forEach((v, k) => {
      const m = k + 1,
        partial = f * m * Math.sqrt(1 + 0.000127 * (m * m - 1))
      const amplitude = 0.52 * v * (0.91 + rand() * 0.18) * (k ? Math.min(1.34, (300 / f) ** 0.28) : 1)
      const phase = rand() * 3.5,
        decay = ring / (1 + 0.48 * k)
      mode(out, partial, amplitude * 0.49, decay, phase)
      mode(out, partial * 0.99904, amplitude * 0.24, decay * 1.12, phase - 0.13)
      mode(out, partial * 1.00128, amplitude * 0.27, decay * 0.81, phase + 0.11)
      mode(out, partial * 1.002, amplitude * 0.34, 0.022 + 0.035 * rand(), phase)
    })
    mode(out, 182, 0.083, 0.026)
    let felt = 0
    for (let i = 0; i < 3000; i++) {
      felt += 0.22 * (rand() - 0.5 - felt)
      out[i] += 0.3 * felt * Math.exp(-i / 495)
    }
  } else if (glass) {
    mode(out, f, 0.57, 0.84)
    mode(out, 2.003 * f, 0.15, 0.52)
    mode(out, 2.764 * f, 0.052, 0.31)
    mode(out, 4.001 * f, 0.135, 0.26)
    mode(out, 5.47 * f, 0.025, 0.1)
    mode(out, 8.92 * f, 0.019, 0.086)
  } else {
    // A damped, resonant pluck, halfway between a marimba and a filtered synth.
    for (let h = 1; h <= 13; h++) {
      mode(out, f * h, 0.57 / h, 0.24 / (1 + 0.73 * (h - 1)), 0.14 * h)
    }
    mode(out, f * 2.003, 0.21, 0.128)
    mode(out, f * 4.02, 0.059, 0.078)
    mode(out, f * 7.93, 0.097, 0.036)
  }
  const onset = piano ? 126 : glass ? 95 : 43
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / onset, (out.length - i) / 3100)
  return sample
}

// Tunable membrane and room slap. The downward pitch excursion is steep only
// in the first milliseconds, leaving a clean fundamental for small speakers.
function drumSample(ctx, small) {
  const rand = random(841)
  const root = small ? 103 : 50
  const sample = ctx.createBuffer(1, rate * (small ? 1.5 : 3), rate)
  const out = sample.getChannelData(0)
  let pressure = 0,
    skin = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    pressure += 0.092 * (rand() - 0.5 - pressure)
    skin += 0.48 * (rand() - 0.5 - skin)
    const phase = 2 * Math.PI * (root * t - 0.87 * Math.exp(-t * 18) - 0.55 * Math.exp(-t * 130))
    const strike = Math.sin(phase) * 0.77 * Math.exp(-t * (small ? 7 : 3.5))
    const noise = pressure * 1.7 * Math.exp(-t * 5.1) + skin * 0.99 * Math.exp(-t * 31)
    out[i] = (strike + noise) * Math.min(1, t * 570)
  }
  mode(out, root * 1.503, 0.18, 0.32)
  mode(out, root * 2.04, 0.32, 0.17)
  mode(out, root * 2.47, 0.19, 0.11)
  mode(out, root * 3.612, 0.138, 0.081)
  mode(out, root * 5.33, 0.099, 0.067)
  mode(out, root * 7.61, 0.078, 0.054)
  return sample
}

function orchestra(ctx) {
  const rand = random(19071977),
    samples = new Map(),
    timbres = new Map()
  const volume = (level, to) => {
    const g = ctx.createGain()
    g.gain.value = level
    g.connect(to)
    return g
  }
  const filter = (type, f, q, to) => {
    const b = ctx.createBiquadFilter()
    b.type = type
    b.frequency.value = f
    b.Q.value = q
    b.connect(to)
    return b
  }
  const panned = (to, pan) => {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    p.connect(to)
    return volume(0, p)
  }
  const output = volume(1, ctx.destination)
  const compression = ctx.createDynamicsCompressor()
  compression.threshold.value = -16
  compression.knee.value = 12
  compression.ratio.value = 2.35
  compression.attack.value = 0.006
  compression.release.value = 0.23
  compression.connect(volume(0.89, output))
  const mix = filter('highpass', 26, -0.5, compression)

  // Long diffuse tail, asymmetrical early reflections and two tempo-synced taps.
  const hall = ctx.createConvolver()
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 4.45), ctx.sampleRate)
  for (let side = 0; side < 2; side++) {
    const data = impulse.getChannelData(side)
    let low = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      low += (0.6 / (1 + t)) * (2 * rand() - 1 - low)
      data[i] = low * clamp((t - 0.029) * 18) * Math.exp(-1.48 * t)
    }
    for (const d of [0.026, 0.054, 0.083, 0.114, 0.169]) {
      data[Math.floor(ctx.sampleRate * (d + 0.015 * rand()))] += 3.6
    }
  }
  hall.buffer = impulse
  hall.connect(filter('highpass', 172, 0, mix))
  const near = volume(1, mix),
    stage = volume(0.83, mix),
    sky = volume(0.59, mix)
  near.connect(volume(0.17, hall))
  stage.connect(volume(0.55, hall))
  sky.connect(volume(0.93, hall))
  const echo = volume(1, stage)
  for (const side of [-1, 1]) {
    const tap = ctx.createDelay(2)
    tap.delayTime.value = beat * (side < 0 ? 0.75 : 1.5)
    echo.connect(tap)
    const p = panned(sky, side * 0.79)
    p.gain.value = side < 0 ? 0.33 : 0.215
    tap.connect(filter('lowpass', 3200, -2, p))
  }
  const noise = ctx.createBuffer(1, rate * 3, rate)
  const white = noise.getChannelData(0)
  for (let i = 0; i < white.length; i++) white[i] = rand() * 2 - 1

  function strike(type, n, t, level, pan = 0, hold = 1.5, to = stage) {
    if (level < 0.0002) return
    const drum = type === 'drum' || type === 'tom'
    const root = drum ? (type === 'tom' ? 43 : 31) : Math.round(n / 4) * 4
    const id = type + root
    if (!samples.has(id))
      samples.set(id, drum ? drumSample(ctx, type === 'tom') : instrument(ctx, type, root))
    const v = panned(to, pan)
    v.gain.setValueAtTime(level * (0.948 + rand() * 0.105), t)
    v.gain.setTargetAtTime(0, t + hold, 0.122)
    const source = ctx.createBufferSource()
    source.buffer = samples.get(id)
    source.playbackRate.value = 2 ** ((n - root) / 12)
    source.detune.value = rand() * 2 - 1
    source.connect(v)
    source.start(t)
    source.stop(t + hold + 1.1)
  }
  function rush(t, length, level, pan, start, end, peak = 0.34, to = stage, q = 0.61) {
    const v = panned(to, pan)
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level, t + peak * length)
    v.gain.linearRampToValueAtTime(0, t + length)
    const b = filter('bandpass', start, q, v)
    b.frequency.setValueAtTime(start, t)
    b.frequency.exponentialRampToValueAtTime(end, t + length)
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    source.connect(b)
    source.start(t, rand() * 2)
    source.stop(t + length)
  }

  // Pipe stops, bowed strings, vowel formants and mellow brass. The spectra
  // are band-limited by Web Audio for the note playing, including the vibrato.
  function timbre(name, n) {
    const anchor = Math.round(n / 5) * 5
    const id = name + anchor
    if (timbres.has(id)) return timbres.get(id)
    const f = hz(anchor)
    const re = new Float32Array(49),
      im = new Float32Array(49)
    const form = (h, centre, width) => Math.exp(-((h * f - centre) ** 2) / (2 * width * width))
    for (let h = 1; h < im.length; h++) {
      if (name === 'organ') im[h] = [0, 1, 0.53, 0.19, 0.27, 0.06, 0.07, 0.021, 0.058][h] || 0
      if (name === 'choir')
        im[h] = (0.37 + 2.9 * form(h, 610, 118) + 3.4 * form(h, 1100, 129) + 1.38 * form(h, 2460, 216)) / h
      if (name === 'horn')
        im[h] = ((1.07 + 1.8 * form(h, 470, 196) + 1.33 * form(h, 930, 198)) * Math.exp((-h * f) / 2300)) / h
      if (name === 'bow')
        im[h] =
          ((0.88 + 0.67 * form(h, 640, 175) + 0.86 * form(h, 2540, 630)) * Math.exp((-h * f) / 6300)) /
          h ** 0.82
    }
    const shape = ctx.createPeriodicWave(re, im)
    timbres.set(id, shape)
    return shape
  }
  function sustain(name, n, t, length, level, pan = 0, attack = 0.45, tail = 0.72, to = stage) {
    if (level < 0.0002) return
    const v = panned(to, pan),
      end = t + length
    const onset = Math.min(attack, length * 0.68)
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level, t + onset)
    v.gain.linearRampToValueAtTime(0.78 * level, end)
    v.gain.setTargetAtTime(0, end, tail * 0.21)
    const source = timbre(name, n)
    const ensemble = name === 'bow' || name === 'choir'
    let body = v
    if (name === 'horn' || name === 'bow') {
      const cutoff = filter('lowpass', 1200, -1, v)
      cutoff.frequency.setValueAtTime(1030, t)
      cutoff.frequency.exponentialRampToValueAtTime(name === 'horn' ? 2770 : 4470, t + onset)
      cutoff.frequency.exponentialRampToValueAtTime(1500, end + tail * 0.46)
      body = cutoff
    }
    const amp = volume(ensemble ? 0.54 : 1, body)
    for (let i = 0; i < (ensemble ? 3 : 1); i++) {
      const osc = ctx.createOscillator()
      const start = t + (ensemble ? 0.016 * rand() : 0)
      osc.setPeriodicWave(source)
      osc.frequency.value = hz(n)
      const detune = ensemble ? (i - 1) * 8 + rand() * 3 - 1.5 : 0
      if (ensemble) {
        const duration = length + tail * 1.46
        const wobble = new Float32Array(Math.ceil(duration * 36))
        for (let j = 0; j < wobble.length; j++) {
          const x = (duration * j) / wobble.length
          wobble[j] = detune + Math.sin((28.66 + 2.57 * i) * (x + t)) * (5.6 + 1.92 * Math.sin(4 * x))
        }
        osc.detune.setValueCurveAtTime(wobble, start, duration)
      } else if (name === 'horn') {
        osc.detune.setValueAtTime(-14, start)
        osc.detune.setTargetAtTime(0, start + 0.013, 0.076)
      }
      osc.connect(amp)
      osc.start(start)
      osc.stop(end + tail * 1.46)
    }
  }

  function sweep(t, length, level, pan, from, to, rise) {
    const v = panned(stage, pan)
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level, t + length * rise)
    v.gain.linearRampToValueAtTime(0, t + length)
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(from, t)
    osc.frequency.exponentialRampToValueAtTime(to, t + length)
    osc.connect(v)
    osc.start(t)
    osc.stop(t + length)
  }

  // A place's longitude/identity determines the voicing and its stereo position.
  // The pitches are always drawn from the harmony sounding at the event.
  function event(id, t, c, pitch = 0, amount = 1) {
    const p = clamp(pitch),
      pan = p ? 1.48 * (p - 0.5) : 0
    const local = c[2 + Math.min(4, Math.floor(5 * p))]
    const sound = (name, n, delay, level, x = pan, to = stage) =>
      strike(name, n, t + delay, level * amount, x, 1.4, to)
    if (id === 'tap') {
      sound('pulse', c[4] + 12, 0, 0.047, 0, near)
    } else if (id === 'found') {
      sound('glass', local + 12, 0, 0.106)
      sound('glass', local + 24, 0.14, 0.034)
    } else if (id === 'loss') {
      sweep(t, 0.77, 0.049 * amount, pan, hz(local), hz(local - 12), 0.057)
      sound('pulse', c[2] - 12, 0.32, 0.113)
    } else if (id === 'raise' || id === 'sink') {
      const up = id === 'raise'
      sound('tom', up ? 48 : 42, 0, 0.114, pan, near)
      const low = hz(c[2] - 12),
        high = hz(c[4])
      sweep(t, 0.37, 0.076 * amount, pan, up ? low : high, up ? high : low, 0.11)
      sound('pulse', up ? c[4] : c[2], 0.22, 0.113)
    } else if (id === 'rain') {
      rush(t, 1.82, 0.079 * amount, pan, 6400, 1330, 0.15)
      ;[6, 5, 3, 4, 2, 3, 2].forEach((k, i) =>
        sound('glass', c[k] + (i < 4 ? 24 : 12), 0.096 * i, 0.061 - 0.005 * i, 0.6 - i * 0.19),
      )
    } else if (id === 'forest') {
      rush(t, 0.87, 0.06 * amount, pan, 1340, 5450, 0.28)
      ;[2, 4, 5, 6].forEach((k, i) =>
        sound('pulse', c[k] + 12, i * 0.086, 0.115 - 0.017 * i, pan * 0.6 + i * 0.12, echo),
      )
    } else if (id === 'settle' || id === 'solved') {
      const big = id === 'solved'
      ;[2, 3, 4, 5, 6].forEach((k, i) =>
        sound('piano', c[k] + (i < 2 ? 0 : 12), 0.115 * i, 0.18 - 0.013 * i, 0.22 * i - 0.44, echo),
      )
      sustain('horn', c[2], t + 0.176, big ? 2.3 : 0.82, 0.099 * amount, -0.15, 0.15)
      if (big) {
        sound('drum', c[0], 0, 0.33, 0, near)
        ;[2, 3, 4, 5].forEach((k, i) =>
          sustain('choir', c[k] + 12, t + i * 0.13, 2.85, 0.115 * amount, i * 0.35 - 0.5, 0.83, 1.9, sky),
        )
        sound('glass', c[5] + 24, 0.78, 0.15, 0.17, echo)
      }
    } else if (id === 'comet') {
      sound('drum', 29, 0, 0.48, 0, near)
      sound('tom', 40, 0.084, 0.32, -0.29)
      sound('tom', 36, 0.133, 0.27, 0.38)
      sweep(t, 1.9, 0.16 * amount, 0, 87, 24, 0.025)
      for (const side of [-1, 1]) {
        rush(t + rand() * 0.023, 2.67, 0.42 * amount, 0.63 * side, 290, 42, 0.04, stage, 0.47)
        rush(t, 0.87, 0.119 * amount, 0.44 * side, 4800, 330, 0.036, near)
      }
    } else if (id === 'fork') {
      for (let i = 0; i < 5; i++) {
        sound('glass', c[2 + i] + 12, 0.097 * i, 0.111, 0.16 * i, echo)
        sound('pulse', c[6 - i], 0.097 * i, 0.177, -0.16 * i, echo)
      }
      for (const side of [-1, 1])
        sweep(t, 0.92, 0.043 * amount, 0.78 * side, hz(c[4]), hz(c[4] + 12 * side), 0.12)
    } else if (id === 'rewind') {
      for (const side of [-1, 1]) {
        sweep(t, 1.26, 0.064 * amount, side * 0.55, 92, hz(c[3] + side * 12), 0.81)
        rush(t, 0.95, 0.083 * amount, side * 0.66, 530, 5100, 0.83)
      }
      ;[6, 5, 4, 3, 2].forEach((k, i) =>
        sound('pulse', c[k] + 12, 0.16 * i - 0.012 * i * i, 0.13, 0.3 - i * 0.15),
      )
    } else if (id === 'focus') {
      sound('glass', local + 12, 0, 0.094)
      sound('pulse', local, 0.119, 0.114)
    } else if (id === 'search') {
      ;[2, 4, 5].forEach((k, i) => sound('pulse', c[k] + 12, 0.087 * i, 0.111, 0.34 * i - 0.34, echo))
    }
  }
  const arc = [
    0.08, 0.11, 0.18, 0.23, 0.28, 0.34, 0.39, 0.42, 0.54, 0.61, 0.67, 0.73, 0.77, 0.71, 0.82, 0.94, 0.08,
    0.04, 0.25, 0.58, 0.91, 0.86, 0.89, 0.96, 0.92, 0.95, 0.96, 1, 1, 0.77, 0.24, 0.12, 0.21, 0.25, 0.28,
    0.23, 0.35, 0.4, 0.27, 0.19, 0.11, 0.16, 0.13, 0.21, 0.31, 0.34, 0.47, 0.48, 0.39, 0.45, 0.37, 0.32, 0.44,
    0.48, 0.54, 0.42, 0.51, 0.58, 0.64, 0.59, 0.56, 0.42, 0.31, 0.2,
  ]
  const figures = [
    [2, 4, 5, 3, 4, 6, 3, 5],
    [3, 6, 5, 2, 4, 5, 6, 4],
    [2, 5, 4, 3, 6, 4, 5, 3],
    [2, 4, 3, 6, 3, 5, 2, 4],
  ]

  function conduct(index, t, state, film = false) {
    const i = index % chart.length,
      c = harmony(i)
    const { year, pop, forest, water, stress, stage: age, speed, duality, zoom } = state
    const life = clamp(Math.log1p(Math.max(0, pop) / 17000) / 2.62)
    const suspended = speed === 0
    const shift = film ? 0 : (Math.floor(year / 31) + Math.floor(index / chart.length)) & 3
    const pulse = film ? arc[i] : clamp(0.28 * life + 0.19 * (age / 3) + 0.27 * stress + 0.26 * (speed / 12))
    const power = film
      ? arc[i]
      : clamp(0.14 + 0.42 * arc[i] + 0.32 * pulse + 0.09 * duality) * (suspended ? 0.57 : 1)
    const abyss = film && (i === 16 || i === 17)
    const finale = film && i >= 30
    const split = film ? i >= 20 && i <= 29 : duality
    const wide = film ? i >= 20 && i < 30 : power > 0.64
    const low = film && i === 15
    const len = low ? 1.93 : bar
    const at = (k) => t + (k * beat) / 4
    const bass = film ? 0.088 + power * 0.115 : 0.074 + power * 0.115

    // Octave and fifth pipes establish the planet's gravity. With time stopped
    // only the longer voices and isolated piano notes survive.
    if (!abyss || i === 16) {
      sustain('organ', c[0], t, len, bass, 0, 0.119, 0.55, near)
      sustain('organ', c[1], t + 0.032, len * 0.95, bass * 0.43, 0.04, 0.19, 0.52, near)
      if (power > 0.53) sustain('bow', c[0] + 12, t, len, 0.126, -0.18, 0.28, 0.54)
    }
    if (!abyss) {
      const parts = film && i < 2 ? [2, 3] : [2, 3, 4]
      parts.forEach((k, j) => {
        const onset = t + 0.033 * j
        const dynamics = 0.019 + power * 0.108
        sustain('bow', c[k], onset, len * 0.94, dynamics, [0.62, -0.72, 0.1][j], 0.76 - power * 0.54, 0.82)
      })
      if (power > 0.31 || split) {
        sustain('choir', c[3] + 12, t, bar, 0.024 + power * 0.09, -0.56, 0.75, 1.13, sky)
        sustain('choir', c[4], t + 0.084, len, 0.03 + power * 0.069, 0.62, 0.87, 1.07, sky)
      }
      if (power > 0.53) {
        sustain('organ', c[4], t, len, 0.068, 0.33, 0.26, 0.75)
        sustain('horn', c[2], at(8), beat * 1.77, 0.102 * power, 0.35, 0.26, 0.51)
      }
      if (!film && stress > 0.1) {
        // Low beating cluster only when the biosphere is strained.
        sustain('organ', c[0] + 12.29, t, bar, 0.105 * stress, -0.17, 0.44, 0.48, near)
      }
    }

    // Main theme. In the third movement the piano is joined by horns one
    // octave below, and upper strings take the long notes in a single breath.
    const phrase = chart[i][1].split(' ')
    for (let k = 0; k < 8; k++) {
      if (phrase[k] === '-' || phrase[k] === '.') continue
      let hold = 1
      while (phrase[k + hold] === '-') hold++
      if (!film && (suspended || shift === 1) && k % 2 && hold === 1) continue
      const n = note(phrase[k])
      const offset = at(k * 2) + 0.014 + rand() * 0.016 + (i === 0 && k === 0 ? 0.154 : 0)
      const noteLength = hold * beat * 0.5
      const vel = (0.216 + (hold > 1 ? 0.045 : 0) + (k === 0 ? 0.035 : 0)) * (wide ? 0.73 : 1)
      const lead = shift === 2 && n >= 68 ? n - 12 : n
      strike('piano', lead, offset, vel, 0.127, noteLength + 0.6, wide ? stage : echo)
      if (wide || (!abyss && power > 0.54 && hold > 1)) {
        sustain('horn', n - 12, offset, noteLength, 0.176 * power, -0.23, 0.114, 0.32)
        sustain('bow', n, offset + 0.021, noteLength, 0.149 * power, 0.36, 0.153, 0.4)
      }
      if ((k === 0 || hold > 2) && (split || power < 0.3))
        strike('glass', n + 12, offset + 0.046, 0.049, -0.36, 2.84, sky)
    }

    // A three-three-two accent pattern played against the four-beat grid.
    if (!abyss && !finale && !suspended && (!film || i >= 4)) {
      const figure = figures[(i + shift) % figures.length]
      const stride = pulse > 0.47 ? 1 : pulse > 0.23 ? 2 : 4
      for (let k = 0; k < (low ? 11 : 16); k += stride) {
        const x = (k / stride) % 8,
          idx = figure[x]
        const accent = x === 0 || x === 3 || x === 6
        const level = (0.061 + power * 0.152) * (accent ? 1 : 0.69)
        const start = at(k) + rand() * 0.01
        const pan = split ? -0.49 : 0.33 * Math.sin((k + i) * 0.68)
        strike('pulse', c[idx], start, level, pan, 0.43, near)
        if (split && k % 2 === 0)
          strike('pulse', c[figure[7 - x]] + 12, start + 0.052, 0.122, 0.63, 0.37, stage)
        if (accent && power > 0.48) strike('pulse', c[0] + 12, start, level * 0.85, -0.19, 0.33, near)
      }
      if (!film && forest > 0.16) {
        const n = c[2 + (Math.floor(year) & 3)]
        strike('glass', n + 12, at(10), 0.092 * forest, -0.67, 1.8, echo)
      }
    }
    if (!abyss && !finale && !suspended) {
      if (power > 0.46) {
        const weight = 0.126 + 0.212 * power
        strike('drum', c[0], t, weight, 0, 1.53, near)
        if (i % 2 || wide) strike('tom', c[0] + 12, at(6), weight * 0.89, -0.33, 0.65)
        if (!low) strike('tom', c[0] + 17, at(10), weight * 0.92, 0.29, 0.65)
        if (wide && film) {
          strike('drum', c[0], at(8), weight * 0.72, 0, 1.14, near)
          rush(at(8), 0.38, 0.108, 0.12, 2320, 780, 0.032, stage, 0.32)
          strike('tom', c[0] + 21, at(8) + 0.017, weight * 0.53, 0.17, 0.37)
        }
        if (wide && i % 2) {
          strike('tom', c[0] + 12, at(14), weight * 0.56, -0.35, 0.61)
          strike('tom', c[0] + 17, at(15), weight * 0.43, 0.33, 0.52)
        }
      }
      if (pulse > 0.31 && power > 0.2) {
        for (let k = 2; k < (low ? 10 : 16); k += 4)
          rush(at(k), 0.109, 0.019 + 0.028 * power, k % 8 === 2 ? 0.49 : -0.45, 7500, 2430, 0.047, near, 1.6)
      }
    }
    const surf = film ? 0.014 : 0.01 + 0.034 * water + 0.023 * zoom
    rush(t, bar * 1.71, surf, i % 2 ? 0.66 : -0.66, 350, 1620, 0.58, sky)

    if (film) {
      if (i === 3 || i === 7 || i === 19 || i === 23 || i === 27) {
        for (const side of [-1, 1])
          rush(t, bar * 1.12, i < 7 ? 0.033 : 0.056, 0.65 * side, 320, 5500, 0.89, stage)
      }
      if ([4, 8, 20, 24, 28, 30].includes(i)) {
        for (const side of [-1, 1]) rush(t, 1.98, i < 8 ? 0.04 : 0.077, side * 0.71, 6730, 1160, 0.037, sky)
      }
      if (i === 4) event('found', t, c, 0.41, 0.85)
      if (i === 6) event('found', at(8), c, 0.88, 0.62)
      if (i === 14) {
        for (const side of [-1, 1]) rush(t, bar * 1.91, 0.19, 0.73 * side, 95, 1960, 0.88)
        sweep(t, bar * 1.87, 0.054, -0.15, 48, 431, 0.91)
      }
      if (i === 16) {
        event('comet', t, c, 0.5, 1)
        strike('glass', 84, t + 0.035, 0.103, 0.03, 3.1, echo)
      }
      if (i === 17) {
        strike('drum', 29, t, 0.17, 0, 0.65, near)
        strike('drum', 30, t + 0.35, 0.099, 0, 0.59, near)
      }
      if (i === 18) event('rewind', t, c, 0.5, 0.88)
      if (i === 20) event('fork', t, c, 0.5, 0.94)
      if (i === 28) event('solved', t, c, 0.5, 0.68)
      if (i === 30) strike('piano', 41, t, 0.346, -0.036, 4.5, near)
      if (i === 31) {
        strike('piano', 48, at(4), 0.149, -0.32, 3.5, stage)
        strike('glass', 84, at(12), 0.074, 0.35, 3.6, echo)
      }
    }
  }
  return { conduct, event, output: output.gain }
}

const world = {
  year: 0,
  pop: 10000,
  forest: 0.32,
  water: 0.57,
  stress: 0,
  stage: 0,
  speed: 1,
  duality: 0,
  zoom: 0,
}
export function createSound() {
  let ctx,
    band,
    timer,
    delayedPause,
    next,
    index = 0,
    muted = false
  const state = { ...world },
    previous = new Map()
  const cooldown = {
    found: 0.58,
    loss: 0.74,
    rain: 0.33,
    forest: 0.22,
    raise: 0.15,
    sink: 0.15,
    comet: 0.57,
    search: 0.35,
    rewind: 0.42,
    fork: 0.54,
  }
  function schedule() {
    if (!ctx || muted || ctx.state === 'closed') return
    if (next < ctx.currentTime) next = ctx.currentTime + 0.055
    while (next < ctx.currentTime + 0.44) {
      band.conduct(index++, next, state)
      next += bar
    }
  }
  function start() {
    if (!ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      ctx = new Context()
      band = orchestra(ctx)
      band.output.value = muted ? 0 : 1
      next = ctx.currentTime + 0.14
      timer = setInterval(schedule, 116)
      schedule()
    }
    if (!muted && ctx.state !== 'running') return ctx.resume()
  }
  function setMuted(value) {
    muted = value
    if (!ctx) return
    clearTimeout(delayedPause)
    band.output.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.047)
    if (muted) delayedPause = setTimeout(() => ctx?.suspend(), 365)
    else if (ctx.state !== 'running') ctx.resume()
  }
  function setState(update) {
    Object.assign(state, update)
  }
  function play(id, pitch = 0) {
    if (!ctx || muted) return
    const t = ctx.currentTime + 0.018
    if (t - (previous.get(id) ?? -1) < (cooldown[id] ?? 0.074)) return
    previous.set(id, t)
    const current = Math.max(0, index - 1 - (t < next - bar ? 1 : 0))
    band.event(id, t, harmony(current), pitch)
  }
  function dispose() {
    clearInterval(timer)
    clearTimeout(delayedPause)
    if (ctx) ctx.close()
    ctx = band = null
    index = 0
    previous.clear()
  }
  return { start, setMuted, setState, play, dispose }
}

function ending(output, origin) {
  output.setValueAtTime(1, origin + 85)
  output.linearRampToValueAtTime(0, origin + 89.94)
}

// Synchronise the picture against the sound device, even if the graphics miss
// frames. Suspending the context also freezes every delay and reverb tail.
export function createScoreClock() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  const ctx = new Context({ sampleRate: 44100 })
  if (ctx.state !== 'running') ctx.resume()
  const band = orchestra(ctx)
  const origin = ctx.currentTime + 0.18
  let index = 0,
    paused = false,
    closed = false
  const time = () => Math.max(0, ctx.currentTime - origin)
  function queue() {
    if (paused || closed) return
    while (index < 32 && index * bar < time() + 3.3) {
      band.conduct(index, origin + index * bar, world, true)
      index++
    }
  }
  ending(band.output, origin)
  queue()
  const timer = setInterval(queue, 176)
  function pause(hold) {
    if (closed || paused === hold) return
    paused = hold
    if (hold) return ctx.suspend()
    queue()
    return ctx.resume()
  }
  function dispose() {
    if (closed) return
    closed = true
    clearInterval(timer)
    if (ctx.state !== 'running' || time() >= 90) return ctx.close()
    const t = ctx.currentTime
    const level = band.output.value
    band.output.cancelScheduledValues(t)
    band.output.setValueAtTime(level, t)
    band.output.linearRampToValueAtTime(0, t + 0.066)
    setTimeout(() => ctx.close(), 115)
  }
  return { time, pause, dispose }
}

// Render the prologue, catastrophe, split and final Picardy third using the
// same instruments as the living world. PCM is little-endian with TPDF dither.
export async function renderScore() {
  const sampleRate = 44100,
    length = sampleRate * 90
  const ctx = new OfflineAudioContext(2, length, sampleRate)
  const band = orchestra(ctx)
  // Scheduling a few bars at a time keeps future voices out of the active graph.
  const blocks = []
  for (let start = 0; start < 32; start += 4) {
    const queue = () => {
      for (let i = start; i < start + 4; i++) band.conduct(i, i * bar, world, true)
    }
    if (start === 0 || !ctx.suspend) queue()
    else
      blocks.push(
        ctx.suspend(start * bar - 0.4).then(() => {
          queue()
          return ctx.resume()
        }),
      )
  }
  ending(band.output, 0)
  const [result] = await Promise.all([ctx.startRendering(), ...blocks])
  const left = result.getChannelData(0),
    right = result.getChannelData(1)
  let peak = 0.001
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  const wav = new ArrayBuffer(44 + 4 * length),
    v = new DataView(wav)
  const word = (at, str) => [...str].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  const int = (at, n) => v.setUint32(at, n, true)
  const short = (at, n) => v.setInt16(at, n, true)
  word(0, 'RIFF')
  int(4, 36 + 4 * length)
  word(8, 'WAVE')
  word(12, 'fmt ')
  int(16, 16)
  short(20, 1)
  short(22, 2)
  int(24, sampleRate)
  int(28, 4 * sampleRate)
  short(32, 4)
  short(34, 16)
  word(36, 'data')
  int(40, length * 4)
  const scale = (0.874 * 32767) / peak,
    rand = random(114)
  for (let i = 0; i < length; i++) {
    short(44 + 4 * i, Math.round(scale * left[i] + rand() - rand()))
    short(46 + 4 * i, Math.round(scale * right[i] + rand() - rand()))
  }
  return new Blob([wav], { type: 'audio/wav' })
}

export { hz, instrument, random }
