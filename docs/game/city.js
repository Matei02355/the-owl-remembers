import { ink, tau } from './draw.js'
import { random } from './brain.js'
import { W, H, districts, lanes, gateClosed } from './world.js'

function tower(c, x, y, scale, clock) {
  const { rect, poly, oval, line, grad, glow, shape } = ink(c)
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  rect(-35, -54, 70, 181, 4, grad(-54, 181, '#344064', '#151e3b', '#0a152c'), '#0c1026', 2)
  rect(13, -52, 19, 174, 1, '#11183180')
  for (let n = 0; n < 3; n++) {
    rect(-37, -31 + n * 45, 74, 5, 0, '#1b243e', '#4b5571')
    for (let i = 0; i < 3; i++) {
      const px = i * 19 - 19,
        py = -22 + n * 45
      rect(px - 5, py, 10, 26, [6, 6, 0, 0], '#101632')
      rect(px - 3, py + 3, 6, 17, [4, 4, 0, 0], n === 2 ? '#724840' : '#df8851')
      line([px - 4, py + 9, px + 4, py + 9], '#202441', 2)
    }
  }
  line([0, -159, 0, -103], '#caa567', 2)
  shape(
    'M-42 -53 Q-17 -69 0 -141 Q13 -78 42 -53Z',
    grad(-139, 86, '#677084', '#334661', '#111d3a'),
    '#10142d',
    2
  )
  shape('M-42 -53 Q-17 -69 0 -141 L-11 -64Z', '#697e98')
  shape('M0 -139 Q14 -80 42 -53 L9 -64Z', '#172541')
  for (const a of [-1, 1]) line([a * 39, -55, a * 22, -76, a * 11, -100, 0, -139], '#eeae6f91', 1.8)
  oval(0, -142, 4, 5, '#e0ab67')
  poly([0, -158, 22, -153, 0, -149], '#cf8158')
  rect(-41, -56, 82, 6, 1, '#202443', '#ab875b')
  if (clock) {
    rect(-39, -58, 78, 78, 5, '#22263d', '#5b6280', 2)
    oval(0, -19, 36, 36, '#65432e', '#111631', 3)
    oval(0, -19, 32, 32, grad(-52, 66, '#d78445', '#ffe297', '#eda34f'), '#eebb6f', 2)
    c.translate(0, -19)
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12)
      line([0, 24, 0, 29], '#6b392a', 2)
    }
    line([-10, -12, 0, 0, 16, -14], '#402a30', 3)
    oval(0, 0, 3, 3, '#20192e')
    glow(0, 0, 62, '#ffc85c50')
  }
  c.restore()
}

function booth(c, x, y) {
  const { rect, poly, oval, line, grad } = ink(c)
  c.save()
  c.translate(x, y)
  rect(-39, -21, 78, 52, 2, '#241938', '#10122a', 3)
  for (const a of [-34, 34]) rect(a - 2, -42, 5, 70, 1, '#ad684a')
  for (let i = -2; i < 3; i++) {
    const u = i * 15
    rect(u - 6, -10, 12, 16, 5, i % 2 ? '#d97165' : '#ffa158')
    line([u, -27, u, -11], '#dab658')
  }
  rect(-43, 6, 86, 7, 2, '#be7554', '#3e2844')
  for (let i = 0; i < 7; i++) {
    const a = 12 * i - 42,
      b = 14 * i - 49,
      color = i % 2 ? '#efac74' : '#b84061'
    poly([a, -53, a + 12, -53, b + 14, -26, b, -26], color)
    oval(b + 7, -25, 7, 6, color, '#592e4b', 1.3)
  }
  rect(-43, -56, 86, 4, 1, '#ffd696')
  c.restore()
}

function hub(c, x, y, house) {
  const { shape, poly, line, rect, oval, grad, glow } = ink(c)
  c.save()
  c.translate(x, y)
  // Beacon above the room, leaving the walkway in front clear.
  rect(-53, -104, 106, 82, 4, grad(-112, 83, '#344569', '#141b36'), '#111831', 3)
  rect(-38, -148, 16, 60, 1, '#2b2c47', '#10152e', 2)
  rect(-41, -151, 22, 6, 1, '#626686', '#111632', 1.7)
  const roof = house ? '#1e8e91' : '#41649a'
  poly([-68, -96, -39, -130, -15, -138, 0, -157, 15, -138, 39, -130, 68, -96], roof, '#10142a', 4)
  poly([0, -157, 15, -138, 39, -130, 68, -96, 35, -102], '#253255')
  poly([-68, -96, -39, -130, -15, -138, 0, -157, -35, -101], '#486781')
  for (let s of [-1, 1]) {
    line([s * 67, -97, s * 35, -101, 0, -157], '#deb873', 2)
    line([s * 66, -96, 0, -104], '#111731', 4)
    rect(37 * s - 6, -78, 12, 26, [8, 8, 1, 1], '#f4ae59', '#13132e', 3)
    line([37 * s - 6, -65, 37 * s + 6, -65], '#5f4752', 2)
    glow(37 * s, -64, 21, '#ffb03d59')
  }
  rect(-25, -85, 50, 62, [26, 26, 0, 0], '#101325', '#ae8959', 3)
  rect(
    -19,
    -79,
    38,
    53,
    [22, 22, 0, 0],
    house ? grad(-79, 54, '#965742', '#ffd577', '#fd9c43') : grad(-79, 54, '#292747', '#157087', '#3cdcd5')
  )
  if (house) {
    rect(-14, -49, 28, 4, 1, '#64372d')
    for (let i = 0; i < 3; i++) rect(-13 + i * 5, -61 - i * 2, 4, 12 + i * 2, 0, '#7f4540')
    line([6, -48, 6, -57, 11, -63], '#352138', 2)
    poly([6, -64, 14, -63, 17, -58, 5, -58], '#fff4b1')
    glow(0, -42, 51, '#ffc1546b')
  } else {
    for (let i = -1; i <= 1; i++) line([i * 9, -71, i * 9, -27], '#293653', 3)
    glow(0, -42, 56, '#31eedb55')
  }
  for (let i = 0; i < 3; i++) rect(-29 - 4 * i, -25 + 6 * i, 58 + 8 * i, 7, 2, '#45577a', '#171b38')
  oval(0, -116, 15, 15, '#151c38', '#efbd71', 2)
  shape(
    house ? 'M-8 -116L0 -124L8 -116L6 -116L6 -109L-6 -109L-6 -116Z' : 'M0 -126L7 -116L0 -106L-7 -116Z',
    house ? '#ffe9a8' : '#96ffec'
  )
  c.restore()
}

export function paintBase(canvas, map, bg) {
  const c = canvas.getContext('2d')
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  const { oval, poly, line, shape, rect, glow, grad } = ink(c)
  const d = map.district,
    style = districts[d],
    rng = random(463 + d)
  c.fillStyle = '#182244'
  c.fillRect(0, 0, W, H)
  if (bg?.naturalWidth) c.drawImage(bg, 0, 0, W, H)
  c.fillStyle = ['#12142e55', '#59143c66', '#062f41a6'][d]
  c.fillRect(0, 0, W, H)
  const gloom = c.createRadialGradient(600, 343, 170, 600, 343, 684)
  gloom.addColorStop(0, '#0c102440')
  gloom.addColorStop(1, '#09112c94')
  c.fillStyle = gloom
  c.fillRect(0, 0, W, H)

  // Connect individual raised decks with visible brick piers and lit windows.
  for (const r of map.rects) {
    const { x, y, w, h, type } = r
    if (type === 'current' || type === 'bridge') continue
    rect(x + 1, y + 18, w - 2, h + 82, 7, grad(y + h, 108, style.side, '#13182f', '#121a3100'))
    for (let ix = x + 11; ix < x + w - 16; ix += 23) {
      const o = rng()
      rect(ix, y + h + 24, 11, 26, [8, 8, 1, 1], '#0a1125')
      if (o < 0.48) {
        rect(ix + 2, y + h + 27, 7, 19, [5, 5, 1, 1], grad(y + h + 27, 20, '#ffc875', '#be603e'))
        line([ix + 5, y + h + 26, ix + 5, y + h + 48], '#432f38', 1)
        line([ix, y + h + 35, ix + 10, y + h + 35], '#432f38', 2)
        glow(ix + 5, y + h + 34, 19, '#ffaf5230')
      }
    }
  }
  if (d === 0) {
    tower(c, 504, 288, 0.72, true)
    tower(c, 698, 294, 0.46, false)
    tower(c, 367, 496, 0.53, false)
    tower(c, 855, 504, 0.57, true)
  }
  if (d === 1) {
    for (const [x, y] of [
      [359, 277],
      [843, 468],
      [675, 279],
      [510, 463],
    ])
      booth(c, x, y)
  }
  if (d === 2) {
    tower(c, 347, 304, 0.62, false)
    tower(c, 843, 488, 0.66, false)
  }
  // Stroke all edges before filling the union. Shared junctions stay open.
  const surfaces = new Path2D()
  for (const { x, y, w, h } of map.rects) surfaces.roundRect(x, y, w, h, 7)
  c.save()
  c.translate(0, 12)
  shape(surfaces, '#141a35', '#0c1128', 8)
  c.restore()
  c.save()
  c.translate(0, 7)
  shape(surfaces, style.side, '#263452', 7)
  c.restore()
  shape(surfaces, style.shade, '#111831', 8)
  shape(surfaces, style.shade, style.rim, 4)
  const pattern = document.createElement('canvas')
  pattern.width = 400
  pattern.height = 216
  const pc = pattern.getContext('2d'),
    pen = ink(pc)
  pc.scale(2, 2)
  pc.fillStyle = style.shade
  pc.fillRect(0, 0, 200, 108)
  for (let j = 0; j < 6; j++) {
    for (let i = -1; i < 5; i++) {
      const xx = i * 40 + (j % 2) * 20,
        yy = j * 18
      pen.rect(xx + 0.7, yy + 0.5, 38.8, 16.9, 2, pen.grad(yy, 17, style.roof, style.shade))
      pen.line([xx + 2, yy + 1, xx + 37, yy + 1], '#c7cfee31', 1.3)
      if (rng() < 0.53) pen.line([xx + 6, yy + 5, xx + 8 + 15 * rng(), yy + 5], '#adb2d31c', 1.5)
      pen.rect(xx + 0.7, yy + 0.5, 38.8, 16.9, 2, rng() < 0.5 ? '#b8e4ed0d' : '#060d2610')
    }
  }
  const tiles = c.createPattern(pattern, 'repeat')
  tiles.setTransform(new DOMMatrix().scale(0.5))
  shape(surfaces, tiles)
  c.save()
  c.clip(surfaces)
  for (const { x, y, w, h, type } of map.rects) {
    if (type === 'wood' || type === 'bridge') {
      const vertical = h > w
      rect(x, y, w, h, 0, '#312637')
      for (let f = 0; f < (vertical ? h : w) - 1; f += 15) {
        const xx = x + (vertical ? 0 : f),
          yy = y + (vertical ? f : 0)
        const pw = vertical ? w : 14,
          ph = vertical ? 14 : h
        rect(xx, yy, pw, ph, 1, grad(yy, ph, '#ad8162', d === 1 ? '#89516a' : '#70556a', '#53425b'))
        line([xx + 1, yy + 2, xx + 1, yy + ph - 2], '#eed29755', 1)
        if (!vertical) {
          for (let by of [yy + 9, yy + ph - 9]) oval(xx + 7, by, 1.35, 1.45, '#332231')
          line([xx + 4, yy + 15, xx + 4, yy + 22 + 25 * rng()], '#ffd99633')
        }
      }
      if (!vertical) {
        for (const py of [y + 3, y + h - 5]) rect(x, py, w, 3, 0, '#d8a474aa')
      }
    } else if (type === 'current') {
      rect(x, y, w, h, 0, grad(y, h, '#365575', '#409395', '#266378'))
    }
  }
  for (let n = 0; n < 1700; n++) {
    const x = rng() * W,
      y = rng() * H
    line([x, y, x + 1 + rng() * 4, y + 1], '#ffe8cd18', 0.5 + rng())
  }
  for (const s of map.shadows) {
    oval(s.x, s.y, 35, 29, '#111930c9', '#8397b3', 1)
    c.save()
    c.translate(s.x, s.y)
    shape('M11 4Q6 13 -4 9Q-14 3 -6 -9Q-6 3 11 4', '#7d9dba')
    c.restore()
  }
  c.restore()

  for (const [x, y] of [
    [227, 110],
    [976, 110],
    [226, 578],
    [975, 578],
    [53, 417],
    [1146, 417],
    [477, 306],
    [724, 380],
    [427, 573],
    [770, 113],
  ]) {
    rect(x - 3, y - 26, 6, 34, 2, '#18223c')
    rect(x - 7, y, 14, 7, 2, '#161b35', '#a28c71')
    rect(x - 6, y - 30, 12, 19, 3, '#ffe193', '#35243a', 2.4)
    poly([x - 9, y - 29, x, y - 37, x + 9, y - 29], '#394563', '#111731', 1)
    glow(x, y - 21, 37, '#ffad3691')
    oval(x, y - 21, 2.1, 6, '#fffada')
  }
  hub(c, 125, 345, true)
  hub(c, 1075, 345, false)
  // Hanging lamps and little flags over a market street.
  if (d === 1) {
    for (const y of [81, 616]) {
      for (let i = 0; i < 2; i++) {
        const x = 238 + i * 362
        const ribbon = new Path2D()
        ribbon.moveTo(x, y)
        ribbon.quadraticCurveTo(x + 181, y + 36, x + 362, y)
        shape(ribbon, null, '#110f23', 2.7)
        for (let j = 1; j <= 9; j++) {
          const px = x + j * 36,
            py = y + 72 * (j / 10) * (1 - j / 10)
          if (j % 2) {
            oval(px, py + 8, 7, 10, '#ed7347', '#632e40', 2)
            line([px - 4, py + 13, px + 4, py + 13], '#ffdd9b')
            glow(px, py + 9, 25, '#ff923f99')
          } else poly([px - 7, py, px + 7, py, px, py + 14], '#d69373')
        }
      }
    }
  }
}

export function animateCity(c, map, t, reduce) {
  const { oval, shape, poly, glow, rect, line } = ink(c)
  if (map.district === 2) {
    for (const [x, y] of [
      [504, 257],
      [686, 441],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(reduce ? 0 : t * 0.61)
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12)
        rect(-3, 4, 6, 49, 1, '#ac754e', '#251d36', 1.6)
        rect(-9, 44, 18, 8, 1, '#bc9064', '#302238', 1.6)
      }
      oval(0, 0, 36, 36, null, '#a47258', 6)
      oval(0, 0, 11, 11, '#3b3d58', '#dbb077', 3)
      c.restore()
    }
    for (const y of [159, 531]) {
      const v = y === 159 ? 1 : -1
      for (let i = 0; i < 6; i++) {
        const dx = (i * 50 + (reduce ? 0 : t * 45)) % 300,
          x = 600 + (dx - 150) * v
        line([x - 7 * v, y - 9, x + 2 * v, y, x - 7 * v, y + 9], '#b3ffea95', 3)
      }
    }
  }
  map.gates.forEach(({ x, y }, i) => {
    const closed = gateClosed(i, t)
    for (const side of [-1, 1]) {
      rect(x - 8, y + side * 41 - 8, 16, 16, 4, '#352136', '#a26a5b', 2)
      const color = closed ? '#ff8b67' : '#72f6d2'
      glow(x, y + side * 41, 21, color + 'aa')
      oval(x, y + side * 41, 4, 4, color)
    }
    if (closed) {
      rect(x - 7, y - 35, 14, 70, 4, '#873f4c', '#2b1f33', 2)
      for (let n = 0; n < 5; n++) line([x - 5, y - 25 + n * 12, x + 5, y - 31 + n * 12], '#f6bb79', 4)
    }
  })
}
