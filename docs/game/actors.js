import { ink, tau } from './draw.js'

export function fox(c, p, t, veil, carrying) {
  const { oval, grad, shape, glow, star, line, poly } = ink(c)
  const moving = p.moving,
    s = moving ? p.step : 0,
    hop = moving ? Math.abs(Math.sin(s)) * 3 : Math.sin(t * 3) * 0.65
  const dark = '#1b1830',
    cream = '#fff2ca'
  c.save()
  c.translate(p.x, p.y)
  oval(-2, 3, 28, 8, '#080e28a8')
  if (veil || p.hidden) {
    glow(0, -12, 56, '#31f9df84')
    oval(0, 1, 29, 12, '#98ffee26', '#80ffeb', 1.8)
    c.globalAlpha = p.hidden ? 0.65 : 0.93
  }
  c.scale(p.face * 1.03, 1.03)
  c.translate(0, -hop)
  // Tail is a separate pendulum with a brush tip.
  c.save()
  c.translate(-11, -15)
  c.rotate(Math.sin(t * 3.3) * 0.12 + (moving ? Math.sin(s) * 0.14 : 0))
  shape(
    'M2 -2 C-6 -9 -12 -3 -20 -10 C-28 -18 -31 -20 -41 -17 Q-35 -16 -37 -11 C-34 2 -23 10 -11 8 Q-1 7 2 -2Z',
    grad(-16, 23, '#ffb142', '#ed6224', '#a82e23'),
    dark,
    2
  )
  shape('M-39 -17 Q-33 -17 -36 -11 Q-33 -3 -29 -1 L-29 -6 L-24 -5 L-26 -10 L-22 -10 Q-30 -19 -39 -17', cream)
  shape('M-20 -9 Q-13 -2 -5 -3 Q-17 -2 -20 -9', '#ffca68')
  c.restore()
  for (let n = 0; n < 4; n++) {
    const a = n % 2 ? 1 : -1,
      b = n < 2 ? -1 : 1
    c.save()
    c.translate(10 * a + (n > 1 ? 2 : -2), -12)
    c.rotate(moving ? 0.78 * Math.sin(s + a * 1.1 + b * 1.5) : a * 0.1 + b * 0.05)
    shape('M-4 -1 L-2 12 Q0 15 6 13 L3 10 L4 -3Z', n < 2 ? '#462138' : '#74242a', dark, 1.4)
    shape('M-3 6 L3 7 L3 10 L6 13 L-2 13Z', dark)
    c.restore()
  }
  shape(
    'M-18 -14 Q-16 -23 -6 -23 L9 -24 L16 -17 Q18 -9 6 -8 L-13 -8Z',
    grad(-24, 17, '#ffbc46', '#ff6c20', '#be3421'),
    dark,
    2
  )
  shape('M-9 -10 Q4 -9 9 -20 L14 -9 L8 -5 L8 -8 Q1 -6 -9 -10', cream)
  // Silk scarf
  shape('M10 -20 Q-12 -32 -23 -23 L-21 -20 L-25 -17 Q-13 -25 6 -15Z', '#48d9c6', dark, 1.4)
  line([-20, -22, -12, -24, -6, -23], '#ccfbe0', 1)
  c.translate(12, -24 + Math.sin(t * 3.1) * 0.7)
  c.rotate(moving ? -0.05 : Math.sin(t * 1.7) * 0.055)
  shape(
    'M-10 3 Q-15 -4 -10 -10 L-15 -23 L-2 -17 L2 -16 L10 -22 L12 -11 Q15 -7 15 -3 L22 0 L12 6 Q-2 12 -14 5Z',
    grad(-18, 24, '#ffbe4a', '#fa7621', '#cc3c20'),
    dark,
    2
  )
  poly([-12, -20, -4, -15, -9, -11], '#6c2b36')
  poly([9, -19, 10, -12, 5, -15], '#71303a')
  shape('M-11 0 Q-4 -3 2 1 Q10 6 21 0 Q14 8 3 8 L-3 12 L-3 9 L-10 10 L-7 6 L-14 5Z', cream)
  shape('M-10 9 Q-3 12 6 7 L4 12 Q-6 15 -11 11Z', '#21baba', dark, 1)
  oval(20, 0.4, 2.7, 2, dark)
  if (t % 4.5 > 4.34) line([4, -4, 9, -4], dark, 1.7)
  else {
    oval(7, -4, 2.7, 3.8, dark)
    oval(8, -5.7, 0.9, 1.1, '#fff')
  }
  line([3, -9, 7, -10], '#ffdc83', 1.5)
  if (carrying) {
    glow(-16, -14, 22, '#95fffeb0')
    star(-16, -14, 9, '#efffff')
  }
  c.restore()
}

export function owl(c, o, t, alert = false) {
  const { grad, shape, oval, poly, line, glow, star } = ink(c)
  const dark = '#11132b',
    gold = '#e3a34d',
    shine = '#fff1a7',
    eye = alert ? '#ff6041' : '#ffd248'
  c.save()
  c.translate(o.x, o.y)
  oval(0, 8, 43, 12, '#06072162')
  c.translate(0, -25 + Math.sin(t * 5) * 3)
  c.rotate(Math.cos(o.angle) * 0.12)
  // Layered pinions, each side rotates about the shoulder.
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.translate(13, 0)
    c.rotate(-0.43 + Math.cos(t * 5) * 0.42)
    shape(
      'M0 5 Q6 -13 26 -9 Q49 -5 61 -21 Q57 -4 45 4 L49 4 Q39 14 29 15 L31 19 Q13 25 0 12Z',
      grad(-12, 33, '#6972a8', '#282952', '#151333'),
      dark,
      2.6
    )
    for (let i = 0; i < 5; i++) {
      const x = 13 + 7 * i,
        y = 12 - i * 3
      poly(
        [x - 9, -3, x + 1, y + 7, x + 13, y - 3, x + 4, y - 5, x + 6, -6],
        i % 2 ? '#353965' : '#404879',
        '#11132b',
        1.4
      )
      line([x - 4, -2, x + 2, y + 2, x + 9, y - 2], '#b07845', 1.1)
    }
    shape(
      'M2 5 Q6 -15 26 -9 Q48 -6 61 -21 Q45 -2 23 -4 Q13 -4 8 4Z',
      grad(-14, 17, shine, gold, '#764126'),
      dark,
      1.6
    )
    oval(9, 1, 6, 6, gold, dark, 1.4)
    oval(9, 1, 3, 3, '#65412e', shine)
    c.restore()
  }
  shape('M-17 1 L-10 26 L-5 24 L0 33 L5 24 L10 26 L17 1Z', grad(0, 30, '#686086', '#1b1636'), dark, 2)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    for (let i = 0; i < 3; i++) line([2 + i * 3, 25 - i * 4, 5 + i * 3, 19 - i * 4], gold, 1.5)
    c.restore()
  }
  c.translate(Math.cos(o.angle) * 5, -4 + Math.sin(o.angle) * 3)
  shape(
    'M-24 -10 L-30 -26 Q-18 -23 -10 -18 Q0 -22 10 -18 Q18 -23 30 -26 L24 -10 Q32 11 0 23 Q-32 11 -24 -10Z',
    grad(-19, 39, '#43466a', '#211d39', '#0a1028'),
    dark,
    2.5
  )
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    oval(11, 0, 13, 14, '#975b26', gold, 1.6)
    oval(11, 0, 10.5, 11, '#21152c', shine, 1)
    glow(11, 0, 17, eye + 'b9')
    oval(11, 1, 7.8, 7.8, eye)
    oval(11 + Math.cos(o.angle) * 3 * side, 1 + Math.sin(o.angle) * 3, 3.6, 5, dark)
    oval(12, -1, 1.5, 1.5, 'white')
    shape('M0 -6 Q10 -9 29 -24 Q24 -12 18 -9 Q7 -3 1 -2Z', grad(-20, 17, shine, gold, '#b47435'), dark, 1)
    c.restore()
  }
  poly([-4, 6, 0, 15, 4, 6, 0, 3], gold, dark, 1)
  star(0, -12, 5, shine)
  c.restore()
}

export function beam(c, o, level, noise) {
  const { shape } = ink(c)
  c.save()
  c.translate(o.x, o.y)
  c.rotate(o.angle)
  const color = level > 0 || noise ? '#ff6458' : '#ffc95a'
  const g = c.createLinearGradient(0, 0, 213, 0)
  g.addColorStop(0, color + 'c2')
  g.addColorStop(0.82, color + '55')
  g.addColorStop(1, color + '23')
  const p = new Path2D()
  p.moveTo(0, 0)
  p.arc(0, 0, 213, -0.43, 0.43)
  p.closePath()
  shape(p, g, color + 'bf', 1.7)
  c.restore()
}

export function shard(c, x, y, t) {
  const { shape, poly, glow, star } = ink(c)
  c.save()
  c.translate(x, y + 3 * Math.sin(t * 3.2))
  glow(0, 0, 65, '#37ebef9e')
  glow(0, 0, 29, '#6bfaffed')
  shape('M0 -28 L16 -3 L0 26 L-16 -3Z', '#34afc4', '#ceffff', 2.2)
  poly([0, -27, 6, -3, 0, 24, -6, -3], '#a2ffff')
  poly([-15, -3, -6, -3, 0, -26], 'white')
  poly([15, -3, 6, -3, 0, 24], '#6dfefb')
  star(8, -17, 8, 'white')
  c.restore()
}

export function vaultKey(c, x, y, t) {
  const { oval, glow, line, star } = ink(c)
  c.save()
  c.translate(x, y + 3 * Math.sin(3 * t))
  c.rotate(-0.8)
  glow(0, 0, 50, '#f8bb2ecc')
  for (const [color, w] of [
    ['#361b2c', 11],
    ['#ffb526', 7],
    ['#fff2a1', 3],
  ]) {
    line([0, -4, 0, 20, 10, 20], color, w)
    line([0, 11, 7, 11], color, w)
    oval(0, -12, 10, 10, null, color, w)
  }
  star(6, -18, 8, 'white')
  c.restore()
}

export function ping(c, x, y, t, id, muted) {
  const { oval, glow, rect, poly, line } = ink(c)
  const color = muted ? '#68eace' : '#ff5166'
  c.save()
  c.translate(x, y + 2.3 * Math.sin(3 * t + id))
  glow(0, -4, 36, color + '99')
  const radius = 19 + ((t * 9 + id) % 11)
  oval(
    0,
    -3,
    radius,
    radius,
    '',
    color +
      Math.floor((31 - radius) * 9)
        .toString(16)
        .padStart(2, '0'),
    1.8
  )
  rect(-17, -18, 34, 27, 9, muted ? '#126669' : '#c8214e', '#211638', 2)
  rect(-16, -18, 32, 24, 8, color, '#fff4d8', 1.6)
  poly([-10, 5, -10, 13, -1, 5], color)
  if (muted) line([-7, -5, -2, 0, 8, -11], '#174157', 3)
  else for (let j = -1; j < 2; j++) oval(j * 7, -5 + Math.sin(t * 6 - j) * 1.3, 2, 2, 'white')
  c.restore()
}
