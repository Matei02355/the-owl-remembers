import { group, box, round, ring, cylinder, glow, label, tube, bake } from './parts.js'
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
      0.024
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
  const eyes = []
  for (const d of [-1, 1]) {
    const g = group(body, d * 0.192, 0.032, 0.577)
    round(g, '!#8cffe5', 0, 0, 0, 0.076, 0.183, 0.045, 0.02)
    glow(g, '#21fedd', 0, 0, 0.025, 0.46, 0.39)
    eyes.push(g)
    glow(body, '#38efea', d * 0.825, -0.564, -0.1, 0.81, 0.56)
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
    0.0095
  )
  return {
    center,
    update(t, talking = false, hot = false) {
      body.position.y = Math.sin(t * 2.35) * 0.045
      body.rotation.z = 0.038 * Math.sin(t * 1.35)
      body.rotation.x = 0.055 * Math.sin(t * 1.62)
      led.material.opacity = 0.3 + 0.65 * Math.pow(Math.sin(t * 3), 8)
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
    0.008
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
  return (t, s, move) => {
    pivot.position.set(
      0.247 + Math.sin(t * 1.5) * 0.004 + move * 0.009,
      -0.224 + Math.sin(t * 2) * 0.003 + Math.abs(move) * 0.009,
      -0.43
    )
    pivot.rotation.set(-0.37, -0.43, -0.1 + move * 0.035)
    const temp = Math.ceil(s.heat),
      job = s.target?.tag || '04',
      dist = Math.floor(s.dist)
    const key = [temp, job, dist, s.silent > 0].join()
    if (key === last) return
    last = key
    c.fillStyle = '#061d1f'
    c.fillRect(0, 0, 320, 256)
    c.fillStyle = s.heat > 84 ? '#ff7850' : '#87ffde'
    c.font = '27px Mono'
    c.fillText(s.silent > 0 ? 'DND   /   ON' : 'CHANNEL  ' + job, 19, 39)
    c.font = '100px Head'
    c.fillText(dist + ' M', 16, 150)
    c.font = '24px Mono'
    c.fillText('CORE    ' + temp + '°C', 19, 204)
    for (let i = 0; i < 20; i++) {
      c.globalAlpha = i < temp / 5 ? 1 : 0.21
      c.fillRect(20 + i * 14, 219, 10, 19)
    }
    c.globalAlpha = 1
    screen.needsUpdate = true
  }
}
