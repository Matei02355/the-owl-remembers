import { attachReel, silenceClips } from './clips.js'
import { patchPanel } from './patch.js'
import { mouseLook } from './look.js'
import { routeSheet } from './routes.js'
import { createScene } from './scene.js'
import { Shift, modeNames, datestr, jobs } from './shift.js'
import { clamp, route, waypoint, stations } from './floor.js'
import * as ui from './ui.js'
import { answer, Language } from './radio.js'
import { play, audio, ambience, footfall } from './audio.js'
const $ = (q) => document.querySelector(q)
const title = $('#title'),
  hud = $('#hud'),
  overlay = $('#overlay'),
  canvas = $('#world')
hud.innerHTML = ui.screen
const el = Object.fromEntries([...document.querySelectorAll('[id]')].map((e) => [e.id, e]))
const touch = () => matchMedia('(pointer:coarse)').matches
let data = {}
try {
  data = JSON.parse(localStorage.getItem('dnd.5t.1')) || {}
} catch {}
const save = () => {
  try {
    localStorage.setItem('dnd.5t.1', JSON.stringify(data))
  } catch {}
}
let view
await Promise.all([document.fonts.load('14px Mono'), document.fonts.load('40px Head')])
try {
  view = createScene(canvas)
} catch (e) {
  console.error(e)
  el.loading.innerHTML =
    '<div style="max-width:32em;padding:1.5em">The 3D hall needs WebGL 2. Try Chrome or Safari with hardware acceleration enabled.</div>'
  throw e
}
let low = data.low ?? touch(),
  on = data.on ?? true,
  music = data.music ?? true,
  sensitivity = [65, 85, 100, 125, 155].includes(data.sensitivity) ? data.sensitivity : 100
function records() {
  const best = [
    data.shift && 'Best ' + data.shift,
    data.day === datestr() && data.dateBest && 'Today ' + data.dateBest,
    data.endless && 'OT ' + data.endless,
  ].filter(Boolean)
  if (best.length) el.record.textContent = best.join('   /   ').toUpperCase()
  if (data.honors?.some(Boolean)) {
    el.honors.hidden = false
    el.honors.innerHTML = ui.badges(data.honors)
  }
}
records()
function settings() {
  el.sound.textContent = on ? 'Sound on' : 'Sound off'
  el.sound.classList.toggle('off', !on)
  el.quality.textContent = low ? 'Low FX' : 'High FX'
  el.quality.classList.toggle('off', low)
  view.quality(low)
  if (overlay.querySelector('.settings')) overlay.innerHTML = ui.pauseScreen(on, music, low, sensitivity)
}
settings()
let game,
  paused = '',
  history = [],
  free = false,
  keys = new Set(),
  stick = null,
  joy = { x: 0, z: 0 },
  at = 0,
  lastFoot = 0,
  pawAt = 0,
  lastAlarm = 0
let tabletHash = '',
  phoneHash = '',
  currentPing = null,
  cachedBoard = '',
  lastPrompt = '',
  toastTimer,
  lookAt = null,
  steering = false,
  steered = -1,
  suggestion = null,
  reconsider = 0,
  planState = '',
  preview = null
const model = new Language(drawRadio)
const text = (node, value) => {
  const copy = String(value)
  if (node.textContent !== copy) node.textContent = copy
}
const renderTo = (node, html) => {
  node.innerHTML = html
  node.hidden = !html
}
function lookHint(enabled, bounded = false) {
  hud.classList.toggle('mouseLook', enabled)
  const hint = enabled
    ? bounded
      ? 'M stops mouse look'
      : 'M or Esc releases mouse · Click to use'
    : 'Click or M to look'
  text(el.walk, touch() ? 'Swipe to look' : 'WASD move  ·  Shift run  ·  ' + hint)
}
const mouse = mouseLook(canvas, {
  canLook: () => game && !game.done && !paused && !game.chat && !game.phone && game.panel < 0,
  turn(x, y, factor) {
    const scale = (factor * sensitivity) / 100
    steering = false
    lookAt = null
    const p = game.player
    p.yaw += x * scale
    p.pitch = clamp(p.pitch - y * scale * 0.76, -1.2, 1.2)
  },
  use() {
    if (game.canCatch || game.nearby >= 0) act('use')
  },
  changed: lookHint,
})
const patch = patchPanel(el.tablet, (left, right) => {
  if (!game || paused || game.panel !== 0 || game.chat || game.phone) return
  game.solve(left)
  game.solve(right)
})
function clearInput() {
  patch.cancel()
  keys.clear()
  mouse.cancelDrag()
  stick = null
  joy = { x: 0, z: 0 }
  el.stick.firstElementChild.style.transform = ''
}
function toast(str) {
  clearTimeout(toastTimer)
  el.toast.hidden = false
  el.toast.textContent = str
  toastTimer = setTimeout(() => (el.toast.hidden = true), 2320)
}
function signal(key, message) {
  play(key)
  if (message) toast(message)
  if (
    ['dismiss', 'quiet', 'win', 'fail', 'success', 'open', 'close', 'engage'].includes(key) &&
    game &&
    !game.daily
  ) {
    data.feed = game.feed.rows
    data.profile = game.planner.save
    data.focus = game.focus.rows
    save()
  }
  if (key === 'win' || key === 'dispatch' || key === 'wrong') {
    hud.classList.remove('fault', 'succeed')
    void hud.offsetWidth
    hud.classList.add(key === 'wrong' ? 'fault' : 'succeed')
  }
  if (key === 'tempt') clearInput()
  if (key === 'open' || key === 'tempt') mouse.release()
  // The next animation frame can be suspended immediately by pause.
  if (key === 'close' && !game.phone && phoneHash) {
    removeClip()
    renderTo(el.phone, '')
    phoneHash = ''
  }
}
let reelPlayer = null,
  resumeClip = null
function removeClip() {
  reelPlayer?.dispose()
  reelPlayer = resumeClip = null
}
function sheet(id, html = '') {
  if (id !== 'plan') preview = null
  mouse.release()
  if (id && !paused) resumeClip = reelPlayer?.pause()
  if (!id && paused && resumeClip) {
    resumeClip()
    resumeClip = null
  }
  if (id) ambience(0)
  paused = id
  hud.inert = !!id
  clearInput()
  renderTo(overlay, html)
}
function pause() {
  if (game && !game.done && !paused) sheet('pause', ui.pauseScreen(on, music, low, sensitivity))
}
function start(mode, assisted = false) {
  removeClip()
  silenceClips()
  audio(on)
  play('start')
  sheet('')
  title.hidden = true
  hud.hidden = false
  game = new Shift({ mode, memory: data.feed, profile: data.profile, focus: data.focus, signal })
  el.toast.hidden = true
  if (assisted) game.autoQuiet(true)
  history = []
  free = false
  renderTo(el.radio, '')
  renderTo(el.phone, '')
  renderTo(el.tablet, '')
  renderTo(el.pings, '')
  renderTo(el.callout, '')
  tabletHash = phoneHash = lastPrompt = cachedBoard = ''
  currentPing = null
  suggestion = null
  planState = ''
  reconsider = 0
  el.partner.hidden = true
  el.partnerTools.hidden = true
  lookAt = null
  lastFoot = pawAt = 0
  lastAlarm = 0
  el.eyebrow.textContent = modeNames[mode] + '   /   ' + (game.daily ? game.day : 'FINALS WEEK')
  steering = false
  steered = -1
  lookHint(false)
  at = performance.now()
  ambience(0.6)
}
function menu() {
  removeClip()
  renderTo(el.phone, '')
  sheet('')
  game = null
  records()
  title.hidden = false
  hud.hidden = true
  ambience(0)
}
function finish() {
  removeClip()
  renderTo(el.phone, '')
  const k = game.daily ? 'dateBest' : game.mode
  if (game.daily && data.day !== game.day) {
    data.day = game.day
    data[k] = 0
  }
  const previous = Number(data[k]) || 0
  data[k] = Math.max(previous, game.points)
  if (game.marks) data.honors = game.marks.map((v, i) => v || !!data.honors?.[i])
  save()
  hud.hidden = true
  sheet('report', ui.report(game, data[k], game.points > previous))
  ambience(0)
}
function drawRadio() {
  if (!game?.chat || !$('#thread')) return
  const { lines, chips, locked } = ui.radioText(game, history, model, free)
  const thread = $('#thread')
  if (thread.innerHTML !== lines) {
    thread.innerHTML = lines
    thread.scrollTop = thread.scrollHeight
  }
  $('#prompts').innerHTML = chips
  $('#radio form input').disabled = locked
  $('#radio form button').disabled = locked
  text(
    $('#pace'),
    free ? 'Local model · Can make mistakes · Shift paused' : 'Game commands · 0.17× clock · Esc to leave',
  )
}
function radio(open, tab = false) {
  if (open) mouse.release()
  clearInput()
  free = tab
  game.chat = open
  game.free = tab && open
  renderTo(el.radio, open ? ui.radioShell(free) : '')
  if (open) {
    drawRadio()
    if (!touch()) $('#radio input').focus()
  }
}
function ask(str) {
  const phrase = str.trim().slice(0, 180)
  if (!phrase) return
  if (free) {
    model.ask(phrase)
    return
  }
  const busy = game.spent
  history.push({ role: 'user', content: phrase }, { role: 'assistant', content: answer(phrase, game) })
  if (history.length > 28) history.splice(0, 2)
  game.speaking = true
  const g = game
  setTimeout(() => (g.speaking = false), 1700)
  drawRadio()
  play('connect')
  if (!busy && game.spent) {
    const note = history.at(-1).content
    radio(false)
    toast(note)
  }
}
function face() {
  steering = true
  steered = game.serial
  const p = game.player,
    a = route(p, waypoint(game.target))[0]
  const dest = game.dist < 2.8 || game.canCatch ? game.target : a
  lookAt = Math.atan2(dest.x - p.x, p.z - dest.z)
}
function act(name, button) {
  if (name === 'routes') {
    if (!game || paused || game.phone || game.hunting || game.free) return
    preview = game.planner.compare(game)
    if (!preview) return
    if (game.chat) $('#radio input').blur()
    sheet('plan', routeSheet(game, preview))
    return
  }
  if (paused === 'plan') {
    if (name === 'exitPlan') sheet('')
    if (name === 'preview') {
      play('click')
      renderTo(overlay, routeSheet(game, preview, Number(button.dataset.duty)))
      overlay.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    }
    if (name === 'acceptPlan') {
      const helper = Number(button.dataset.duty)
      if (game.chat) radio(false)
      sheet('')
      if (game.applyPlan(helper)) {
        planState = ''
        lookAt = null
        if (helper < 0) toast('Solo route · ' + jobs[game.serial] + ' first')
      }
    }
    return
  }
  if (name === 'audio') {
    on = !on
    data.on = on
    audio(on)
    save()
    settings()
    play('click')
    return
  }
  if (name === 'music' || name === 'sensitivity') {
    if (name === 'music') {
      data.music = music = !music
    } else {
      const levels = [65, 85, 100, 125, 155]
      data.sensitivity = sensitivity = levels[(levels.indexOf(sensitivity) + 1) % levels.length]
    }
    settings()
    save()
    play('click')
    return
  }
  if (name === 'assist') {
    if (steering) {
      steering = false
      lookAt = null
    } else face()
    return
  }
  if (name === 'quality') {
    low = !low
    data.low = low
    save()
    settings()
    return
  }
  if (name === 'guide') {
    sheet('guide', ui.guide())
    return
  }
  if (name === 'back') {
    sheet('')
    if (game) pause()
    return
  }
  if (!game) return
  if (name === 'retry') {
    start(game.mode, !!$('#guardAgain')?.checked)
    return
  }
  if (name === 'menu') {
    menu()
    return
  }
  if (name === 'resume') {
    sheet('')
    return
  }
  if (game.done || paused || (game.chat && !['radio', 'commands', 'free', 'load', 'ask'].includes(name)))
    return
  switch (name) {
    case 'sendBit':
      if (!game.phone && game.panel < 0 && !game.hunting && !game.spent) {
        partner(game, false)
        if (suggestion && !el.partner.hidden) game.dispatch(suggestion.helper, suggestion)
      }
      break
    case 'pause':
      pause()
      break
    case 'ignore':
      game.dismiss()
      break
    case 'check':
      game.check()
      if (game.phone) clearInput()
      break
    case 'pocket':
      if (game.openPhone(1, true)) clearInput()
      break
    case 'app':
      game.openApp(button.dataset.app)
      break
    case 'prevClip':
      game.swipe(-1)
      break
    case 'calculate':
      if (game.panel === 1 && !game.phone) {
        game.board.revealed = true
        play('click')
      }
      break
    case 'mount':
      game.mount()
      break
    case 'putAway':
      game.closePhone()
      break
    case 'more':
      game.more()
      break
    case 'quiet':
      game.quiet()
      break
    case 'autoQuiet':
      game.autoQuiet()
      break
    case 'face':
      face()
      break
    case 'leave':
    case 'use':
      game.interact()
      clearInput()
      break
    case 'solve':
      game.solve(Number(button?.dataset.key) - 1)
      break
    case 'radio':
      radio(!game.chat)
      break
    case 'commands':
      radio(true)
      break
    case 'free':
      radio(true, true)
      break
    case 'load':
      model.enable()
      break
    case 'ask':
      ask(button.textContent)
      break
  }
}
el.sound.dataset.action = 'audio'
el.quality.dataset.action = 'quality'
el.target.dataset.action = 'face'
document.addEventListener('click', (e) => {
  const item = e.target.closest('[data-action],[data-start]')
  if (!item || item.disabled) return
  item.blur()
  if (item.dataset.start) start(item.dataset.start)
  else act(item.dataset.action, item)
})
el.radio.addEventListener('submit', (e) => {
  e.preventDefault()
  const input = $('#radio input'),
    raw = input.value
  input.value = ''
  ask(raw)
})
// A single wheel gesture changes just one post, even on a momentum trackpad.
let wheelAt = -Infinity,
  swipe = null
el.phone.addEventListener(
  'wheel',
  (e) => {
    if (game?.phone?.screen !== 'clip' || paused || $('.comments:not([hidden])')) return
    e.preventDefault()
    const t = performance.now()
    if (Math.abs(e.deltaY) > 2 && t - wheelAt > 320) game.swipe(Math.sign(e.deltaY))
    if (Math.abs(e.deltaY) > 2) wheelAt = t
  },
  { passive: false },
)
el.phone.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.reelWell') || e.target.closest('button,.comments') || $('.comments:not([hidden])'))
    return
  swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
  el.phone.setPointerCapture(e.pointerId)
})
el.phone.addEventListener('pointermove', (e) => {
  if (!swipe || swipe.id !== e.pointerId || paused || !reelPlayer) return
  const dy = e.clientY - swipe.y
  if (Math.abs(dy) < 8) return
  const frame = $('.reel')
  frame.classList.add('dragging')
  frame.style.translate = '0 ' + clamp(dy * 0.55, -120, 120) + 'px'
})
function releaseSwipe() {
  const frame = $('.reel.dragging')
  if (frame) {
    frame.classList.remove('dragging')
    frame.style.transition = 'translate .14s ease-out'
    frame.style.translate = ''
  }
  swipe = null
}
el.phone.addEventListener('pointerup', (e) => {
  if (!swipe || swipe.id !== e.pointerId) return
  const dy = swipe.y - e.clientY
  if (!paused && game?.phone && Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(e.clientX - swipe.x))
    game.swipe(Math.sign(dy))
  else if (!paused && game?.phone && Math.hypot(dy, e.clientX - swipe.x) < 10) reelPlayer?.tap()
  releaseSwipe()
})
el.phone.addEventListener('lostpointercapture', releaseSwipe)
function escapeKey() {
  if (mouse.active() && !paused && !game?.phone && !game?.chat && game?.panel < 0) return mouse.release()
  if (paused === 'report') return menu()
  if (paused === 'guide') return act('back')
  if (paused) return sheet('')
  if (!game) return
  if (game.chat) return radio(false)
  if (game.phone) return game.closePhone()
  if (game.panel >= 0) return act('leave')
  pause()
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  const k = e.code
  if (k === 'Escape') {
    e.preventDefault()
    escapeKey()
    return
  }
  if (e.target.matches('input:not([type=checkbox])')) return
  if (paused === 'plan') {
    if (k === 'KeyV') act('exitPlan')
    if (
      k === 'Enter' &&
      (!e.target.matches('button') || e.target.matches('[data-action=preview][aria-pressed=true]'))
    ) {
      e.preventDefault()
      act('acceptPlan', overlay.querySelector('[data-action=acceptPlan]'))
    }
    return
  }
  if (paused === 'report' && k === 'Enter') {
    if (e.target.matches('button')) return
    e.preventDefault()
    act('retry')
    return
  }
  if (!game || paused) return
  if (k === 'KeyT' && !game.phone) {
    e.preventDefault()
    act('radio')
    return
  }
  if (game.chat) return
  if (k === 'KeyV' && !game.phone) {
    act('routes')
    return
  }
  if (k === 'KeyP') {
    act(game.phone ? 'putAway' : 'pocket')
    return
  }
  if (k === 'KeyQ') {
    act('quiet')
    return
  }
  if (game.phone) {
    if ($('.comments:not([hidden])')) return
    if (k === 'KeyX') {
      act('putAway')
      return
    }
    if (game.phone.screen === 'clip' && ['ArrowDown', 'ArrowUp'].includes(k)) {
      e.preventDefault()
      game.swipe(k === 'ArrowDown' ? 1 : -1)
    }
    if (['KeyF', 'Space', 'Enter'].includes(k)) {
      e.preventDefault()
      act('more')
    }
    return
  }
  if (k === 'KeyM' && game.panel < 0) {
    e.preventDefault()
    mouse.toggle()
    return
  }
  if (k === 'KeyG') {
    act('autoQuiet')
    return
  }
  if (k === 'KeyX' && game.alert) {
    act('ignore')
    return
  }
  if (k === 'KeyF') {
    if (game.alert) act('check')
    return
  }
  if (k === 'KeyE') {
    act('use')
    return
  }
  if (game.panel !== -1) {
    if (k === 'Space' && game.panel === 3) {
      e.preventDefault()
      game.mount()
    }
    if (k === 'Space' && game.panel === 2) {
      e.preventDefault()
      game.solve(0)
    }
    if (game.panel !== 2 && /^Digit[1-6]$/.test(k)) game.solve(Number(k.slice(-1)) - 1)
    return
  }
  if (k === 'KeyB') {
    act('sendBit')
    return
  }
  if (k === 'KeyR') {
    act('assist')
    return
  }
  if (k.startsWith('Arrow')) e.preventDefault()
  keys.add(k)
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
function steer(e) {
  const r = el.stick.getBoundingClientRect()
  const x = e.clientX - r.left - r.width / 2,
    z = r.top + r.height / 2 - e.clientY
  const m = Math.max(Math.hypot(x, z), r.width * 0.33)
  joy.x = x / m
  joy.z = z / m
  el.stick.firstElementChild.style.transform = 'translate(' + joy.x * 26 + 'px,' + -joy.z * 26 + 'px)'
}
el.stick.onpointerdown = (e) => {
  stick = e.pointerId
  el.stick.setPointerCapture(stick)
  steer(e)
}
el.stick.onpointermove = (e) => {
  if (e.pointerId === stick) steer(e)
}
el.stick.onlostpointercapture = () => {
  stick = null
  joy = { x: 0, z: 0 }
  el.stick.firstElementChild.style.transform = ''
}
function partner(g, active) {
  const button = el.partner,
    task = g.task
  el.partnerTools.hidden = !!(active || g.hunting || (!task && g.spent))
  el.routes.hidden = !!task
  button.hidden = el.partnerTools.hidden
  if (el.partnerTools.hidden) {
    planState = ''
    suggestion = null
    return
  }
  if (!task) {
    const state = g.status.join()
    if (state !== planState || (g.t >= reconsider && !button.matches(':hover,:focus-visible'))) {
      planState = state
      reconsider = g.t + 0.65
      suggestion = g.planner.recommend(g)
    }
    const idea = suggestion
    if (!idea || !idea.safer) {
      el.partnerTools.hidden = !idea
      button.hidden = true
      return
    }
    button.disabled = false
    text(el.command, 'Send Bit → ' + jobs[idea.helper])
    text(
      el.planInfo,
      'You → ' +
        jobs[idea.order[0] ?? 3] +
        (idea.urgent ? ' · urgent' : idea.gain ? ' · ~' + idea.gain + 's faster' : ' · 1 charge'),
    )
  } else {
    suggestion = null
    button.disabled = true
    text(el.command, 'Bit → ' + jobs[task.id])
    text(
      el.planInfo,
      (task.path.length ? 'Flying' : 'Repairing') + ' · ' + Math.max(0.1, task.eta).toFixed(1) + 's',
    )
    button.style.setProperty('--progress', 100 * (1 - task.eta / task.duration) + '%')
  }
}
function draw(g, mark) {
  const id = g.serial
  const active = g.panel >= 0 || g.chat || g.phone
  const locked = g.panel >= 0
  partner(g, active)
  text(el.score, g.points ? g.points + ' PTS' : '')
  hud.classList.toggle('busy', !!active)
  hud.classList.toggle('talking', g.chat)
  hud.classList.toggle('workbench', locked)
  hud.classList.toggle('pursuit', !!g.hunting)
  hud.classList.toggle('racking', g.panel === 3)
  text(
    el.goal,
    g.hunting
      ? g.target.label
      : g.task && g.serial === 3
        ? 'Meet Bit at uplink'
        : g.serial === 3 && g.rack.mounted < 2
          ? 'Install servers · ' + g.rack.mounted + '/2'
          : g.target.label,
  )
  text(el.time, ui.clock(g.left))
  text(el.degrees, Math.ceil(g.heat) + '°C')
  text(el.cell, Math.ceil(g.battery) + '%')
  for (const [bar, n, danger] of [
    [el.cell, g.battery, g.battery < 22],
    [el.degrees, g.heat, g.heat >= 82],
  ]) {
    bar.nextElementSibling.firstChild.style.width = n + '%'
    bar.parentNode.classList.toggle('critical', danger)
  }
  const warning = g.heat >= 85 || g.battery <= 18 || g.left < 12
  el.alarm.hidden = !warning
  if (warning && g.t - lastAlarm >= 2) {
    play('stress')
    lastAlarm = g.t
  }
  el.time.classList.toggle('critical', g.left < 12)
  const key = g.status.join(',') + ':' + id
  if (cachedBoard !== key) {
    el.checklist.innerHTML = ui.checklist(g)
    cachedBoard = key
  }
  const q =
    g.silent > 0
      ? 'Work only ' + Math.ceil(g.silent) + 's'
      : g.cooldown > 0
        ? Math.ceil(g.cooldown) + 's'
        : g.focus.armed
          ? 'Auto Quiet'
          : 'Quiet'
  text(el.quiet.querySelector('b'), q)
  el.quiet.classList.toggle('quietOn', g.silent > 0 || !!g.focus.armed)
  el.quiet.disabled = g.cooldown > 0
  el.assist.classList.toggle('enabled', steering)
  text(el.assist.querySelector('b'), steering ? 'Guided' : 'Guide')
  text(el.talk.querySelector('b'), g.task ? 'Bit → 0' + (g.task.id + 1) : 'Bit chat')
  const nearby = g.nearby
  const near = nearby >= 0 && g.status[nearby] === 1
  const delta = Math.atan2(g.target.x - g.player.x, g.player.z - g.target.z) - g.player.yaw
  const dir = Math.atan2(Math.sin(delta), Math.cos(delta))
  const inset = innerWidth < 600 ? 76 : 98
  const side = mark.behind || mark.x < inset || mark.x > innerWidth - inset
  const x = side ? (dir > 0 ? innerWidth - inset : inset) : mark.x
  const y = clamp(side ? innerHeight * 0.47 : mark.y, innerHeight * 0.246, innerHeight * 0.71)
  el.target.style.transform =
    'translate(-50%,-50%) translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'
  const title =
    (side && dir < 0 ? '◀ ' : '') +
    g.target.tag +
    ' · ' +
    Math.ceil(g.dist) +
    'm' +
    (side && dir > 0 ? ' ▶' : '')
  text(el.target, title)
  el.target.hidden = !!active || (g.hunting ? g.canCatch : near)
  let prompt = g.canCatch
    ? ui.btn('use', '<kbd>E</kbd> ' + (g.thief.stolen ? 'Recover RAM' : 'Catch thief'), 'class="use catch"')
    : near && (nearby !== 3 || g.secured)
      ? ui.btn(
          'use',
          '<kbd>E</kbd> ' +
            (nearby === 3
              ? g.rack.mounted === 2
                ? 'Send backup'
                : 'Install servers'
              : 'Open ' + jobs[nearby]),
          'class="use"',
        )
      : g.hunting
        ? ui.btn(
            'face',
            steering ? (touch() ? 'Run forward' : 'Sprint <kbd>Shift + W</kbd>') : 'Track thief <kbd>R</kbd>',
          ) +
          ' · ' +
          (g.thief.dash > 0.36
            ? 'Dodging!'
            : g.thief.hidden
              ? 'He’s resting!'
              : g.thief.stolen
                ? 'RAM stolen'
                : Math.ceil(g.thief.remaining) + 's until theft')
        : !g.started
          ? touch()
            ? 'Stick to move · Guide to steer'
            : 'Move to start · R to steer'
          : g.dist > 3 && side
            ? 'Turn to ' + jobs[id] + ' · ' + ui.btn('face', 'Face target <kbd>R</kbd>')
            : ''
  if (prompt !== lastPrompt) {
    renderTo(el.callout, prompt)
    lastPrompt = prompt
  }
  const ph = g.phone
    ? [
        g.phone.screen,
        g.phone.blocks.length,
        g.phone.over,
        g.phone.count,
        g.loops.cursor,
        g.loops.savedId,
      ].join('-')
    : ''
  if (ph !== phoneHash) {
    removeClip()
    renderTo(el.phone, ph ? ui.phone(g) : '')
    if (g.phone?.screen === 'clip') reelPlayer = attachReel(el.phone, g)
    if (g.phone?.screen === 'chat' && g.phone.count) $('.bubble').scrollTop = $('.bubble').scrollHeight
    phoneHash = ph
  }
  if (ph) {
    text(
      el.phone.querySelector('.phoneTime'),
      g.thief
        ? g.thief.stolen
          ? 'RAM stolen! Put your phone away'
          : 'RAM thief · ' + Math.ceil(g.thief.remaining) + 's left'
        : !g.phone.engaged
          ? 'Close in ' + Math.max(0, 3 - g.t + g.phone.started).toFixed(1) + 's to resist'
          : (g.t - g.phone.started).toFixed(1) +
            's on phone · ' +
            (g.loops.history.length
              ? g.loops.history.length + (g.loops.history.length === 1 ? ' clip' : ' clips')
              : 'clock running'),
    )
    const bar = $('.resistBar')
    bar.hidden = g.phone.engaged
    if (!bar.hidden)
      bar.style.setProperty('--chance', 100 * Math.max(0, 1 - (g.t - g.phone.started) / 3) + '%')
    text($('#phoneClock'), ui.clock(g.left) + ' left')
    text(
      $('.phoneExit span'),
      g.thief
        ? 'Go catch him'
        : g.phone.screen === 'clip' && g.t - g.phone.started >= 6
          ? 'Stop scrolling'
          : 'Put away',
    )
    const focus = $('#phone .focus')
    focus.disabled = !!g.cooldown
    if (g.cooldown || !focus.querySelector('kbd'))
      text(focus, g.silent ? 'Quiet on' : g.cooldown ? 'Wait ' + Math.ceil(g.cooldown) + 's' : 'Focus')
    if ($('#piece')) $('#piece').style.left = g.phone.x + '%'
  }
  const notice = g.alert || (!g.phone && g.t < g.focus.offerUntil ? 'offer' : null)
  if (notice !== currentPing) {
    currentPing = notice
    renderTo(el.pings, g.alert ? ui.banner(g) : notice ? ui.focusOffer(g) : '')
  }
  el.pings.hidden = !currentPing || g.chat || !!g.phone
  if (g.alert) {
    const limit = g.alert.auto ? 2.3 : 4.65
    const left = clamp(limit - g.t + g.alert.at, 0, limit)
    el.pings.style.setProperty('--life', (100 * left) / limit + '%')
    if (g.alert.auto)
      text(
        $('#pings .takeover'),
        (g.alert.auto === 'game' ? 'Stack' : 'Loops') + ' opens in ' + left.toFixed(1) + 's · × dismiss',
      )
  }
  const b = g.board
  const hash = locked
    ? [
        g.panel,
        b.wire,
        b.links.length,
        b.load,
        b.revealed,
        b.pumps,
        g.rack.picks.join(','),
        g.rack.mounted,
        !!g.rack.slide,
      ].join('/')
    : ''
  if (hash !== tabletHash) {
    renderTo(el.tablet, hash ? ui.repair(g) : '')
    patch.refresh()
    tabletHash = hash
  }
  if (g.panel === 2) {
    $('#needle').style.left = b.gauge * 100 + '%'
    text($('#pressure'), Math.round(b.gauge * 100) + ' PSI')
    el.tablet.classList.toggle('primed', Math.abs(b.gauge - g.window) <= b.span)
  } else el.tablet.classList.remove('primed')
  if (g.rack.slide && g.panel === 3) el.tablet.style.setProperty('--inserted', 100 * g.rack.slide + '%')
}
const down = (...c) => Number(c.some((k) => keys.has(k)))
let rendered = 0
function loop(now) {
  requestAnimationFrame(loop)
  const dt = clamp((now - at) / 1000, 0, 0.15)
  at = now
  if (document.hidden || paused) return
  if (!game) {
    if (now - rendered < 32) return
    view.render(null, now / 1000)
    rendered = now
    el.loading.hidden = true
    return
  }
  const g = game,
    p = g.player
  const spin = down('ArrowRight') - down('ArrowLeft')
  if (spin) {
    lookAt = null
    steering = false
  }
  if (steering && !g.chat && g.panel < 0 && !g.phone) {
    if (g.serial !== steered || g.started) face()
  }
  let aligning = false
  if (lookAt !== null && !g.phone && !g.chat && g.panel < 0) {
    const diff = Math.atan2(Math.sin(lookAt - p.yaw), Math.cos(lookAt - p.yaw))
    aligning = steering && Math.abs(diff) > 0.37
    p.yaw += diff * (1 - Math.exp(-16 * dt))
    p.pitch *= 0.78
    if (Math.abs(diff) < 0.007 && Math.abs(p.pitch) < 0.006) {
      p.yaw = lookAt
      lookAt = null
    }
  }
  g.advance(dt, {
    x: joy.x + down('KeyD') - down('KeyA'),
    z: aligning || (steering && g.canCatch) ? 0 : joy.z + down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
    spin,
    fast: down('ShiftLeft', 'ShiftRight') || (touch() && steering && g.hunting),
  })
  if (g.done) {
    finish()
    return
  }
  if (p.step - lastFoot > Math.PI && p.speed > 0.5) {
    lastFoot = p.step
    play('step')
  }
  if (g.hunting && g.t >= pawAt) {
    footfall(g)
    pawAt = g.t + (g.thief.dash ? 0.137 : g.thief.stolen ? 0.206 : 0.26)
  }
  ambience(0.57 + Math.max(0, g.heat - 47) * 0.018, g, music)
  draw(g, view.render(g, now / 1000))
}
requestAnimationFrame(loop)
