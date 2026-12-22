import { rand } from './floor.js'

// A small, deterministic campus skyline for the pocket game.
function campus() {
  const random = rand(267)
  let skyline =
    '<svg xmlns="http://www.w3.org/2000/svg" class="campus" viewBox="0 0 360 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
  for (let i = 0; i < 88; i++) {
    const x = Math.floor(random() * 360),
      y = Math.floor(random() * 288)
    skyline += `<circle cx="${x}" cy="${y}" r="${0.4 + random()}" fill="#fff9ee" opacity="${0.25 + random() * 0.74}"/>`
  }
  skyline +=
    '<circle fill="#ffc899" cx="279" cy="158" r="32"/><path fill="#ffb5a3" d="M229 166h92v3h-92zm25 13h78v4h-78z"/>'
  skyline +=
    '<path d="M0 271l46 -42 23 11 47 -52 26 19 30 -9 63 48 52 -33 29 9 44 -34V420H0Z" fill="#584881"/>'
  for (const [layer, ink] of ['#313062', '#1a2050', '#101531'].entries()) {
    for (let x = -6; x < 360; ) {
      const w = 17 + Math.floor(random() * 28)
      const roof = Math.floor(220 + layer * 55 + random() * 77)
      skyline += '<path fill="' + ink + '" d="M' + x + ' 420V' + roof + 'h' + w + 'V420z"/>'
      if (random() > 0.52)
        skyline += '<path fill="' + ink + '" d="M' + (x + 3) + ' ' + roof + 'v-6h10v6h-5v-21h-2v21z"/>'
      for (let y = roof + 6; y < 420; y += 10)
        for (let k = x + 4; k < x + w - 4; k += 7) {
          if (random() > 0.41) continue
          const light = random() > 0.56 ? '#ffbf8b' : '#9bd9ff'
          skyline += `<rect fill="${light}" opacity="${0.2 + 0.54 * random()}" x="${k}" y="${y}" width="3" height="5"/>`
        }
      x += w + 1
    }
  }
  return (
    skyline +
    '<path d="M-25 256Q67 384 151 358T380 295M-19 267Q81 411 187 371T380 302" stroke="#131324" stroke-width="2" fill="none"/></svg>'
  )
}
// Use one shared image URL so a drop does not rebuild every lit window.
let city
export function tower(p, high) {
  const n = p.blocks.length - 1,
    h = Math.min(n, 8) * 6
  const subtitle = p.over
    ? 'Best this shift · ' + high
    : p.perfect
      ? 'Perfect × ' + p.perfect
      : n > 5
        ? 'Mara beaten · ' + high + ' best'
        : 'Beat Mara · 5'
  const block = (b, bottom, k, attr = '') =>
    `<i ${attr} class="brick shade${k % 4}" style="left:${b.x}%;width:${b.w}%;bottom:${bottom}%;--dir:${b.dir || 1}"></i>`
  const off = p.offcut
  const body = p.blocks
    .slice(-9)
    .map((b, i) => block(b, i * 6, Math.max(0, n - 8) + i))
    .join('')
  city ??= encodeURIComponent(campus())
  return `<div class="stack"><div class="campus" style="background-image:url(data:image/svg+xml,${city})"></div>
    <div class="tower"><b>${n} ${n === 1 ? 'floor' : 'floors'}</b>
    <small class="${p.perfect ? 'perfect' : ''}">${subtitle}</small>
    ${p.over ? '<strong>Missed!</strong>' : ''}${body}
    ${off ? block(off, h + (p.over ? 6 : 0), n + (p.over ? 1 : 0), 'data-fall') : ''}
    ${p.over ? '' : block({ x: p.x, w: p.blocks.at(-1).w }, h + 6, n + 1, 'id="piece"')}</div></div>`
}
