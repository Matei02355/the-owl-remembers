import test from 'node:test'
import assert from 'node:assert/strict'
import { Shift, Feed } from '../docs/shift/shift.js'
import { answer } from '../docs/shift/radio.js'
import { route, stations, lineClear, waypoint, walk } from '../docs/shift/floor.js'
import { Planner } from '../docs/shift/dispatch.js'

function moveTo(g, i) {
  const dest = waypoint(stations[i])
  for (let n = 0; n < 800 && g.nearby !== i && !g.done; n++) {
    const p = g.player,
      q = route(p, dest)[0]
    p.yaw = Math.atan2(q.x - p.x, p.z - q.z)
    g.advance(0.05, { z: 1 })
  }
  assert.equal(g.nearby, i)
}
function chase(g) {
  for (let k = 0; k < 450 && !g.canCatch && !g.done; k++) {
    const p = g.player,
      q = route(p, waypoint(g.target))[0]
    p.yaw = Math.atan2(q.x - p.x, p.z - q.z)
    g.advance(0.045, { z: 1 })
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
      g.advance(0.58)
      g.solve(idx)
    }
    assert.equal(r.ready, true)
    assert.equal(g.mount(), true)
    g.advance(0.9)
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
      g.advance(0.4)
      g.solve(b.pool.indexOf(k) + 3)
    }
  if (i === 1) {
    for (let k = 0; k < 4; k++)
      if ((b.watts / 10) & (b.weights[k] / 10)) {
        g.advance(0.6)
        g.solve(k)
      }
  }
  if (i === 2) {
    for (let k = 0; k < 250 && g.panel === 2 && !g.done; k++) {
      g.advance(0.045)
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
  g.advance(2.3, { z: 1 })
  const pos = { ...g.player }
  g.check()
  g.more()
  g.more()
  assert.equal(g.phone.screen, 'clip')
  g.openApp('game')
  assert.equal(g.phone.screen, 'game')
  const left = g.left
  g.advance(0.68, { x: 1 })
  g.more()
  assert.equal(g.phone.blocks.length, 2)
  assert.equal(g.player.x, pos.x)
  assert.equal(g.player.z, pos.z)
  assert.ok(Math.abs(g.lost - (left - g.left)) < 0.001)
  g.closePhone()
  g.advance(0.1, { x: 1 })
  assert.notEqual(g.player.x, pos.x)
  assert.equal(g.high, 1)
})
test('quiet mode filters personal pings and preserves useful cooling offers', () => {
  const g = new Shift()
  g.advance(2.3, { z: 1 })
  assert.ok(g.alert)
  g.quiet()
  assert.equal(g.alert, null)
  assert.equal(g.quiet(), false)
  g.advance(13)
  assert.ok(g.blocked >= 2)
  assert.equal(g.alert.work, true)
  const h = g.heat
  g.check()
  assert.equal(g.heat, h - 12)
  g.advance(15)
  assert.equal(g.quiet(), false)
  g.advance(1.01)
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
test('dispatch moves Bit to the actual cabinet and uses only one charge', () => {
  const g = new Shift()
  const where = { ...g.bot }
  assert.match(answer('Can you fix power?', g), /flying to Power/)
  assert.equal(g.status[1], 3)
  g.advance(1)
  assert.notDeepEqual(g.bot, where)
  assert.equal(g.dispatch(0), false)
  g.advance(11)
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
  g.advance(9)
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
    g.advance(92, { start: true })
    assert.equal(g.done, reason)
    const t = g.t
    g.advance(2, { x: 1 })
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
  g.advance(0.3, { z: 1 })
  const t = g.t
  g.chat = true
  g.free = true
  g.advance(25)
  assert.equal(g.t, t)
  g.free = false
  g.advance(3)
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
    const before = g.left
    g.advance(21)
    assert.ok(g.thief.stolen && g.thief.hidden)
    assert.ok(Math.abs(g.loops.total - 21) < 0.001 && Math.abs(before - g.left - 21) < 0.001)
    assert.equal(g.upload(), false)
    g.quiet()
    assert.equal(g.phone, null)
    solve(g, i % 2 ? 2 : 1)
    moveTo(g, 3)
    assert.equal(g.interact(), false)
    assert.equal(g.panel, -1)
    chase(g)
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
  g.advance(4)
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
