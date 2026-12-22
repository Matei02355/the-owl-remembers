// Learn the cost of a personal alert in each part of a shift. The feed
// optimizes opens. Bit cares about time lost, even after switching apps.
export const places = ['Aisles', 'Repairs', 'Uplink']
export const phases = ['in the aisles', 'during repairs', 'at Uplink']

export class Focus {
  constructor(saved) {
    this.rows = places.map((_, i) => {
      const { seconds, weight } = saved?.[i] ?? {}
      return Number.isFinite(seconds) &&
        Number.isFinite(weight) &&
        weight >= 1 &&
        weight < 7 &&
        seconds >= 0 &&
        seconds <= 90 * weight + 0.001
        ? { seconds, weight }
        : { seconds: 0, weight: 0 }
    })
    this.armed = null
    this.blocks = 0
    this.filtering = false
    this.offerUntil = 0
  }
  // Exponential forgetting lets a new habit overtake an old one. A zero
  // represents a dismissal or successful resistance, never a hidden alert.
  observe(ctx, seconds) {
    const r = this.rows[ctx]
    r.seconds = 0.85 * r.seconds + Math.min(90, seconds)
    r.weight = 0.85 * r.weight + 1
  }
  get plan() {
    let best = null
    this.rows.forEach(({ seconds, weight }, ctx) => {
      // One prior dismissal keeps a single long scroll from dominating.
      const cost = seconds / (1 + weight)
      if (cost >= 0.1 && (!best || cost > best.cost)) best = { ctx, cost }
    })
    return best
  }
}
