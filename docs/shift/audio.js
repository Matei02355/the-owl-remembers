let ctx, master, fan, noise, score
let beat = 0,
  nextBeat = 0,
  mix = -1,
  nextMix = 0,
  chase = false
let on = true
export function audio(enabled) {
  on = enabled
  try {
    if (!ctx && on) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.46
      master.connect(ctx.destination)
      score = ctx.createGain()
      score.gain.value = 0
      score.connect(master)
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      noise = buf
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
      master.gain.setTargetAtTime(on ? 0.46 : 0, ctx.currentTime, 0.012)
    }
  } catch {}
}
function impact(t, freq, len, strength, pan = 0) {
  const n = ctx.createBufferSource(),
    gain = ctx.createGain(),
    tone = ctx.createBiquadFilter()
  n.buffer = noise
  tone.type = 'bandpass'
  tone.frequency.value = freq
  tone.Q.value = 0.85
  gain.gain.setValueAtTime(strength, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
  n.connect(tone).connect(gain)
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    gain.connect(p).connect(master)
  } else gain.connect(master)
  n.start(t, Math.random())
  n.stop(t + len)
}
// An arpeggiator follows the shift. Schedule a short lookahead on the
// audio clock, without leaving an interval running in a background tab.
function note(t, key, length, level, type = 'sine') {
  const osc = ctx.createOscillator(),
    envelope = ctx.createGain()
  osc.type = type
  osc.frequency.value = 440 * 2 ** ((key - 69) / 12)
  envelope.gain.setValueAtTime(0.0001, t)
  envelope.gain.exponentialRampToValueAtTime(level, t + 0.024)
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(envelope).connect(score)
  osc.start(t)
  osc.stop(t + length + 0.01)
}
const bass = [40, 36, 43, 38],
  sequence = [0, 7, 12, 16, 19, 12, 7, 14]
export function ambience(hot, g, music = true) {
  if (!fan) return
  const now = ctx.currentTime
  const enabled = on && music && g?.started && !g.done && !g.free
  const hunting = !!g?.hunting
  const level = enabled
    ? g.phone?.screen === 'clip'
      ? 0
      : g.chat || g.phone?.screen === 'chat'
        ? 0.21
        : g.silent && !hunting
          ? 0.54
          : 1
    : 0
  if (mix !== level || now >= nextMix || !g) {
    fan.gain.setTargetAtTime(on ? hot * 0.19 : 0, now, 0.18)
    score.gain.setTargetAtTime(level, now, 0.085)
    nextMix = now + 0.2
    mix = level
  }
  if (!enabled || level === 0) {
    nextBeat = 0
    return
  }
  if (nextBeat < now - 0.06 || hunting !== chase) {
    nextBeat = now + 0.016
    beat = 0
    chase = hunting
  }
  const quick = hunting || g.left < 13 || g.battery < 18 || g.heat > 85
  while (nextBeat < now + 0.115) {
    const i = beat % 8,
      chord = Math.floor(beat / 8) % 4,
      root = bass[chord]
    const t = Math.max(nextBeat, now + 0.004)
    if (!i || i === 4 || (quick && i % 2 === 0))
      note(t, root, quick ? 0.42 : 1.55, quick ? 0.094 : 0.08, 'triangle')
    if (!i && !quick) note(t, root + 7, 2.1, 0.035)
    if (quick || i % 3 !== 1) {
      let step = sequence[i]
      if (step === 16 && chord === 0) step = 15
      note(t, root + 12 + step, quick ? 0.34 : 1.16, i % 2 ? 0.025 : 0.035)
    }
    beat++
    nextBeat += quick ? 0.201 : 0.348
  }
}
export function footfall(g) {
  if (!ctx || !on || !g.hunting || g.thief.hidden || !g.thief.path.length || g.dist > 13) return
  const bearing = Math.atan2(g.thief.x - g.player.x, g.player.z - g.thief.z) - g.player.yaw
  impact(ctx.currentTime, 1650, 0.1, 0.32 / (1 + g.dist * 0.35), Math.sin(bearing))
}
const sounds = {
  buzz: [880, 1320],
  ops: [554, 440, 739],
  click: [137],
  drop: [392, 523],
  perfect: [659, 988, 1318],
  valve: [442, 330],
  breaker: [97],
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
  const now = ctx.currentTime
  if (key === 'breaker' || key === 'rail') {
    impact(now, 535, 0.105, 0.5)
    impact(now + 0.058, 1560, 0.09, 0.26)
  }
  if (key === 'valve') impact(now, 3700, 0.52, 0.17)
  if (key === 'connect') impact(now, 2400, 0.081, 0.21)
  if (key === 'step') impact(now, 520, 0.135, 0.16)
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
