// Small synthesized bells. Never start the audio device before a user gesture.
const phrases = {
  jump: [392, 528],
  incoming: [880, 1320],
  reply: [647, 965],
  key: [440, 554.37, 659.25, 880],
  start: [293.66, 440, 587.33],
  star: [987.77, 1318.51],
  shard: [587.33, 880, 1174.66, 1479.98],
  ping: [740, 587.33],
  warn: [220, 207.65],
  focus: [392, 587.33, 784],
  mute: [880, 1318.51],
  bank: [523.25, 659.25, 783.99],
  loss: [329.63, 311.13, 220, 146.83],
  win: [293.66, 440, 587.33, 739.99, 880, 1174.66],
}
let ctx
export let enabled = true
export function unlock() {
  if (!enabled) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
  } catch {}
}
export function quiet(muted) {
  enabled = !muted
}
export function sound(event) {
  if (!enabled || !ctx || !phrases[event]) return
  const gap = event === 'loss' ? 0.16 : event === 'win' ? 0.11 : 0.056
  phrases[event].forEach((freq, i) => {
    const t = ctx.currentTime + gap * i
    for (const harmonic of [1, 2.01]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.type = event === 'warn' ? 'triangle' : 'sine'
      osc.frequency.value = freq * harmonic
      osc.connect(gain)
      gain.connect(ctx.destination)
      const peak = harmonic === 1 ? 0.066 : 0.012
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.linearRampToValueAtTime(peak, t + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.78)
      osc.start(t)
      osc.stop(t + 0.8)
    }
  })
}
