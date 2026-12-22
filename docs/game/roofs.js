import * as T from '../vendor/three.js'
import { random } from './brain.js'
import { W, H, districts, elevation as floor, gateClosed } from './world.js'
import { group, mesh, box, cylinder, oval, diamond, ring, bake, texture, light } from './models.js'

const pi = Math.PI
const gold = '#f9b851',
  sun = '!#ffde87',
  wood = '#925536',
  iron = '#243048',
  rim = '#799abd'
const colors = [
  ['#293e67', '#516e95', '#405b80'],
  ['#4c3556', '#845375', '#764663'],
  ['#204357', '#367585', '#275d6a'],
]

function paving(map) {
  const rand = random(18)
  return texture(
    (c) => {
      c.scale(2, 2)
      const [base, a, b] = colors[map.district]
      c.fillStyle = base
      c.fillRect(0, 0, W, H)
      function tile(x, y, w, h, top, bot) {
        let g = c.createLinearGradient(x, y, x, y + h)
        g.addColorStop(0, top)
        g.addColorStop(1, bot)
        c.fillStyle = g
        c.beginPath()
        c.roundRect(x + 1, y + 1, w - 2, h - 2, 2)
        c.fill()
        c.fillStyle = '#cee4fe30'
        c.fillRect(x + 3, y + 1, w - 6, 1.3)
        c.fillStyle = '#050e2740'
        c.fillRect(x + 2, y + h - 2, w - 4, 1.2)
        if (rand() < 0.4) {
          c.fillStyle = '#dcf3ff22'
          c.fillRect(x + 5, y + 5, rand() * (w - 10), 1)
        }
      }
      for (let j = 0; j < 30; j++)
        for (let i = -1; i <= 27; i++) {
          const x = i * 46 + (j % 2) * 23,
            y = j * 24
          tile(x, y, 46, 24, a, b)
          c.fillStyle = rand() < 0.52 ? '#08122b10' : '#cafbff09'
          c.fillRect(x, y, 46, 24)
        }
      for (const { x, y, w, h, type } of map.rects) {
        if (type === 'slate') continue
        c.save()
        c.beginPath()
        c.rect(x, y, w, h)
        c.clip()
        c.fillStyle = '#342739'
        c.fillRect(x, y, w, h)
        if (type === 'current') {
          c.fillStyle = '#168c99'
          c.fillRect(x, y, w, h)
          for (let i = 0; i < 80; i++) {
            c.fillStyle = rand() < 0.5 ? '#95fff135' : '#17538256'
            c.fillRect(x + rand() * w, y + rand() * h, 4 + rand() * 60, 1 + rand() * 2)
          }
        } else if (h > w) {
          for (let j = 0; j < h; j += 18) tile(x, y + j, w, 18, '#d79660', '#744e49')
        } else {
          for (let j = 0; j < w; j += 18) {
            tile(x + j, y, 18, h, '#cc8957', rand() < 0.4 ? '#935a45' : '#844f3f')
            c.fillStyle = '#291e2e'
            for (const k of [y + 8, y + h - 8]) {
              c.beginPath()
              c.arc(x + j + 9, k, 1.9, 0, 2 * pi)
              c.fill()
            }
            c.fillStyle = '#38203737'
            c.fillRect(x + j + 5, y + 18, 1, 6 + rand() * 32)
          }
        }
        c.restore()
      }
      for (const s of map.shadows) {
        c.save()
        c.translate(s.x, s.y)
        c.fillStyle = '#0c1935'
        c.strokeStyle = '#7faed1'
        c.lineWidth = 2
        c.beginPath()
        c.arc(0, 0, 29, 0, 2 * pi)
        c.fill()
        c.stroke()
        c.fillStyle = '#c9e6ff'
        c.beginPath()
        c.arc(0, 0, 14, 0, 2 * pi)
        c.fill()
        c.fillStyle = '#0c1935'
        c.beginPath()
        c.arc(7, -7, 14, 0, 2 * pi)
        c.fill()
        c.restore()
      }
    },
    W * 2,
    H * 2
  )
}

function deck(scene, map, decor) {
  const rand = random(127)
  const xs = new Set([0, W]),
    zs = new Set([0, 208, 302, 389, 481, H])
  for (const r of map.rects) {
    xs.add(r.x)
    xs.add(r.x + r.w)
    zs.add(r.y)
    zs.add(r.y + r.h)
  }
  for (let x = 433; x <= 768; x += 20) xs.add(x)
  xs.add(768)
  const X = [...xs].sort((a, b) => a - b),
    Z = [...zs].sort((a, b) => a - b)
  const inside = (x, z) => map.rects.some((r) => x > r.x && x < r.x + r.w && z > r.y && z < r.y + r.h)
  const top = [],
    uv = [],
    sides = [],
    shades = []
  function wall(x, z, xx, zz, type = 0) {
    const y = floor(x, z),
      yy = floor(xx, zz)
    const dx = xx - x,
      dz = zz - z,
      len = Math.hypot(dx, dz)
    const rail = box(
      decor,
      type === 1 ? '#bd8e60' : rim,
      (x + xx) / 2,
      (y + yy) / 2,
      (z + zz) / 2,
      Math.hypot(len, yy - y) + 1,
      5,
      4
    )
    rail.rotation.order = 'YXZ'
    rail.rotation.y = -Math.atan2(dz, dx)
    rail.rotation.z = Math.atan2(yy - y, len)
    const arch = type === 1
    const end = arch ? Math.min(y, yy) - 20 : -210
    const bright = new T.Color(arch ? '#674039' : dx ? '#30466a' : '#253554')
    const dark = new T.Color(arch ? '#281d3a' : '#0a142d')
    for (const v of [
      [x, y, z],
      [xx, yy, zz],
      [xx, end, zz],
      [x, y, z],
      [xx, end, zz],
      [x, end, z],
    ]) {
      sides.push(...v)
      const col = v[1] === end ? dark : bright
      shades.push(col.r, col.g, col.b)
    }
    if (!arch && dx > 0) {
      for (let xx0 = x + 15; xx0 < xx - 8; xx0 += 31) {
        const edge = floor(xx0, z)
        for (let r = 1; r < 4; r++) {
          box(decor, iron, xx0, edge - r * 38, zz + 1, 13, 22, 3)
          if (rand() < 0.71) {
            box(decor, rand() < 0.5 ? '!#ffb85f' : '!#ef8850', xx0, edge - r * 38 + 1, zz + 3, 8.5, 16, 1)
            box(decor, iron, xx0, edge - r * 38 + 2, zz + 4, 10, 1.8, 1)
          }
        }
      }
    }
  }
  for (let i = 1; i < X.length; i++)
    for (let j = 1; j < Z.length; j++) {
      const a = X[i - 1],
        b = X[i],
        d = Z[j - 1],
        e = Z[j],
        x = (a + b) / 2,
        z = (d + e) / 2
      if (!inside(x, z)) continue
      for (const [u, v] of [
        [a, d],
        [a, e],
        [b, e],
        [a, d],
        [b, e],
        [b, d],
      ]) {
        top.push(u, floor(u, v), v)
        uv.push(u / W, 1 - v / H)
      }
      const arch = x > 435 && x < 765 ? 1 : 0
      if (!inside(a - 0.1, z)) wall(a, d, a, e)
      if (!inside(b + 0.1, z)) wall(b, d, b, e)
      if (!inside(x, d - 0.1)) wall(b, d, a, d, arch)
      if (!inside(x, e + 0.1)) wall(a, e, b, e, arch)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(top, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  const mapTex = paving(map)
  mapTex.anisotropy = 4
  mesh(scene, geo, new T.MeshLambertMaterial({ map: mapTex }), 0, 0, 0)
  const walls = new T.BufferGeometry()
  walls.setAttribute('position', new T.Float32BufferAttribute(sides, 3))
  walls.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  mesh(scene, walls, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 0, 0, 0)
}

function house(decor, scene, x, z, home) {
  const h = group(decor, x, floor(x, z), z - 63)
  const blue = home ? '#187687' : '#584984',
    accent = home ? sun : '!#77fff8'
  box(h, '#644754', 0, 25, 0, 109, 66, 59)
  box(h, '#345172', 0, 32, 1, 100, 68, 58)
  const roof = cylinder(h, blue, 0, 88, 0, 0.4, 81, 64, 4)
  roof.rotation.y = pi / 4
  roof.scale.z *= 0.77
  box(h, '#273457', 0, 58, 0, 126, 6, 87)
  box(h, gold, 0, 61, 0, 125, 2.1, 86)
  box(h, iron, -35, 96, -10, 14, 45, 17)
  box(h, '#697aa1', -35, 119, -10, 20, 5, 23)
  for (const s of [-1, 1]) {
    box(h, iron, 35 * s, 33, 30, 17, 28, 5)
    box(h, sun, 35 * s, 33, 33, 12, 23, 1)
    box(h, wood, 35 * s, 34, 35, 13, 2, 2)
  }
  box(h, iron, 0, 20, 32, 35, 49, 6)
  box(h, accent, 0, 19, 36, 26, 40, 1)
  for (let i = 0; i < 3; i++) box(h, '#78869a', 0, 3 - i, 40 + i * 5, 42 + i * 5, 6 - 1.6 * i, 6)
  const clock = cylinder(h, gold, 0, 75, 32, 16, 16, 6, 14)
  clock.rotation.x = pi / 2
  cylinder(h, iron, 0, 75, 36, 13, 13, 3, 14).rotation.x = pi / 2
  if (home) {
    box(h, accent, 0, 73, 39, 12, 10, 2)
    cylinder(h, accent, 0, 81, 39, 0, 10, 7, 4).rotation.y = pi / 4
  } else diamond(h, accent, 0, 75, 39, 7, 10, 2)
  light(scene, home ? '#ffa431' : '#45fdeb', x, floor(x, z) + 26, z - 21, 85, 0.72)
}
function streetlamp(decor, scene, x, z) {
  const y = floor(x, z)
  cylinder(decor, iron, x, y + 14, z, 2.1, 3.8, 29, 7)
  cylinder(decor, iron, x, y + 31, z, 9, 5, 6, 7)
  cylinder(decor, sun, x, y + 40, z, 7, 6, 15, 7)
  cylinder(decor, iron, x, y + 51, z, 0.7, 10.5, 9, 7)
  light(scene, '#ffb343', x, y + 41, z, 68, 0.76)
}
function town(decor) {
  const rng = random(83839)
  for (let i = 0; i < 170; i++) {
    const x = rng() * 2400 - 600,
      z = rng() * 1900 - 820
    if (x > -30 && x < 1230 && z > 5 && z < 670) continue
    const y = (z > 615 ? -211 : -85) + rng() * 116
    const w = 43 + 63 * rng(),
      h = 44 + 76 * rng()
    const tower = group(decor, x, y, z)
    const a = rng()
    box(tower, a < 0.5 ? '#213155' : '#2d3e60', 0, -170, 0, w, 340, w)
    box(tower, '#45587c', 0, 0, 0, w * 1.1, 6, w * 1.1)
    const spire = cylinder(tower, a < 0.5 ? '#172749' : '#24375a', 0, h / 2 + 2, 0, 2, w * 0.82, h, 4)
    spire.rotation.y = pi / 4
    if (a < 0.3) {
      cylinder(tower, gold, 0, h + 4, 0, 0.6, 3, 23, 5)
      diamond(tower, sun, 0, h + 17, 0, 3, 5)
    }
    for (let r = 0; r < 4; r++) {
      const k = r % 2 ? -1 : 1
      if (rng() < 0.8)
        box(
          tower,
          rng() < 0.5 ? '!#ffd792' : '!#fc9652',
          w * k * 0.23,
          -19 - 40 * (r >> 1),
          w * 0.505,
          10,
          21,
          2.4
        )
    }
  }
  for (const [x, z] of [
    [363, 443],
    [834, 266],
    [661, 255],
    [506, 429],
    [179, 147],
    [1087, 134],
    [1058, 513],
    [129, 523],
  ]) {
    const y = z < 203 ? 20 : -109
    const house = group(decor, x, y, z)
    cylinder(house, '#243253', 0, -104, 0, 29, 34, 210, 8)
    cylinder(house, '#3b5273', 0, 0, 0, 38, 33, 6, 8)
    cylinder(house, '#384969', 0, 42, 0, 2, 38, 82, 8)
    cylinder(house, gold, 0, 86, 0, 1, 3.5, 28, 6)
    if (z < 203) {
      cylinder(house, sun, 0, -29, 30, 19, 19, 4, 16).rotation.x = pi / 2
      box(house, iron, 0, -24, 33, 2, 14, 1)
      box(house, iron, 5, -29, 33, 12, 2, 1.3)
    }
    for (let i = 0; i < 3; i++)
      for (const side of [-1, 1]) box(house, sun, side * 10, -62 - i * 36, 29, 6, 19, 3)
  }
}
function booth(decor, x, z) {
  const stall = group(decor, x, floor(x, z) - 12, z)
  box(stall, wood, 0, 0, 0, 66, 37, 35)
  for (let s of [-1, 1]) box(stall, wood, s * 29, 28, -10, 4, 55, 5)
  for (let i = -3; i <= 3; i++) {
    const stripe = i % 2 ? '#fe7064' : '#ffce87'
    box(stall, stripe, i * 10.8, 45, 0, 10.8, 5, 55).rotation.x = 0.32
    oval(stall, stripe, i * 10.8, 35, 26, 5.6, 6, 4)
    oval(stall, i % 2 ? gold : '#dd334e', i * 8, 20, 9, 5, 5, 5, 7)
  }
}

export function roofs(scene, map) {
  const decor = group(scene)
  deck(scene, map, decor)
  town(decor)
  house(decor, scene, 125, 345, true)
  house(decor, scene, 1075, 345, false)
  for (const [x, z] of [
    [225, 112],
    [976, 112],
    [226, 578],
    [975, 578],
    [56, 416],
    [1144, 416],
    [433, 305],
    [778, 384],
    [437, 569],
    [762, 122],
    [340, 389],
    [886, 309],
  ])
    streetlamp(decor, scene, x, z)
  const moving = []
  if (map.district === 1) {
    for (const p of [
      [359, 275],
      [843, 468],
      [675, 273],
      [510, 452],
    ])
      booth(decor, ...p)
    for (const [i, gate] of map.gates.entries()) {
      const y = floor(gate.x, gate.y)
      const bar = group(scene, gate.x, y, gate.y)
      box(bar, '#772e49', 0, 12, 0, 9, 24, 84)
      for (let k = -3; k <= 3; k++) box(bar, gold, 0, 12, k * 12, 10, 23, 4).rotation.x = -0.3
      bake(bar)
      const signal = light(scene, '#ff4433', gate.x, y + 34, gate.y, 53)
      for (const side of [-1, 1]) box(decor, gold, gate.x, y + 12, gate.y + side * 42, 8, 35, 9)
      moving.push((t) => {
        const closed = gateClosed(i, t)
        bar.position.y = y + (closed ? 0 : -27)
        signal.visible = closed
      })
    }
  }
  if (map.district === 2) {
    for (const [x, z] of [
      [500, 239],
      [695, 457],
    ]) {
      const wheel = group(scene, x, floor(x, z) - 10, z)
      ring(wheel, wood, 0, 0, 0, 51, 5)
      ring(wheel, gold, 0, 0, 4, 46, 2)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * pi
        box(wheel, wood, 0, 0, 0, 101, 6, 7).rotation.z = a
        box(wheel, '#a87950', Math.cos(a) * 49, Math.sin(a) * 49, 0, 12, 8, 30).rotation.z = a
      }
      bake(wheel)
      moving.push((t) => (wheel.rotation.z = t * 0.73))
    }
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1]) {
        const z = s === 1 ? 159 : 531
        const arrow = group(scene)
        for (const k of [-1, 1]) box(arrow, '!#9dfff0', 0, 0, k * 6, 5, 2, 20).rotation.y = k * s * -0.7
        bake(arrow)
        moving.push((t) => {
          const x = 600 + s * (((i * 54 + t * 73) % 324) - 162)
          arrow.position.set(x, floor(x, z) + 1.2, z)
        })
      }
  }
  bake(decor)
  const dots = new Float32Array(420 * 3)
  const rng = random(624)
  for (let j = 0; j < dots.length; j += 3) {
    dots[j] = rng() * 1900 - 320
    dots[j + 1] = rng() * 490 - 185
    dots[j + 2] = rng() * 870 - 110
  }
  const moteGeo = new T.BufferGeometry()
  moteGeo.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  const motes = new T.Points(
    moteGeo,
    new T.PointsMaterial({
      color: districts[map.district].accent,
      size: 2.1,
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
    })
  )
  scene.add(motes)
  return (t, clock) => {
    motes.position.set(Math.sin(t * 0.19) * 23, 12 * Math.sin(t * 0.52), Math.cos(t * 0.17) * 24)
    for (const step of moving) step(clock)
  }
}
