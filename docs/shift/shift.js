import { Loops } from './loops.js'
import { Focus, phases } from './focus.js'
import { Rack, Thief } from './incident.js'
import {
  Planner,
  travelSpeed,
  repairDuration,
  walkSpeed,
  pumpDrop,
  heatRate,
  batteryDrain,
} from './dispatch.js'
import { clamp, walk, rand, distance, stations, waypoint, route } from './floor.js'
export const modeNames = { shift: 'Night shift', daily: 'Daily run', endless: 'Overtime' }
export const sources = ['Group chat', 'Clips', 'Arcade']
export const datestr = () => new Date().toISOString().slice(0, 10)
export const jobs = stations.map((s) => s.name)
function shuffle(list, rng) {
  const copy = list.slice()
  for (let n = list.length; n > 1; n--) {
    const j = Math.floor(rng() * n)
    ;[copy[n - 1], copy[j]] = [copy[j], copy[n - 1]]
  }
  return copy
}
// Contextual UCB bandit. The feed learns which type of notification earns
// an open while walking, at a workbench, or on the last leg of a run.
export class Feed {
  constructor(data) {
    this.rows = Array.from({ length: 3 }, (_, k) =>
      Array.from({ length: 3 }, (_, i) => {
        const [hits, n] = Array.isArray(data?.[k]?.[i]) ? data[k][i] : []
        return Number.isSafeInteger(hits) && Number.isSafeInteger(n) && n >= hits && hits >= 0 && n <= 100000
          ? [hits, n]
          : [0, 0]
      }),
    )
  }
  odds(ctx) {
    return this.rows[ctx].map(([hits, n]) => (hits + 1) / (n + 2))
  }
  choose(ctx) {
    const sum = this.rows[ctx].reduce((n, b) => n + b[1], 0)
    const values = this.odds(ctx).map(
      (p, i) => p + 0.26 * Math.sqrt(Math.log(2 + sum) / (1 + this.rows[ctx][i][1])),
    )
    return values.indexOf(Math.max(...values))
  }
  observe(ctx, index, open) {
    const row = this.rows[ctx][index]
    row[1]++
    row[0] += Number(open)
    if (row[1] >= 100000) {
      row[0] >>= 1
      row[1] >>= 1
    }
  }
}
function makeBoard(rng, round, daily) {
  const pool = shuffle([0, 1, 2], rng)
  if (pool.every((a, i) => i === a)) pool.reverse()
  const weights = shuffle([10, 20, 40, 80], rng)
  const masks = [3, 5, 6, 7, 9, 10, 11, 12, 13, 14]
  const pattern = masks[Math.floor(rng() * masks.length)]
  const watts = weights.reduce((a, b, i) => a + (pattern & (1 << i) ? b : 0), 0)
  return {
    pool,
    codes: daily || round > 0 ? shuffle([3, 5, 6, 7, 9, 10, 11, 12, 13, 14], rng).slice(0, 3) : null,
    links: [],
    wire: null,
    weights,
    watts,
    load: 0,
    levels: shuffle([0.31, 0.68, 0.49, 0.79], rng),
    pumps: 0,
    need: daily ? 3 : round >= 2 ? 3 : 2,
    span: Math.max(0.09, 0.161 - 0.013 * round - (daily ? 0.026 : 0)),
    gauge: 0,
    phase: 0,
  }
}
export class Shift {
  constructor({
    mode = 'shift',
    seed = Date.now(),
    day = datestr(),
    memory,
    profile,
    focus,
    signal = () => {},
  } = {}) {
    this.mode = mode
    this.day = day
    this.daily = mode === 'daily'
    this.endless = mode === 'endless'
    this.seed = this.daily ? Number(day.replaceAll('-', '')) : seed
    this.rng = rand(this.seed)
    this.feed = new Feed(this.daily ? null : memory)
    this.focus = new Focus(this.daily ? null : focus)
    this.appTime = { chat: 0, clip: 0, game: 0 }
    this.planner = new Planner(this.daily ? null : profile)
    this.signal = signal
    this.total = 0
    this.round = 0
    this.player = { x: 0, z: 7.55, yaw: 0, pitch: -0.032, speed: 0, step: 0, sprint: 0 }
    this.bot = { x: 1.37, z: 5.4 }
    this.done = null
    this.t = 0
    this.started = false
    this.heat = this.daily ? 54 : 39
    this.battery = 100
    this.left = this.daily ? 61 : 90
    this.opened = 0
    this.voluntary = 0
    this.pulls = 0
    this.resisted = 0
    this.nextPull = 0
    this.messages = 0
    this.loops = new Loops()
    this.lost = 0
    this.ignored = 0
    this.blocked = 0
    this.high = 0
    this.points = 0
    this.silent = 0
    this.cooldown = 0
    this.chat = false
    this.phone = null
    this.alert = null
    this.sent = 0
    this.buzzAt = 2.1
    this.bonusAt = 14.6
    this.lastBait = null
    this.active = null
    this.combos = 0
    this.mistakes = 0
    this.bestCombo = 0
    this.servers = 0
    this.saved = 0
    this.recovered = 0
    this.newBoard()
  }
  newBoard() {
    this.planner.elapsed.fill(0)
    this.status = [1, 1, 1, 0]
    this.panel = -1
    this.task = null
    this.spent = false
    this.order = this.daily || this.round > 0 ? shuffle([0, 1, 2], this.rng) : [0, 1, 2]
    this.board = makeBoard(this.rng, this.round, this.daily)
    this.serial = this.order[0]
    this.rack = new Rack(this.rng)
    this.shiftMarks = { opens: this.opened, errors: this.mistakes, saves: this.saved }
    this.thief = null
    this.secured = false
  }
  get hunting() {
    return this.thief && this.panel < 0
  }
  get canCatch() {
    return !!this.thief && this.thief.canTag(this.player)
  }
  catchThief() {
    if (!this.canCatch || this.phone || this.chat || this.done || this.panel >= 0) return false
    const { stolen, gb } = this.thief
    this.thief = null
    this.secured = true
    if (stolen) this.recovered++
    else this.saved++
    this.points += stolen ? 100 : 250
    this.pulse('capture', stolen ? gb + ' GB recovered · +100' : 'RAM saved · +250')
    return true
  }
  get target() {
    if (this.hunting) return this.thief
    return stations[this.serial]
  }
  get dist() {
    return distance(this.player, this.target)
  }
  get nearby() {
    const p = this.player
    return stations.findIndex((s) => distance(p, s) < 2.97)
  }
  get power() {
    return this.board.weights.reduce((n, w, i) => n + (this.board.load & (1 << i) ? w : 0), 0)
  }
  get window() {
    return this.board.levels[this.board.pumps]
  }
  get amount() {
    return this.status.filter((v) => v === 2).length
  }
  get context() {
    if (this.panel === 3) return 2
    if (this.panel !== -1) return 1
    return this.serial === 3 && !this.hunting ? 2 : 0
  }
  selectNext() {
    if (this.status.slice(0, 3).every((n) => n === 2)) this.status[3] = 1
    this.serial = this.order.find((i) => this.status[i] === 1) ?? 3
  }
  setTarget(i) {
    if (this.status[i] !== 1) return false
    this.serial = i
    return true
  }
  pulse(kind, message = '') {
    this.signal(kind, message)
  }
  autoQuiet(enable = !this.focus.armed) {
    const f = this.focus
    if (this.done || this.phone) return ''
    const plan = f.armed ?? f.plan
    if (f.blocks || (enable && !plan)) {
      const note = f.blocks
        ? 'Bit already used Auto Quiet this shift.'
        : 'Bit needs a distracting alert to learn from first.'
      this.pulse('click', note)
      return note
    }
    f.armed = enable ? plan : null
    f.offerUntil = 0
    const note = f.armed ? 'Auto Quiet armed · Personal pings ' + phases[f.armed.ctx] : 'Auto Quiet off'
    this.pulse('click', note)
    return note
  }
  quiet(byBit = false) {
    if (this.done || this.cooldown > 0) return false
    this.silent = 18
    this.cooldown = 29
    this.focus.filtering = byBit
    if (this.alert && !this.alert.work) this.dismiss(true)
    const resume = this.phone && this.phone.engaged ? this.resumeTask() : ''
    if (this.phone) this.closePhone()
    this.focus.offerUntil = 0
    this.pulse(
      'quiet',
      byBit ? 'Bit blocked a ping · Work only 18s' : resume ? 'Quiet 18s · ' + resume : 'Work only · 18s',
    )
    return true
  }
  dismiss(filtered = false) {
    const a = this.alert
    if (!a) return
    if (!a.work) {
      this.feed.observe(a.ctx, a.index, false)
      this.focus.observe(a.ctx, 0)
      if (filtered) this.blocked++
      else this.ignored++
      this.pulse('dismiss')
    }
    this.alert = null
  }
  ping(work = false) {
    if (this.alert || this.phone) return
    const ctx = this.context
    // Bet the existing Quiet charge once per shift. Lock the target when
    // the player arms it. Never spend the charge on an Ops offer.
    if (!work && !this.cooldown && this.focus.armed?.ctx === ctx) {
      this.focus.armed = null
      this.focus.blocks++
      this.blocked++
      this.quiet(true)
      return
    }
    if (!work && this.silent > 0) {
      this.blocked++
      if (this.focus.filtering) this.focus.blocks++
      this.pulse('filtered')
      return
    }
    const index = work ? 3 : this.feed.choose(ctx)
    // An ignored preview can take over the screen. Quiet and the dismiss
    // control prevent that. Never force a work alert or an in-flight install.
    // Sample both takeovers, then favour the distraction the feed picked.
    const stack = this.pulls < 2 ? this.pulls === 1 : index === 2 || (index === 0 && this.pulls % 2 === 1)
    const auto = !work && this.t >= this.nextPull ? (stack ? 'game' : 'clip') : null
    if (auto) this.nextPull = this.t + 15
    this.alert = { work, index, ctx, at: this.t, n: this.sent++, auto }
    if (!work) {
      const row = this.feed.rows[ctx][index]
      this.lastBait = { ctx, index, p: this.feed.odds(ctx)[index], seen: row[1] }
    }
    this.pulse(work ? 'ops' : 'buzz')
  }
  check() {
    const a = this.alert
    if (!a || this.done || this.chat || this.phone || this.rack.slide) return
    this.alert = null
    if (a.work) {
      this.heat = Math.max(24, this.heat - 12)
      this.pulse('win', 'Ops accepted · −12°C')
      return
    }
    this.feed.observe(a.ctx, a.index, true)
    this.lastBait.open = true
    this.openPhone(a.index, false, null, a)
  }
  pullIn() {
    const a = this.alert
    if (!a?.auto || this.chat || this.rack.slide || this.silent || this.done || this.phone) return
    this.alert = null
    this.pulls++
    this.openPhone(a.auto === 'game' ? 2 : 1, false, a)
  }
  engage() {
    const a = this.phone?.forced
    if (!a || this.phone.engaged) return
    this.phone.engaged = true
    this.opened++
    this.feed.observe(a.ctx, a.index, true)
    this.lastBait.open = true
    this.pulse('engage')
  }
  openPhone(index = 1, manual = false, forced = null, origin = forced) {
    if (this.done || this.phone || this.chat || this.rack.slide) return false
    this.started = true
    if (manual) {
      this.voluntary++
      if (this.alert && !this.alert.work) this.dismiss()
    }
    this.pulse(forced ? 'tempt' : 'open')
    if (!forced) this.opened++
    this.phone = {
      forced,
      origin,
      startLost: this.lost,
      engaged: !forced,
      index,
      thread: this.messages % 4,
      started: this.t,
      screen: index === 2 ? 'game' : index === 1 ? 'clip' : 'chat',
      count: 0,
      blocks: [{ x: 32, w: 36 }],
      x: 0,
      dir: 1,
      perfect: 0,
      offcut: null,
      over: false,
      direction: 0,
    }
    if (index === 1) {
      this.loops.savedId = null
      this.loops.next()
    }
    return true
  }
  openApp(screen) {
    if (!this.phone || this.phone.screen === screen || !['chat', 'game', 'clip'].includes(screen)) return
    this.engage()
    this.phone.screen = screen
    if (screen === 'clip' && this.loops.cursor < 0) this.loops.next()
    this.phone.direction = 0
    this.pulse('click')
  }
  swipe(dir) {
    if (this.phone?.screen !== 'clip' || !this.loops.next(dir)) return
    this.engage()
    this.phone.direction = dir
    this.pulse('swipe')
  }
  learnPhone() {
    const { origin, startLost, engaged } = this.phone
    if (!origin) return
    this.focus.observe(origin.ctx, engaged ? this.lost - startLost : 0)
    if (engaged && !this.cooldown && !this.focus.armed && !this.focus.blocks && this.focus.plan)
      this.focus.offerUntil = this.t + 5.2
  }
  // Read the live board on return. Bit or the thief can change the next
  // objective while the phone is open.
  resumeTask() {
    const b = this.board
    if (this.panel === 0) {
      if (b.wire === null) return b.links.length + '/3 cables linked'
      const label = b.codes ? b.codes[b.wire].toString(2).padStart(4, '0') : 'ABC'[b.wire]
      return 'Cable ' + label + ' selected'
    }
    if (this.panel === 1) return this.power + (b.revealed ? '/' + b.watts : '') + ' kW set'
    if (this.panel === 2) return 'Lock pump ' + (b.pumps + 1) + ' of ' + b.need
    if (this.panel === 3) {
      const r = this.rack
      return r.ready ? 'Install server ' + (r.mounted + 1) : r.load + '/' + r.target + ' GB fitted'
    }
    if (this.thief) return this.thief.stolen ? 'Recover ' + this.thief.gb + ' GB' : 'Catch the RAM thief'
    if (this.serial === 3) {
      if (this.task) return 'Meet Bit at Uplink'
      return this.rack.mounted === 2 ? 'Send the backup' : 'Install server ' + (this.rack.mounted + 1)
    }
    return 'Head to ' + jobs[this.serial]
  }
  closePhone() {
    if (!this.phone) return
    const elapsed = this.t - this.phone.started
    const resisted = !this.phone.engaged
    this.learnPhone()
    if (resisted) {
      this.resisted++
      const a = this.phone.forced
      this.feed.observe(a.ctx, a.index, false)
    }
    this.phone = null
    this.buzzAt = this.t + 5.4
    this.pulse(
      'close',
      resisted
        ? this.opened === (this.openedAtRound || 0)
          ? 'Resisted · quiet bonus intact'
          : 'Resisted · back to work'
        : elapsed >= 1
          ? elapsed.toFixed(1) + 's away · ' + this.resumeTask()
          : '',
    )
  }
  more() {
    const p = this.phone
    if (!p) return
    this.engage()
    if (p.screen === 'game') {
      if (p.over) {
        p.over = false
        p.blocks = [{ x: 32, w: 36 }]
        p.x = 0
        p.dir = 1
        p.perfect = 0
        p.offcut = null
        return
      }
      const last = p.blocks.at(-1)
      const delta = p.x - last.x
      const exact = Math.abs(delta) <= Math.min(1.7, last.w * 0.24)
      const x = exact ? last.x : Math.max(p.x, last.x)
      const w = exact ? last.w : last.w - Math.abs(delta)
      p.perfect = exact ? p.perfect + 1 : 0
      p.offcut = exact
        ? null
        : {
            x: w < 1 ? p.x : delta < 0 ? p.x : last.x + last.w,
            w: w < 1 ? last.w : Math.abs(delta),
            dir: Math.sign(delta),
          }
      if (w < 1) {
        p.over = true
        this.pulse('wrong')
        return
      }
      p.blocks.push({ x, w })
      p.dir = p.blocks.length % 2 ? -1 : 1
      p.x = p.dir > 0 ? 0 : 100 - w
      if (p.blocks.length - 1 > this.high) {
        this.high = p.blocks.length - 1
        this.points += 25
      }
      this.pulse(exact ? 'perfect' : 'drop')
    } else if (p.screen === 'clip') this.swipe(1)
    else {
      p.count++
      if (p.count === 1) this.messages++
      if (p.count >= 2) this.openApp('clip')
      this.pulse('open')
    }
  }
  interact() {
    if (this.done || this.phone || this.chat) return false
    if (this.panel >= 0) {
      this.panel = -1
      this.pulse('close')
      return
    }
    if (this.catchThief()) return true
    const id = this.nearby
    if (id < 0) {
      this.pulse(
        'notice',
        this.thief
          ? this.thief.dash > 0.36
            ? 'Wait for his dodge to end'
            : 'Get closer · face the thief'
          : 'Walk up to a numbered station',
      )
      return false
    }
    if (this.status[id] !== 1) {
      this.pulse(
        'notice',
        this.status[id] === 2
          ? 'System online'
          : this.status[id] === 3
            ? 'Bit is working here'
            : 'Restore all three systems first',
      )
      return false
    }
    if (id === 3) {
      if (!this.secured) {
        this.pulse('notice', 'Catch the RAM thief first · R to track')
        return false
      }
      if (this.rack.mounted === 2) return this.upload()
    }
    this.serial = id
    this.panel = id
    this.buzzAt = Math.min(this.buzzAt, this.t + 1.86)
    this.pulse('open')
    return true
  }
  mount() {
    if (this.done || this.panel !== 3 || this.phone || this.chat || !this.secured || this.rack.slide)
      return false
    if (!this.rack.insert()) {
      this.pulse('notice', 'Fit two sticks totalling ' + this.rack.target + ' GB')
      return false
    }
    this.pulse('rail')
    return true
  }
  error(why) {
    this.mistakes++
    this.combos = 0
    this.heat += 3
    this.pulse('wrong', why + ' · +3°C')
    if (this.heat >= 100) this.finish('heat')
  }
  solve(value) {
    if (this.panel < 0 || this.done || this.phone || this.chat) return false
    const b = this.board
    if (this.panel === 3) {
      if (this.rack.toggle(value)) this.pulse('click')
      return
    }
    if (this.panel === 0) {
      if (!Number.isInteger(value) || value < 0 || value > 5) return
      if (value < 3) {
        b.wire = b.links.includes(value) ? null : value
        this.pulse('click')
        return
      }
      const match = b.pool[value - 3]
      if (b.wire === null || b.links.includes(match)) return
      if (b.wire !== match) {
        this.error(b.codes ? 'Signal mismatch · check the bits' : 'Wrong port · find ' + 'ABC'[b.wire])
        return
      }
      b.links.push(match)
      b.wire = null
      if (b.links.length < 3) {
        this.pulse('connect')
        return
      }
    } else if (this.panel === 1) {
      if (!Number.isInteger(value) || value < 0 || value > 3) return
      b.load ^= 1 << value
      this.pulse('breaker')
      if (this.power > b.watts) {
        const over = this.power - b.watts
        b.load = 0
        this.error('Tripped · ' + over + ' kW over')
        return
      }
      if (this.power !== b.watts) return
    } else {
      if (Math.abs(b.gauge - this.window) > b.span) {
        this.error('Pressure too ' + (b.gauge < this.window ? 'low' : 'high'))
        return
      }
      this.pulse('valve')
      b.pumps++
      if (b.pumps < b.need) {
        this.pulse('connect')
        return
      }
    }
    this.complete(this.panel, false)
    return true
  }
  complete(i, remote) {
    this.status[i] = 2
    this.justFixed = { id: i, at: this.t }
    if (this.panel === i) this.panel = -1
    this.total++
    if (!remote) this.planner.observe(i)
    if (i === 2) this.heat = Math.max(23, this.heat - pumpDrop)
    if (i === 1) this.battery = 100
    this.combos++
    this.bestCombo = Math.max(this.combos, this.bestCombo)
    const score = remote ? 180 : 300 + 50 * (this.combos - 1)
    this.points += score
    if (this.serial === i || this.status.slice(0, 3).every((n) => n === 2)) this.selectNext()
    this.pulse(
      'win',
      (remote ? 'Bit fixed ' : '') +
        jobs[i] +
        (remote ? '' : ' online') +
        (i === 2 ? ' · −24°C' : '') +
        ' · +' +
        score,
    )
    if (this.amount === 2 && !this.secured && !this.thief) {
      this.thief = new Thief(this.player.x > 0 ? -1 : 1, this.rack)
      this.pulse('siren', 'RAM thief! Follow the red arrows · E to catch')
    }
  }
  applyPlan(helper) {
    if (this.phone || this.hunting) return false
    const plan = this.planner.compare(this)?.options.find((p) => p.helper === helper)
    if (!plan) return false
    if (helper < 0) {
      this.order = plan.order.slice()
      this.selectNext()
    } else if (!this.dispatch(helper, plan)) return false
    // Returning to the hall leaves partially completed boards intact.
    if (this.panel !== this.serial) this.panel = -1
    return true
  }
  dispatch(id, idea = this.planner.compare(this)?.options.find((p) => p.helper === id)) {
    if (
      this.task ||
      this.spent ||
      this.status[id] !== 1 ||
      !Number.isInteger(id) ||
      id === 3 ||
      this.done ||
      this.phone
    )
      return false
    if (idea?.helper === id) this.order = [...idea.order, id]
    this.spent = true
    const path = route(this.bot, waypoint(stations[id]))
    const eta = path.reduce(
      (n, point, i) => n + distance(i ? path[i - 1] : this.bot, point) / travelSpeed,
      repairDuration,
    )
    this.task = { id, path, time: repairDuration, eta, duration: eta }
    if (this.panel === id) this.panel = -1
    this.status[id] = 3
    this.selectNext()
    this.pulse('dispatch', 'Bit dispatched · ' + jobs[id])
    return true
  }
  updateBot(dt) {
    const b = this.bot,
      job = this.task
    if (job) job.eta = Math.max(0, job.eta - dt)
    let spot = job?.path[0]
    if (job && !spot) {
      job.time -= dt
      if (job.time <= 0) {
        this.task = null
        this.complete(job.id, true)
      }
      return
    }
    if (!spot) {
      const p = this.player
      if (distance(b, p) < 2.25) return
      spot = route(b, p)[0]
    }
    const d = distance(b, spot),
      u = Math.min(1, (dt * (job ? travelSpeed : 3.3)) / Math.max(0.001, d))
    b.x += (spot.x - b.x) * u
    b.z += (spot.z - b.z) * u
    if (job && u === 1) job.path.shift()
  }
  upload() {
    if (
      this.done ||
      this.nearby !== 3 ||
      this.status[3] !== 1 ||
      !this.secured ||
      this.rack.mounted !== 2 ||
      this.phone ||
      this.chat ||
      this.panel >= 0
    )
      return false
    this.round++
    const m = this.shiftMarks
    this.marks = [this.opened === m.opens, this.mistakes === m.errors, this.saved > m.saves].map(
      (ok, i) => !!(ok || this.marks?.[i]),
    )
    this.points += 400 + Math.ceil(this.left) * 5 + (this.opened === (this.openedAtRound || 0) ? 250 : 0)
    if (!this.endless) {
      this.finish('win')
      return true
    }
    this.heat = Math.max(26, this.heat - 8)
    this.left = Math.min(85, this.left + Math.max(26, 55 - this.round * 3))
    this.battery = 100
    this.openedAtRound = this.opened
    this.newBoard()
    this.pulse('win', 'Backup sent · Shift ' + (this.round + 1))
    return true
  }
  finish(why) {
    if (this.done) return
    this.done = why
    this.panel = -1
    this.chat = false
    this.alert = null
    if (this.phone) this.learnPhone()
    this.phone = null
    this.pulse(why === 'win' ? 'success' : 'fail')
  }
  advance(dt, input = {}) {
    if (this.done || this.free) return
    if (!this.started) {
      if (!input.x && !input.z && !this.task && !this.chat && !input.start) {
        // Looking around at spawn doesn't start the countdown.
        this.player.yaw += (input.spin || 0) * 2.21 * dt
        return
      }
      this.started = true
    }
    // The radio slows the simulation for typing. Personal apps run in real time.
    dt *= this.chat ? 0.17 : 1
    for (let rest = dt; rest > 1e-8 && !this.done; rest -= 0.025) this.step(Math.min(0.025, rest), input)
  }
  step(dt, input) {
    this.t += dt
    this.left = Math.max(0, this.left - dt)
    this.silent = Math.max(0, this.silent - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    const hot = this.status[2] !== 2
    const volts = this.status[1] === 2
    this.heat = clamp(this.heat + dt * heatRate(this.round, hot, volts), 22, 100)
    this.battery = clamp(this.battery + dt * (volts ? 1 : -batteryDrain), 0, 100)
    if (this.left <= 0 || this.heat >= 100 || !this.battery) {
      this.finish(this.left <= 0 ? 'time' : !this.battery ? 'power' : 'heat')
      return
    }
    const p = this.player,
      walkable = !this.chat && !this.phone && this.panel < 0
    const x = walkable ? input.x || 0 : 0,
      z = walkable ? input.z || 0 : 0
    const mag = Math.hypot(x, z),
      pace = input.fast ? 6.25 : walkSpeed
    const amt = (dt * pace) / Math.max(1, mag)
    if (walkable) p.yaw += (input.spin || 0) * 2.21 * dt
    const dx = Math.cos(p.yaw) * x + Math.sin(p.yaw) * z,
      dz = Math.sin(p.yaw) * x - Math.cos(p.yaw) * z
    if (mag) walk(p, dx * amt, dz * amt)
    p.speed += (Math.min(1, mag) - p.speed) * Math.min(1, dt * 11)
    p.sprint += (Number(!!input.fast && !!mag) - p.sprint) * Math.min(1, dt * 9)
    p.step += dt * pace * 2.39 * p.speed
    this.updateBot(dt)
    const b = this.board
    const move = this.thief?.advance(dt, p)
    if (move === 'stolen') this.pulse('siren', this.thief.gb + ' GB stolen! Catch the thief')
    if (move === 'dodge') this.pulse('dash', 'He dodged! Sprint after him')
    if (this.rack.advance(dt)) {
      this.servers++
      this.points += 200
      if (this.rack.mounted === 2) {
        this.panel = -1
        this.pulse('win', 'Both servers online · E to upload')
      } else this.pulse('connect', 'First server online · +200')
    }
    if (this.panel >= 0 && this.panel < 3 && !this.phone && !this.chat) this.planner.elapsed[this.panel] += dt
    if (this.panel === 2 && !this.phone) {
      b.phase += dt * (2.08 + this.round * 0.19 + (this.daily ? 0.36 : 0))
      b.gauge = 0.5 - 0.5 * Math.cos(b.phase)
    }
    if (this.phone) {
      this.lost += dt
      const a = this.phone
      this.appTime[a.screen] += dt
      if (!a.engaged && this.t - a.started >= 3) this.engage()
      if (a.screen === 'clip') {
        this.loops.total += dt
      }
      if (a.screen === 'game' && !a.over) {
        const max = 100 - a.blocks.at(-1).w
        a.x += a.dir * dt * (42 + 5 * a.blocks.length)
        if (a.x <= 0 || a.x >= max) {
          a.x = clamp(a.x, 0, max)
          a.dir *= -1
        }
      }
    } else if (!this.chat) {
      if (this.alert?.auto && this.t - this.alert.at >= 2.3 && !this.rack.slide) {
        this.pullIn()
        if (this.phone) return
      }
      if (this.alert && this.t - this.alert.at > 4.65) this.dismiss()
      if (!this.alert) {
        if (this.t >= this.bonusAt) {
          this.ping(true)
          this.bonusAt = this.t + 24
        } else if (this.t >= this.buzzAt) {
          this.ping()
          this.buzzAt = this.t + 6.6 + this.rng() * 2
        }
      }
    }
  }
}
