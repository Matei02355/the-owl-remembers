import { validHabits } from './distractions.js'
// Incremental multiclass logistic regression. Freeze features before each
// decision, then learn once, only when the actual crossing is observed.
export const routes = ['North', 'Center', 'South']
const width = 12
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const valid = (m) =>
  !!m &&
  Number.isSafeInteger(m.seen) &&
  m.seen >= 0 &&
  m.seen <= 1e8 &&
  Number.isSafeInteger(m.hits) &&
  m.hits >= 0 &&
  m.hits <= m.seen &&
  Array.isArray(m.w) &&
  m.w.length === 3 * width &&
  m.w.every((v) => Number.isFinite(v) && Math.abs(v) <= 4)

export class Memory {
  constructor(saved) {
    this.w = Array(3 * width).fill(0)
    this.seen = 0
    this.hits = 0
    if (valid(saved)) Object.assign(this, { seen: saved.seen, hits: saved.hits, w: saved.w.slice() })
  }

  predict({ back = false, district = 0, last = -1, noisy = false, rush = false } = {}) {
    // Belief shared across the city plus separate biases for each direction.
    const input = [
      0.48,
      back ? 0 : 1,
      back ? 1 : 0,
      ...[0, 1, 2].map((i) => (district === i ? 0.46 : 0)),
      ...[0, 1, 2].map((i) => (last === i ? 0.58 : 0)),
      noisy ? 0.74 : 0,
      rush ? 0.51 : 0,
      last === -1 ? 0.35 : 0,
    ]
    const scores = routes.map((_, k) => input.reduce((z, x, j) => z + x * this.w[k * width + j], 0))
    const exps = scores.map((s) => Math.exp(s - Math.max(...scores)))
    const probs = exps.map((x) => x / exps.reduce((a, b) => a + b, 0))
    const confidence = Math.max(...probs)
    const lane = confidence >= 0.49 ? probs.indexOf(confidence) : -1
    return { input, probs, confidence, lane }
  }

  observe(prediction, actual) {
    if (!Number.isInteger(actual) || actual < 0 || actual >= 3) throw RangeError('Bad route')
    // One cross-entropy update. Small decay lets a new habit replace an old one.
    this.w = this.w.map((v, i) => {
      const k = Math.floor(i / width)
      const error = (actual === k ? 1 : 0) - prediction.probs[k]
      return clamp(0.96 * v + 0.82 * error * prediction.input[i % width], -4, 4)
    })
    this.seen++
    if (prediction.lane === actual) this.hits++
  }

  save() {
    return { w: this.w.slice(), seen: this.seen, hits: this.hits }
  }
}

export function pack(owl, district, seed, habits) {
  // Binary, versioned and fixed length. Preserve all model weights at full precision.
  const include = validHabits(habits)
  const bytes = new Uint8Array(14 + 3 * width * 8 + (include ? 12 : 0)),
    view = new DataView(bytes.buffer)
  bytes[0] = include ? 2 : 1
  if (include) habits.forEach((v, i) => view.setUint16(302 + i * 2, v))
  bytes[1] = district
  view.setUint32(2, seed)
  view.setUint32(6, owl.seen)
  view.setUint32(10, owl.hits)
  owl.w.forEach((v, i) => view.setFloat64(14 + 8 * i, v))
  return (
    '#owl=' +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '')
  )
}

export function unpack(hash) {
  if (!/^#owl=[A-Za-z0-9_-]{403}(?:[A-Za-z0-9_-]{16})?$/.test(hash)) return null
  try {
    const bytes = Uint8Array.from(atob(hash.slice(5).replaceAll('-', '+').replaceAll('_', '/')), (c) =>
      c.charCodeAt(0)
    )
    if (
      bytes[1] > 2 ||
      !((bytes[0] === 1 && bytes.length === 302) || (bytes[0] === 2 && bytes.length === 314))
    )
      return null
    const v = new DataView(bytes.buffer)
    const saved = {
      seen: v.getUint32(6),
      hits: v.getUint32(10),
      w: Array.from({ length: 3 * width }, (_, i) => v.getFloat64(14 + i * 8)),
    }
    if (!valid(saved)) return null
    const info = { district: bytes[1], seed: v.getUint32(2), saved }
    if (bytes[0] === 2) {
      info.savedHabits = Array.from({ length: 6 }, (_, i) => v.getUint16(302 + 2 * i))
      if (!validHabits(info.savedHabits)) return null
    }
    return info
  } catch {
    return null
  }
}

export function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10)
}
export function seedOf(str) {
  let s = 7
  for (const c of str) s = (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0
  return s
}

export function random(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function daily(key = dayKey()) {
  const seed = seedOf(key),
    district = seed % 3,
    rng = random(seed),
    memory = new Memory()
  for (let n = 0; n < 6; n++) {
    memory.observe(memory.predict({ district, back: n % 2 === 1 }), Math.floor(rng() * 3))
  }
  return { key, seed, district, saved: memory.save() }
}
