import * as T from '../vendor/three.js'
const cache = new Map()
function pooled(k, make) {
  if (!cache.has(k)) cache.set(k, make())
  return cache.get(k)
}
export function attach(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export const group = (p, ...v) => attach(p, new T.Group(), ...v)
export function paint(c) {
  if (typeof c !== 'string') return c
  return pooled(c, () =>
    c.startsWith('!')
      ? new T.MeshBasicMaterial({ color: c.slice(1) })
      : new T.MeshLambertMaterial({ color: c })
  )
}
export function mesh(p, g, c, ...v) {
  return attach(p, new T.Mesh(g, paint(c)), ...v)
}
export function box(p, c, x, y, z, w, h, d) {
  const m = mesh(
    p,
    pooled('box', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z
  )
  m.scale.set(w, h, d)
  return m
}
export function round(p, c, x, y, z, w, h, d, r = 0.12) {
  const key = ['round', w, h, d, r].join()
  const geo = pooled(key, () => {
    const g = new T.BoxGeometry(w, h, d, 5, 5, 5)
    const v = g.attributes.position
    for (let i = 0; i < v.count; i++) {
      const a = new T.Vector3().fromBufferAttribute(v, i)
      const core = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r)
      const b = a.clone().clamp(core.clone().negate(), core)
      for (const k of ['x', 'y', 'z']) {
        const f = Math.abs(a[k]) / (core[k] + r),
          s = Math.sign(a[k])
        a[k] = s * (f > 0.95 ? core[k] + r : f > 0.5 ? core[k] + r * 0.51 : core[k])
        b[k] = s * core[k]
      }
      a.sub(b).normalize().multiplyScalar(r).add(b)
      v.setXYZ(i, a.x, a.y, a.z)
      const norm = a.clone().sub(b).normalize()
      g.attributes.normal.setXYZ(i, norm.x, norm.y, norm.z)
    }
    return g
  })
  return mesh(p, geo, c, x, y, z)
}
export function cylinder(p, c, x, y, z, r, h, n = 20, r2 = r) {
  const o = mesh(
    p,
    pooled('c' + [n, r2 / r], () => new T.CylinderGeometry(1, r2 / r, 1, n)),
    c,
    x,
    y,
    z
  )
  o.scale.set(r, h, r)
  return o
}
export function ring(p, c, x, y, z, r, b = 0.02) {
  return mesh(
    p,
    pooled('r' + [r, b], () => new T.TorusGeometry(r, b, 6, 36)),
    c,
    x,
    y,
    z
  )
}
export function tube(p, c, points, r = 0.027) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))), 16, r, 7, false),
    c
  )
}
// Static hardware is batched per room or movable part, not per screw or LED.
export function bake(root) {
  root.updateWorldMatrix(true, true)
  const inverse = root.matrixWorld.clone().invert(),
    bins = [[], []]
  root.traverse((o) => {
    if (!o.isMesh || o.material.map || o.material.transparent) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
    const rgb = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < rgb.length; i += 3) o.material.color.toArray(rgb, i)
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.deleteAttribute('uv')
    bins[+!!o.material.isMeshBasicMaterial].push(g)
  })
  root.clear()
  bins.forEach((batch, i) => {
    if (!batch.length) return
    const data = T.mergeGeometries(batch, false)
    mesh(
      root,
      data,
      pooled('v' + i, () =>
        i
          ? new T.MeshBasicMaterial({ vertexColors: true })
          : new T.MeshLambertMaterial({ vertexColors: true })
      )
    )
    batch.forEach((g) => g.dispose())
  })
  return root
}
export function texture(draw, w = 512, h = 256) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  draw(a.getContext('2d'), w, h)
  const m = new T.CanvasTexture(a)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
export function sign(p, map, x, y, z, w, h, transparent = false) {
  const m = new T.MeshBasicMaterial({ map, transparent, depthWrite: !transparent })
  const q = mesh(
    p,
    pooled('plane', () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z
  )
  q.scale.set(w, h, 1)
  return q
}
export function label(p, txt, color, x, y, z, w, h, bg = '', font = 'Head') {
  const ratio = w / h
  const t = pooled('l' + [txt, color, bg, font, ratio], () =>
    texture(
      (c, a, b) => {
        if (bg) {
          c.fillStyle = bg
          c.fillRect(0, 0, a, b)
        }
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillStyle = color
        c.font = b * (font === 'Head' ? 0.83 : 0.9) + 'px ' + font
        c.fillText(txt, a / 2, b * 0.55, a * 0.94)
      },
      Math.min(1536, Math.ceil(ratio * 144)),
      144
    )
  )
  return sign(p, t, x, y, z, w, h, !bg)
}
export function glow(p, c, x, y, z, size, a = 0.5) {
  const map = pooled('glow', () =>
    texture(
      (ctx) => {
        const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
        g.addColorStop(0, '#ffffff')
        g.addColorStop(0.16, '#ffffff71')
        g.addColorStop(0.45, '#ffffff20')
        g.addColorStop(1, '#ffffff00')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 128, 128)
      },
      128,
      128
    )
  )
  const mat = new T.SpriteMaterial({
    map,
    color: c,
    depthWrite: false,
    transparent: true,
    opacity: a,
    blending: T.AdditiveBlending,
  })
  const m = attach(p, new T.Sprite(mat), x, y, z)
  m.scale.setScalar(size)
  return m
}
export function shade(p, x, y, z, w, d, a = 0.9, c = '#050708', add = false) {
  const m = sign(
    p,
    pooled('fade', () =>
      texture(
        (ctx) => {
          const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
          g.addColorStop(0, '#ffffff')
          g.addColorStop(0.48, '#ffffff90')
          g.addColorStop(1, '#ffffff00')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, 128, 128)
        },
        128,
        128
      )
    ),
    x,
    y,
    z,
    w,
    d,
    true
  )
  m.material.color.set(c)
  m.material.opacity = a
  m.rotation.x = -Math.PI / 2
  if (add) m.material.blending = T.AdditiveBlending
  return m
}
