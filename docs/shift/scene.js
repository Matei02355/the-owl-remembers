import * as T from '../vendor/three.js'
import { makeBandit } from './bandit.js'
import { plant, reflectiveFloor } from './plant.js'
import { bitDrone, scanner } from './bit.js'
import { group, attach, box, glow, shade, bake } from './parts.js'
import { route, waypoint, clamp } from './floor.js'
export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const camera = new T.PerspectiveCamera(67, 1, 0.024, 70)
  const scene = new T.Scene()
  scene.background = new T.Color('#172728')
  scene.fog = new T.FogExp2('#31474a', 0.046)
  scene.add(new T.HemisphereLight('#e5f5ff', '#778187', 0.715))
  attach(scene, new T.DirectionalLight('#fff0cb', 0.72), -4, 9, 3)
  const spot = attach(scene, new T.PointLight('#ffba6a', 22, 8, 1.58), 0, 3, -8.7)
  const rim = attach(scene, new T.PointLight('#9ef9ff', 22, 8, 1.72), -3, 3, 1)
  const head = attach(scene, new T.PointLight('#ffefd4', 13, 10, 1.66))
  const hall = plant(scene)
  const thief = makeBandit(scene)
  const drawFloor = reflectiveFloor(scene, camera, renderer)
  const hero = bitDrone(scene),
    shadow = shade(scene, 0, 0.034, 0, 2.4, 1.85, 0.94)
  const hand = new T.Scene(),
    handCam = new T.PerspectiveCamera(67, 1, 0.021, 3)
  hand.add(new T.HemisphereLight('#fffbe8', '#899393', 1.36))
  attach(hand, new T.DirectionalLight('#ffe3b2', 1.8), -1, 2, 2)
  const tool = scanner(hand)
  const path = [],
    alertPath = []
  for (let i = 0; i < 32; i++) {
    const g = group(scene)
    for (const d of [1, -1]) box(g, '!#fbc766', 0.076 * d, 0, 0, 0.197, 0.007, 0.045).rotation.y = d * 0.621
    path.push(bake(g))
    const red = group(scene)
    for (const d of [1, -1]) box(red, '!#ff4655', 0.093 * d, 0, 0, 0.25, 0.012, 0.082).rotation.y = d * 0.621
    alertPath.push(bake(red))
  }
  const toScreen = new T.Vector3()
  const target = new T.Vector3()
  let W,
    H,
    prev,
    small = false,
    low = false,
    cached,
    orient = 0
  function resize() {
    W = canvas.clientWidth
    H = canvas.clientHeight
    const aspect = W / H
    small = aspect < 1.12
    camera.aspect = aspect
    camera.fov = small ? 82 : 67
    camera.updateProjectionMatrix()
    handCam.aspect = aspect
    handCam.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.6, Math.sqrt((low ? 880000 : 1880000) / (W * H))),
    )
    renderer.setSize(W, H, false)
  }
  resize()
  function render(s, t) {
    if (W !== canvas.clientWidth || H !== canvas.clientHeight) resize()
    thief(s)
    const closeUp = s?.panel === 3
    const fov = closeUp ? (small ? 66 : 48) : small ? 82 : 67
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    const pathNow = s?.hunting ? alertPath : path
    for (const obj of s?.hunting ? path : alertPath) obj.visible = false
    const origin = hero.center
    const title = !s
    const change = !!s !== prev
    prev = !!s
    const p = s?.player
    const step = p ? Math.sin(p.step) * p.speed : 0
    if (title) {
      const phi = t * 0.154
      camera.position.set(
        small ? -0.16 + Math.sin(phi) * 0.08 : -1.37 + Math.sin(phi) * 0.33,
        1.47 + Math.sin(t * 0.27) * 0.057,
        6.45 + 0.32 * Math.sin(phi),
      )
      camera.lookAt(small ? 0.04 : 0.03, small ? 1.26 : 1.55, -4.7)
      origin.position.set(small ? -0.078 : 1.136, small ? 2.54 : 1.66, small ? 3.11 : 2.963)
      origin.rotation.y = (small ? -0.07 : -0.49) + 0.16 * Math.sin(t * 0.581)
      origin.scale.setScalar(small ? 0.91 : 1.315)
      rim.position.set(1.7, 2.45, 1.96)
      rim.intensity = 13
      head.position.set(-0.3, 2.69, 5.08)
      head.intensity = 7
      spot.position.set(3.3, 2.68, -1.23)
      path.forEach((a) => (a.visible = false))
      hall(t, [1, 0, 0, 0])
    } else {
      const pitch = p.pitch
      camera.position.set(p.x, 1.647 + Math.abs(step) * 0.04 + Math.sin(t * 2.06) * 0.006, p.z)
      camera.rotation.set(pitch, -p.yaw, step * 0.008, 'YXZ')
      if (closeUp) {
        const rackX = small ? 0 : -Math.min(1.48, (1.26 * camera.aspect) / 1.778)
        camera.position.set(
          rackX,
          small ? 2.45 : 3.26,
          small ? Math.min(6.6, 10.03 - 2.27 / camera.aspect) : 6.25,
        )
        camera.lookAt(rackX, small ? 2.45 - (11.02 - camera.position.z) * 0.418 : 1.64, 11.02)
      }
      if (s.bot) {
        const b = s.bot
        origin.position.set(b.x, 1.64, b.z)
        const yaw = Math.atan2(p.x - b.x, p.z - b.z)
        if (change) orient = yaw
        orient += Math.atan2(Math.sin(yaw - orient), Math.cos(yaw - orient)) * 0.097
        origin.rotation.y = orient
        origin.scale.setScalar(0.67 * clamp((Math.hypot(p.x - b.x, p.z - b.z) - 0.56) / 1.07, 0.0001, 1))
        rim.position.copy(origin.position)
        rim.position.z += 0.072
        rim.position.y -= 0.53
        rim.intensity = 1.86
      }
      head.position.copy(camera.position)
      head.position.y += 0.31
      head.intensity = 8
      spot.position.set(s.target.x * 0.7, 2.3, s.target.z * 0.73)
      spot.color.set(s.target.color)
      spot.intensity = 18
      hall(t, s.status, s)
      if (
        !cached ||
        cached.id !== s.target.id ||
        (s.hunting && Math.hypot(s.target.x - cached.tx, s.target.z - cached.tz) > 0.18) ||
        Math.hypot(p.x - cached.x, p.z - cached.z) > 0.22
      ) {
        const r = route(p, waypoint(s.target))
        cached = { x: p.x, z: p.z, tx: s.target.x, tz: s.target.z, r, id: s.target.id }
      }
      let from = cached,
        idx = 0
      for (const to of cached.r) {
        const dx = to.x - from.x,
          dz = to.z - from.z,
          n = Math.hypot(dx, dz)
        for (let j = 0.48; j < n && idx < path.length; j += 0.855) {
          const q = pathNow[idx++]
          q.visible = true
          q.position.set(from.x + (dx * j) / n, 0.049, from.z + (dz * j) / n)
          // Both chevron meshes point along local +Z.
          q.rotation.y = Math.atan2(dx, dz)
          q.scale.setScalar(1 + 0.26 * Math.sin(idx * 1.6 - t * 5))
        }
        from = to
      }
      for (; idx < path.length; idx++) pathNow[idx].visible = false
      tool(t, s, step)
    }
    origin.visible = !closeUp && !s?.hunting
    shadow.visible = origin.visible
    hero.update(t, s?.speaking, s?.heat > 85)
    shadow.position.set(origin.position.x, 0.035, origin.position.z)
    drawFloor(!low)
    renderer.render(scene, camera)
    if (s && !small && !closeUp) {
      hand.position.x = 0.28 * (W / H - 1.778)
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(hand, handCam)
      renderer.autoClear = true
    }
    if (!s) return null
    target.set(s.target.x, s.hunting ? 2.08 : 2.43, s.target.z)
    toScreen.copy(target).project(camera)
    return { x: (toScreen.x * 0.5 + 0.5) * W, y: (0.5 - toScreen.y * 0.5) * H, behind: toScreen.z > 1 }
  }
  return {
    render,
    quality(value) {
      low = value
      resize()
    },
  }
}
