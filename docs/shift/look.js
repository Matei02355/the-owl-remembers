// A click or M asks the browser for relative mouse input. Touch and
// mouse drags still work without pointer lock, including in embeds.
export function mouseLook(canvas, { canLook, turn, use, changed }) {
  let drag = null,
    mode = 'off'
  const locked = () => document.pointerLockElement === canvas
  const active = () => mode === 'locked' || mode === 'window'
  function release() {
    mode = 'off'
    drag = null
    if (locked()) document.exitPointerLock()
    changed(false)
  }
  function fallback() {
    if (mode !== 'pending') return
    if (!canLook()) return release()
    mode = 'window'
    changed(true, true)
  }
  function toggle() {
    if (mode !== 'off') return release()
    if (!canLook()) return
    drag = null
    mode = 'pending'
    if (!canvas.requestPointerLock) return fallback()
    try {
      canvas.requestPointerLock()?.catch(fallback)
    } catch {
      fallback()
    }
  }
  document.addEventListener('pointerlockerror', fallback)
  document.addEventListener('pointerlockchange', () => {
    // Chrome can deliver both the exit and re-entry events after the
    // next request has succeeded. Reconcile with the current lock.
    if (!locked()) {
      if (mode === 'locked') release()
      return
    }
    if (mode === 'off' || !canLook()) return release()
    mode = 'locked'
    drag = null
    changed(true)
  })
  document.addEventListener('mousemove', (e) => {
    if (!active() || !canLook() || (!locked() && e.target !== canvas)) return
    if (e.movementX || e.movementY) turn(e.movementX, e.movementY, 0.0031)
  })
  canvas.addEventListener('pointerdown', (e) => {
    // A second finger can look while the first one holds the joystick.
    if (!canLook() || e.button !== 0 || drag) return
    if (active()) {
      if (e.pointerType === 'mouse') use()
      return
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id || !canLook() || active()) return
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y
    drag.x = e.clientX
    drag.y = e.clientY
    drag.moved += Math.hypot(x, y)
    if (x || y) turn(x, y, e.pointerType === 'mouse' ? 0.0051 : 0.009)
  })
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== drag?.id) return
    const click = e.pointerType === 'mouse' && drag.moved < 4
    drag = null
    if (click) toggle()
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === drag?.id) drag = null
  })
  return {
    active,
    toggle,
    release,
    cancelDrag() {
      drag = null
    },
  }
}
