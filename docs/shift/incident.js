import { distance, waypoint, stations } from './floor.js'

// Each chassis takes two DIMMs. Sums of different powers of two have one
// decomposition. The two requirements never compete for the same size.
export class Rack {
  constructor(rng) {
    const pairs = [
      [24, 96],
      [40, 80],
      [72, 48],
    ]
    this.targets = pairs[Math.floor(rng() * pairs.length)].slice()
    if (rng() > 0.5) this.targets.reverse()
    this.sticks = [8, 16, 32, 64, 8, 16]
    for (let i = this.sticks.length - 1; i; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[this.sticks[i], this.sticks[j]] = [this.sticks[j], this.sticks[i]]
    }
    this.picks = []
    this.used = []
    this.mounted = 0
    this.slide = 0
  }
  get target() {
    return this.targets[this.mounted]
  }
  get load() {
    return this.picks.reduce((n, i) => n + this.sticks[i], 0)
  }
  get ready() {
    return this.picks.length === 2 && this.load === this.target
  }
  toggle(i) {
    if (
      this.slide ||
      this.mounted === 2 ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= this.sticks.length ||
      this.used.includes(i)
    )
      return false
    const j = this.picks.indexOf(i)
    if (j >= 0) this.picks.splice(j, 1)
    else if (this.picks.length < 2) this.picks.push(i)
    else return false
    return true
  }
  insert() {
    if (this.slide || !this.ready) return false
    this.slide = 0.001
    return true
  }
  advance(dt) {
    if (!this.slide) return false
    this.slide += dt / 0.82
    if (this.slide < 1) return false
    this.used.push(...this.picks)
    this.picks = []
    this.mounted++
    this.slide = 0
    return true
  }
}

export class Thief {
  constructor(side, rack) {
    this.id = 4
    this.tag = 'RAM'
    this.name = 'RAM thief'
    this.color = '#ff5463'
    this.x = side * 7.1
    this.z = -1.35
    this.yaw = 0
    this.facing = (-side * Math.PI) / 2
    this.stolen = false
    this.side = side
    this.hidden = false
    this.speed = 2.06
    this.path = [{ x: 0, z: 0 }, waypoint(stations[3])]
    this.gb = rack.targets[0] >= 64 ? 64 : rack.targets[0] >= 32 ? 32 : 16
    this.remaining = (distance(this, this.path[0]) + distance(this.path[0], this.path[1])) / this.speed + 1.5
  }
  get label() {
    return this.stolen ? 'Recover ' + this.gb + ' GB of RAM' : 'Stop the RAM thief'
  }
  advance(dt) {
    this.remaining = Math.max(0, this.remaining - dt)
    if (!this.stolen && this.remaining <= 0) {
      this.stolen = true
      this.speed = 2.91
      this.path = [
        { x: 0, z: 0 },
        { x: -this.side * 7.32, z: 0 },
        { x: -this.side * 7.32, z: -8.45 },
      ]
      return true
    }
    const to = this.path[0]
    if (to) {
      const dx = to.x - this.x,
        dz = to.z - this.z
      const d = Math.hypot(dx, dz)
      this.facing = Math.atan2(dx, dz)
      const u = Math.min(1, (this.speed * dt) / Math.max(0.0001, d))
      this.x += dx * u
      this.z += dz * u
      if (u === 1) this.path.shift()
    } else {
      this.facing = 0
      this.hidden = this.stolen
    }
    return false
  }
}
