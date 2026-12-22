export const tau = Math.PI * 2
const paths = new Map()
export function ink(c) {
  function shape(p, fill, stroke, width = 1) {
    if (typeof p === 'string') {
      if (!paths.has(p)) paths.set(p, new Path2D(p))
      p = paths.get(p)
    }
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.lineWidth = width
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  function poly(coords, fill, stroke, width = 1, closed = true) {
    const p = new Path2D()
    p.moveTo(coords[0], coords[1])
    for (let i = 2; i < coords.length; i += 2) p.lineTo(coords[i], coords[i + 1])
    if (closed) p.closePath()
    shape(p, fill, stroke, width)
  }
  const line = (coords, color, width = 1) => poly(coords, null, color, width, false)
  function oval(x, y, w, h, fill, stroke, width = 1, a = 0) {
    const p = new Path2D()
    p.ellipse(x, y, w, h, a, 0, tau)
    shape(p, fill, stroke, width)
  }
  function rect(x, y, w, h, r, fill, stroke, width) {
    const p = new Path2D()
    p.roundRect(x, y, w, h, r)
    shape(p, fill, stroke, width)
  }
  function grad(y, h, ...colors) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  function glow(x, y, r, color) {
    let gradient = c.createRadialGradient(x, y, 0, x, y, r)
    gradient.addColorStop(0, color)
    gradient.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = gradient
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function star(x, y, r, color) {
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    shape('M0 -1Q.1 -.12 .72 0Q.1 .12 0 1Q-.1 .12 -.72 0Q-.1 -.12 0 -1', color)
    c.restore()
  }
  function text(msg, x, y, color, size = 15, weight = 800) {
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px Manrope, sans-serif'
    c.textAlign = 'center'
    c.fillText(msg, x, y)
  }
  return { shape, poly, line, oval, rect, grad, glow, star, text }
}
