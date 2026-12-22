import { random } from './brain.js'

export const W = 1200,
  H = 680
export const home = { x: 125, y: 345 },
  vault = { x: 1075, y: 345 }
export const lanes = [159, 345, 531]
export const districts = [
  {
    name: 'Bellroof Quarter',
    subtitle: 'The first distraction',
    tip: 'Three crossings. The fastest path is easy to predict.',
    time: 40,
    roof: '#466386',
    side: '#213750',
    rim: '#98b3ba',
    accent: '#f2b162',
    shade: '#283e65',
  },
  {
    name: 'Lantern Market',
    subtitle: 'The group chat',
    tip: 'The center stalls close in turns. Time the crossing or slip around the stalls.',
    time: 35,
    roof: '#795476',
    side: '#402f55',
    rim: '#cc9c9b',
    accent: '#ff8d71',
    shade: '#4b395a',
  },
  {
    name: 'Tideworks',
    subtitle: 'The endless feed',
    tip: 'The currents pull you along. Use Focus to swim against the flow.',
    time: 32,
    roof: '#3a7481',
    side: '#174358',
    rim: '#84baba',
    accent: '#6ee1ca',
    shade: '#22475b',
  },
]
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const limit = (v, min, max) => Math.max(min, Math.min(v, max))
export const laneAt = (y) => (y < 251 ? 0 : y > 438 ? 2 : 1)

export function createMap(district, seed, mode) {
  // Rendering and collision use the same rooftop footprints.
  const rects = []
  function platform(x, y, w, h, type = 'slate') {
    rects.push({ x, y, w, h, type })
  }
  platform(55, 271, 211, 148)
  platform(934, 271, 211, 148)
  for (const x of [225, 877]) platform(x, 110, 98, 470)
  for (const y of lanes) {
    platform(274, y - 44, 164, 88)
    platform(762, y - 44, 164, 88)
  }
  if (district === 0) {
    for (const y of lanes) platform(420, y - 37, 360, 74, 'bridge')
    platform(389, 115, 82, 268)
    platform(729, 307, 82, 268)
    platform(511, 478, 178, 106)
    platform(536, 110, 128, 98)
  } else if (district === 1) {
    for (const y of lanes) platform(410, y - 45, 380, 90)
    for (const x of [398, 724]) platform(x, 117, 78, 456, 'wood')
    platform(538, 216, 124, 261, 'wood')
    platform(527, 185, 146, 69)
    platform(527, 436, 146, 69)
  } else {
    platform(413, 125, 374, 68, 'current')
    platform(413, 497, 374, 68, 'current')
    platform(413, 302, 374, 86, 'bridge')
    for (const x of [399, 726]) platform(x, 115, 75, 460)
    platform(564, 114, 72, 462, 'wood')
    platform(507, 213, 186, 77)
    platform(507, 400, 186, 77)
  }

  const rng = random(seed)
  const stars = [
    [
      [361, 159],
      [600, 159],
      [840, 159],
      [436, 251],
      [778, 436],
      [360, 531],
      [600, 531],
      [840, 531],
      [855, 345],
    ],
    [
      [352, 159],
      [600, 219],
      [843, 159],
      [436, 247],
      [761, 445],
      [355, 531],
      [600, 469],
      [842, 531],
      [842, 345],
    ],
    [
      [352, 159],
      [596, 159],
      [841, 159],
      [600, 251],
      [600, 437],
      [359, 531],
      [604, 531],
      [845, 531],
      [842, 345],
    ],
  ][district]
  const spots = [
    [393, 345],
    [696, 159],
    [498, 531],
    [926, 423],
    [274, 248],
    [692, 345],
    [510, 159],
    [696, 531],
  ]
  // Rotate pickup placement without breaking routes.
  const shift = mode === 'daily' || mode === 'rush' ? Math.floor(rng() * spots.length) : 0
  const pings = Array.from({ length: district + 3 }, (_, i) => {
    const spot = (i + shift) % spots.length,
      [x, y] = spots[spot]
    return {
      x,
      y,
      id: i,
      kind: 'ping',
      snippet: [
        'You in?',
        'See who liked it',
        'Just 10 seconds',
        'Read it now?',
        'They tagged you',
        'Tap to see',
        'Check your inbox',
        'Watch now?',
      ][spot],
      label: [
        'Group chat',
        'New like',
        'One more clip',
        'New reply',
        'Mention',
        'New post',
        'Inbox',
        'New video',
      ][spot],
    }
  })
  const items = stars.map(([x, y], id) => ({ x, y, id, kind: 'star' })).concat(pings)
  // Today's key replaces a star at an entrance to the north or south bridge.
  const keyIndex = mode === 'daily' ? [0, 2, 5, 7][Math.floor(rng() * 4)] : -1
  if (keyIndex >= 0) items[keyIndex].kind = 'key'
  const shadows = [
    { x: 274, y: 440 },
    { x: 925, y: 253 },
  ]
  const gates =
    district === 1
      ? [
          { x: 510, y: 345 },
          { x: 690, y: 345 },
        ]
      : []
  return { district, rects, items, gates, shadows, keyIndex }
}
export const gateClosed = (i, time) => (time + i * 2.7) % 5.4 < 2.25
export function onRoof(rects, x, y, margin = 8) {
  return rects.some(
    (r) => x >= r.x + margin && x <= r.x + r.w - margin && y >= r.y + margin && y <= r.y + r.h - margin
  )
}

export function movePlayer(g, dx, dy) {
  const { fox: p, map } = g
  function valid(x, y) {
    if (!onRoof(map.rects, x, y)) return false
    return !map.gates.some(
      (gate, i) =>
        gateClosed(i, g.t) &&
        Math.abs(y - gate.y) < 53 &&
        Math.abs(x - gate.x) < 18 &&
        Math.abs(p.x - gate.x) > Math.abs(x - gate.x)
    )
  }
  if (valid(p.x + dx, p.y)) p.x += dx
  if (valid(p.x, p.y + dy)) p.y += dy
}
