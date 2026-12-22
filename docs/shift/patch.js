// Measure the real socket centres, including the offset when touch hides
// key caps. Installed wires and the loose end use the same local coordinates.
function lead(a, b, color, live = false) {
  const d = b.x - a.x,
    sag = Math.min(48, Math.abs(d) * 0.16)
  const path = `M${a.x} ${a.y} C${a.x + d * 0.23} ${a.y + sag} ${b.x - d * 0.29} ${b.y + sag} ${b.x} ${b.y}`
  return `<g style="color:${color}" class="${live ? 'loose' : 'fitted'}">
    <path d="${path}" stroke="#061118" stroke-width="10"/>
    <path d="${path}" stroke="currentColor" stroke-width="6"/>
    <path d="${path}" stroke="#ffffff80" stroke-width="1.3" transform="translate(0,-1.6)"/>
    <circle cx="${a.x}" cy="${a.y}" r="7" fill="currentColor"/>
    <circle cx="${b.x}" cy="${b.y}" r="7" fill="currentColor"/></g>`
}
export function patchPanel(tablet, connect) {
  let drag, board, ports, rect
  function cancel() {
    if (!drag) return
    drag.port.classList.remove('dragging')
    drag.end?.port.classList.remove('snap')
    board?.querySelector('.loose')?.remove()
    drag = null
  }
  function draw() {
    cancel()
    if (!board) return
    rect = board.getBoundingClientRect()
    ports = Array.from(board.querySelectorAll('.port'), (port, index) => {
      const box = port.getBoundingClientRect()
      const socket = port.querySelector('i').getBoundingClientRect()
      return {
        port,
        index,
        box,
        x: socket.x + socket.width / 2 - rect.x,
        y: socket.y + socket.height / 2 - rect.y,
        color: port.style.getPropertyValue('--wire'),
      }
    })
    const svg = board.querySelector('svg')
    svg.innerHTML = ports
      .slice(0, 3)
      .filter((a) => a.port.disabled)
      .map((a) =>
        lead(
          a,
          ports.find((b) => b.index >= 3 && a.port.dataset.signal === b.port.dataset.signal),
          a.color,
        ),
      )
      .join('')
  }
  const observer = new ResizeObserver(draw)
  function refresh() {
    cancel()
    observer.disconnect()
    board = tablet.querySelector('.board')
    if (board) observer.observe(board)
  }
  tablet.addEventListener('pointerdown', (e) => {
    const port = e.target.closest('.port:not(:disabled)')
    if (!port || !e.isPrimary || e.button !== 0 || !board) return
    draw()
    drag = { ...ports.find((a) => a.port === port), pointer: e.pointerId, x0: e.clientX, y0: e.clientY }
    port.setPointerCapture(e.pointerId)
  })
  function update(e) {
    if (!drag || drag.pointer !== e.pointerId) return
    const x = e.clientX,
      y = e.clientY
    if (!drag.moved) {
      if (Math.hypot(x - drag.x0, y - drag.y0) < 6) return
      // Retarget the eventual click to the board, keeping taps single-shot.
      board.setPointerCapture(e.pointerId)
      drag.moved = true
      drag.port.classList.add('dragging')
    }
    const end = ports.find(
      (a) =>
        !a.port.disabled &&
        a.index < 3 !== drag.index < 3 &&
        x > a.box.left - 13 &&
        x < a.box.right + 13 &&
        y > a.box.top - 5 &&
        y < a.box.bottom + 5,
    )
    drag.end?.port.classList.remove('snap')
    drag.end = end
    end?.port.classList.add('snap')
    const svg = board.querySelector('svg')
    svg.querySelector('.loose')?.remove()
    svg.insertAdjacentHTML('beforeend', lead(drag, end || { x: x - rect.x, y: y - rect.y }, drag.color, true))
  }
  tablet.addEventListener('pointermove', update)
  tablet.addEventListener('pointerup', (e) => {
    if (!drag || drag.pointer !== e.pointerId) return
    if (drag.moved) update(e)
    const { index, end } = drag
    cancel()
    if (end) connect(Math.min(index, end.index), Math.max(index, end.index))
  })
  tablet.addEventListener('pointercancel', cancel)
  return { refresh, cancel }
}
