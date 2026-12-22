// The owl is learning which *kind* of interruption you tend to open. Use
// one Beta(1,1) prior per category and explore alternatives between guesses.
export const sources = ['Group chat', 'Likes', 'Short clips']
export const validHabits = (h) =>
  Array.isArray(h) &&
  h.length === 6 &&
  h.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 65535) &&
  h.slice(0, 3).every((n, i) => n <= h[i + 3])
export class Habits {
  constructor(saved) {
    this.counts = validHabits(saved) ? saved.slice() : [0, 0, 0, 0, 0, 0]
  }
  get odds() {
    return sources.map((_, i) => (1 + this.counts[i]) / (2 + this.counts[i + 3]))
  }
  get best() {
    const p = this.odds
    return p.indexOf(Math.max(...p))
  }

  observe(i, opened) {
    if (this.counts[i + 3] === 65535) {
      this.counts[i + 3] = 32767
      this.counts[i] = this.counts[i] >> 1
    }
    this.counts[i + 3]++
    if (opened) this.counts[i]++
  }
  save() {
    return this.counts.slice()
  }
}

export function silence(g) {
  if (g.phone) {
    g.phone = null
    g.nextPing = g.t + 3.8
    return
  }
  const alert = g.alert
  if (!alert) return
  g.habits.observe(alert.type, false)
  g.mutes++
  g.left += 2
  g.alert = null
  g.emit('mute', 'Silenced  +2s', '#8dffec')
}
export function checkPhone(g) {
  if (!g.alert || g.state !== 'live' || g.veil > 0) return
  const { type, sequence } = g.alert
  g.habits.observe(type, true)
  g.phone = { type, sequence, depth: 0, opened: g.t }
  g.alert = null
  g.pings++
  g.opened++
  distract(g, 5, 50)
}
function distract(g, cost, points) {
  g.bag += points
  g.lost += Math.min(cost, Math.ceil(g.left))
  g.left = Math.max(0, g.left - cost)
  g.wasPing = true
  g.owl.noise = { x: g.fox.x, y: g.fox.y, until: g.t + 1.6 }
  g.emit('ping', '+' + points + ' pts  −' + cost + 's', '#ff9da7')
  if (!g.left) g.finish('time')
}
export function phoneAction(g, action) {
  if (!g || g.state !== 'live') return
  if (action === 'openPhone') return checkPhone(g)
  if (action === 'dismiss') {
    if (g.alert) {
      g.habits.observe(g.alert.type, false)
      g.alert = null
      g.ignored++
      g.signal('ignore')
    }
    if (g.phone) {
      g.phone = null
      g.nextPing = g.t + 3.8
    }
    return
  }
  if (!g.phone) return
  if (action === 'more' && g.phone.depth < 8) {
    g.phone.depth++
    distract(g, 2, 15)
  }
}
export function interruptions(g) {
  if (g.phone) return
  if (g.alert && g.t >= g.alert.until) phoneAction(g, 'dismiss')
  if (g.t >= g.nextPing && !g.alert) {
    const index = g.sent++
    if (index % 3 === 0) g.bait = g.habits.best
    const type = (g.bait + (index % 3)) % 3
    g.alert = {
      type,
      sequence: index,
      start: g.t,
      until: g.t + 3.8,
      learned: index % 3 === 0 && g.habits.counts[type + 3] !== 0,
    }
    g.nextPing = g.t + 4.9
    if (!g.veil) g.signal('incoming')
  }
  if (g.alert && g.veil > 0) silence(g)
}
