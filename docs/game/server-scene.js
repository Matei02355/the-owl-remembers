import * as T from '../vendor/three.js'
import { group, attach, box, cylinder, ring, diamond, light, bake, owlModel } from './models.js'
import { limit } from './world.js'

// One small renderer is reused whenever the console opens. The paused city's
// WebGL canvas stays intact behind the dialog, including in the replay view.
let display
function makeRoom() {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) return null
  const screen = new T.WebGLRenderer({ canvas, context, alpha: false, antialias: true })
  screen.setSize(1000, 424, false)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1000 / 424, 2, 1300)
  scene.background = new T.Color('#081731')
  scene.fog = new T.FogExp2('#102544', 0.0016)
  const sun = attach(scene, new T.DirectionalLight('#fff0df', 2.45), 100, 260, 370)
  const rim = attach(scene, new T.DirectionalLight('#39f6ff', 1.8), -270, 40, -160)
  scene.add(new T.HemisphereLight('#a5d6ff', '#f6acaf', 1.46))
  const animateOwl = owlModel(scene)
  const base = group(scene),
    fans = [],
    leds = [],
    digital = []
  const ink = '#0b1124',
    iron = '#253c58',
    gold = '#e89b41',
    teal = '!#65ffe9'
  box(base, ink, 0, -13, -50, 760, 10, 960)
  box(base, '#132b46', 0, 136, -316, 610, 290, 12)
  for (let n = -5; n <= 5; n++) {
    box(base, iron, n * 51, 130, -305, 43, 264, 12)
    box(base, teal, n * 51 - 22, 130, -298, 1.3, 219, 2)
  }
  for (let n = -7; n <= 7; n++) {
    box(base, iron, n * 50, -7, 0, 1.7, 2, 720)
    box(base, iron, 0, -7, n * 50, 720, 2, 1.7)
  }
  for (let i = 0; i < 4; i++) {
    cylinder(base, i % 2 ? iron : ink, 0, i * 4 - 7, 0, 94 - i * 6, 97 - i * 6, 5, 32)
    ring(base, i % 2 ? teal : gold, 0, i * 4 - 5, 0, 94 - i * 6, 1.2).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 3; i++) {
    const r = ring(base, i === 1 ? gold : teal, 0, 95, -147, 97 + i * 10, i === 2 ? 2 : 1.5)
    r.rotation.x = -0.02
  }
  for (let i = 0; i < 36; i++) {
    const a = (2 * Math.PI * i) / 36
    box(
      base,
      i % 3 ? '!#51c7dc' : '!#ffe697',
      111 * Math.sin(a),
      95 + 111 * Math.cos(a),
      -145,
      2.6,
      i % 3 ? 5 : 13,
      3
    ).rotation.z = -a
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const rack = group(base, side * (151 + i * 17), 0, -212 + i * 79)
      rack.rotation.y = -side * 0.99
      box(rack, ink, 0, 91, 0, 73, 198, 62)
      for (const d of [-1, 1]) {
        box(rack, iron, d * 35, 91, 32, 5, 200, 6)
        box(rack, gold, d * 35, 91, 36, 1.2, 200, 1.2)
      }
      for (let j = 0; j < 11; j++) {
        const y = 4 + j * 11.7
        box(rack, j % 2 ? '#203952' : '#182941', 0, y, 32, 60, 10, 4)
        for (let k = 0; k < 6; k++) box(rack, k % 2 ? ink : '#466689', -25 + k * 4, y, 35, 2.3, 5, 1.6)
        box(rack, j % 3 ? teal : '!#ffd078', 6, y, 35, 3, 2.2, 2)
        box(rack, teal, 13, y, 35, 3, 2.2, 2)
        box(rack, j % 4 ? teal : '!#fd765e', 23, y, 35, 5, 2.2, 2)
      }
      ring(rack, iron, 0, 156, 33, 22, 4)
      ring(rack, '!#81c1d9', 0, 156, 35, 19, 1.4)
      const blade = group(scene)
      const center = rack.localToWorld(new T.Vector3(0, 156, 35))
      blade.position.copy(center)
      blade.rotation.order = 'YXZ'
      blade.rotation.y = rack.rotation.y
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3
        box(blade, '#4e8198', 9 * Math.sin(a), 9 * Math.cos(a), 0, 5, 15, 2).rotation.z = 0.28 - a
      }
      diamond(blade, gold, 0, 0, 2, 4, 4, 3)
      fans.push(bake(blade))
      const pt = rack.localToWorld(new T.Vector3(15, 76, 41))
      for (const heat of [false, true]) {
        const gl = light(scene, heat ? '#ff3e10' : '#31ffed', pt.x, pt.y, pt.z, 95, 0.49)
        leds.push({ gl, heat, i })
      }
    }
    for (const z of [-194, -70, 51, 172]) {
      box(base, teal, side * 103, -6, z, 2, 2, 106)
    }
  }
  bake(base)
  const halo = light(scene, '#25e9ff', 0, 68, -60, 275, 0.54)
  for (let i = 0; i < 26; i++) {
    const a = i * 1.82
    digital.push(diamond(scene, i % 5 ? teal : '!#ffc456', 69 * Math.cos(a), 0, 69 * Math.sin(a), 1.2, 2.4))
  }
  let angle = 0,
    drag,
    turn = 0,
    last = 0
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, angle]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (drag && canvas.hasPointerCapture(e.pointerId))
      angle = limit(drag[1] - (e.clientX - drag[0]) * 0.003, -0.38, 0.38)
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.ondblclick = () => {
    angle = 0
  }
  function render(room, time) {
    const hot = room.temp >= 80
    const yaw = angle + Math.sin(time * 0.49) * 0.094
    camera.position.set(269 * Math.sin(yaw), 115 + 6 * Math.sin(time * 0.7), 269 * Math.cos(yaw))
    camera.lookAt(0, 78, 0)
    animateOwl({ x: 0, y: 0, angle: Math.PI / 2 + 0.24 * Math.sin(time * 0.9) - yaw }, time, 6, hot)
    halo.material = hot ? leds[1].gl.material : leds[0].gl.material
    rim.color.set(hot ? '#ff4323' : '#39f6ff')
    sun.intensity = room.turbo ? 2.9 : 2.45
    turn += Math.max(0, time - last) * (room.cooling ? 10 : 0.25)
    last = time
    for (const fan of fans) fan.rotation.z = turn
    for (const { gl, heat, i } of leds) {
      gl.visible = hot === heat
      gl.scale.setScalar((room.turbo ? 122 : 73) + 18 * Math.cos(time * 4 + i))
    }
    for (const [i, p] of digital.entries()) {
      p.position.y = 10 + ((i * 57 + time * (room.turbo ? 72 : 31)) % 132)
      p.scale.y = room.cooling ? 5.8 : 2.4
    }
    screen.render(scene, camera)
  }
  return { canvas, render }
}

export function mountServers(placeholder) {
  display ??= makeRoom()
  if (!display) return null
  display.canvas.id = placeholder.id
  display.canvas.setAttribute('aria-label', 'A 3D owl in a server hall. Drag to look around.')
  display.canvas.title = 'Drag to look around'
  placeholder.replaceWith(display.canvas)
  return display.render
}
