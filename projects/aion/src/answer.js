// 风铃呼叫澄湾 · A signal across the water
import { hz, instrument, random } from './sound.js'

// Real Morse timing. A dot is four frames at 24 fps. The first three notes are
// the film's C–G–Ab, but the answering station changes the Ab to A natural.
const calls = [
  [3, '-.-. .--', [72, 67, 68, 72, 70, 68, 67], -0.54], // Chengwan
  [7, '..-. .-..', [84, 79, 81, 84, 86, 84, 81, 77], 0.54], // Fengling
]

export function score(ctx) {
  const rand = random(21872530)
  const output = ctx.createGain()
  output.connect(ctx.destination)
  const mix = ctx.createDynamicsCompressor()
  mix.threshold.value = -17
  mix.knee.value = 14
  mix.ratio.value = 2.45
  mix.attack.value = 0.008
  mix.release.value = 0.235
  mix.connect(output)

  const hall = ctx.createConvolver()
  const impulse = ctx.createBuffer(2, 4 * ctx.sampleRate, ctx.sampleRate)
  for (let i = 0; i < 2; i++) {
    const channel = impulse.getChannelData(i)
    let x = 0
    for (let j = 0; j < channel.length; j++) {
      const t = j / ctx.sampleRate
      x += (0.54 / (1 + t)) * (rand() * 2 - 1 - x)
      channel[j] = x * Math.min(1, Math.max(0, (t - 0.023) * 21)) * Math.exp(-1.46 * t)
    }
  }
  hall.buffer = impulse
  hall.connect(mix)
  const origin = ctx.currentTime + 0.14
  function voice(pan, send) {
    const v = ctx.createGain(),
      p = ctx.createStereoPanner()
    p.pan.value = pan
    v.connect(p)
    p.connect(mix)
    if (send) {
      const wet = ctx.createGain()
      wet.gain.value = send
      p.connect(wet)
      wet.connect(hall)
    }
    return v
  }
  function line(param, start, points) {
    param.setValueAtTime(0, start)
    for (const [time, value] of points) param.linearRampToValueAtTime(value, start + time)
  }
  function oscillator(to, t, duration, frequency, shape) {
    const osc = ctx.createOscillator()
    if (shape) osc.setPeriodicWave(shape)
    osc.frequency.value = frequency
    osc.connect(to)
    osc.start(t)
    osc.stop(t + duration)
    return osc
  }

  // Noise floor, drifting tuner, two brief receiver clicks and a broken carrier.
  const noise = ctx.createBuffer(1, 44100, 22050)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * rand() - 1
  for (const pan of [-0.56, 0.56]) {
    const hiss = voice(pan, 0.08)
    const dial = ctx.createBiquadFilter()
    dial.type = 'bandpass'
    dial.Q.value = 0.92
    dial.frequency.setValueAtTime(1450, origin)
    dial.frequency.exponentialRampToValueAtTime(3780, origin + 0.71)
    dial.frequency.exponentialRampToValueAtTime(790, origin + 1.45)
    dial.frequency.exponentialRampToValueAtTime(2250, origin + 2.96)
    dial.connect(hiss)
    line(hiss.gain, origin, [
      [0.21, 0.039],
      [0.62, 0.027],
      [0.659, 0.095],
      [0.73, 0.03],
      [1.31, 0.049],
      [1.36, 0.008],
      [1.43, 0.042],
      [2.32, 0.023],
      [2.38, 0.104],
      [2.53, 0.045],
      [2.98, 0.024],
      [6.75, 0.019],
      [6.83, 0.05],
      [6.87, 0],
      [7.01, 0.027],
      [7.25, 0.012],
      [10.5, 0],
    ])
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    src.connect(dial)
    src.start(origin, rand())
    src.stop(origin + 10.51)
  }
  function tune(time, from, to, length, level, pan) {
    const t = origin + time,
      v = voice(pan, 0.13)
    line(v.gain, t, [
      [0.027, level],
      [length, 0],
    ])
    oscillator(v, t, length, from).frequency.exponentialRampToValueAtTime(to, t + length)
  }
  tune(0.28, 1410, 356, 0.69, 0.015, -0.19)
  tune(1.51, 385, 1275, 0.6, 0.023, 0.12)
  tune(2.37, 2340, 523, 0.46, 0.023, -0.32)
  tune(2.72, 524, 523, 0.15, 0.019, -0.41)

  const wave = (partials) =>
    ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials))
  const carrier = wave([0, 1, 0.22, 0.085, 0.017])
  const beacon = wave([0, 1, 0.46, 0.054, 0.176, 0.029])
  for (const [start, code, tones, pan] of calls) {
    const reply = pan > 0
    let cursor = 0,
      n = 0
    for (const symbol of code) {
      if (symbol === ' ') {
        cursor += 2
        continue
      }
      const t = origin + start + cursor / 6
      const units = symbol === '-' ? 3 : 1,
        length = units / 6
      const v = voice(pan, reply ? 0.71 : 0.09),
        f = hz(tones[n++])
      line(v.gain, t, [
        [0.015, 0.117],
        [length - 0.027, 0.081],
        [length, 0],
      ])
      const o = oscillator(v, t, length, f, reply ? beacon : carrier)
      o.detune.setValueAtTime(reply ? 5 : -12, t)
      o.detune.setTargetAtTime(0, t + 0.005, 0.034)
      if (reply) {
        const glow = voice(0.24, 0.68)
        line(glow.gain, t, [
          [0.024, 0.056],
          [length, 0.021],
          [length + 0.29, 0],
        ])
        oscillator(glow, t, length + 0.3, f * 0.5)
      }
      cursor += units + 1
    }
  }

  // Four bars at 90 bpm. The two stations gradually share a single harmony.
  const bow = wave([
    0, 1, 0.56, 0.38, 0.31, 0.196, 0.135, 0.109, 0.083, 0.094, 0.06, 0.047, 0.045, 0.033, 0.027, 0.023,
  ])
  const pipe = wave([0, 1, 0.43, 0.112, 0.196, 0.041, 0.053])
  function strings(time, note, length, level, pan, attack, tail, low = false) {
    const t = origin + time,
      total = length + tail
    const v = voice(pan, low ? 0.14 : 0.6)
    line(v.gain, t, [
      [attack, level],
      [length, level * 0.76],
      [length + tail * 0.49, level * 0.23],
      [total, 0],
    ])
    for (const part of low ? [0] : [-1, 0, 1]) {
      const start = t + rand() * 0.04
      const o = oscillator(v, start, total, hz(note), low ? pipe : bow)
      const pitch = new Float32Array(Math.ceil(total * 38))
      for (let j = 0; j < pitch.length; j++) {
        const x = start + j / 38
        pitch[j] = part * 8 + (low ? 0.7 : 5.7) * Math.sin((31 + part * 2) * x)
      }
      o.detune.setValueCurveAtTime(pitch, start, total)
    }
  }
  const bank = new Map()
  function key(time, n, level, pan, bell = false) {
    const anchor = Math.round(n / 4) * 4,
      id = anchor + (bell ? 128 : 0)
    if (!bank.has(id)) bank.set(id, instrument(ctx, bell ? 'glass' : 'piano', anchor))
    const src = ctx.createBufferSource(),
      v = voice(pan, bell ? 0.88 : 0.53),
      t = origin + time
    src.buffer = bank.get(id)
    src.playbackRate.value = 2 ** ((n - anchor) / 12)
    v.gain.setValueAtTime(level, t)
    v.gain.setTargetAtTime(0, t + 1.18, 0.24)
    src.connect(v)
    src.start(t)
    src.stop(t + 3.6)
  }

  strings(3.4, 41, 7.61, 0.047, 0, 2.25, 0.96, true)
  strings(7.1, 60, 3.8, 0.034, -0.41, 2.73, 0.89)
  strings(8.6, 69, 2.42, 0.03, 0.43, 2.1, 0.96)
  const lines = [
    [29, 48, 53, 57, 60, 67],
    [38, 46, 53, 58, 62, 69],
    [36, 48, 52, 58, 64, 67],
    [29, 48, 53, 57, 60, 65],
  ]
  for (const [i, chord] of lines.entries()) {
    const start = 11 + (i * 8) / 3
    const end = i === 3,
      length = end ? 1.84 : 2.5
    strings(start, chord[0], length, 0.152, 0, 0.15, end ? 1.91 : 0.55, true)
    key(start, chord[0] + 12, 0.234, -0.18)
    for (let k = 1; k < chord.length; k++) {
      const pan = [-0.51, 0.58, -0.36, 0.28, -0.14][k - 1]
      strings(
        start + k * 0.009,
        chord[k],
        length,
        [0.049, 0.061, 0.082, 0.074][i],
        pan,
        end ? 0.291 : 0.51,
        end ? 2.21 : 0.76,
      )
      if (k < 5) key(start + k * 0.066, chord[k], 0.108, pan)
    }
    if (i === 2) strings(start, 72, length, 0.061, 0.39, 0.56, 0.63)
  }
  for (const [cell, n] of [
    [0, 72],
    [4, 67],
    [6, 69],
    [8, 72],
    [10, 70],
    [12, 69],
    [16, 76],
    [20, 70],
    [22, 72],
    [24, 77],
    [27, 72],
    [28, 65],
  ]) {
    key(11 + cell / 3 + 0.014, n, cell % 8 === 0 ? 0.33 : 0.269, 0.12)
    if (cell % 8 === 0) key(11 + cell / 3, n + 12, 0.063, -0.37, true)
  }
  key(19.97, 84, 0.084, -0.45, true)
  key(20 + 1 / 3, 89, 0.091, 0.42, true)
  output.gain.setValueAtTime(1, origin + 21.48)
  output.gain.linearRampToValueAtTime(0, origin + 23.94)
  return { origin, gain: output.gain }
}

export function answerClock() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  const ctx = new Context({ sampleRate: 44100 })
  if (ctx.state !== 'running') ctx.resume()
  const { origin, gain } = score(ctx)
  const time = () => Math.max(0, ctx.currentTime - origin)
  let closed = false
  function pause(hold) {
    if (!closed) return hold ? ctx.suspend() : ctx.resume()
  }
  function dispose() {
    if (closed) return
    closed = true
    if (ctx.state !== 'running' || time() >= 24) return ctx.close()
    const t = ctx.currentTime,
      level = gain.value
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(level, t)
    gain.linearRampToValueAtTime(0, t + 0.059)
    setTimeout(() => ctx.close(), 95)
  }
  return { time, pause, dispose }
}
