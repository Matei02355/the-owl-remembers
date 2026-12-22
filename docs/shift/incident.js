import { distance, waypoint, stations, lineClear } from './floor.js'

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
    this.stride = 0
    this.speed = 2.98
    this.dash = 0
    this.dodges = 0
    this.wind = 0
    this.remaining = 6.9
    this.path = [{ x: 0, z: 0 }, waypoint(stations[3])]
    this.gb = rack.targets[0] >= 64 ? 64 : rack.targets[0] >= 32 ? 32 : 16
  }
  get label() {
    return this.stolen ? 'Recover ' + this.gb + ' GB of RAM' : 'Stop the RAM thief'
  }
  canTag(player) {
    if (this.dash > 0.36 || distance(this, player) > 2.38 || !lineClear(this, player)) return false
    const bearing = Math.atan2(this.x - player.x, player.z - this.z)
    return Math.cos(bearing - player.yaw) > 0.55 || distance(this, player) < 0.75
  }
  escape() {
    // Loop from the uplink, through the cross aisle, around a different
    // bank each lap. Pause at the blind corner, then break for open floor.
    const x = -this.side * 7.32
    this.path = [
      { x: 0, z: 0 },
      { x, z: 0 },
      { x, z: -9.75, rest: true },
      { x: 0, z: -9.75 },
      { x: 0, z: 0 },
      { x: -x, z: 0 },
      { x: -x, z: 9.75, rest: true },
      waypoint(stations[3]),
    ]
    this.side *= -1
  }
  advance(dt, player) {
    this.remaining = Math.max(0, this.remaining - dt)
    this.dash = Math.max(0, this.dash - dt)
    this.wind = Math.max(0, this.wind - dt)
    if (!this.stolen && this.remaining === 0) {
      this.stolen = true
      this.dash = 0
      this.dodges = 1
      this.wind = 0
      this.speed = 3.48
      this.escape()
      return 'stolen'
    }
    if (this.hidden && this.wind > 0) return
    this.hidden = false
    if (!this.path.length && this.stolen) this.escape()
    const near = distance(this, player) < 4.8 && lineClear(this, player)
    let event
    if (near && !this.wind && this.path.length && this.dodges < (this.stolen ? 2 : 1)) {
      if (!this.stolen) {
        // Fake toward one side of the aisle and accelerate past the player.
        const s = player.x > 0 ? -1 : 1
        const flank = { x: s * 1.72, z: Math.min(8.6, Math.max(1.33, this.z + 2.7)) }
        if (lineClear(this, flank)) this.path = [flank, waypoint(stations[3])]
      } else {
        // On a head-on approach, run past a shoulder instead of through
        // the player. Keep both legs of the detour clear of the racks.
        const to = this.path[0],
          dx = to.x - this.x,
          dz = to.z - this.z
        const d = Math.hypot(dx, dz) || 1
        const along = ((player.x - this.x) * dx + (player.z - this.z) * dz) / d
        const side = ((player.z - this.z) * dx - (player.x - this.x) * dz) / d
        if (along > 1 && Math.abs(side) < 1.9) {
          const step = Math.min(d * 0.85, along * 0.52)
          for (const lean of side > 0 ? [-1, 1] : [1, -1]) {
            const turn = {
              x: this.x + (step * dx - lean * dz * 1.86) / d,
              z: this.z + (step * dz + lean * dx * 1.86) / d,
            }
            if (Math.abs(turn.x) > 8.1 || Math.abs(turn.z) > 10) continue
            if (lineClear(this, turn) && lineClear(turn, to)) {
              this.path.unshift(turn)
              break
            }
          }
        }
      }
      this.dash = 0.88
      this.wind = 2.15
      this.dodges++
      event = 'dodge'
    }
    const to = this.path[0]
    if (to) {
      const dx = to.x - this.x,
        dz = to.z - this.z
      const d = Math.hypot(dx, dz)
      this.facing = Math.atan2(dx, dz)
      const u = Math.min(1, ((this.dash ? 6.7 : this.speed) * dt) / Math.max(0.0001, d))
      this.stride += d * u * 4.08
      this.x += dx * u
      this.z += dz * u
      if (u === 1) {
        this.path.shift()
        if (to.rest) {
          this.hidden = true
          this.wind = 1.4
          this.facing = Math.atan2(player.x - this.x, player.z - this.z)
        }
      }
    } else this.facing = 0
    return event
  }
}
