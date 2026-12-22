import { distance, route, waypoint, stations } from './floor.js'
export const travelSpeed = 3.9,
  repairDuration = 4.25
const typical = [6, 5, 4.2]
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
  recommend(g) {
    const pending = [0, 1, 2].filter((i) => g.status[i] === 1)
    if (g.spent || !pending.length) return null
    let chosen = null,
      alone = null
    const from = sites.map((p) => length(g.player, p) / 4.12)
    for (const helper of [-1, ...pending]) {
      const remote = helper < 0 ? 0 : length(g.bot, sites[helper]) / travelSpeed + repairDuration
      for (const order of orders(pending.filter((i) => i !== helper))) {
        const ends = [0, 0, 0]
        let time = 0,
          last = null
        if (helper >= 0) ends[helper] = remote
        for (const id of order) {
          time += last === null ? from[id] : between[last][id] / 4.12
          time += Math.max(0.65, this.seconds[id] - this.elapsed[id])
          ends[id] = time
          last = id
        }
        time += last === null ? from[3] : between[last][3] / 4.12
        const finish = Math.max(time, remote)
        const batteryRisk = Math.max(0, ends[1] - g.battery / 1.38)
        const heatRisk = Math.max(0, ends[2] - (100 - g.heat) / 1.05)
        const cost = finish + 10 * (heatRisk + batteryRisk)
        if (helper === -1) {
          if (!alone || cost < alone.cost) alone = { finish, cost }
        } else if (!chosen || cost < chosen.cost) chosen = { helper, order, finish, cost }
      }
    }
    // Shutdown penalties rank routes. They are never seconds of work saved.
    chosen.safer = chosen.cost < alone.cost
    chosen.solo = alone.finish
    chosen.gain = Math.max(0, Math.round(alone.finish - chosen.finish))
    chosen.urgent = (chosen.helper === 1 && g.battery < 27) || (chosen.helper === 2 && g.heat > 78)
    return chosen
  }
}
