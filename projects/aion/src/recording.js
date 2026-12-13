// Master all three cues through the same Web Audio graph used in the player.
import { score } from './answer.js'
export { renderSeven } from './seven.js'
export { renderScore } from './sound.js'
export async function renderReply() {
  const rate = 44100
  const ctx = new OfflineAudioContext(2, rate * 25, rate)
  const { origin } = score(ctx),
    start = Math.round(origin * rate)
  const buffer = await ctx.startRendering()
  const pcm = new Float32Array(24 * rate * 2)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < 24 * rate; i++) pcm[2 * i + ch] = data[start + i]
  }
  return new Blob([pcm])
}
