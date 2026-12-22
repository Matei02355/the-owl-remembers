let ctx, master, fan
let on = true
export function audio(enabled) {
  on = enabled
  try {
    if (!ctx && on) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.46
      master.connect(ctx.destination)
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const a = buf.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() - 0.5
      const gen = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter()
      gen.buffer = buf
      gen.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = 411
      fan = ctx.createGain()
      fan.gain.value = 0.001
      gen.connect(filter)
      filter.connect(fan)
      fan.connect(master)
      gen.start()
      for (const f of [54, 81, 109]) {
        const osc = ctx.createOscillator(),
          quiet = ctx.createGain()
        osc.frequency.value = f
        quiet.gain.value = 0.041
        osc.connect(quiet)
        quiet.connect(fan)
        osc.start()
      }
    }
    if (ctx) {
      if (on && ctx.state !== 'running') ctx.resume()
      master.gain.value = on ? 0.46 : 0
    }
  } catch {}
}
export function ambience(hot) {
  if (fan) fan.gain.setTargetAtTime(on ? hot * 0.19 : 0, ctx.currentTime, 0.3)
}
const sounds = {
  buzz: [880, 1320],
  ops: [554, 440, 739],
  click: [137],
  connect: [390, 585],
  open: [413, 510],
  close: [308, 213],
  quiet: [664, 443, 328],
  win: [329, 493, 659],
  dispatch: [830, 554, 880],
  wrong: [150, 117],
  success: [330, 493, 659, 740, 988, 1320],
  fail: [293, 220, 146, 82],
  step: [86],
  tempt: [630, 925, 1244],
  dash: [622, 415, 233],
  siren: [831, 554, 831, 554],
  capture: [311, 466, 622, 932],
  rail: [112, 106, 98, 94, 152, 171, 172, 376],
  swipe: [305],
  heart: [523, 784],
  start: [220, 330, 440],
  stress: [194, 170],
}
export function play(key) {
  if (!ctx || !on || !sounds[key]) return
  const bad = key === 'wrong' || key === 'fail' || key === 'stress',
    step = key === 'step'
  for (const [i, f] of sounds[key].entries()) {
    const t = ctx.currentTime + i * (key === 'success' ? 0.14 : 0.093)
    const o = ctx.createOscillator(),
      v = ctx.createGain()
    o.type = step || bad || key === 'click' ? 'triangle' : 'sine'
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f * (step ? 0.34 : bad ? 0.64 : 1.04), t + 0.075)
    v.gain.setValueAtTime(0.0001, t)
    v.gain.exponentialRampToValueAtTime(step ? 0.13 : bad ? 0.09 : 0.125, t + 0.009)
    v.gain.exponentialRampToValueAtTime(0.0001, t + (step ? 0.126 : key === 'click' ? 0.098 : 0.51))
    o.connect(v)
    v.connect(master)
    o.start(t)
    o.stop(t + 0.54)
  }
}
