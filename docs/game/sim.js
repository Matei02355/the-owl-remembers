import { Habits, interruptions, silence } from './distractions.js'
import { Memory, routes } from './brain.js'
import { home, vault, lanes, districts, createMap, dist, limit, laneAt, movePlayer } from './world.js'

export const COOLDOWN = 4.8,
  VEIL = 1.6,
  REACH = 213,
  HALF_ANGLE = 0.43
export const speed = 166
export const modes = { story: 'Story', rush: 'Midnight Rush', daily: 'Daily Challenge', rival: 'Rival Owl' }
const amber = '#ffe3a3',
  teal = '#8dffec',
  red = '#ff8a95'
export function inBeam(o, p) {
  const d = dist(o, p)
  return (
    d < 35 ||
    (d < REACH &&
      Math.cos(o.angle) * (p.x - o.x) + Math.sin(o.angle) * (p.y - o.y) > d * Math.cos(HALF_ANGLE))
  )
}

export class Heist {
  constructor({
    district = 0,
    mode = 'story',
    memory = new Memory(),
    habits = new Habits(),
    seed = 0,
    signal = () => {},
  } = {}) {
    this.district = district
    this.mode = mode
    this.rush = mode === 'rush'
    this.seed = seed
    this.brain = memory
    this.signal = signal
    this.habits = habits
    this.sent = 0
    this.nextPing = 0.62
    this.lost = 0
    this.ignored = 0
    this.phone = null
    this.alert = null
    this.screenTime = 0
    this.map = createMap(district, seed, mode)
    this.t = 0
    this.total = this.rush ? 60 : districts[district].time
    this.left = this.total
    this.state = 'ready'
    this.bank = 0
    this.deliveries = 0
    this.snares = 0
    this.pings = 0
    this.mutes = 0
    this.plumes = 0
    this.events = []
    this.choices = []
    this.frames = []
    this.ticks = 0
    this.unlocked = mode !== 'daily'
    this.last = -1
    this.resetLeg()
    this.record()
  }

  resetLeg() {
    if (this.phone) {
      this.phone = null
      this.nextPing = this.t + 2
    }
    this.fox = { ...home, face: 1, yaw: -0.28, step: 0, moving: false, hidden: false, lift: 0, air: 0 }
    const low = this.mode === 'daily' && this.seed & 1
    this.perch = low ? 2 : 0
    this.owl = { x: 633, y: lanes[this.perch], angle: Math.PI, target: -1, noise: null, watch: 0 }
    this.back = false
    this.stars = 0
    this.bag = 0
    this.opened = 0
    this.jumpWait = 0
    this.veil = 0
    this.cooldown = 0
    this.danger = 0
    this.wasPing = false
    this.startWatch()
  }

  startWatch() {
    const prediction = this.brain.predict({
      back: this.back,
      district: this.district,
      last: this.last,
      noisy: this.wasPing,
      rush: this.rush,
    })
    this.plan = { ...prediction, time: this.t, back: this.back, actual: null }
    this.owl.target = prediction.lane
    this.owl.watch = 0
    this.wasPing = false
  }

  emit(kind, text, color = amber, x = this.fox.x, y = this.fox.y) {
    this.events.push({ kind, text, color, x, y, time: this.t })
    this.signal(kind)
  }

  choose() {
    const lane = laneAt(this.fox.y)
    this.plan.actual = lane
    this.plan.crossedAt = this.t
    this.choices.push(this.plan)
    this.brain.observe(this.plan, lane)
    this.plan.updated = this.brain.predict({
      back: this.back,
      district: this.district,
      last: this.last,
      noisy: this.plan.input[9] !== 0,
      rush: this.rush,
    }).probs[lane]
    this.last = lane
    this.owl.watch = this.t + 2.35
    this.signal('learn')
  }

  pickup(item) {
    item.gone = true
    if (item.kind === 'key') {
      this.unlocked = true
      this.emit('key', 'Vault unlocked', amber, item.x, item.y)
    } else if (item.kind === 'star') {
      this.stars++
      this.plumes++
      const points = this.rush ? 15 * this.stars : 25
      this.bag += points
      this.emit('star', '+' + points, amber, item.x, item.y)
    }
  }

  flight(dt) {
    const o = this.owl,
      t = this.t,
      dir = this.back ? 1 : -1
    let x, y, angle
    if (o.noise && t >= o.noise.until) o.noise = null
    if (o.noise) {
      x = limit(o.noise.x - dir * 90, 465, 735)
      y = o.noise.y
      angle = Math.atan2(o.noise.y - o.y, o.noise.x - o.x)
    } else if (o.target !== -1 && (!o.watch || t < o.watch)) {
      // Intercept the predicted path. The owl stays committed after a feint.
      x = 600 - dir * 26
      y = lanes[o.target]
      angle = (this.back ? 0 : Math.PI) + Math.sin(t * 3) * 0.1
    } else {
      // Patrol blind until the next vault or home bell. No access to fox input.
      const stage = t - this.plan.time + (this.back ? 1 : 0)
      const side = this.back ? 2 - this.perch : this.perch
      x = 610 + Math.cos(stage * 1.35) * 68
      y = lanes[side] + (side === 0 ? 1 : -1) * 372 * (1 - Math.cos(Math.max(0, stage - 2.6) * 0.8)) * 0.5
      angle = (this.back ? 0 : Math.PI) + Math.sin(stage * 1.65) * 0.54
    }
    const l = Math.hypot(x - o.x, y - o.y)
    const step = Math.min(1, (dt * 230) / Math.max(0.0001, l))
    o.x += (x - o.x) * step
    o.y += (y - o.y) * step
    const a = angle - o.angle
    o.angle += limit(Math.atan2(Math.sin(a), Math.cos(a)), -5 * dt, 5 * dt)
  }

  finish(reason) {
    this.state = 'end'
    this.reason = reason
    this.won = reason === 'home' || (reason === 'time' && this.rush && this.deliveries > 0)
    this.record()
    this.signal(this.won ? 'win' : 'loss')
  }

  bankLoot() {
    // A high-value interruption still tempts a player chasing every point.
    this.bonus = this.opened === 0 ? 60 : 0
    const earned = 100 + this.bag + this.bonus + (this.rush ? 0 : Math.ceil(this.left) * 5)
    this.bank += earned
    this.deliveries++
    if (!this.rush) {
      this.finish('home')
      return
    }
    this.emit('bank', 'Banked  +' + earned, teal)
    this.map = createMap(this.district, this.seed + this.deliveries, 'rush')
    this.back = false
    this.bag = 0
    this.stars = 0
    this.opened = 0
    this.startWatch()
  }

  record() {
    const p = this.fox,
      o = this.owl
    this.frames.push({
      t: this.t,
      x: p.x,
      y: p.y,
      face: p.face,
      yaw: p.yaw,
      lift: p.lift,
      air: p.air,
      ox: o.x,
      oy: o.y,
      angle: o.angle,
      step: p.step,
      moving: p.moving,
      hidden: p.hidden,
      danger: this.danger,
      opened: this.phone?.type,
      preview: this.alert?.type,
      lost: this.lost,
      noise: !!o.noise,
      watch: !o.watch || this.t < o.watch,
      left: this.left,
      score: this.bank + this.bag,
      lane: this.plan.lane,
      guess: this.plan.confidence,
      back: this.back,
      veil: this.veil > 0,
      unlocked: this.unlocked,
      collected: this.map.items.reduce((bits, v, i) => bits + (v.gone ? 1 << i : 0), 0),
      banked: this.deliveries,
    })
  }

  // Bounded physics steps keep a dash from clipping through a thin gate.
  step(dt, input) {
    if (this.state === 'end') return
    if (this.state === 'ready') {
      if (!input.x && !input.y && !input.focus && !input.jump) return
      this.state = 'live'
    }
    const count = Math.ceil(dt * 100)
    for (let i = 0; i < count && this.state === 'live'; i++) this.advance(dt / count, input)
  }

  advance(dt, { x = 0, y = 0, focus = false, jump = false }) {
    this.t += dt
    this.left = Math.max(0, this.left - dt)
    this.events = this.events.filter((e) => this.t - e.time < 1.12)
    if (this.left <= 0) {
      this.finish('time')
      return
    }
    this.veil = Math.max(0, this.veil - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (focus && !this.cooldown) {
      this.veil = VEIL
      this.cooldown = COOLDOWN
      this.danger = 0
      if (this.phone || this.alert) silence(this)
      else this.emit('focus', 'Focus', teal)
    }
    interruptions(this)
    if (this.phone) {
      this.screenTime += dt
      x = 0
      y = 0
      jump = false
    }
    const p = this.fox,
      mag = Math.max(1, Math.hypot(x, y))
    const step = (dt * speed * (this.veil > 0 ? 1.37 : 1)) / mag
    this.jumpWait = Math.max(0, this.jumpWait - dt)
    if (jump && !this.jumpWait) {
      p.air = 0.82
      this.jumpWait = 1.65
      this.signal('jump')
    }
    p.air = Math.max(0, p.air - dt)
    p.lift = (206 * p.air * (0.82 - p.air)) / (0.82 * 0.82)
    let drift = 0
    if (this.district === 2 && !this.veil && !p.lift && p.x > 442 && p.x < 758) {
      if (Math.abs(p.y - 159) < 31) drift = 74
      if (Math.abs(p.y - 531) < 31) drift = -74
    }
    const px = p.x,
      py = p.y
    movePlayer(this, x * step + drift * dt, y * step)
    if (x) p.face = Math.sign(x)
    if (x || y) p.yaw = -Math.atan2(y, x)
    const traveled = Math.hypot(p.x - px, p.y - py)
    p.moving = traveled > 0
    p.step += traveled * 0.12
    p.hidden = this.map.shadows.some((s) => dist(s, p) < 28)
    if (this.plan.actual === null && (this.back ? p.x < 802 : p.x > 398)) this.choose()
    for (const obj of this.map.items) {
      if (!obj.gone && dist(obj, p) < 24) this.pickup(obj)
    }
    if (this.left <= 0) {
      this.finish('time')
      return
    }
    this.flight(dt)
    const seen = p.lift < 31 && !p.hidden && this.veil <= 0 && inBeam(this.owl, p)
    if (seen && this.danger === 0) this.signal('warn')
    this.danger = limit(this.danger + dt * (seen ? 1 / 0.52 : -2.7), 0, 1)
    if (this.danger >= 1) {
      if (!this.rush) {
        this.finish('caught')
        return
      }
      this.snares++
      this.left = Math.max(0, this.left - 3)
      this.map = createMap(this.district, this.seed + this.deliveries, 'rush')
      this.resetLeg()
      this.emit('loss', 'Caught  −3s', red)
    }
    if (this.unlocked && !this.back && dist(p, vault) < 48) {
      this.back = true
      this.startWatch()
      this.emit('shard', 'Return home', teal)
    } else if (this.back && dist(p, home) < 49) {
      this.bankLoot()
    }
    if (this.t >= this.ticks) {
      this.record()
      this.ticks = this.t + 0.05
    }
  }

  get badges() {
    if (!this.won || this.mode !== 'story') return 0
    return 1 | (this.pings === 0 ? 2 : 0) | (this.plumes >= 4 ? 4 : 0)
  }

  get forecast() {
    if (this.owl.noise) return 'Ping heard'
    const { lane, confidence } = this.plan
    if (lane === -1 || (this.owl.watch && this.t >= this.owl.watch)) return 'Patrolling'
    return routes[lane] + ' · ' + Math.round(confidence * 100) + '%'
  }
}
