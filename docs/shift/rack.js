import { group, box, round, bake, glow, label } from './parts.js'

// Two full-depth machines run on rails in the actual uplink bay.
export function serverBay(p) {
  const rig = group(p)
  round(rig, '#303a43', 0, 1.9, 0.252, 2.38, 1.927, 0.52, 0.056)
  box(rig, '#070d0e', 0, 1.888, 0.531, 2.148, 1.76, 0.062)
  for (const x of [-1, 1]) {
    box(rig, '#89969e', x * 1.092, 1.9, 0.58, 0.087, 1.827, 0.14)
    for (let i = 0; i < 16; i++) box(rig, '#1b2431', x * 1.092, 1.09 + i * 0.106, 0.659, 0.058, 0.042, 0.024)
  }
  for (let i = 0; i < 3; i++) box(rig, '#586674', 0, 1.28 + i * 0.577, 0.61, 2.11, 0.04, 0.16)
  for (let i = 0; i < 19; i++) box(rig, '#384a52', -0.947 + i * 0.105, 2.589, 0.591, 0.055, 0.16, 0.031)
  bake(rig)
  const machines = [0, 1].map((i) => {
    const y = 2.153 - i * 0.58
    const body = group(p, 0, y, 0.72),
      g = group(body)
    for (let j = 0; j < 2; j++) {
      const k = j ? 1 : -1
      box(g, '#bac5cb', k * 0.975, 0, -0.478, 0.086, 0.36, 1.056)
      box(g, '#34434a', k * 0.963, 0, 0.064, 0.125, 0.432, 0.111)
      round(g, '#e27b23', k * 0.961, 0, 0.124, 0.06, 0.293, 0.074, 0.022)
    }
    box(g, '#495766', 0, -0.046, -0.46, 1.899, 0.31, 1.05)
    box(g, '#11282b', 0, 0.114, -0.481, 1.83, 0.023, 0.936)
    for (let j = 0; j < 2; j++) {
      const x = j ? 0.541 : -0.541
      for (let k = 0; k < 11; k++) box(g, '#9aa8ac', x + (k - 5) * 0.032, 0.173, -0.476, 0.017, 0.106, 0.47)
      for (let k = 0; k < 2; k++) {
        box(g, '#20523b', x + (k ? -0.267 : 0.267), 0.19, -0.516, 0.02, 0.15, 0.651)
        box(g, '#182520', x + (k ? -0.267 : 0.267), 0.19, -0.516, 0.03, 0.095, 0.483)
      }
    }
    box(g, '#1b2029', 0, 0, 0.03, 1.755, 0.444, 0.12)
    for (let k = 0; k < 6; k++) {
      const x = (k - 2.5) * 0.273
      round(g, '#3f505a', x, 0.04, 0.109, 0.254, 0.293, 0.063, 0.021)
      box(g, '#1a2a32', x, 0.04, 0.15, 0.198, 0.23, 0.04)
      for (let j = 0; j < 4; j++) box(g, '#53636a', x, 0.087 - j * 0.043, 0.183, 0.141, 0.02, 0.036)
      box(g, '!#6ffff2', x, -0.084, 0.18, 0.082, 0.022, 0.035)
    }
    bake(g)
    label(
      body,
      i ? '02   BUILD' : '01   CAD',
      '#152425',
      -0.525,
      -0.16,
      0.164,
      0.561,
      0.081,
      '#cbfbe3',
      'Mono',
    )
    const active = glow(body, '#4efec4', 0.51, -0.094, 0.202, 0.7, 0.14)
    return { body, active }
  })
  label(p, 'CAPSTONE   /   LAB 07', '#ffba65', 0, 1.114, 0.612, 1.56, 0.116, '#141921', 'Mono')
  return (t, s) => {
    for (const [i, { body, active }] of machines.entries()) {
      const n = s?.rack.mounted ?? 0
      const installing = s?.panel === 3 && n === i
      body.visible = i < n || installing
      const q = s?.rack.slide || 0
      body.position.z = 0.61 + (installing ? (1 - q * q * (3 - 2 * q)) * 1.026 : 0)
      active.material.opacity = i < n ? 0.51 + 0.14 * Math.sin(t * 7) : 0
    }
  }
}
