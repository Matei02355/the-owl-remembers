import { distance, route, waypoint, stations } from './floor.js'
export const travelSpeed = 3.9,
  repairDuration = 4.25,
  walkSpeed = 4.12,
  batteryDrain = 1.38,
  pumpDrop = 24
export const heatRate = (round, hot, powered) =>
  (hot ? 0.77 : 0.088) + (powered && hot ? 0.28 : 0) + round * 0.068
export const typical = [6, 5, 4.2]
function length(a, b) {
  let x = 0
  for (const p of route(a, b)) {
    x += distance(a, p)
    a = p
  }
  return x
}
const sites = stations.map(waypoint)
const between = sites.map((a) => sites.map((b) => length(a, b)))
function orders(ids) {
  return ids.length < 2
    ? [ids]
    : ids.flatMap((i) => orders(ids.filter((j) => i !== j)).map((tail) => [i, ...tail]))
}
// Integrate the same piecewise rates used by the running hall. Switching
// power on before the pumps accelerates heat. Check the peak *before*
// the coolant drop as well as the time spent walking back to Uplink.
function forecast(g, ends, finish) {
  const [, power, cooling] = ends
  const unpowered = Math.min(power, cooling)
  const before =
    g.heat +
    unpowered * heatRate(g.round, true, false) +
    (cooling - unpowered) * heatRate(g.round, true, true)
  const after = cooling ? Math.max(23, before - pumpDrop) : before
  const peak = Math.max(before, after + (finish - cooling) * heatRate(g.round, false, true))
  const low = g.battery - power * batteryDrain
  const overflow = Math.max(0, peak - 100)
  const deficit = Math.max(0, -low) / batteryDrain
  const risk = low <= 0 ? 'Battery' : peak >= 100 ? 'Heat' : finish >= g.left ? 'Deadline' : ''
  // A viable route always outranks a faster route that shuts down. Never
  // include penalties in player-facing seconds or the claimed time saved.
  return { peak, low, risk, cost: finish + (risk ? 1000 : 0) + 10 * (overflow + deficit) }
}
// Bit learns hands-on repair times from completed human repairs only. It
// compares all team assignments including the option to keep the charge.
export class Planner {
  constructor(saved) {
    this.seconds = typical.map((s, i) =>
      Number.isFinite(saved?.seconds?.[i]) ? Math.min(40, Math.max(0.7, saved.seconds[i])) : s,
    )
    this.count = typical.map((_, i) =>
      Number.isSafeInteger(saved?.count?.[i]) && saved.count[i] > 0 ? saved.count[i] : 0,
    )
    this.elapsed = [0, 0, 0]
  }
  observe(i) {
    if (this.elapsed[i] > 0.12) {
      const alpha = this.count[i] ? 0.38 : 0.66
      this.seconds[i] += alpha * (Math.min(this.elapsed[i], 40) - this.seconds[i])
      this.count[i]++
    }
    this.elapsed[i] = 0
  }
  get save() {
    return { seconds: this.seconds.slice(), count: this.count.slice() }
  }
  remaining(id) {
    return Math.max(0.65, this.seconds[id] - this.elapsed[id])
  }
  recommend(g) {
    return this.compare(g)?.partner ?? null
  }
  compare(g) {
    const pending = [0, 1, 2].filter((i) => g.status[i] === 1)
    if (g.done || g.spent || !pending.length) return null
    const options = []
    const from = sites.map((p) => length(g.player, p) / walkSpeed)
    for (const helper of [-1, ...pending]) {
      let choice = null
      const remote = helper < 0 ? 0 : length(g.bot, sites[helper]) / travelSpeed + repairDuration
      for (const order of orders(pending.filter((i) => i !== helper))) {
        const ends = [0, 0, 0]
        let time = 0,
          last = null
        if (helper >= 0) ends[helper] = remote
        for (const id of order) {
          time += last === null ? from[id] : between[last][id] / walkSpeed
          time += this.remaining(id)
          ends[id] = time
          last = id
        }
        time += last === null ? from[3] : between[last][3] / walkSpeed
        const finish = Math.max(time, remote)
        const stats = forecast(g, ends, finish)
        if (!choice || stats.cost < choice.cost) choice = { helper, order, finish, remote, ...stats }
      }
      options.push(choice)
    }
    const [solo, ...team] = options
    for (const p of team) {
      p.safer = p.cost < solo.cost
      p.solo = solo.finish
      p.soloOrder = solo.order
      p.gain = Math.max(0, Math.round(solo.finish - p.finish))
      p.urgent = (p.helper === 1 && g.battery < 27) || (p.helper === 2 && g.heat > 78)
    }
    const partner = team.reduce((a, b) => (a.cost <= b.cost ? a : b))
    return { options, solo, partner, best: partner.safer ? partner : solo }
  }
}
