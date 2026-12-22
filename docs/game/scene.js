import * as T from '../vendor/three.js'
import { Scene as FlatScene, reduced } from './view.js'
import { ink } from './draw.js'
import { group, mesh, diamond, box, oval, ring, light, bake, foxModel, owlModel } from './models.js'
import { roofs } from './roofs.js'
import { routes } from './brain.js'
import { elevation as ground, lanes, limit, createMap } from './world.js'
import { REACH, HALF_ANGLE } from './sim.js'

const pi = Math.PI
const gold = '#ffe09b',
  aqua = '#8affe9'
const mix = (from, to, alpha) => from + (to - from) * alpha
function stars(scene) {
  const pool = []
  for (let i = 0; i < 9; i++) {
    const s = group(scene)
    diamond(s, '!#fff7a4', 0, 0, 0, 4.6, 14)
    diamond(s, '!#ffc145', 0, 0, 0, 11, 4.8, 11)
    bake(s)
    light(s, '#ffb11a', 0, 0, 0, 54, 0.85)
    pool.push(s)
  }
  const shard = group(scene)
  diamond(shard, '#16dcd3', 0, 0, 0, 17, 32)
  diamond(shard, '!#a2fff5', 0, 0, 0, 11, 35)
  ring(shard, '!#bfffff', 0, 0, 0, 23, 1.35).rotation.x = 0.95
  bake(shard)
  light(shard, '#23ffeb', 0, 0, 0, 100, 0.9)
  const key = group(scene)
  ring(key, '!#ffcc6a', 0, 9, 0, 9, 3)
  box(key, '!#ffd679', 0, -9, 0, 5, 21, 5)
  box(key, '!#fff29b', 5, -16, 0, 10, 5, 5)
  box(key, '!#ffe0ae', 3, -10, 0, 8, 4, 4)
  bake(key)
  light(key, '#ffc460', 0, 0, 0, 73)
  const circle = ring(scene, '!#82ffe9', 0, 0, 0, 39, 2)
  circle.rotation.x = pi / 2
  return (g, frame, t, map) => {
    const back = frame ? frame.back : g.back
    const unlocked = frame ? frame.unlocked : g.unlocked
    shard.visible = !back && unlocked
    shard.position.set(1075, 40 + Math.sin(t * 3) * 6, 345)
    shard.rotation.y = t * 1.6
    circle.visible = unlocked
    circle.position.set(back ? 125 : 1075, 2, 345)
    circle.scale.setScalar(1 + Math.sin(t * 3) * 0.06)
    key.visible = !unlocked
    for (let i = 0; i < pool.length; i++) {
      const n = map.items[i]
      pool[i].visible = false
      if (frame ? frame.collected & (1 << i) : n.gone) continue
      const obj = n.kind === 'key' ? key : pool[i]
      obj.visible = true
      obj.position.set(n.x, ground(n.x, n.y) + (n.kind === 'key' ? 40 : 23) + Math.sin(t * 3 + i) * 3, n.y)
      obj.rotation.y = t * 1.92
      if (n.kind === 'key') obj.rotation.z = 0.64
    }
  }
}

function searchlight(scene) {
  const steps = 22,
    verts = new Float32Array(steps * 3 * 3 * 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(verts, 3))
  const mat = new T.MeshBasicMaterial({
    color: '#ffc053',
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    forceSinglePass: true,
  })
  const m = mesh(scene, geo, mat, 0, 0, 0)
  m.frustumCulled = false
  const mark = group(scene)
  const ribbon = new T.MeshBasicMaterial({
    color: '#ffbe57',
    transparent: true,
    depthWrite: false,
    opacity: 0.24,
  })
  for (const z of [-32, 32]) {
    for (let x = 458; x < 756; x += 28) box(mark, ribbon, x, ground(x, 159) - 62 + 3, z, 21, 1.5, 4)
  }
  const floorGeo = new T.BufferGeometry(),
    floorV = new Float32Array(18 * 32)
  floorGeo.setAttribute('position', new T.BufferAttribute(floorV, 3))
  const paint = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.3,
    color: '#ffb542',
    side: T.DoubleSide,
    depthWrite: false,
    forceSinglePass: true,
  })
  const footprint = mesh(scene, floorGeo, paint, 0, 0, 0)
  footprint.frustumCulled = false
  return (o, alert, plan, t) => {
    const y = ground(o.x, o.y)
    mat.color.set(alert ? '#ff4449' : '#ffd170')
    mat.opacity = alert ? 0.4 : 0.19
    mark.visible = plan >= 0
    if (mark.visible) {
      mark.position.set(0, ground(280, lanes[plan]), lanes[plan])
      ribbon.opacity = 0.66 + Math.sin(t * 4) * 0.24
    }
    const beamPoint = (u, v) => {
      const a = o.angle + (2 * v - 1) * HALF_ANGLE
      const x = o.x + Math.cos(a) * u * REACH,
        z = o.y + Math.sin(a) * u * REACH
      return [x, ground(x, z) + 3, z]
    }
    const origin = [o.x, y + 82, o.y],
      base = beamPoint(0, 0)
    for (let i = 0; i < steps; i++) {
      const p = beamPoint(1, i / steps),
        q = beamPoint(1, (i + 1) / steps)
      verts.set(
        [
          ...origin,
          ...p,
          ...q,
          ...base,
          ...p,
          ...q,
          ...origin,
          ...base,
          ...(i === 0 ? p : i === steps - 1 ? q : base),
        ],
        i * 27
      )
    }
    let j = 0
    for (let i = 0; i < 8; i++)
      for (let v = 0; v < 4; v++) {
        const a = beamPoint(i / 8, v / 4),
          b = beamPoint((i + 1) / 8, v / 4),
          d = beamPoint(i / 8, (v + 1) / 4),
          e = beamPoint((i + 1) / 8, (v + 1) / 4)
        floorV.set([...a, ...b, ...d, ...d, ...b, ...e], j)
        j += 18
      }
    paint.color.copy(mat.color)
    geo.attributes.position.needsUpdate = floorGeo.attributes.position.needsUpdate = true
  }
}

function mapScene(map) {
  const stage = new T.Scene()
  const fog = ['#25365d', '#4d2d55', '#17455e'][map.district]
  stage.background = new T.Color(fog)
  stage.fog = new T.FogExp2(fog, 0.00064)
  const sky = new T.HemisphereLight('#ffeede', '#b0c1ff', 1.66)
  const sun = new T.DirectionalLight('#ffebcb', 2.08)
  sun.position.set(-510, 800, 400)
  const rim = new T.DirectionalLight('#94dfff', 1.42)
  rim.position.set(550, 260, -400)
  stage.add(sky, sun, rim)
  const city = roofs(stage, map),
    fox = foxModel(stage),
    owl = owlModel(stage),
    treasure = stars(stage),
    beam = searchlight(stage)
  return { stage, city, fox, owl, treasure, beam }
}

export class Scene {
  constructor(canvas, labels) {
    const context = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    if (!context) {
      labels.hidden = true
      return new FlatScene(canvas)
    }
    this.canvas = canvas
    this.labels = labels
    this.c = labels.getContext('2d')
    this.renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false })
    this.camera = new T.PerspectiveCamera(42, 1, 6, 3400)
    this.views = []
    this.wide = false
    this.orbit = -0.06
    this.angle = 0.75
    this.zoom = 1
    this.center = new T.Vector3()
    this.resize()
    new ResizeObserver(() => {
      if (this.resize() && this.last) this.paint(...this.last)
    }).observe(canvas.parentElement)
    let drag
    canvas.onpointerdown = (e) => {
      if (e.button !== 0) return
      drag = { x: e.clientX, y: e.clientY, a: this.angle, r: this.orbit }
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove = (e) => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return
      this.orbit = limit(drag.r - (e.clientX - drag.x) * 0.004, -0.82, 0.82)
      this.angle = limit(drag.a + (e.clientY - drag.y) * 0.004, 0.34, 1.36)
    }
    canvas.onlostpointercapture = () => (drag = null)
    canvas.ondblclick = () => {
      this.angle = 0.75
      this.orbit = -0.06
      this.zoom = 1
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      this.zoom = limit(this.zoom + e.deltaY * 0.001, 0.64, 1.37)
    }
  }
  toggle() {
    this.wide = !this.wide
    this.zoom = 1
    this.snap = true
    return this.wide ? 'City view · C to follow' : 'Follow view · Drag to orbit'
  }
  resize() {
    const node = this.canvas.parentElement
    const w = node.clientWidth,
      h = node.clientHeight
    if (!w || !h || (this.w === w && this.h === h)) return false
    this.w = w
    this.h = h
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const ratio = Math.min(1.75, devicePixelRatio, Math.sqrt(2350000 / (w * h)))
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    this.labels.width = w * ratio
    this.labels.height = h * ratio
    this.c.setTransform(ratio, 0, 0, ratio, 0, 0)
    return true
  }
  paint(g, time, i) {
    const fresh = !this.last || this.last[0] !== g
    this.last = [g, time, i]
    const frame = g.frames[i],
      p = frame ?? g.fox
    const o = frame ? { x: p.ox, y: p.oy, angle: p.angle, noise: p.noise } : g.owl
    const t = reduced ? 0 : frame ? p.t : time,
      clock = frame ? p.t : g.t
    const active = frame ? p.watch : !g.owl.watch || g.t < g.owl.watch
    const target = active ? (frame ? p.lane : g.plan.lane) : -1
    const state = frame ? p : g
    const map = frame && g.rush ? createMap(g.district, g.seed + p.banked, 'rush') : g.map
    const view = (this.views[g.district] ??= mapScene(map))
    const { camera: cam, w, h } = this
    const portrait = w / h < 1.24
    const wide = this.wide
    const tilt = wide ? 1.09 : this.angle
    const distance =
      (wide ? Math.max(835, 1730 / (w / h)) : portrait ? 605 : Math.max(560, 715 / (w / h))) * this.zoom
    const fov = wide ? 45 : portrait ? 57 : 46
    if (cam.fov !== fov) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    const yaw = wide ? 0 : this.orbit
    const height = ground(p.x, p.y)
    const look = (state.back ? -1 : 1) * (portrait ? 52 : 92)
    const goal = new T.Vector3(
      wide ? 600 : limit(p.x + look, portrait ? 182 : 248, portrait ? 1018 : 952),
      wide ? 24 : height + 33 + (p.lift || 0) * 0.19,
      wide ? 330 : 345 + (p.y - 345) * 0.79 - 78
    )
    this.center.lerp(goal, fresh || this.snap || reduced || i === 0 ? 1 : 0.155)
    this.snap = false
    const hDist = distance * Math.cos(tilt)
    cam.position.set(Math.sin(yaw) * hDist, distance * Math.sin(tilt), Math.cos(yaw) * hDist).add(this.center)
    cam.lookAt(this.center)
    view.city(t, clock)
    view.fox(p, t, height, state.veil, state.back)
    view.owl(o, t, ground(o.x, o.y), state.danger > 0 || !!o.noise)
    view.treasure(g, frame, t, map)
    view.beam(o, state.danger > 0 || !!o.noise, target, t)
    this.renderer.render(view.stage, cam)
    this.annotate(g, p, o, map, target, i)
  }
  project(x, z, dy = 0) {
    const v = new T.Vector3(x, ground(x, z) + dy, z).project(this.camera)
    return [((v.x + 1) * this.w) / 2, ((1 - v.y) * this.h) / 2]
  }
  annotate(g, p, o, map, target, i) {
    const { c, w, h } = this,
      frame = g.frames[i],
      state = frame ?? g
    const { rect, oval, text } = ink(c)
    c.clearRect(0, 0, w, h)
    const size = limit(h * 0.028, 12, 19)
    const label = (title, pos, color = gold, clamp = true) => {
      let [x, y] = pos
      c.font = '800 ' + size + 'px Manrope,sans-serif'
      const width = c.measureText(title).width + size * 1.6
      if (!clamp && (x < 0 || x > w || y < 0 || y > h)) return
      x = limit(x, width / 2 + 7, w - width / 2 - 7)
      y = limit(y, size * 1.2, h - 1.25 * size)
      rect(x - width / 2, y - size, width, size * 1.92, size * 0.85, '#091327f2', color + 'b0', 1.2)
      text(title, x, y + size * 0.3, color, size)
    }
    if (frame) {
      c.save()
      c.setLineDash([3, 5])
      c.lineCap = 'round'
      c.beginPath()
      for (let j = Math.max(0, i - 145); j <= i; j++) {
        const f = g.frames[j],
          at = this.project(f.x, f.y, 2)
        if (j === 0 || Math.abs(f.x - g.frames[j - 1].x) > 50) c.moveTo(...at)
        else c.lineTo(...at)
      }
      c.lineWidth = 3.5
      c.strokeStyle = aqua
      c.stroke()
      c.restore()
    }
    const key = map.items[map.keyIndex],
      back = state.back
    const [tx, tz, goal] = !state.unlocked
      ? [key.x, key.y, 'Key']
      : back
        ? [125, 345, 'Home']
        : [1075, 345, 'Moon shard']
    const pos = this.project(tx, tz, 107)
    label(pos[0] < 0 ? '‹ ' + goal : pos[0] > w ? goal + ' ›' : goal, pos, aqua)
    if (!frame && g.state === 'ready') label('You', this.project(p.x, p.y, 117))
    if (target >= 0) {
      const confidence = frame ? frame.guess : g.plan.confidence
      label(
        'AI guards ' + routes[target] + ' · ' + Math.round(confidence * 100) + '%',
        this.project(600, lanes[target], -5),
        '#ffce87'
      )
    }
    if (state.danger) {
      const [x, y] = this.project(p.x, p.y, 78)
      rect(x - 30, y, 60, 8, 4, '#301322', '#ffc6bb', 1)
      rect(x - 29, y + 1, 58 * state.danger, 6, 4, '#fa5454')
      const g = c.createRadialGradient(x, y, 48, x, y, Math.max(w, h) * 0.6)
      g.addColorStop(0, '#ff324100')
      g.addColorStop(1, '#ff324175')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }
    if (p.hidden) label('Hidden', this.project(p.x, p.y, 79), aqua)
    if (!frame)
      for (const e of g.events) {
        c.save()
        const v = (g.t - e.time) / 1.12
        c.globalAlpha = limit((1 - v) * 4, 0, 1)
        label(e.text, this.project(e.x, e.y, 79 + v * 48), e.color, false)
        c.restore()
      }
    if (!this.wide && w > 535) {
      const s = limit(w / 7250, 0.105, 0.17)
      c.save()
      c.translate(13, h - 542 * s - 12)
      c.scale(s, s)
      rect(0, 0, 1160, 542, 50, '#070d21df', '#7388a8', 4)
      for (const r of map.rects) rect(r.x - 20, r.y - 74, r.w, r.h, 8, '#486184')
      if (target >= 0) rect(396, lanes[target] - 95, 368, 42, 18, '#ffcd70')
      oval(p.x - 20, p.y - 74, 31, 31, '#ff8b38', '#fff6da', 9)
      oval(o.x - 20, o.y - 74, 28, 28, '#ffd35b', '#5b3820', 10)
      oval(tx - 20, tz - 74, 26, 26, aqua)
      c.restore()
    }
  }
}
