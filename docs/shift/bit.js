import { racks, stations } from './floor.js'
import { texture, sign, group, box, round, ring, cylinder, glow, label, tube, bake } from './parts.js'
const black = '#121a20',
  brass = '#e68b34',
  rubber = '#26303a',
  steel = '#8e9798',
  yellow = '#ffa314',
  white = '#e1ddc2'
export function bitDrone(parent) {
  const center = group(parent),
    body = group(center),
    shell = group(body)
  round(shell, rubber, 0, 0, -0.045, 1.17, 0.83, 0.88, 0.17)
  round(shell, yellow, 0, 0.048, 0.03, 1.24, 0.78, 0.85, 0.155)
  round(shell, black, 0, 0.018, 0.345, 1.145, 0.7, 0.357, 0.14)
  round(shell, '#3c4341', 0, 0.018, 0.39, 1.085, 0.634, 0.31, 0.127)
  round(shell, '#071720', 0, 0.018, 0.432, 1.052, 0.61, 0.279, 0.125)
  // Shock mounts, earpieces, lift rotors and safety rails
  for (const d of [-1, 1]) {
    const disc = (color, x, r, h) => {
      const a = cylinder(shell, color, x * d, -0.02, -0.04, r, h, 28)
      a.rotation.z = Math.PI / 2
    }
    disc(black, 0.63, 0.281, 0.12)
    disc(steel, 0.69, 0.247, 0.037)
    disc(yellow, 0.718, 0.214, 0.06)
    disc(rubber, 0.756, 0.121, 0.043)
    disc('!#ffcf6a', 0.78, 0.065, 0.01)
    for (let i = 0; i < 5; i++) box(shell, rubber, d * 0.625, 0.19, -0.24 + 0.055 * i, 0.013, 0.105, 0.023)
    const arm = group(shell, d * 0.5, -0.35, -0.1)
    cylinder(arm, black, 0, 0, 0, 0.122, 0.28)
    round(arm, steel, d * 0.16, -0.07, 0, 0.44, 0.144, 0.139, 0.04)
    cylinder(arm, rubber, d * 0.325, -0.08, 0, 0.177, 0.23)
    cylinder(arm, yellow, d * 0.325, -0.08, 0, 0.183, 0.143)
    cylinder(arm, '!#4bfad6', d * 0.325, -0.194, 0, 0.145, 0.05)
    ring(arm, black, d * 0.325, -0.165, 0, 0.153, 0.022).rotation.x = Math.PI / 2
    tube(
      shell,
      black,
      [
        [d * 0.35, 0.285, -0.39],
        [d * 0.604, 0.39, -0.32],
        [d * 0.68, 0.35, -0.12],
        [d * 0.67, 0.21, -0.064],
      ],
      0.024,
    )
    for (const s of [-1, 1])
      cylinder(shell, steel, d * 0.496, 0.016 + s * 0.255, 0.547, 0.018, 0.034, 8).rotation.x = Math.PI / 2
  }
  round(shell, white, 0, -0.439, 0, 0.77, 0.24, 0.63, 0.07)
  round(shell, black, 0, -0.462, 0.09, 0.63, 0.204, 0.54, 0.07)
  for (let i = 0; i < 8; i++) box(shell, steel, -0.2 + i * 0.057, -0.46, 0.36, 0.025, 0.085, 0.013)
  cylinder(shell, black, -0.34, 0.472, -0.16, 0.071, 0.085)
  cylinder(shell, steel, -0.34, 0.65, -0.16, 0.016, 0.344)
  cylinder(shell, brass, -0.34, 0.817, -0.16, 0.033, 0.076)
  cylinder(shell, '!#ff5734', -0.34, 0.863, -0.16, 0.043, 0.075)
  round(shell, rubber, 0.22, 0.46, -0.08, 0.43, 0.074, 0.21, 0.03)
  for (let i = 0; i < 3; i++) box(shell, '!#faffd6', 0.134 + i * 0.084, 0.463, 0.028, 0.052, 0.025, 0.013)
  bake(shell)
  label(body, 'B–05', '#201610', 0.357, 0.377, 0.446, 0.238, 0.067, '', 'Mono')
  // Rounded smoked glass, with reflected strip lights and a fine CRT grille.
  const visor = texture(
    (c, w, h) => {
      c.beginPath()
      c.roundRect(0, 0, w, h, 58)
      c.clip()
      const wash = c.createLinearGradient(0, 0, 0, h)
      wash.addColorStop(0, '#6eb6ce83')
      wash.addColorStop(0.21, '#23485950')
      wash.addColorStop(0.65, '#03111b67')
      wash.addColorStop(1, '#020a11c9')
      c.fillStyle = wash
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#aaeaff0b'
      for (let i = 0; i < h; i += 5) c.fillRect(0, i, w, 2)
      c.transform(1, 0, -0.52, 1, 65, 0)
      for (const [x, width] of [
        [22, 44],
        [75, 10],
        [382, 27],
        [418, 10],
      ]) {
        c.fillStyle = '#c9f8ff12'
        c.fillRect(x, 0, width, h)
      }
    },
    512,
    282,
  )
  sign(body, visor, 0, 0.017, 0.573, 1.005, 0.56, true)
  const eyes = [],
    jets = []

  for (const d of [-1, 1]) {
    const g = group(body, d * 0.192, 0.032, 0.577)
    round(g, '!#8cffe5', 0, 0, 0, 0.076, 0.183, 0.045, 0.02)
    glow(g, '#21fedd', 0, 0, 0.025, 0.46, 0.39)
    eyes.push(g)
    jets.push(glow(body, '#38efea', d * 0.825, -0.63, -0.1, 0.81, 0.56))
    for (let j = 0; j < 3; j++)
      box(body, '!#ed9255', d * (0.29 + j * 0.031), -0.064, 0.58, 0.012, 0.028, 0.004).rotation.z = -0.29
  }
  const led = glow(body, '#ff5426', -0.34, 0.877, -0.16, 0.54, 0.84)
  const mouth = group(body, 0, -0.054, 0.578)
  tube(
    mouth,
    '!#95ffe1',
    [
      [-0.064, 0.017, 0],
      [-0.04, -0.004, 0],
      [0, -0.014, 0],
      [0.04, -0.004, 0],
      [0.064, 0.017, 0],
    ],
    0.0095,
  )
  return {
    center,
    update(t, talking = false, hot = false) {
      body.position.y = Math.sin(t * 2.35) * 0.045
      body.rotation.z = 0.038 * Math.sin(t * 1.35)
      body.rotation.x = 0.055 * Math.sin(t * 1.62)
      led.material.opacity = 0.3 + 0.65 * Math.pow(Math.sin(t * 3), 8)
      for (const jet of jets) jet.scale.set(0.58, 0.93 + 0.11 * Math.sin(t * 21), 1)
      eyes.forEach((g, i) => {
        g.scale.y = hot ? 0.38 : Math.max(0.06, 1 - Math.pow(Math.max(0, Math.sin(t * 1.68)), 570))
        g.rotation.z = hot ? (i ? -1 : 1) * 0.43 : 0
        g.position.x = (i ? 0.194 : -0.194) + 0.025 * Math.sin(t * 1.65)
      })
      mouth.scale.y = talking ? 1.4 + Math.sin(t * 22) : hot ? -1 : 1
    },
  }
}
export function scanner(camera) {
  const pivot = group(camera),
    tool = group(pivot),
    body = group(tool)
  round(body, black, 0, -0.1, -0.027, 0.179, 0.325, 0.098, 0.02)
  round(body, yellow, 0, 0, -0.023, 0.197, 0.212, 0.12, 0.026)
  round(body, rubber, 0, 0.01, 0.021, 0.181, 0.177, 0.052, 0.02)
  round(body, black, 0, 0.01, 0.043, 0.161, 0.148, 0.025, 0.011)
  cylinder(body, rubber, -0.059, 0.13, -0.035, 0.014, 0.078)
  cylinder(body, steel, -0.059, 0.193, -0.035, 0.006, 0.097)
  cylinder(body, black, 0.059, 0.105, 0, 0.021, 0.031)
  cylinder(body, steel, 0.059, 0.115, 0, 0.021, 0.008)
  for (let n = 0; n < 4; n++) box(body, black, 0, -0.078 - 0.011 * n, 0.039, 0.096, 0.005, 0.006)
  for (let i = 0; i < 4; i++) round(body, '#343c39', 0.09, -0.077 - i * 0.03, 0, 0.064, 0.03, 0.127, 0.014)
  round(body, rubber, 0.155, -0.139, -0.04, 0.119, 0.162, 0.178, 0.04)
  cylinder(body, '#d05b19', 0.154, -0.245, -0.03, 0.095, 0.105, 12)
  tube(
    body,
    black,
    [
      [-0.089, 0.065, -0.034],
      [-0.139, 0.034, -0.042],
      [-0.146, -0.076, -0.023],
      [-0.09, -0.124, -0.026],
    ],
    0.008,
  )
  bake(body)
  const glass = label(tool, 'BIT / 5T', '#9bffdd', 0, 0.015, 0.057, 0.146, 0.119, '#092732')
  const screen = glass.material.map
  const a = document.createElement('canvas')
  a.width = 320
  a.height = 256
  screen.image = a
  screen.needsUpdate = true
  const c = a.getContext('2d')
  let last = ''
  // The plot uses the same fixed coordinates as the collision map. North is
  // Network. The white arrow shows which way the player is actually looking.
  const X = (p) => 218 + p.x * 7.7,
    Y = (p) => 126 + p.z * 7.7
  pivot.scale.setScalar(0.91)
  return (t, s, move) => {
    pivot.position.set(
      0.304 + Math.sin(t * 1.5) * 0.003 + move * 0.006,
      -0.181 + Math.sin(t * 2) * 0.002 + Math.abs(move) * 0.005,
      -0.43,
    )
    pivot.rotation.set(-0.287, -0.45, -0.093 + move * 0.035)
    const p = s.player,
      target = s.target,
      dist = Math.ceil(s.dist)
    const key = [
      dist,
      target.id,
      s.status.join(''),
      s.silent > 0,
      Math.round(p.x * 6),
      Math.round(p.z * 6),
      Math.round(p.yaw * 42),
      Math.round(target.x * 5),
      Math.round(target.z * 5),
    ].join()
    if (key === last) return
    last = key
    c.fillStyle = '#061d24'
    c.fillRect(0, 0, 320, 256)
    const tint = s.hunting ? '#ff6673' : target.color
    c.fillStyle = tint
    c.font = '34px Mono'
    c.fillText(s.hunting ? 'RAM' : '#' + target.tag, 13, 51)
    c.font = '74px Head'
    c.fillStyle = '#bcfff0'
    c.fillText(dist + 'm', 9, 146, 101)
    c.fillStyle = '#79fadb'
    c.font = '26px Mono'
    c.fillText(s.silent ? 'QUIET' : 'TRACK', 11, 209)
    c.fillStyle = '#154047'
    c.fillRect(119, 9, 194, 238)
    c.fillStyle = '#082327'
    c.fillRect(124, 14, 184, 228)
    for (const b of racks) {
      c.fillStyle = '#396068'
      c.fillRect(X(b) - 11, Y(b) - 25, 22, 50)
    }
    for (const station of stations) {
      c.fillStyle = s.status[station.id] === 2 ? '#7bffb5' : '#688489'
      c.fillRect(X(station) - 6, Y(station) - 6, 12, 12)
    }
    c.strokeStyle = tint
    c.lineWidth = 5
    c.beginPath()
    c.arc(X(target), Y(target), 13, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = tint
    c.fillRect(X(target) - 5, Y(target) - 5, 10, 10)
    c.save()
    c.translate(X(p), Y(p))
    c.rotate(p.yaw)
    c.beginPath()
    c.moveTo(0, -20)
    c.lineTo(13, 13)
    c.lineTo(0, 8)
    c.lineTo(-13, 13)
    c.closePath()
    c.strokeStyle = '#082327'
    c.stroke()
    c.fillStyle = '#f3ffff'
    c.fill()
    c.restore()
    screen.needsUpdate = true
  }
}
