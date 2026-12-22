import * as T from '../vendor/three.js'

const pi = Math.PI
const cache = new Map()
function pooled(key, create) {
  if (!cache.has(key)) cache.set(key, create())
  return cache.get(key)
}
export function paint(color) {
  if (typeof color !== 'string') return color
  const glow = color.startsWith('!')
  return pooled(color, () =>
    glow
      ? new T.MeshBasicMaterial({ color: color.slice(1) })
      : new T.MeshLambertMaterial({ color, flatShading: true })
  )
}
export function attach(group, object, x = 0, y = 0, z = 0) {
  group.add(object)
  object.position.set(x, y, z)
  return object
}
export const group = (parent, ...coords) => attach(parent, new T.Group(), ...coords)
export function mesh(parent, geo, color, x, y, z) {
  return attach(parent, new T.Mesh(geo, paint(color)), x, y, z)
}
export function box(parent, color, x, y, z, w, h, d) {
  const m = mesh(
    parent,
    pooled('box', () => new T.BoxGeometry()),
    color,
    x,
    y,
    z
  )
  m.scale.set(w, h, d)
  return m
}
export function oval(parent, color, x, y, z, w, h, d, n = 9) {
  const m = mesh(
    parent,
    pooled('ball' + n, () => new T.SphereGeometry(1, n, Math.max(4, n - 3))),
    color,
    x,
    y,
    z
  )
  m.scale.set(w, h, d)
  return m
}
export function cylinder(parent, color, x, y, z, top, bottom, h, n = 12) {
  const r = Math.max(bottom, top)
  const geo = pooled(
    ['taper', top / r, bottom / r, n].join(),
    () => new T.CylinderGeometry(top / r, bottom / r, 1, n)
  )
  const m = mesh(parent, geo, color, x, y, z)
  m.scale.set(r, h, r)
  return m
}
export function ring(parent, color, x, y, z, r, thick) {
  const m = mesh(
    parent,
    pooled('ring' + thick / r, () => new T.TorusGeometry(1, thick / r, 5, 32)),
    color,
    x,
    y,
    z
  )
  m.scale.setScalar(r)
  return m
}
export function diamond(parent, color, x, y, z, w, h, d = w) {
  const m = mesh(
    parent,
    pooled('diamond', () => new T.OctahedronGeometry()),
    color,
    x,
    y,
    z
  )
  m.scale.set(w, h, d)
  return m
}

// Flatten the many hand-built pieces of a rigid part into two vertex-colored
// meshes. Keep joints separate so wings, legs, the scarf and tail can move.
export function bake(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const bins = [[], []]
  root.traverse((o) => {
    if (!o.isMesh) return
    const index = Number(!!o.material.isMeshBasicMaterial)
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    const col = o.material.color,
      colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) col.toArray(colors, i)
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.deleteAttribute('uv')
    bins[index].push(geo)
  })
  root.clear()
  bins.forEach((batch, i) => {
    if (!batch.length) return
    const geo = T.mergeGeometries(batch, false)
    const mat = pooled('baked' + i, () =>
      i
        ? new T.MeshBasicMaterial({ vertexColors: true })
        : new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })
    )
    mesh(root, geo, mat, 0, 0, 0)
    batch.forEach((g) => g.dispose())
  })
  return root
}
export function texture(draw, w = 128, h = w) {
  const source = document.createElement('canvas')
  source.width = w
  source.height = h
  draw(source.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(source)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function light(parent, color, x, y, z, size, alpha = 0.72) {
  const overlay = pooled('glow', () =>
    texture((c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, '#ffffffff')
      g.addColorStop(0.24, '#ffffff8a')
      g.addColorStop(0.59, '#ffffff26')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    })
  )
  const mat = pooled(
    'glow' + color + alpha,
    () =>
      new T.SpriteMaterial({
        map: overlay,
        color,
        transparent: true,
        opacity: alpha,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
  )
  const sprite = attach(parent, new T.Sprite(mat), x, y, z)
  sprite.scale.set(size, size, 1)
  return sprite
}
export function shadow(parent, w, d) {
  const mat = pooled(
    'shadow',
    () =>
      new T.MeshBasicMaterial({
        map: texture((c) => {
          const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
          g.addColorStop(0, '#020420e6')
          g.addColorStop(0.52, '#02042092')
          g.addColorStop(1, '#02042000')
          c.fillStyle = g
          c.fillRect(0, 0, 128, 128)
        }),
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      })
  )
  const s = mesh(
    parent,
    pooled('plane', () => new T.PlaneGeometry()),
    mat,
    0,
    0,
    0
  )
  s.rotation.x = -pi / 2
  s.scale.set(w, d, 1)
  return s
}

export function foxModel(scene) {
  // Local forward is +X. The neck and paws ride a separate running cycle.
  const body = group(scene),
    coat = group(body)
  const dark = '#3c2330',
    amber = '#ff7723',
    hot = '#ed4916',
    pearl = '#fff4d5',
    scarf = '#19d5c6'
  oval(coat, hot, -3, 15, 0, 20, 10.5, 10)
  oval(coat, amber, -4, 18, 0, 18, 9, 10.5)
  oval(coat, pearl, 9, 15, 0, 10, 11, 9)
  cylinder(coat, scarf, 10, 23, 0, 11, 12, 7, 10).rotation.z = -0.42
  cylinder(coat, '#118595', 9, 20, 0, 11, 11, 3).rotation.z = -0.42
  oval(coat, scarf, 4, 25, 7, 4.6, 4, 4)
  bake(coat)
  const legs = []
  for (const z of [-6.4, 6.4])
    for (const x of [-12, 9]) {
      const leg = group(body, x, 13, z)
      oval(leg, x > 0 ? hot : amber, 0, -1, 0, 4.3, 7, 4)
      cylinder(leg, dark, 1, -7, 0, 3.2, 2.4, 8, 7).rotation.z = 0.15
      oval(leg, dark, 3, -11, 0, 4.4, 2.4, 3.1)
      legs.push(bake(leg))
    }
  const tail = group(body, -15, 14, 0)
  cylinder(tail, hot, -8, 3, 0, 5, 10, 18, 9).rotation.z = -1.87
  oval(tail, amber, -20, 8, 0, 16, 10.2, 10).rotation.z = -0.34
  cylinder(tail, pearl, -34, 14, 0, 1.3, 9.3, 19, 9).rotation.z = 1.09
  for (const sign of [-1, 1]) diamond(tail, pearl, -26, 11, sign * 6, 7, 5, 3)
  bake(tail)
  const cloth = group(body, 4, 25, 7)
  box(cloth, '#04aaad', -10, 0.6, 2, 21, 2.4, 6).rotation.z = -0.08
  box(cloth, scarf, -21, 2, 5, 12, 2.5, 7).rotation.y = 0.3
  bake(cloth)
  const head = group(body, 14, 30, 0)
  oval(head, amber, 1, 1, 0, 13, 12.5, 13, 11)
  for (const side of [-1, 1]) {
    const ear = group(head, 0, 10, side * 8)
    ear.rotation.x = side * 0.29
    cylinder(ear, dark, 0, 4, 0, 0.4, 7.6, 18, 4)
    cylinder(ear, hot, 0.3, 2, 0, 0.3, 7.6, 15, 4)
    cylinder(ear, '#ffd3a0', 2.4, 2, 0, 0.2, 4.8, 12, 4)
    oval(head, pearl, 5, -4, side * 6.7, 9, 6.5, 6.8)
    diamond(head, pearl, 0, -5, side * 11, 8, 4, 6)
    oval(head, '#241627', 10.6, 2.3, side * 7.7, 2.5, 3.6, 2.6)
    oval(head, '!#ffffff', 12.15, 3.65, side * 8.6, 1, 1.2, 1.1)
    box(head, dark, 9.4, 6.7, side * 7.3, 1.8, 1.1, 4.6).rotation.x = 0.26 * side
  }
  oval(head, pearl, 11, -4, 0, 10, 5.8, 6.5)
  oval(head, dark, 20, -2, 0, 3.1, 2.4, 3.4)
  bake(head)
  const cargo = group(body, -7, 37, 0)
  diamond(cargo, '!#98fffd', 0, 0, 0, 5.8, 9)
  light(cargo, '#16e9d8', 0, 0, 0, 35)
  const aura = group(body, 0, 18, 0)
  ring(aura, '!#60fee7', 0, -14, 0, 27, 1).rotation.x = pi / 2
  for (let i = 0; i < 7; i++)
    diamond(
      aura,
      '!#adfff2',
      Math.sin(i * 0.898) * 28,
      Math.cos(i * 13.8) * 14,
      Math.cos(i * 0.898) * 28,
      1.7,
      4
    )
  bake(aura)
  const shade = shadow(scene, 83, 39)
  const dust = light(scene, '#39e9df', 0, 0, 0, 100, 0.46)
  let yaw = 0.23
  return function update(p, t, y, veil, back) {
    const moving = p.moving,
      s = moving ? p.step : 0.2 * Math.sin(t * 2.7),
      jump = p.lift || 0
    const facing = p.yaw ?? (p.face === 1 ? -0.22 : -pi + 0.22)
    yaw += Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) * 0.33
    body.position.set(p.x, y + jump + (moving ? Math.abs(Math.sin(s)) * 2.5 : Math.sin(t * 2) * 0.75), p.y)
    body.rotation.y = yaw
    body.rotation.z = jump ? Math.sin((p.air || 0) * 6) * 0.18 : moving ? Math.sin(s * 2) * 0.035 : 0
    body.scale.setScalar(1.13)
    head.rotation.z = 0.05 * Math.sin(t * 4) + (jump ? 0.16 : 0)
    head.rotation.y = (moving ? -0.07 : 0.26) * Math.sin(t * 2.5) - 0.12
    legs.forEach(
      (leg, i) =>
        (leg.rotation.z = jump
          ? i % 2
            ? 0.8
            : -0.79
          : Math.sin(s + (i === 0 || i === 3 ? 0 : pi)) * (moving ? 0.87 : 0.1))
    )
    tail.rotation.y = 0.23 * Math.sin(t * 5)
    tail.rotation.z = 0.12 * Math.sin(t * 4) + 0.065 * Math.cos(s)
    cloth.rotation.z = Math.sin(t * 9) * 0.13
    cargo.visible = !!back
    cargo.rotation.y = t * 3
    cargo.position.y = 38 + 2 * Math.cos(t * 4)
    aura.visible = dust.visible = !!veil || p.hidden
    aura.rotation.y = t * 4
    dust.position.copy(body.position)
    dust.position.y += 19
    shade.position.set(p.x, y + 1.6, p.y)
    shade.rotation.z = yaw
  }
}

export function owlModel(scene) {
  const indigo = '#262353',
    navy = '#11162c',
    blue = '#5559a3',
    brass = '#d08a31',
    gold = '#ffd773'
  const bird = group(scene),
    chest = group(bird)
  oval(chest, indigo, 0, 0, 0, 25, 31, 18, 10)
  for (const side of [-1, 0, 1]) {
    const feather = diamond(chest, blue, side * 9, -24, -10, 8, 21, 6)
    feather.rotation.z = 0.35 * side
    for (let n = 0; n < 3; n++) diamond(chest, n % 2 ? blue : brass, side * 9, -13 - n * 5, 10, 6, 9, 7)
  }
  ring(chest, gold, 0, -11, 17, 6.4, 1.4)
  diamond(chest, '!#ffb532', 0, -11, 18, 4.4, 6.3, 3)
  bake(chest)
  const mask = group(bird, 0, 15, 4)
  oval(mask, indigo, 0, 0, 0, 31, 23, 21, 12)
  const wings = []
  for (const sign of [-1, 1]) {
    const x = sign * 13
    const tuft = cylinder(mask, indigo, sign * 22, 17, 0, 0.4, 12, 32, 5)
    tuft.rotation.z = -sign * 0.65
    cylinder(mask, brass, sign * 23, 18, 4, 0.4, 6, 27, 5).rotation.z = -sign * 0.65
    oval(mask, brass, x, 1, 12, 16, 16, 10)
    oval(mask, navy, x, 1, 17, 13, 13, 7)
    ring(mask, gold, x, 1, 22, 12.8, 1.9)
    ring(mask, brass, x, 1, 24, 9.7, 1.2)
    oval(mask, '!#ffb924', x, 1, 24, 8.5, 8.8, 4)
    oval(mask, navy, x, 1, 27.7, 3.8, 6.2, 2)
    oval(mask, '!#fff9be', x + 2, 4.8, 29, 2.2, 2.2, 1.1)
    const brow = box(mask, gold, sign * 15, 14, 22, 34, 4, 5)
    brow.rotation.z = sign * 0.39
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      box(mask, gold, x + Math.cos(a) * 13.2, 1 + Math.sin(a) * 13.2, 21, 3.5, 2.8, 3).rotation.z = a
    }
    const wing = group(bird, sign * 19, 4, 0)
    const panel = group(wing)
    panel.scale.x = sign
    for (let j = 0; j < 7; j++) {
      const f = group(panel, 7 + j * 7.7, -8 + j * 4, 0)
      f.rotation.z = -0.96 - j * 0.13
      diamond(f, j % 2 ? indigo : blue, 0, 0, 0, 9, 34 - j, 5)
      diamond(f, j % 2 ? navy : indigo, 0, 0, 2, 6, 28 - j, 4)
      diamond(f, brass, 0, 3, 5, 1.8, 17, 1)
    }
    const ridge = box(panel, brass, 28, 16, 1, 65, 6, 9)
    ridge.rotation.z = 0.37
    box(panel, gold, 28, 18, 3, 64, 2, 8).rotation.z = 0.37
    oval(panel, brass, 6, 6, 5, 11, 11, 7)
    ring(panel, gold, 7, 6, 12, 7, 1.8)
    oval(panel, navy, 7, 6, 12, 5, 5, 2)
    bake(panel)
    wings.push(wing)
  }
  diamond(mask, gold, 0, -8, 24, 5.8, 12, 7)
  bake(mask)
  const shade = shadow(scene, 121, 54)
  const eyes = [-1, 1].map((s) => light(mask, '#ffb22b', s * 13, 1, 31, 32, 0.37))
  return function update(o, t, y, alert) {
    const dir = Math.cos(o.angle)
    bird.position.set(o.x, y + 73 + Math.sin(t * 5) * 5, o.y)
    bird.rotation.x = -0.31
    bird.rotation.y = dir * 0.41
    mask.rotation.y = 0.31 * dir
    mask.rotation.x = -0.11 - 0.13 * Math.sin(o.angle)
    wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.49 * Math.cos(t * 6.1) - 0.14)))
    shade.position.set(o.x, y + 2, o.y)
    eyes.forEach((e) => e.scale.setScalar(alert ? 71 : 30))
  }
}
