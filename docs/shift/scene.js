import * as T from '../vendor/three.js'
import { makeBandit } from './bandit.js'
import { plant, reflectiveFloor } from './plant.js'
import { bitDrone, scanner } from './bit.js'
import { group, attach, box, glow, shade, bake } from './parts.js'
import { stations, rand, route, waypoint, clamp } from './floor.js'
function workLight(scene) {
  const emitter = group(scene)
  const beam = box(emitter, '!#c8fff3', 0, 0, 0.5, 0.009, 0.009, 1)
  const glowCore = glow(scene, '#39ffee', 0, 0, 0, 0.61, 0.92)
  const end = new T.Vector3()
  return (g, t, bot) => {
    const active = !!g?.task && !g.task.path.length && !g.hunting && g.panel !== 3
    emitter.visible = glowCore.visible = active
    if (!active) return
    const site = stations[g.task.id]
    const sweep = 0.57 * Math.sin(t * 5)
    end.set(
      site.x + 0.57 * Math.sin(site.yaw) + sweep * Math.cos(site.yaw),
      1.87 + 0.34 * Math.sin(t * 3),
      site.z + 0.57 * Math.cos(site.yaw) - sweep * Math.sin(site.yaw),
    )
    glowCore.position.copy(end)
    emitter.position.copy(bot.position)
    emitter.position.y -= 0.24
    emitter.lookAt(end)
    beam.scale.z = emitter.position.distanceTo(end)
    beam.position.z = beam.scale.z * 0.5
  }
}
function air(scene) {
  const r = rand(790),
    coords = []
  for (let i = 0; i < 620; i++) coords.push((r() - 0.5) * 20, 0.4 + r() * 4.1, (r() - 0.5) * 24)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  return attach(
    scene,
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: '#a7effa',
        size: 0.013,
        transparent: true,
        opacity: 0.31,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
}
// A short shower of sparks stays at the repaired hardware or recovered RAM.
function sparks(scene) {
  const n = 48,
    geo = new T.BufferGeometry(),
    rng = rand(127)
  const pos = new T.Float32BufferAttribute(new Float32Array(n * 3), 3)
  geo.setAttribute('position', pos)
  const bits = attach(
    scene,
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: '#8fffe7',
        size: 0.034,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  bits.frustumCulled = false
  bits.visible = false
  const velocities = Array.from({ length: n }, () => [
    rng() * 3.4 - 1.7,
    rng() * 3.4 + 0.3,
    rng() * 3.4 - 1.7,
  ])
  let last,
    thiefSpot,
    at = -1
  return (g, enabled) => {
    if (!g || !enabled) {
      bits.visible = false
      last = null
      return
    }
    if (last !== g) {
      last = g
      thiefSpot = null
      at = -1
      bits.visible = false
    }
    if (g.thief) thiefSpot = g.thief
    if (thiefSpot && g.secured) {
      at = g.t
      bits.position.set(thiefSpot.x, 1.04, thiefSpot.z)
      bits.material.color.set('#ffd372')
      thiefSpot = null
    } else if (g.justFixed && g.justFixed.at !== at && g.t - g.justFixed.at < 0.11) {
      const site = stations[g.justFixed.id]
      at = g.justFixed.at
      bits.position.set(site.x + 0.86 * Math.sin(site.yaw), 1.83, site.z + 0.86 * Math.cos(site.yaw))
      bits.material.color.set('#96ffe9')
    }
    const age = g.t - at
    bits.visible = age >= 0 && age < 0.64
    if (!bits.visible) return
    velocities.forEach(([vx, vy, vz], i) => pos.setXYZ(i, vx * age, vy * age - 4.9 * age * age, vz * age))
    pos.needsUpdate = true
    bits.material.opacity = 1 - (age / 0.64) ** 2
  }
}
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
  scene.fog = new T.FogExp2('#1b3c48', 0.041)
  scene.add(new T.HemisphereLight('#c2e6ff', '#658288', 0.7))
  attach(scene, new T.DirectionalLight('#fff0cb', 0.72), -4, 9, 3)
  const spot = attach(scene, new T.PointLight('#ffba6a', 22, 8, 1.58), 0, 3, -8.7)
  const rim = attach(scene, new T.PointLight('#9ef9ff', 22, 8, 1.72), -3, 3, 1)
  const head = attach(scene, new T.PointLight('#ffefd4', 13, 10, 1.66))
  const hall = plant(scene)
  const dust = air(scene),
    repairBeam = workLight(scene),
    burst = sparks(scene)
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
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
      Math.min(window.devicePixelRatio, 2, Math.sqrt((low ? 980000 : 2380000) / (W * H))),
    )
    renderer.setSize(W, H, false)
  }
  resize()
  function render(s, t) {
    if (W !== canvas.clientWidth || H !== canvas.clientHeight) resize()
    burst(s, !low && !reduceMotion.matches)
    dust.visible = !low && !reduceMotion.matches
    dust.position.set(0.13 * Math.sin(t * 0.7), 0.28 * Math.cos(t * 0.37), 0.37 * Math.sin(t * 0.51))
    thief(s)
    const closeUp = s?.panel === 3
    const run = s && !reduceMotion.matches ? Math.round(s.player.sprint * 40) * 0.1 : 0
    const fov = closeUp ? (small ? 66 : 48) : (small ? 82 : 67) + run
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
    const step = p && !reduceMotion.matches ? Math.sin(p.step) * p.speed : 0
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
      rim.position.set(1.7, 2.65, 1.82)
      rim.intensity = 21
      head.position.set(-0.3, 2.69, 5.08)
      head.intensity = 7
      spot.position.set(2.77, 2.68, -1.89)
      spot.color.set('#ff9f4e')
      spot.intensity = 25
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
        // Keep Bit in frame on a phone until the player leaves spawn.
        const intro = small ? clamp(1 - s.t * 1.65, 0, 1) : 0
        const x = b.x + (camera.aspect * 1.17 - b.x) * intro
        const size = 0.55 + (Math.min(0.55, camera.aspect * 0.56) - 0.55) * intro
        origin.position.set(x, s.task ? 2.05 : 1.89, b.z)
        const subject = s.task ? s.task.path[0] || stations[s.task.id] : p
        const yaw = Math.atan2(subject.x - x, subject.z - b.z)
        if (change) orient = yaw
        orient += Math.atan2(Math.sin(yaw - orient), Math.cos(yaw - orient)) * 0.097
        origin.rotation.y = orient
        origin.scale.setScalar(size * clamp((Math.hypot(p.x - x, p.z - b.z) - 0.7) / 1.48, 0.0001, 1))
        rim.position.copy(origin.position)
        rim.position.z += 0.072
        rim.position.y -= 0.53
        rim.intensity = s.task ? 6 : 2.5
      }
      head.position.copy(camera.position)
      head.position.y += 0.31
      head.intensity = 8
      spot.position.set(s.target.x * 0.7, 2.3, s.target.z * 0.73)
      spot.color.set(s.target.color)
      spot.intensity = s.hunting ? 27 + 8 * Math.sin(t * 10) : 26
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
    repairBeam(s, t, origin)
    shadow.visible = origin.visible
    hero.update(t, s?.speaking, s?.heat > 85)
    shadow.position.set(origin.position.x, 0.035, origin.position.z)
    drawFloor(!low)
    renderer.render(scene, camera)
    if (s && !small && !closeUp) {
      hand.position.x = 0.235 * (W / H - 1.778)
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(hand, handCam)
      renderer.autoClear = true
    }
    if (!s) return null
    target.set(s.target.x, s.hunting ? 2.38 : 2.43, s.target.z)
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
