import test from 'node:test'
import assert from 'node:assert/strict'
import { Shift, Feed } from '../docs/shift/shift.js'
import { answer } from '../docs/shift/radio.js'
import { route, stations, lineClear, waypoint, walk } from '../docs/shift/floor.js'
import { Planner } from '../docs/shift/dispatch.js'
import { Focus } from '../docs/shift/focus.js'

// The simulated student closes takeovers and sprints during a chase.
function playFor(g, dt, input) {
  g.advance(dt, input)
  if (g.phone?.forced) g.closePhone()
}
function moveTo(g, i) {
  const dest = waypoint(stations[i])
  for (let n = 0; n < 800 && g.nearby !== i && !g.done; n++) {
    const p = g.player,
      q = route(p, dest)[0]
    p.yaw = Math.atan2(q.x - p.x, p.z - q.z)
    playFor(g, 0.05, { z: 1 })
  }
  assert.equal(g.nearby, i)
}
function chase(g) {
  for (let k = 0; k < 520 && !g.canCatch && !g.done; k++) {
    const p = g.player,
      q = route(p, waypoint(g.target))[0]
    p.yaw = Math.atan2(q.x - p.x, p.z - q.z)
    playFor(g, 0.045, { z: 1, fast: true })
  }
  assert.ok(g.canCatch)
  assert.ok(g.interact())
  assert.equal(g.thief, null)
  assert.ok(g.secured)
}
function install(g) {
  const r = g.rack
  assert.equal(g.upload(), false)
  for (let s = 0; s < 2; s++) {
    assert.equal(g.panel, 3)
    const pair = r.sticks
      .map((gb, i) => [gb, i])
      .filter(([gb, i]) => !r.used.includes(i) && gb & r.target)
      .filter(([gb], i, all) => all.findIndex(([size]) => size === gb) === i)
    assert.equal(pair.length, 2)
    for (const [, idx] of pair) {
      playFor(g, 0.58)
      g.solve(idx)
    }
    assert.equal(r.ready, true)
    assert.equal(g.mount(), true)
    playFor(g, 0.9)
    assert.equal(r.mounted, s + 1)
  }
  assert.equal(g.panel, -1)
  assert.equal(g.interact(), true)
}
function solve(g, i) {
  if (i === 3) chase(g)
  moveTo(g, i)
  g.interact()
  const b = g.board
  if (i === 0)
    for (let k = 0; k < 3; k++) {
      g.solve(k)
      playFor(g, 0.4)
      g.solve(b.pool.indexOf(k) + 3)
    }
  if (i === 1) {
    for (let k = 0; k < 4; k++)
      if ((b.watts / 10) & (b.weights[k] / 10)) {
        playFor(g, 0.6)
        g.solve(k)
      }
  }
  if (i === 2) {
    for (let k = 0; k < 250 && g.panel === 2 && !g.done; k++) {
      playFor(g, 0.045)
      if (Math.abs(b.gauge - g.window) < b.span * 0.7) g.solve(0)
    }
  }
  if (i === 3) install(g)
  if (i !== 3) assert.equal(g.status[i], 2)
}
test('all storage aisles are walkable. The graph routes around the solid server banks', () => {
  for (const a of stations)
    for (const b of stations) {
      let p = waypoint(a)
      const q = waypoint(b)
      for (const v of route(p, q)) {
        assert.ok(lineClear(p, v))
        p = v
      }
      assert.deepEqual(p, q)
    }
  const ghost = { x: 2.6, z: 5 }
  walk(ghost, 0.22, 0)
  assert.equal(ghost.x, 2.6)
})
test('turning at spawn is free and the arrow keys match the direction of travel', () => {
  for (const spin of [-1, 1]) {
    const g = new Shift(),
      left = g.left
    g.advance(0.45, { spin })
    assert.equal(g.left, left)
    assert.equal(g.started, false)
    assert.equal(Math.sign(g.player.yaw), spin)
    g.advance(0.1, { z: 1 })
    assert.equal(Math.sign(g.player.x), spin)
    assert.ok(g.left < left)
  }
})
test('arriving at Uplink early cannot skip the shift', () => {
  const g = new Shift()
  moveTo(g, 3)
  assert.equal(g.interact(), false)
  assert.equal(g.round, 0)
})
test('366 daily runs are playable from spawn by ordinary movement and controls', () => {
  for (let i = 0; i < 366; i++) {
    const day = new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10)
    const g = new Shift({ mode: 'daily', day })
    for (const id of [...g.order, 3]) solve(g, id)
    assert.equal(g.done, 'win', day)
  }
})
test('daily loadout and feedback are isolated from the local profile', () => {
  const a = new Shift({ mode: 'daily', day: '2026-12-22' }),
    b = new Shift({ mode: 'daily', day: '2026-12-22', profile: { seconds: [37, 38, 25] } })
  assert.deepEqual(a.order, b.order)
  assert.deepEqual(a.board, b.board)
  assert.deepEqual(a.planner.seconds, b.planner.seconds)
  assert.deepEqual(a.feed.rows, b.feed.rows)
})
test('a personal ping can lead from one reply into Loops and a real stack game. Lost time is elapsed time', () => {
  const g = new Shift()
  playFor(g, 2.3, { z: 1 })
  const pos = { ...g.player }
  g.check()
  g.more()
  g.more()
  assert.equal(g.phone.screen, 'clip')
  g.openApp('game')
  assert.equal(g.phone.screen, 'game')
  const left = g.left
  playFor(g, 0.68, { x: 1 })
  g.more()
  assert.equal(g.phone.blocks.length, 2)
  assert.equal(g.player.x, pos.x)
  assert.equal(g.player.z, pos.z)
  assert.ok(Math.abs(g.lost - (left - g.left)) < 0.001)
  g.closePhone()
  playFor(g, 0.1, { x: 1 })
  assert.notEqual(g.player.x, pos.x)
  assert.equal(g.high, 1)
})
test('quiet mode filters personal pings and preserves useful cooling offers', () => {
  const g = new Shift()
  playFor(g, 2.3, { z: 1 })
  assert.ok(g.alert)
  g.quiet()
  assert.equal(g.alert, null)
  assert.equal(g.quiet(), false)
  playFor(g, 13)
  assert.ok(g.blocked >= 2)
  assert.equal(g.alert.work, true)
  const h = g.heat
  g.check()
  assert.equal(g.heat, h - 12)
  playFor(g, 15)
  assert.equal(g.quiet(), false)
  playFor(g, 1.01)
  assert.ok(g.quiet())
})
test('the notification policy updates per context, explores unseen categories, and survives reload', () => {
  const f = new Feed()
  assert.equal(f.choose(0), 0)
  f.observe(0, 0, false)
  assert.equal(f.choose(0), 1)
  f.observe(0, 1, true)
  assert.equal(f.choose(0), 1)
  assert.equal(f.choose(1), 0)
  assert.equal(f.odds(0)[1], 2 / 3)
  assert.equal(new Feed(f.rows).choose(0), 1)
  assert.equal(new Feed([[[1, 0]]]).odds(0)[0], 0.5)
})
test('focus ranking accounts for ignores, changes with habits and isolates saved data from Daily', () => {
  const f = new Focus([null, { seconds: -60, weight: 1 }, { seconds: 10000, weight: 1 }])
  assert.equal(f.plan, null)
  f.observe(1, 8)
  f.observe(0, 7)
  assert.deepEqual(f.plan, { ctx: 1, cost: 4 })
  f.observe(1, 0)
  assert.equal(f.plan.ctx, 0)
  const save = JSON.parse(JSON.stringify(f.rows))
  const g = new Shift({ focus: save })
  assert.deepEqual(g.focus.plan, f.plan)
  g.focus.observe(2, 20)
  assert.equal(g.focus.plan.ctx, 2)
  assert.deepEqual(save, f.rows)
  assert.equal(new Shift({ mode: 'daily', focus: save }).focus.plan, null)
})
test('one notification can cost time across three apps but trains only one observation', () => {
  const g = new Shift()
  g.ping()
  g.check()
  g.advance(1)
  g.openApp('clip')
  g.advance(5)
  g.openApp('game')
  g.advance(2)
  g.closePhone()
  assert.deepEqual(Object.values(g.appTime).map(Math.round), [1, 5, 2])
  assert.ok(Math.abs(g.appTime.clip - g.loops.total) < 0.001)
  assert.ok(Math.abs(g.focus.plan.cost - 4) < 0.001)
  assert.equal(g.focus.rows[0].weight, 1)
  assert.equal(g.focus.armed, null)
  assert.ok(g.focus.offerUntil > g.t)
  const before = g.focus.plan
  g.openPhone(1, true)
  g.advance(9)
  g.closePhone()
  assert.deepEqual(g.focus.plan, before)
  assert.ok(Math.abs(Object.values(g.appTime).reduce((a, b) => a + b) - g.lost) < 0.001)
})
test('Auto Quiet waits for the selected phase, spends one regular charge and lets Ops through', () => {
  const g = new Shift()
  assert.match(g.autoQuiet(), /needs/)
  g.focus.observe(1, 10)
  assert.match(answer('Auto Quiet', g), /5.0s lost per ping during repairs/)
  g.ping()
  assert.ok(g.alert)
  g.dismiss()
  g.panel = 0
  g.ping(true)
  assert.ok(g.alert.work)
  g.check()
  assert.equal(g.cooldown, 0)
  const before = JSON.stringify([g.feed.rows, g.focus.rows])
  g.ping()
  assert.equal(g.alert, null)
  assert.equal(g.focus.armed, null)
  assert.equal(g.silent, 18)
  assert.equal(g.cooldown, 29)
  g.ping()
  assert.equal(g.focus.blocks, 2)
  assert.equal(g.blocked, 2)
  assert.equal(JSON.stringify([g.feed.rows, g.focus.rows]), before)
  g.ping(true)
  assert.ok(g.alert.work)
  g.check()
  assert.match(g.autoQuiet(), /already/)
  g.buzzAt = g.bonusAt = 100
  g.advance(30, { start: true })
  g.ping()
  assert.ok(g.alert)
  assert.equal(g.quiet(), true)
  g.ping()
  assert.equal(g.focus.blocks, 2)
  assert.equal(g.lost, 0)
})
test('quick resistance and dismissed pings are zero-cost samples, hidden pings are not samples', () => {
  const g = new Shift()
  g.advance(5, { start: true })
  g.closePhone()
  assert.equal(g.resisted, 1)
  assert.equal(g.focus.plan, null)
  assert.equal(g.focus.rows[0].weight, 1)
  g.ping()
  g.dismiss()
  const before = g.focus.rows[0].weight
  assert.ok(before > 1)
  g.quiet()
  g.ping()
  assert.equal(g.focus.rows[0].weight, before)
  assert.equal(g.focus.plan, null)
})
test('losing power during a takeover records the time once and does not invent an automatic block', () => {
  const g = new Shift()
  g.advance(8, { start: true })
  assert.ok(g.phone.engaged)
  g.battery = 0.01
  g.advance(0.1)
  assert.equal(g.done, 'power')
  assert.ok(Math.abs(g.focus.rows[0].seconds - g.lost) < 0.001)
  assert.equal(g.focus.rows[0].weight, 1)
  assert.equal(g.focus.blocks, 0)
})
test('Bit distinguishes a new alert from an experienced player, and holds a plan through a manual cooldown', () => {
  const g = new Shift()
  g.ping()
  assert.match(answer('What distracts me?', g), /no response history/)
  g.dismiss()
  g.focus.observe(0, 6)
  g.autoQuiet(true)
  g.quiet()
  g.advance(20, { start: true })
  if (g.alert) g.dismiss()
  g.ping()
  assert.ok(g.alert)
  g.dismiss()
  g.buzzAt = g.bonusAt = 100
  g.advance(10)
  g.ping()
  assert.equal(g.focus.blocks, 1)
  assert.match(answer('What distracts me?', g), /filtered 1 ping/)
})
test('cancelling Auto Quiet leaves the player in control at Uplink', () => {
  const g = new Shift()
  g.focus.observe(2, 4)
  g.panel = 3
  assert.equal(g.context, 2)
  assert.match(answer('Auto Quiet', g), /Uplink/)
  assert.match(answer('Cancel Auto Quiet', g), /off/)
  g.ping()
  assert.ok(g.alert)
  assert.equal(g.blocked, 0)
})
test('the drone plans from measured repair times and reconsiders an assignment', () => {
  const g = new Shift()
  const first = g.planner.recommend(g)
  assert.equal(first.helper, 0)
  g.planner.elapsed[2] = 29
  g.planner.observe(2)
  assert.equal(g.planner.recommend(g).helper, 2)
  assert.match(answer('suggest a plan', g), /Cooling/)
  assert.ok(new Planner(g.planner.save).seconds[2] > 19)
})
test('comparing four plans is free, solo keeps the charge, and a custom assignment follows its own path', () => {
  const g = new Shift()
  const { options, best, solo } = g.planner.compare(g)
  assert.deepEqual(
    options.map((p) => p.helper),
    [-1, 0, 1, 2],
  )
  assert.equal(best.helper, 0)
  assert.ok(best.finish < solo.finish)
  assert.equal(g.applyPlan(3), false)
  assert.equal(g.serial, 0)
  assert.ok(g.applyPlan(-1))
  assert.deepEqual(g.order, solo.order)
  assert.equal(g.serial, solo.order[0])
  assert.equal(g.spent, false)
  assert.equal(g.started, false)
  const cooling = options.find((p) => p.helper === 2)
  assert.ok(g.applyPlan(2))
  assert.equal(g.task.id, 2)
  assert.ok(Math.abs(g.task.eta - cooling.remote) < 0.001)
  assert.equal(g.serial, cooling.order[0])
  assert.deepEqual(g.order.slice(0, -1), cooling.order)
  assert.equal(g.planner.compare(g), null)
  assert.equal(g.applyPlan(-1), false)
})
test('Bit recommends finishing a nearly complete last repair solo and drops partial times between boards', () => {
  const g = new Shift({ mode: 'endless' })
  g.complete(1, false)
  g.complete(2, false)
  // The player is already at Network, with Bit still across the hall.
  g.thief = null
  g.secured = true
  Object.assign(g.player, waypoint(stations[0]))
  g.interact()
  g.planner.elapsed[0] = 5.5
  assert.equal(g.planner.compare(g).best.helper, -1)
  assert.match(answer('Best plan?', g), /Keep my charge/)
  assert.ok(g.applyPlan(0))
  playFor(g, 10)
  assert.equal(g.planner.count[0], 0)
  g.newBoard()
  assert.deepEqual(g.planner.elapsed, [0, 0, 0])
  assert.equal(g.planner.remaining(0), 6)
})
test('a slower split outranks a faster one when the predicted battery would run out', () => {
  const g = new Shift()
  g.battery = 10.4
  const { best, options, solo } = g.planner.compare(g)
  const network = options.find((p) => p.helper === 0)
  assert.equal(network.risk, 'Battery')
  assert.equal(solo.risk, 'Battery')
  assert.ok(network.finish < best.finish)
  assert.equal(best.helper, 1)
  assert.equal(best.risk, '')
  assert.ok(best.low > 0 && best.low < 1)
  assert.ok(g.applyPlan(1))
  g.quiet()
  playFor(g, best.remote + 0.12)
  assert.equal(g.done, null)
  assert.equal(g.status[1], 2)
})
test('Bit considers peak temperature before the pump drop and flags a missed deadline', () => {
  const g = new Shift()
  g.heat = 94.8
  const { best, solo } = g.planner.compare(g)
  assert.equal(solo.risk, 'Heat')
  assert.equal(best.helper, 2)
  assert.equal(best.risk, '')
  assert.ok(best.peak > 99 && best.peak < 100)
  const another = new Shift()
  another.left = 20
  const plan = another.planner.compare(another)
  assert.equal(plan.solo.risk, 'Deadline')
  assert.equal(plan.best.risk, '')
  assert.ok(plan.best.finish < another.left)
})
test('dispatch moves Bit to the actual cabinet and uses only one charge', () => {
  const g = new Shift()
  const where = { ...g.bot }
  assert.match(answer('Can you fix power?', g), /flying to Power/)
  assert.equal(g.status[1], 3)
  playFor(g, 1)
  assert.notDeepEqual(g.bot, where)
  assert.equal(g.dispatch(0), false)
  playFor(g, 11)
  assert.equal(g.status[1], 2)
  assert.equal(g.planner.count[1], 0)
  assert.equal(g.dispatch(2), false)
  assert.ok(g.spent)
})
test('manual repair updates the planner. A bad cable heats the core, but a hint never dispatches a drone', () => {
  const g = new Shift()
  moveTo(g, 0)
  g.interact()
  const b = g.board,
    h = g.heat
  assert.match(answer('how do I fix network', g), /socket/)
  assert.equal(g.spent, false)
  g.solve(0)
  g.solve(b.pool.indexOf(1) + 3)
  assert.equal(g.heat, h + 3)
  assert.equal(g.mistakes, 1)
  for (let n = 0; n < 90; n++) playFor(g, 0.1)
  for (let i = 0; i < 3; i++) {
    g.solve(i)
    g.solve(b.pool.indexOf(i) + 3)
  }
  assert.ok(g.planner.seconds[0] > 6)
})
test('no generator roll can skip the power puzzle with one switch', () => {
  for (let s = 0; s < 100; s++) {
    const g = new Shift({ seed: 37 * s })
    assert.ok(!g.board.weights.includes(g.board.watts))
  }
})
test('overload resets the breaker. The coolant needle checks real timing', () => {
  const g = new Shift({ seed: 71 })
  moveTo(g, 1)
  g.interact()
  for (const x of [80, 40, 20, 10]) {
    if (g.panel < 0 || g.mistakes) break
    g.solve(g.board.weights.indexOf(x))
  }
  assert.equal(g.mistakes, 1)
  assert.equal(g.power, 0)
  if (g.panel !== -1) g.interact()
  moveTo(g, 2)
  g.interact()
  const n = g.mistakes
  g.solve(0)
  assert.equal(g.mistakes, n + 1)
})
test('overheating, drained batteries and timeouts all end play and freeze the results', () => {
  for (const reason of ['time', 'heat', 'power']) {
    const g = new Shift()
    if (reason === 'time') g.left = 1
    if (reason === 'heat') g.heat = 99.5
    playFor(g, 92, { start: true })
    assert.equal(g.done, reason)
    const t = g.t
    playFor(g, 2, { x: 1 })
    assert.equal(g.t, t)
  }
})
test('Overtime banks a backup then renews the board and drone, and increases the difficulty', () => {
  const g = new Shift({ mode: 'endless' })
  for (let j = 0; j < 2; j++) {
    for (const i of [...g.order, 3]) solve(g, i)
    assert.equal(g.done, null)
    assert.equal(g.round, j + 1)
    assert.deepEqual(g.status, [1, 1, 1, 0])
    assert.ok(g.points > 0)
  }
  assert.equal(g.board.need, 3)
})
test('free chat suspends the shift. Radio time slows for typing', () => {
  const g = new Shift()
  playFor(g, 0.3, { z: 1 })
  const t = g.t
  g.chat = true
  g.free = true
  playFor(g, 25)
  assert.equal(g.t, t)
  g.free = false
  playFor(g, 3)
  assert.ok(Math.abs(g.t - t - 0.51) < 0.01)
})
test('the thief can be intercepted, and uploading requires both machines even after an interception', () => {
  const g = new Shift({ seed: 71 })
  solve(g, 0)
  solve(g, 1)
  assert.ok(g.thief)
  chase(g)
  assert.equal(g.saved, 1)
  assert.equal(g.recovered, 0)
  solve(g, 2)
  moveTo(g, 3)
  assert.equal(g.upload(), false)
  g.interact()
  assert.equal(g.panel, 3)
  g.solve(0)
  g.solve(0)
  assert.deepEqual(g.rack.picks, [])
  assert.equal(g.mount(), false)
  assert.equal(g.dispatch(3), false)
  assert.equal(g.done, null)
  install(g)
  assert.equal(g.servers, 2)
  assert.equal(g.done, 'win')
})
test('scrolling through the theft costs real time, and the escaped thief is still reachable with the stolen DIMM', () => {
  for (let i = 0; i < 36; i++) {
    const g = new Shift({ seed: i })
    solve(g, 0)
    solve(g, i % 2 ? 1 : 2)
    const gb = g.thief.gb
    assert.ok(g.rack.sticks.includes(gb))
    assert.ok(g.rack.target & gb)
    g.openPhone(1, true)
    const before = g.left,
      watched = g.loops.total
    playFor(g, 21)
    assert.ok(g.thief.stolen && g.thief.path.length > 0)
    assert.ok(Math.abs(g.loops.total - watched - 21) < 0.001 && Math.abs(before - g.left - 21) < 0.001)
    assert.equal(g.upload(), false)
    g.quiet()
    assert.equal(g.phone, null)
    solve(g, i % 2 ? 2 : 1)
    moveTo(g, 3)
    // The escape loop can bring him back to the uplink. E can tag him
    // there, but even then it must not also open the cabinet.
    const withinReach = g.canCatch
    assert.equal(g.interact(), withinReach)
    assert.equal(g.panel, -1)
    if (!withinReach) chase(g)
    assert.equal(g.recovered, 1)
    assert.equal(g.saved, 0)
    moveTo(g, 3)
    g.interact()
    install(g)
    assert.equal(g.done, 'win')
  }
})
test('Loops supports returning, likes, sustained scrolling and putting the phone away during a repair', () => {
  const g = new Shift()
  moveTo(g, 0)
  g.interact()
  g.solve(1)
  g.openPhone(1, true)
  g.loops.like()
  assert.ok(g.loops.liked)
  g.swipe(1)
  g.swipe(-1)
  assert.equal(g.loops.current, 0)
  assert.ok(g.loops.liked)
  g.swipe(1)
  assert.equal(g.loops.history.length, 2)
  for (let i = 1; i < 150; i++) {
    const recent = g.loops.history.slice(-10)
    g.swipe(1)
    assert.ok(g.loops.current >= 0 && !recent.includes(g.loops.current))
  }
  playFor(g, 4)
  assert.equal(g.planner.elapsed[0], 0)
  g.closePhone()
  assert.equal(g.board.wire, 1)
  assert.equal(g.panel, 0)
  assert.equal(g.loops.history.length, 151)
})
test('a pending or off-site upload cannot bypass the lab and Bit can explain the student puzzles', () => {
  const g = new Shift()
  assert.equal(g.upload(), false)
  assert.match(answer('help with power', g), /kW|flying/)
  const h = new Shift()
  assert.match(answer('how do I fix power', h), /volts/)
  solve(h, 0)
  solve(h, 2)
  assert.match(answer('thief', h), /catch/)
  chase(h)
  solve(h, 1)
  assert.match(answer('install servers', h), new RegExp(h.rack.target + ' GB'))
  moveTo(h, 3)
  h.interact()
  assert.equal(h.rack.mounted, 0)
  const r = h.rack
  let i = 0
  while (r.sticks[0] + r.sticks[++i] === r.target) {}
  h.solve(0)
  h.solve(i)
  assert.equal(h.mount(), false)
  assert.equal(h.rack.mounted, 0)
  h.solve(i)
  h.solve(0)
  install(h)
  assert.equal(h.round, 1)
  assert.equal(h.upload(), false)
})

test('a preview pulls the phone into view, and a quick dismissal preserves the quiet bonus', () => {
  const g = new Shift()
  g.advance(2.2, { start: true })
  const { ctx, index, auto } = g.alert
  assert.equal(auto, 'clip')
  g.advance(2.35)
  assert.equal(g.phone.screen, 'clip')
  assert.equal(g.pulls, 1)
  assert.equal(g.opened, 0)
  assert.deepEqual(g.feed.rows[ctx][index], [0, 0])
  const z = g.player.z
  g.advance(1.7, { z: 1 })
  assert.equal(g.player.z, z)
  g.closePhone()
  assert.equal(g.resisted, 1)
  assert.equal(g.opened, 0)
  assert.deepEqual(g.feed.rows[ctx][index], [0, 1])
  g.advance(23)
  assert.equal(g.phone.screen, 'game')
  assert.equal(g.pulls, 2)
  assert.equal(g.opened, 1)
  assert.ok(g.lost > 5)
  g.quiet()
  g.advance(9)
  assert.equal(g.phone, null)
  assert.equal(g.resisted, 1)
  assert.ok(g.blocked > 0)
})
test('swiping or waiting counts once, and closing a takeover returns to the same patch', () => {
  const messages = []
  const g = new Shift({ signal: (_, message) => messages.push(message) })
  moveTo(g, 0)
  g.interact()
  g.solve(0)
  g.advance(1)
  assert.equal(g.phone.screen, 'clip')
  const { ctx, index } = g.phone.forced
  g.swipe(1)
  g.advance(4.5)
  assert.deepEqual(g.feed.rows[ctx][index], [1, 1])
  assert.equal(g.opened, 1)
  g.closePhone()
  assert.equal(g.panel, 0)
  assert.equal(g.board.wire, 0)
  assert.match(messages.at(-1), /s away · Cable A selected/)
  g.solve(g.board.pool.indexOf(0) + 3)
  assert.equal(g.board.links.length, 1)
})
test('closing the phone reports the current task even when Bit and the thief moved during a scroll', () => {
  const messages = []
  const g = new Shift({ signal: (_, message) => messages.push(message) })
  g.complete(0, false)
  assert.ok(g.applyPlan(1))
  g.openPhone(1, true)
  g.advance(g.task.eta + 0.25)
  assert.ok(g.thief)
  g.closePhone()
  assert.match(messages.at(-1), /away · Catch the RAM thief/)
  g.openPhone(1, true)
  g.advance(15)
  assert.ok(g.thief.stolen)
  g.quiet()
  assert.match(messages.at(-1), /Quiet 18s · Recover \d+ GB/)
})
test('a reminder preserves binary cable labels and keeps unrevealed breaker targets hidden', () => {
  const g = new Shift({ mode: 'daily' })
  g.panel = 0
  g.solve(1)
  assert.equal(g.resumeTask(), 'Cable ' + g.board.codes[1].toString(2).padStart(4, '0') + ' selected')
  g.panel = 1
  assert.equal(g.resumeTask(), '0 kW set')
  g.board.revealed = true
  assert.equal(g.resumeTask(), '0/' + g.board.watts + ' kW set')
  g.panel = 2
  assert.equal(g.resumeTask(), 'Lock pump 1 of 3')
  g.panel = 3
  assert.equal(g.resumeTask(), '0/' + g.rack.target + ' GB fitted')
})
test('dismiss, Quiet, the radio, work alerts and installing protect against forced opens', () => {
  const g = new Shift()
  g.advance(2.3, { start: true })
  g.dismiss()
  g.advance(3)
  assert.equal(g.phone, null)
  g.quiet()
  g.advance(9.8)
  assert.equal(g.alert.work, true)
  assert.equal(g.alert.auto, null)
  g.advance(4)
  assert.equal(g.phone, null)
  const h = new Shift()
  h.advance(2.25, { start: true })
  h.chat = true
  h.advance(18)
  assert.equal(h.phone, null)
  h.chat = false
  h.rack.slide = 0.005
  h.advance(0.4)
  assert.equal(h.phone, null)
  h.quiet()
  h.advance(0.5)
  assert.equal(h.phone, null)
})
test('saved clips keep likes and comments by post and are private to the run', () => {
  const g = new Shift()
  g.openPhone(1, true)
  const l = g.loops
  assert.equal(l.post('   '), false)
  assert.ok(l.post(' first! '))
  l.like()
  l.bookmark()
  g.swipe(1)
  l.bookmark()
  l.savedId = 0
  assert.equal(l.thread[0].text, 'first!')
  assert.ok(l.liked)
  g.swipe(-1)
  assert.equal(l.current, 1)
  l.bookmark()
  assert.equal(l.current, 0)
  l.bookmark()
  assert.equal(l.savedId, null)
  assert.equal(l.current, 1)
  g.swipe(-1)
  assert.equal(l.thread[0].text, 'first!')
  const other = new Shift()
  other.openPhone(1, true)
  assert.equal(other.loops.thread.length, 3)
  assert.equal(other.loops.likes.size, 0)
})
test('a thief jukes at close range and cannot be grabbed from behind or mid-dash', () => {
  const g = new Shift()
  solve(g, 0)
  solve(g, 1)
  const t = g.thief
  const player = { x: t.x - t.side * 1.6, z: t.z, yaw: (-t.side * Math.PI) / 2 }
  assert.equal(t.canTag(player), false)
  player.yaw *= -1
  assert.equal(t.canTag(player), true)
  assert.equal(t.advance(0.025, player), 'dodge')
  assert.equal(t.canTag(player), false)
  assert.equal(t.dodges, 1)
  // Miss the first interception. Check more than two full laps, including
  // blind turns and rests, and make sure no route cuts through a cabinet.
  const far = { x: 0, z: -10.5, yaw: 0 }
  let rests = 0,
    steps = 0
  for (let n = 0; n < 3100; n++) {
    const prev = { x: t.x, z: t.z }
    const rested = t.hidden
    t.advance(0.025, far)
    if (t.hidden && !rested) rests++
    if (t.stolen && t.path.length) steps++
    assert.ok(lineClear(prev, t))
  }
  assert.ok(t.stolen && steps > 2700 && rests >= 4)
})
test('a head-on escape takes a clear side path around the player', () => {
  const g = new Shift()
  solve(g, 0)
  solve(g, 1)
  const t = g.thief
  const far = { x: 0, z: -10, yaw: 0 }
  for (let i = 0; i < 280; i++) t.advance(0.025, far)
  assert.ok(t.stolen)
  const player = { x: 0, z: 5, yaw: Math.PI }
  const to = t.path[0]
  assert.equal(t.advance(0.025, player), 'dodge')
  assert.ok(Math.abs(t.path[0].x) > 1.5 && lineClear(t, t.path[0]) && lineClear(t.path[0], to))
  let closest = Infinity
  for (let i = 0; i < 52; i++) {
    t.advance(0.025, player)
    closest = Math.min(closest, Math.hypot(t.x, t.z - player.z))
  }
  assert.ok(closest > 1.0)
})

test('Bit separates the risk of a shutdown from projected route time', () => {
  const g = new Shift()
  g.heat = 96
  const p = g.planner.recommend(g)
  assert.equal(p.helper, 2)
  assert.ok(p.cost > p.finish)
  assert.equal(p.gain, Math.round(p.solo - p.finish))
  assert.ok(p.urgent)
})
test('accepting a route starts the timer and the repair ETA follows the flight and bench work', () => {
  const g = new Shift()
  const p = g.planner.recommend(g)
  assert.ok(g.dispatch(p.helper, p))
  assert.equal(g.serial, p.order[0])
  const estimate = g.task.eta
  g.quiet()
  playFor(g, 1)
  assert.ok(g.started)
  assert.ok(Math.abs(g.task.eta - estimate + 1) < 0.01)
  playFor(g, estimate - 1.5)
  assert.equal(g.task.path.length, 0)
  assert.ok(Math.abs(g.task.time - 0.5) < 0.1)
  playFor(g, 0.62)
  assert.equal(g.task, null)
  assert.equal(g.status[p.helper], 2)
})
test('advanced boards wire unique binary signals and Bit explains a selected signal', () => {
  const g = new Shift({ mode: 'daily', day: '2026-12-24' })
  const b = g.board
  assert.equal(new Set(b.codes).size, 3)
  assert.ok(b.codes.every((x) => x > 0 && x < 16))
  moveTo(g, 0)
  g.interact()
  g.solve(1)
  assert.ok(answer('Hint', g).includes(b.codes[1].toString(2).padStart(4, '0')))
  assert.equal(g.spent, false)
  assert.equal(new Shift().board.codes, null)
})
test('Stack rewards centred drops, shears overhangs, and clears streaks after a miss', () => {
  const g = new Shift()
  g.openPhone(2)
  const p = g.phone
  p.x = 31
  g.more()
  assert.equal(p.perfect, 1)
  assert.equal(p.blocks.at(-1).w, 36)
  p.x = 26
  g.more()
  assert.equal(p.perfect, 0)
  assert.equal(p.offcut.w, 6)
  assert.equal(p.blocks.at(-1).w, 30)
  p.x = 67
  g.more()
  assert.equal(p.over, true)
  g.more()
  assert.equal(p.over, false)
  assert.equal(p.offcut, null)
  assert.equal(p.dir, 1)
  assert.equal(g.high, 2)
})
test('badges are earned for completed backups. The next overtime board retains past honours', () => {
  const g = new Shift({ mode: 'endless', seed: 570 })
  assert.equal(g.marks, undefined)
  for (const i of [0, 1, 2, 3]) solve(g, i)
  assert.equal(g.round, 1)
  assert.ok(g.board.codes)
  assert.deepEqual(g.marks, [true, true, g.saved > 0])
  g.openPhone(2, true)
  g.closePhone()
  for (const i of [0, 1, 2, 3]) solve(g, i)
  assert.equal(g.round, 2)
  assert.deepEqual(g.marks, [true, true, g.saved > 0])
})
