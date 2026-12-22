import test from 'node:test'
import assert from 'node:assert/strict'
import { Memory, pack, unpack } from '../docs/game/brain.js'
import { Habits, phoneAction } from '../docs/game/distractions.js'
import { ServerRoom, respond, summary } from '../docs/game/operator.js'
import { Heist } from '../docs/game/sim.js'
import { elevation, movePlayer } from '../docs/game/world.js'

function move(g, sec, input = {}) {
  for (let i = 0; i < Math.round(100 * sec); i++) g.step(0.01, input)
}
test('real phone choices stop the fox and call the owl, each extra check costs two seconds', () => {
  const g = new Heist()
  move(g, 1, { x: 1 })
  assert.equal(g.alert.type, 0)
  const { x } = g.fox
  phoneAction(g, 'openPhone')
  phoneAction(g, 'more')
  assert.equal(g.owl.noise.x, x)
  assert.equal(g.bag, 65)
  assert.equal(g.pings, 1)
  assert.equal(g.lost, 7)
  move(g, 0.33, { x: 1 })
  assert.equal(g.fox.x, x)
  assert.ok(g.frames.some((f) => f.opened === 0 && f.lost === 7))
  phoneAction(g, 'dismiss')
  move(g, 0.04, { x: 1 })
  assert.ok(g.fox.x > x)
})
test('opening a notification near the deadline ends play without negative time', () => {
  const g = new Heist()
  move(g, 1, { x: -1 })
  g.left = 2
  phoneAction(g, 'openPhone')
  assert.equal(g.reason, 'time')
  assert.equal(g.left, 0)
  assert.equal(g.lost, 2)
})
test('ignoring one message and opening another changes the first bait on the next attempt', () => {
  const habits = new Habits(),
    g = new Heist({ habits })
  move(g, 1, { x: -1 })
  phoneAction(g, 'dismiss')
  assert.equal(g.lost, 0)
  move(g, 5)
  assert.equal(g.alert.type, 1)
  phoneAction(g, 'openPhone')
  assert.deepEqual(habits.odds, [1 / 3, 2 / 3, 1 / 2])
  const h = new Heist({ habits })
  move(h, 0.75, { x: -1 })
  assert.equal(h.alert.type, 1)
  assert.ok(h.alert.learned)
  h.step(0.01, { focus: true })
  assert.equal(h.mutes, 1)
  assert.equal(h.phone, null)
  assert.equal(h.alert, null)
  assert.equal(habits.odds[1], 0.5)
})
test('a current share link includes bounded notification counts without any chat messages', () => {
  const memory = new Memory(),
    counts = [1, 4, 0, 2, 6, 0],
    token = pack(memory, 0, 10, counts)
  assert.equal(token.length, 424)
  assert.deepEqual(unpack(token).savedHabits, counts)
  assert.deepEqual(new Habits([5, 4, 0, 2, 6, 0]).save(), [0, 0, 0, 0, 0, 0])
  const clip = pack(memory, 0, 10)
  assert.equal(unpack(clip + 'AAAAAAAAAAAAAAAA'), null)
})
test('a timed jump clears a real closed gate, lands, then waits for recharge', () => {
  const g = new Heist({ district: 1 })
  g.fox.x = 491
  movePlayer(g, 5, 0)
  assert.equal(g.fox.x, 491)
  move(g, 0.01, { x: 1, jump: true })
  move(g, 0.44, { x: 1 })
  assert.ok(g.fox.x > 530 && g.fox.lift > 45)
  move(g, 0.51, {})
  assert.equal(g.fox.lift, 0)
  g.step(0.01, { jump: true })
  assert.equal(g.fox.lift, 0)
  assert.ok(elevation(500, 159) > elevation(500, 345) && elevation(500, 345) > elevation(500, 531))
})
test('thermal limit blocks new training until cooling brings the simulated racks down', () => {
  const room = new ServerRoom(new Memory())
  room.turbo = true
  room.teach(0)
  room.teach(0)
  assert.equal(room.throttled, true)
  assert.equal(room.teach(2), false)
  assert.equal(room.model.seen, 6)
  respond('cooling on', room)
  room.tick(3)
  assert.equal(room.throttled, false)
  assert.equal(room.teach(2), true)
})
test('a timed server shift can succeed or time out without changing the saved owl', () => {
  const base = new Memory(),
    room = new ServerRoom(base)
  room.startShift()
  room.tick(26)
  assert.equal(room.shift.finished, true)
  assert.equal(room.shift.done, 0)
  respond('start shift', room)
  respond('turbo', room)
  respond('cooling on', room)
  for (const name of ['south', 'north', 'center']) {
    respond('train ' + name, room)
    room.tick(3.2)
  }
  assert.equal(room.shift.done, 3)
  assert.equal(room.shift.finished, true)
  assert.ok(room.shift.energy > 0)
  assert.equal(room.model.seen, 9)
  assert.equal(base.seen, 0)
  assert.equal(room.snapshot.saved.seen, 9)
  room.reset()
  assert.equal(room.model.seen, 0)
})
test('a shift runs out of energy early at sustained Turbo with active cooling', () => {
  const room = new ServerRoom(new Memory())
  room.startShift()
  respond('switch to turbo', room)
  respond('turn cooling on', room)
  room.tick(15)
  assert.ok(room.shift.clock > 0)
  assert.equal(room.shift.finished, true)
  assert.match(room.goal, /Out of power/)
})
test('the chat explains learned notifications and prediction follow-ups', () => {
  const room = new ServerRoom(new Memory())
  room.habits = new Habits()
  assert.match(respond('What distracts me?', room), /No evidence/)
  room.habits.observe(2, true)
  assert.match(respond('What distracts me?', room), /short clip.*67%/)
  respond('predict my next route', room)
  assert.match(respond('why?', room), /36 weights/)
  assert.match(respond('what did I do?', room), /No run/)
})
test('the owl can review a real loss and answer a prediction request about the copy', () => {
  const g = new Heist()
  move(g, 1.3, { x: 1 })
  phoneAction(g, 'openPhone')
  move(g, 2)
  const room = new ServerRoom(g.brain, 0, summary(g))
  assert.match(respond('my last run', room), /5s/)
  assert.match(respond('train north', room), /33% → 64%/)
  assert.match(respond('predict my next route', room), /guarding North/)
  assert.match(respond('is it a real 5T model?', room), /fictional/)
})
