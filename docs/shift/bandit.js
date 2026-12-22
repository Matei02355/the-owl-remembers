import { clamp } from './floor.js'
import * as T from '../vendor/three.js'
import { group, mesh, round, box, bake, shade, cylinder, glow, label } from './parts.js'

// The campus raccoon. Head, paws, feet and striped tail have independent pivots.
export function makeBandit(scene) {
  const root = group(scene),
    torso = group(root, 0, 0.62),
    coat = group(torso)
  const ink = '#171523',
    gray = '#9096a8',
    pale = '#fff1d2',
    hot = '#e02f37',
    dark = '#991e38'
  const ballGeo = new T.SphereGeometry(1, 16, 12)
  const oval = (p, c, x, y, z, w, h, d) => {
    const o = mesh(p, ballGeo, c, x, y, z)
    o.scale.set(w / 2, h / 2, d / 2)
    return o
  }
  oval(coat, ink, 0, -0.055, 0, 0.71, 0.63, 0.61)
  oval(coat, hot, 0, 0.133, 0, 0.81, 0.72, 0.69)
  oval(coat, dark, 0, 0.4, -0.14, 0.92, 0.43, 0.69)
  round(coat, '#33243c', 0, 0.12, -0.36, 0.63, 0.586, 0.32, 0.13)
  round(coat, '#7f3337', 0, 0.21, -0.51, 0.51, 0.23, 0.09, 0.04)
  box(coat, '!#ffc552', 0, 0.087, -0.566, 0.107, 0.094, 0.035)
  oval(coat, '#ffb45e', 0, 0.32, 0.296, 0.14, 0.12, 0.064)
  for (const x of [-1, 1]) {
    box(coat, '#f9d99b', x * 0.115, 0.235, 0.334, 0.025, 0.225, 0.025).rotation.z = x * 0.153
    oval(coat, '#3b3947', x * 0.24, 0.235, -0.526, 0.072, 0.077, 0.068)
  }
  bake(coat)
  const head = group(torso, 0, 0.657, 0.044)
  const face = group(head)
  oval(face, gray, 0, 0.029, 0, 1.08, 0.825, 0.881)
  oval(face, pale, 0, -0.107, 0.018, 1.078, 0.508, 0.854)
  for (const k of [-1, 1]) {
    const ear = group(face, k * 0.39, 0.27, -0.036)
    ear.rotation.z = -k * 0.55
    oval(ear, ink, 0, 0.06, 0, 0.377, 0.49, 0.219)
    oval(ear, '#ee9993', 0, 0.063, 0.056, 0.243, 0.339, 0.146)
    oval(face, ink, k * 0.244, -0.022, 0.31, 0.535, 0.266, 0.24).rotation.z = -k * 0.27
    oval(face, ink, k * 0.42, -0.071, 0.153, 0.253, 0.199, 0.265)
    oval(face, pale, k * 0.194, 0.004, 0.418, 0.139, 0.166, 0.074)
    oval(face, ink, k * 0.18, -0.003, 0.452, 0.084, 0.112, 0.04)
    oval(face, '!#fffdeb', k * 0.171, 0.027, 0.477, 0.026, 0.031, 0.013)
    oval(face, pale, k * 0.211, 0.114, 0.407, 0.194, 0.058, 0.052).rotation.z = k * 0.27
    oval(face, '#f2ae8c', k * 0.31, -0.128, 0.391, 0.089, 0.04, 0.027)
    oval(face, pale, k * 0.078, -0.14, 0.41, 0.226, 0.173, 0.159)
    for (const z of [-1, 1])
      box(face, ink, k * 0.441, -0.143 + z * 0.044, 0.33, 0.238, 0.014, 0.013).rotation.z = k * z * 0.18
  }
  oval(face, ink, 0, -0.092, 0.482, 0.149, 0.106, 0.107)
  oval(face, '#827788', -0.018, -0.07, 0.53, 0.063, 0.027, 0.011)
  oval(face, '#373149', 0, 0.329, -0.016, 0.9, 0.51, 0.791)
  cylinder(face, '#302840', 0, 0.256, -0.006, 0.488, 0.118, 32, 0.473)
  cylinder(face, hot, 0, 0.226, -0.006, 0.492, 0.039, 32)
  for (let i = 0; i < 27; i++) {
    const a = (i / 27) * Math.PI * 2
    box(face, '#4e445b', Math.sin(a) * 0.487, 0.277, Math.cos(a) * 0.487, 0.029, 0.08, 0.026).rotation.y = a
  }
  box(face, '#ff5264', 0, 0.27, 0.477, 0.245, 0.144, 0.043)
  box(face, '!#fff3bb', 0, 0.27, 0.503, 0.135, 0.036, 0.014)
  bake(face)
  const limbs = [-1, 1].map((k) => {
    const hip = group(root, k * 0.181, 0.471, 0)
    oval(hip, ink, 0, -0.156, 0, 0.246, 0.45, 0.247)
    round(hip, hot, 0, -0.334, 0.052, 0.247, 0.184, 0.396, 0.083)
    round(hip, pale, 0, -0.399, 0.057, 0.265, 0.081, 0.423, 0.035)
    const arm = group(torso, k * 0.331, 0.278, 0.043)
    oval(arm, hot, k * 0.057, -0.132, 0.042, 0.25, 0.452, 0.331)
    oval(arm, ink, k * 0.065, -0.313, 0.113, 0.253, 0.226, 0.251)
    return { arm: bake(arm), hip: bake(hip), k }
  })
  const tail = group(torso, 0, -0.11, -0.22)
  for (let i = 0; i < 8; i++) {
    const r = 0.21 + Math.sin(i * 0.429) * 0.192
    oval(tail, i % 2 ? ink : gray, Math.sin(0.36 * i) * 0.31, i * i * 0.014, -0.186 - i * 0.118, r, r, 0.357)
  }
  bake(tail)
  const loot = group(torso, 0, 0.23, 0.526)
  round(loot, '#19835b', 0, 0, 0, 1.05, 0.318, 0.053, 0.025)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 8; i++) box(loot, ink, (i - 3.5) * 0.123, 0.013, 0.031 * k, 0.096, 0.155, 0.026)
    for (let i = 0; i < 28; i++)
      box(loot, '!#efbd45', (i - 13.5) * 0.034, -0.121, k * 0.028, 0.023, 0.058, 0.01)
  }
  bake(loot)
  label(loot, 'RAM', '#102924', 0, 0.02, 0.055, 0.418, 0.17, '#afffa6', 'Mono')
  const shadow = shade(root, 0, 0.038, 0, 2.1, 1.45, 0.82)
  const badge = glow(root, '#ff453d', 0, 0.9, -0.22, 2.9, 2.1)
  badge.material.opacity = 0.19
  const red = shade(root, 0, 0.045, 0, 2.25, 2.25, 0.78, '#ff4c53', true)
  root.visible = false
  return (g) => {
    const a = g?.thief
    root.visible = !!a
    if (!a) return
    const p = g.player,
      running = !!a.path.length && !a.hidden,
      t = g.t
    const phase = a.stride
    const bounce = running ? Math.abs(Math.cos(phase)) * 0.086 : Math.sin(t * 5) * 0.016
    const turn = Math.atan2(p.x - a.x, p.z - a.z)
    const dir = running ? a.facing : turn
    root.position.set(a.x, 0, a.z)
    root.rotation.y = dir
    // Duck under the player's eye line on a close pass. Bend at the
    // hips and neck, keeping the shoes on the floor and the cap below
    // the camera even if a sprint crosses the thief's path.
    const u = clamp((2.38 - Math.hypot(p.x - a.x, p.z - a.z)) / 1.28, 0, 1)
    const tuck = u * u * (3 - 2 * u)
    torso.position.y = 0.62 + bounce * (1 - tuck) - tuck * 0.156
    torso.rotation.z = running ? Math.sin(phase) * 0.078 : 0
    torso.rotation.x = (running ? 0.127 : 0) + tuck * 0.89
    head.rotation.y = clamp(Math.atan2(Math.sin(turn - dir), Math.cos(turn - dir)), -0.84, 0.84)
    head.rotation.x = -0.14 + Math.cos(phase) * 0.045 - tuck * 0.49
    loot.visible = a.stolen
    loot.position.y = 0.23 + 0.22 * tuck
    loot.position.z = 0.526 - 0.12 * tuck
    tail.rotation.y = Math.sin(t * 5) * 0.675
    tail.rotation.x = 0.22 + 0.14 * Math.cos(phase) - 0.97 * tuck
    for (const { k, hip, arm } of limbs) {
      hip.rotation.x = (running ? k * Math.sin(phase) * 0.76 : 0) - tuck * 0.28
      hip.position.y = 0.47 + bounce * 0.88
      arm.rotation.x = (a.stolen ? -1.31 : running ? -k * Math.sin(phase) * 0.92 : -0.44) - tuck * 0.77
    }
    badge.material.opacity = a.dash > 0.36 ? 0.44 : 0.16 + 0.06 * Math.sin(t * 7)
    red.material.opacity = 0.55 + 0.19 * Math.sin(t * 6)
    shadow.material.opacity = 0.87 - bounce
  }
}
