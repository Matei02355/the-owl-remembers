import { W, H, lanes, limit, createMap } from './world.js'
import { ink, tau } from './draw.js'
import { paintBase, animateCity } from './city.js'
import { fox, owl, beam, ping, shard, vaultKey } from './actors.js'

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const img = new Image()
img.src = new URL('../art/skyline.webp', import.meta.url)
const gold = '#ffe1a0',
  teal = '#96fff6'

export function wind(canvas) {
  const c = canvas.getContext('2d')
  const { star, glow, shape } = ink(c)
  let then = 0
  function breeze(now) {
    if (!canvas.isConnected) return
    if (!reduced) requestAnimationFrame(breeze)
    if (!canvas.offsetWidth || (now - then < 42 && !reduced)) return
    then = now
    const w = canvas.offsetWidth,
      h = canvas.offsetHeight,
      t = now / 1000
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    c.clearRect(0, 0, w, h)
    for (let i = 1; i <= 88; i++) {
      const x = w * ((i * 0.6221 + 0.004 * t) % 1),
        y = h * ((i * 0.41733 + 0.98 - ((0.016 * t) % 1)) % 1)
      c.globalAlpha = 0.16 + 0.55 * (1 + Math.sin(1.7 * t + i)) * 0.5
      glow(x, y, 6, '#ffd68872')
      star(x, y, 1 + (i % 4), gold)
    }
    for (let n = 0; n < 6; n++) {
      const u = (t * 0.05 + n * 0.168) % 1
      c.save()
      c.translate(w * (1.025 - u * 0.48 + 0.035 * Math.sin(u * 19 + n)), h * (-0.05 + u * 1.13))
      c.rotate(t * 1.4 + n * 5)
      c.globalAlpha = 0.77
      c.scale(1, Math.cos(n + t * 2.7))
      shape('M-11 0 Q-3 -8 12 -3 Q6 5 -11 0', n % 2 ? '#e77d25' : '#a4492b')
      shape('M-11 0 Q-1 -3 12 -3 Q-1 -1 -11 0', gold)
      c.restore()
    }
    c.globalAlpha = 1
  }
  requestAnimationFrame(breeze)
}

function label(c, msg, x, y, col = gold, size = 15) {
  const { text, rect } = ink(c)
  c.font = '800 ' + size + 'px Manrope,sans-serif'
  const w = c.measureText(msg).width + size * 1.65
  rect(x - w / 2, y - size * 0.99, w, size * 1.84, size * 0.77, '#0b132df5', col + '85', 1.25)
  text(msg, x, y + size * 0.28, col, size)
}

function trace(c, frames, i, color) {
  c.beginPath()
  let prev
  for (let n = Math.max(0, i - 165); n <= i; n++) {
    const f = frames[n]
    if (!prev || Math.abs(f.x - prev.x) > 50) c.moveTo(f.x, f.y)
    else c.lineTo(f.x, f.y)
    prev = f
  }
  c.strokeStyle = color
  c.lineWidth = 4
  c.setLineDash([4, 8])
  c.stroke()
  c.setLineDash([])
}

export class Scene {
  constructor(canvas) {
    this.canvas = canvas
    this.c = canvas.getContext('2d', { alpha: false })
    this.base = document.createElement('canvas')
    this.base.width = W * 2
    this.base.height = H * 2
    this.d = -1
    img.addEventListener('load', () => (this.d = -1))
    this.resize()
    new ResizeObserver(() => {
      if (this.resize() && this.last) this.paint(...this.last)
    }).observe(canvas.parentElement)
  }
  resize() {
    const el = this.canvas.parentElement
    if (!el.clientWidth || !el.clientHeight) return
    const ratio = el.clientWidth / el.clientHeight
    this.width = ratio < 1.53 && innerHeight > innerWidth ? Math.max(635, Math.round(ratio * 625)) : W
    this.height =
      this.width === W ? limit(Math.round(W / ratio), 540, H) : Math.min(H, Math.round(this.width / ratio))
    const r = limit((devicePixelRatio * el.clientWidth) / this.width, 1, 2)
    const width = Math.round(this.width * r),
      height = Math.round(this.height * r)
    // Setting either attribute clears the backing store, even at the same size.
    if (width === this.canvas.width && height === this.canvas.height) return false
    this.canvas.width = width
    this.canvas.height = height
    return true
  }

  paint(g, time, i) {
    this.last = [g, time, i]
    const { c } = this
    if (this.d !== g.district) {
      this.d = g.district
      paintBase(this.base, g.map, img)
    }
    const frame = g.frames[i]
    const map = frame && g.rush ? createMap(g.district, g.seed + frame.banked, g.mode) : g.map
    const p = frame ? { ...frame, moving: frame.moving } : g.fox
    const o = frame ? { x: frame.ox, y: frame.oy, angle: frame.angle, noise: frame.noise } : g.owl
    const t = frame ? frame.t : time,
      playTime = frame ? frame.t : g.t
    const blink = reduced ? 0 : t
    const back = frame ? frame.back : g.back,
      veil = frame ? frame.veil : g.veil
    const danger = frame ? frame.danger : g.danger
    const locked = frame ? !frame.unlocked : !g.unlocked
    const key = locked ? map.items[map.keyIndex] : null
    const { oval, rect, line, glow, poly, star, text } = ink(c)
    const w = this.width,
      h = this.height,
      offset = limit(p.x - w / 2, 0, W - w),
      top = (H - h) * 0.5
    c.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0)
    c.translate(-offset, -top)
    c.lineJoin = c.lineCap = 'round'
    c.drawImage(this.base, 0, 0, W, H)
    animateCity(c, map, playTime, reduced)
    const plan = frame ? frame.lane : g.plan.lane
    if (plan >= 0 && (frame ? frame.watch : !g.owl.watch || g.t < g.owl.watch)) {
      const y = lanes[plan]
      c.save()
      c.globalAlpha = 0.45 + 0.16 * Math.sin(blink * 5)
      rect(444, y - 32, 312, 64, 15, '#ff994a2c', '#ffbe65', 2.4)
      c.restore()
    }
    if (frame) trace(c, g.frames, i, teal)
    beam(c, o, danger, o.noise)
    for (let idx = 0; idx < map.items.length; idx++) {
      const item = map.items[idx]
      if (frame ? frame.collected & (1 << idx) : item.gone) continue
      const { x, y, id } = item
      if (item.kind === 'ping') ping(c, x, y, blink, id, veil > 0)
      else if (item.kind === 'key') {
        vaultKey(c, x, y, blink)
        label(c, 'Key', x, y + (y > 345 ? -49 : 49), gold, 17)
      } else {
        const yy = y + 3 * Math.sin(blink * 3 + id)
        glow(x, yy, 26, '#ffba288e')
        star(x, yy, 15, '#f3a322')
        star(x, yy, 11, '#fff5b4')
        star(x + 7, yy - 8, 3, '#fff5d1')
      }
    }
    const target = locked ? key.x : back ? 125 : 1075
    if (!locked) oval(target, 346, 40, 22, '#43fdff25', '#8bf9f9b5', 1.6)
    if (!back) {
      c.save()
      if (locked) c.globalAlpha = 0.35
      shard(c, 1075, 341, blink)
      c.restore()
    }
    for (const x of [125, 1075]) {
      const active = target === x
      label(c, x === 125 ? 'Home' : locked ? 'Locked' : 'Moon shard', x, 151, active ? teal : gold, 17)
      if (active) {
        const y = 183 + 3 * Math.sin(blink * 4)
        poly([x - 8, y - 6, x, y - 3, x + 8, y - 6, x, y + 3], teal)
      }
    }
    if (w < W) {
      const onLeft = target < offset + w / 2,
        edge = onLeft ? offset + 46 : offset + w - 46
      if (Math.abs(target - offset - w / 2) > w / 2 - 50)
        label(c, locked ? (onLeft ? '‹ Key' : 'Key ›') : back ? '‹ Home' : 'Shard ›', edge, 260, teal, 16)
    }
    owl(c, o, blink, danger > 0 || !!o.noise)
    fox(c, p, blink, veil, back)
    if (veil) {
      for (let j = 0; j < 7; j++) {
        const a = t * 3 + j * 0.9
        star(p.x + Math.cos(a) * 39, p.y - 21 + Math.sin(a) * 31, 3 + (j % 3), teal)
      }
    }
    if (danger > 0) {
      const a = p.y - 65
      rect(p.x - 28, a, 56, 8, 4, '#1a1124', '#ffbbb1')
      rect(p.x - 27, a + 1, danger * 54, 6, 3, '#fb514f')
      const fg = c.createRadialGradient(p.x, p.y, 25, p.x, p.y, w * 0.5)
      fg.addColorStop(0, '#ff274900')
      fg.addColorStop(1, '#ff1a3955')
      c.globalAlpha = danger
      c.fillStyle = fg
      c.fillRect(offset, top, w, h)
      c.globalAlpha = 1
    }
    if (!frame && g.state === 'live' && !danger && !veil && !p.hidden) {
      const lure = map.items.find(
        (item) => item.kind === 'ping' && !item.gone && Math.hypot(item.x - p.x, item.y - p.y) < 189
      )
      if (lure) {
        const x = limit(lure.x, offset + 135, offset + w - 135),
          y = lure.y + (lure.y > 420 ? -53 : 52)
        label(c, lure.label + ' · ' + lure.snippet, x, y, '#ffb0b9', 15)
      }
    }
    if (!frame && g.state === 'ready') {
      label(c, 'You', 125, 388, gold, 15)
      if (g.mode === 'story' && g.district === 0) label(c, 'Group chat  −5s', 393, 402, '#ffacb3', 15)
      if (w === W) {
        const task = g.rush
          ? 'Bank as many shards as you can'
          : g.mode === 'daily'
            ? 'Find today’s key, then steal the shard.'
            : g.mode === 'rival'
              ? 'Outwit your friend’s owl'
              : [
                  'One task left. Mute pings with Focus.',
                  'Time your run through the market gates.',
                  'Focus cuts through the currents.',
                ][g.district]
        label(c, task, 600, g.district === 2 ? 404 : 436, gold, 15)
      }
    }
    if (p.hidden) label(c, 'Hidden', p.x, p.y - 66, teal)
    if (!frame)
      for (const e of g.events) {
        const u = limit((g.t - e.time) / 1.12, 0, 1)
        c.save()
        c.globalAlpha = Math.min(1, (1 - u) * 3)
        label(c, e.text, e.x, e.y - 49 - u * 27, e.color, 17)
        if (!reduced)
          for (let j = 1; j <= 10; j++) {
            const a = (j * tau) / 10,
              r = 14 + u * 50
            star(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, 5 * (1 - u), e.color)
          }
        c.restore()
      }
    if (w < W) {
      const left = offset + w / 2 - 114,
        y = top + 31
      rect(left - 14, y - 14, 256, 28, 12, '#080e20d9', '#e4bc7155')
      line([left, y, left + 228, y], '#8ba2b0', 2)
      oval(left + (p.x - 125) * 0.24, y, 6, 6, '#ff9752', '#ffeaba')
      oval(left + (o.x - 125) * 0.24, y, 6, 6, '#ffe182', '#664616')
      star(left + (target - 125) * 0.24, y, 10, teal)
    }
  }
}
