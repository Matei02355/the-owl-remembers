import test from 'node:test'
import assert from 'node:assert/strict'
import { Memory, pack, unpack, dayKey, daily } from '../docs/game/brain.js'
import { Habits, phoneAction } from '../docs/game/distractions.js'
import { Heist, inBeam } from '../docs/game/sim.js'
import { gateClosed, createMap, onRoof } from '../docs/game/world.js'

const dirs = { r: { x: 1 }, l: { x: -1 }, u: { y: -1 }, d: { y: 1 }, s: {} }
function travel(game, path) {
  for (const [dir, seconds, press] of path) {
    for (let i = 0; i < Math.round(seconds * 100) && game.state !== 'end'; i++) {
      game.step(0.01, { ...dirs[dir], focus: i === 0 && press })
    }
  }
  return game
}
const direct = [
  ['r', 5.5],
  ['l', 5.5],
]
const quiet = [
  ['r', 1.25],
  ['r', 3.65, true],
  ['l', 1.6],
  ['l', 4, true],
]
const detour = [
  ['r', 0.9],
  ['d', 1.12],
  ['r', 1.15],
  ['r', 2.24, 1],
  ['u', 1.12],
  ['r', 0.8],
  ['l', 0.8],
  ['u', 1.12],
  ['l', 1],
  ['l', 2.39, 1],
  ['d', 1.12],
  ['l', 0.98],
]
const northern = detour.map(([k, ...rest]) => [k === 'u' ? 'd' : k === 'd' ? 'u' : k, ...rest])

test('a fresh player can deliver, or stop to check a ping and get caught', () => {
  const win = travel(new Heist(), direct),
    loss = travel(new Heist(), [['r', 1.8]])
  phoneAction(loss, 'openPhone')
  travel(loss, [['s', 1]])
  assert.equal(win.reason, 'home')
  assert.equal(win.brain.seen, 2)
  assert.equal(win.pings, 0)
  assert.equal(win.ignored, 2)
  assert.equal(win.bank, 100 + 25 + 60 + 5 * Math.ceil(win.left))
  assert.equal(loss.reason, 'caught')
  assert.equal(loss.bank, 0)
  assert.equal(loss.pings, 1)
  assert.ok(loss.left < 33)
})

test('the same run trains a real ambush, which can be countered with Focus', () => {
  const memory = new Memory()
  const a = travel(new Heist({ memory }), direct)
  const b = travel(new Heist({ memory }), direct)
  const c = travel(new Heist({ memory }), quiet)
  assert.equal(a.choices[0].lane, -1)
  assert.equal(b.choices[0].lane, 1)
  assert.equal(Math.round(b.choices[0].confidence * 100), 70)
  assert.equal(b.reason, 'caught')
  assert.equal(c.reason, 'home')
  assert.equal(c.pings, 0)
  assert.equal(c.mutes, 2)
  assert.ok(c.bank > a.bank)
  assert.equal(c.bonus, 60)
  assert.equal(c.badges, 3)
})

test('a very early muted notification also gives back a full two seconds', () => {
  const g = travel(new Heist(), [['r', 1.22, true]])
  assert.equal(g.mutes, 1)
  assert.equal(g.pings, 0)
  assert.ok(Math.abs(g.left - (g.total - g.t + 2)) < 0.001)
})
test('different histories change the physical interception from the same spawn', () => {
  function trained(lane) {
    const memory = new Memory()
    for (let n = 0; n < 6; n++) memory.observe(memory.predict({ district: 0 }), lane)
    return new Heist({ memory })
  }
  const a = trained(0),
    b = trained(2)
  assert.deepEqual(a.fox, b.fox)
  assert.deepEqual(a.map, b.map)
  assert.equal(a.owl.y, b.owl.y)
  assert.equal(a.plan.lane, 0)
  assert.equal(b.plan.lane, 2)
  const keys = [['u', 1.8]]
  travel(a, keys)
  travel(b, keys)
  assert.deepEqual(a.fox, b.fox)
  assert.equal(a.owl.y, 159)
  assert.equal(b.owl.y, 531)
  assert.equal(a.brain.seen, 6)
  assert.equal(b.brain.seen, 6)
})

test('a feint overrules a trained center guard and collects all story marks', () => {
  const memory = new Memory()
  travel(new Heist({ memory }), direct)
  const g = travel(new Heist({ memory }), detour)
  assert.equal(g.choices[0].lane, 1)
  assert.equal(g.choices[0].actual, 2)
  assert.equal(g.choices[1].actual, 0)
  assert.equal(g.badges, 7)
  assert.equal(g.plumes, 6)
  assert.equal(g.pings, 0)
  assert.equal(g.mutes, 2)
})
test('all districts are traversable with time to spare and every pickup is on a roof', () => {
  for (let district = 0; district < 3; district++) {
    const g = travel(new Heist({ district }), detour)
    assert.equal(g.reason, 'home')
    assert.ok(g.left > 5)
    assert.ok(g.frames.every((f) => onRoof(g.map.rects, f.x, f.y)))
    for (const mode of ['rush', 'story', 'daily'])
      for (let seed = 0; seed < 128; seed++) {
        const map = createMap(district, seed * 12379, mode)
        for (const item of map.items) assert.ok(onRoof(map.rects, item.x, item.y))
      }
  }
})
test('gates stop a moving fox and open on schedule, currents reverse below', () => {
  assert.equal(gateClosed(0, 0), true)
  assert.equal(gateClosed(1, 0), false)
  const market = travel(new Heist({ district: 1 }), [['r', 2.24]])
  assert.ok(market.fox.x < 492)
  travel(market, [['r', 0.24]])
  assert.ok(market.fox.x > 510)
  const tide = new Heist({ district: 2 })
  Object.assign(tide.fox, { x: 540, y: 159 })
  travel(tide, [['u', 0.1]])
  assert.ok(tide.fox.x > 540)
  Object.assign(tide.fox, { x: 540, y: 531 })
  travel(tide, [['d', 0.1]])
  assert.ok(tide.fox.x < 540)
})
test('beam has limited angle and range, focus cooldown cannot be bypassed', () => {
  const owl = { x: 0, y: 0, angle: 0 }
  assert.ok(inBeam(owl, { x: 210, y: 0 }))
  for (const p of [
    { x: -50, y: 0 },
    { x: 214, y: 0 },
    { x: 65, y: 100 },
  ])
    assert.equal(inBeam(owl, p), false)
  const g = travel(new Heist(), [
    ['s', 2, 1],
    ['s', 1, 1],
  ])
  assert.equal(g.veil, 0)
  assert.ok(g.cooldown > 1.79)
  travel(g, [
    ['s', 1.9],
    ['s', 0.2, 1],
  ])
  assert.ok(g.veil > 1.39)
})
test('the clock waits for input, a time loss freezes the replay and brain', () => {
  const g = travel(new Heist(), [['s', 4]])
  assert.equal(g.left, 40)
  travel(g, [['l', 41]])
  assert.equal(g.reason, 'time')
  assert.equal(g.frames.at(-1).left, 0)
  const n = g.frames.length
  assert.ok(n > 600 && n < 850)
  g.step(0.1, { x: 1 })
  assert.equal(g.frames.length, n)
  assert.equal(g.brain.seen, 0)
})
test('rush preserves banked loot through capture and ends on the bell', () => {
  const memory = new Memory()
  travel(new Heist({ memory }), direct)
  const g = travel(new Heist({ mode: 'rush', memory, seed: 0 }), quiet)
  assert.equal(g.deliveries, 1)
  const bank = g.bank
  travel(g, [['r', 5]])
  assert.ok(g.snares > 0)
  assert.equal(g.bank, bank)
  assert.equal(g.state, 'live')
  travel(g, [['l', 61]])
  assert.equal(g.reason, 'time')
  assert.equal(g.won, true)
  assert.equal(g.bank, bank)
})
test('challenge carries a full-precision snapshot, isolated from future training', () => {
  const source = travel(new Heist(), detour)
  const token = pack(source.brain, 2, 4294967295)
  assert.equal(token.length, 408)
  const data = unpack(token)
  assert.deepEqual(data, { saved: source.brain.save(), district: 2, seed: 4294967295 })
  const guest = new Heist({ ...data, mode: 'rival', memory: new Memory(data.saved) })
  const copy = new Memory(source.brain.save())
  assert.deepEqual(guest.plan.probs, copy.predict({ district: 2 }).probs)
  travel(guest, direct)
  assert.deepEqual(source.brain.save(), copy.save())
  assert.deepEqual(data.saved, copy.save())
})
test('invalid length, format, district, counts, non-finite and out-of-range weights are rejected', () => {
  const m = new Memory(),
    token = pack(m, 0, 14)
  for (const bad of [
    '',
    token + 'X',
    token.slice(0, -1),
    token.slice(0, -1) + '!',
    pack(m, 3, 14),
    pack({ ...m, hits: 1 }, 0, 14),
    pack({ ...m, seen: 1e8 + 1 }, 0, 14),
  ])
    assert.equal(unpack(bad), null)
  for (const val of [NaN, Infinity, -5]) {
    m.w[4] = val
    assert.equal(unpack(pack(m, 0, 14)), null)
    assert.deepEqual(new Memory(m).save(), new Memory().save())
  }
})
test('a daily ignores local history and requires its own key before pickup', () => {
  const spec = daily('2026-12-22')
  assert.deepEqual(spec, daily('2026-12-22'))
  assert.notDeepEqual(spec, daily('2026-12-23'))
  assert.equal(dayKey(new Date('2026-12-23T01:00:00+02:00')), '2026-12-22')
  const g = new Heist({ ...spec, mode: 'daily', memory: new Memory(spec.saved) })
  Object.assign(g.fox, { x: 1074, y: 345 })
  g.step(0.01, { x: 1 })
  assert.equal(g.unlocked, false)
  assert.equal(g.back, false)
  assert.deepEqual(spec.saved, daily('2026-12-22').saved)
})
test('366 consecutive UTC challenges are winnable via timed directional inputs', () => {
  const keyCounts = [0, 0]
  for (let i = 0; i < 366; i++) {
    const date = dayKey(new Date(Date.UTC(2026, 11, 22 + i))),
      spec = daily(date)
    const g = new Heist({ ...spec, mode: 'daily', memory: new Memory(spec.saved) })
    const south = g.map.items[g.map.keyIndex].y > 345
    keyCounts[Number(south)]++
    travel(g, south ? detour : northern)
    assert.ok(g.unlocked, date)
    assert.equal(g.reason, 'home', date)
  }
  assert.deepEqual(keyCounts, [185, 181])
})
