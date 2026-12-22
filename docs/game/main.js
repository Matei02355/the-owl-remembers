import { Memory, pack, unpack, daily, routes } from './brain.js'
import { Heist, modes, COOLDOWN } from './sim.js'
import { districts, limit } from './world.js'
import { Scene, wind } from './view.js'
import { icon } from './icons.js'
import * as panels from './panels.js'
import * as audio from './sound.js'

const $ = (s) => document.querySelector(s)
const $$ = (s) => document.querySelectorAll(s)
const dom = Object.fromEntries([...$$('[id]')].map((e) => [e.id, e]))
for (const b of $$('[data-icon]')) b.innerHTML = icon(b.dataset.icon)
wind(dom.wind)
const dialog = $('dialog'),
  article = $('article'),
  scene = new Scene(dom.world)
const touch = () => matchMedia('(pointer:coarse),(max-width:720px)').matches
const keys = new Set()
const key = 'owl.city.v1'
const initial = () => ({
  best: [0, 0, 0],
  badges: [0, 0, 0],
  rush: 0,
  day: '',
  daily: 0,
  wins: 0,
  district: 0,
  muted: false,
})
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(key))
    if (
      !s ||
      !Array.isArray(s.best) ||
      s.best.length !== 3 ||
      ![...s.best, s.rush, s.daily, s.wins, s.district].every((v) => Number.isSafeInteger(v) && v >= 0) ||
      s.district > 2
    )
      return initial()
    if (
      !Array.isArray(s.badges) ||
      s.badges.length !== 3 ||
      s.badges.some((n) => !Number.isInteger(n) || n < 0 || n > 7)
    )
      s.badges = s.best.map((v) => (v > 0 ? 1 : 0))
    return s
  } catch {
    return initial()
  }
}
const save = load()
let memory = new Memory(save.owl),
  stored = true
function persist() {
  save.owl = memory.save()
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {
    if (stored) {
      notice('Storage unavailable. Progress lasts until you leave.')
      stored = false
    }
  }
}

audio.quiet(!!save.muted)
function tools() {
  for (const el of $$('[data-go="sound"]')) {
    el.innerHTML =
      icon(audio.enabled ? 'speaker' : 'silent') +
      (el.closest('article') ? (audio.enabled ? 'Mute' : 'Unmute') : '')
    el.setAttribute('aria-label', audio.enabled ? 'Mute sounds' : 'Enable sounds')
    el.title = el.getAttribute('aria-label')
  }
  const full = $('[data-go="fullscreen"]')
  full.hidden = !document.fullscreenEnabled
  full.innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand')
  full.title = full.ariaLabel = document.fullscreenElement ? 'Leave full screen' : 'Full screen'
}
tools()
document.addEventListener('fullscreenchange', tools)
let game,
  config,
  replay,
  record,
  screen,
  notifier,
  finishDelay,
  stick,
  focus = false
let joy = { x: 0, y: 0 }
let rival = unpack(location.hash)
function notice(msg) {
  clearTimeout(notifier)
  dom.notice.textContent = msg
  dom.notice.hidden = false
  notifier = setTimeout(() => (dom.notice.hidden = true), 3200)
}
function release() {
  keys.clear()
  stick = null
  focus = false
  joy = { x: 0, y: 0 }
  $('#pad i').style.transform = ''
}
function show(type, html) {
  release()
  screen = type
  article.innerHTML = html
  tools()
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function hide() {
  screen = null
  if (dialog.open) dialog.close()
  release()
  document.activeElement?.blur()
}
function memoryPanel() {
  show('memory', panels.journal(save, memory, save.district))
}
function endPanel() {
  show('end', panels.results(game, record, save))
}
function pause() {
  if (game && game.state !== 'end' && !replay) show('pause', panels.pausePanel(game))
}
function resume() {
  if (screen === 'end') return menu()
  if (screen === 'reset' || (screen === 'share' && !game)) return memoryPanel()
  if (game?.state === 'end') return endPanel()
  if (screen === 'help' && game) return pause()
  if (screen === 'rival') return menu()
  hide()
}
function menu() {
  hide()
  game = null
  replay = null
  dom.play.hidden = true
  dom.cover.hidden = false
  dom.film.hidden = true
  if (location.hash.startsWith('#owl=')) history.replaceState(null, '', location.pathname + location.search)
}
function start(mode, district = save.district, retry = false) {
  if (!retry) {
    config =
      mode === 'daily'
        ? daily()
        : mode === 'rival'
          ? rival
          : { district, seed: mode === 'rush' ? Math.floor(Math.random() * 4294967296) : 0 }
  }
  if (!config) return menu()
  if (mode === 'story') {
    save.district = config.district
    persist()
  }
  const own = mode === 'story' || mode === 'rush'
  const signal = (k) => {
    if (k === 'learn' && own) persist()
    else audio.sound(k)
  }
  game = new Heist({ ...config, mode, memory: own ? memory : new Memory(config.saved), signal })
  replay = null
  finishDelay = 0
  record = false
  dom.play.hidden = false
  dom.cover.hidden = true
  dom.film.hidden = true
  hide()
  dom.mode.textContent =
    modes[mode] +
    (mode === 'daily'
      ? ' · ' + config.key.slice(5)
      : mode === 'story'
        ? ' · ' + (game.district + 1) + ' / 3'
        : '')
  dom.district.textContent = districts[game.district].name
  dom.scoreLabel.textContent = game.rush ? 'Bank + bag' : 'Satchel'
  scene.resize()
  scene.paint(game, performance.now() / 1000)
  audio.sound('start')
  refresh()
}
function score() {
  const g = game
  if (g.won) {
    if (g.mode === 'story') {
      save.badges[g.district] |= g.badges
      record = g.bank > save.best[g.district]
      if (record) save.best[g.district] = g.bank
    } else if (g.mode === 'rush') {
      record = g.bank > save.rush
      if (record) save.rush = g.bank
    } else if (g.mode === 'daily') {
      if (save.day !== config.key) {
        save.daily = 0
        save.day = config.key
      }
      record = g.bank > save.daily
      if (record) save.daily = g.bank
    }
    save.wins++
  }
  persist()
}
function watch() {
  hide()
  dom.film.hidden = false
  replay = { time: 0, i: 0, speed: Math.max(1, game.t / 11) }
}
function endReplay() {
  replay = null
  dom.film.hidden = true
  refresh()
  endPanel()
}
function playFrame(dt) {
  replay.time += dt * replay.speed
  const frames = game.frames
  while (replay.i < frames.length - 1 && frames[replay.i + 1].t <= replay.time) replay.i++
  const at = frames[replay.i]
  scene.paint(game, at.t, replay.i)
  refresh(at)
  $('#track i').style.width = 100 * limit(replay.time / game.t, 0, 1) + '%'
  const choice = game.choices.findLast((c) => c.time <= at.t)
  const move =
    choice && choice.crossedAt <= at.t && choice.back === at.back
      ? '  ·  Fox took ' + routes[choice.actual]
      : ''
  write(
    dom.comment,
    'Replay  /  ' +
      (at.lane < 0 ? 'Patrolling' : 'Guessed ' + routes[at.lane] + ' ' + Math.round(100 * at.guess) + '%') +
      move
  )
  if (replay.time > game.t + 0.85 * replay.speed) endReplay()
}
function write(el, s) {
  if (el.textContent !== String(s)) el.textContent = s
}
function refresh(frame) {
  const g = game
  const left = frame ? frame.left : g.left,
    back = frame ? frame.back : g.back
  const locked = frame ? !frame.unlocked : !g.unlocked
  write(
    dom.goal,
    locked
      ? g.map.items[g.map.keyIndex].y < 345
        ? 'Get the north key ↑'
        : 'Get the south key ↓'
      : back
        ? 'Bring the shard home  ←'
        : g.rush
          ? 'Collect & return  →'
          : 'Steal the shard  →'
  )
  write(dom.seconds, Math.ceil(left) + 's')
  write(dom.score, frame ? frame.score : g.bank + g.bag)
  $('.meter i').style.width = Math.min(100, (left * 100) / g.total) + '%'
  $('.objective').classList.toggle('low', left < 9)
  if (frame) return
  write(dom.forecast, g.forecast)
  dom.forecast.classList.toggle('predicted', g.plan.lane !== -1 && g.forecast.includes('%'))
  dom.focus.classList.toggle('active', g.veil > 0)
  dom.focus.style.setProperty('--charge', 100 * (1 - g.cooldown / COOLDOWN) + '%')
  write(dom.focusState, g.veil ? 'Hidden' : g.cooldown ? g.cooldown.toFixed(1) + 's' : 'Focus')
  let hint
  if (g.danger > 0) hint = 'In the light! Move or use Focus'
  else if (g.fox.hidden) hint = 'Safe in the shadows'
  else if (g.veil > 0) hint = 'Pings muted  ·  +2s each'
  else if (g.state === 'ready')
    hint = touch() ? 'Drag to move · Tap Focus' : '<kbd>WASD</kbd> or <kbd>↑←↓→</kbd> to move'
  else if (locked) hint = 'Grab the gold key before the shard'
  else if (g.rush) hint = 'Hauls ' + g.deliveries + '  ·  Bag +' + g.bag + '  ·  Caught ' + g.snares
  else if (g.back) hint = 'Return to the lit desk on the left'
  else if (g.district === 1) hint = 'Watch the changing gates'
  else if (g.district === 2) hint = 'Focus resists the currents'
  else hint = touch() ? 'Focus mutes pings' : '<kbd>Space</kbd> to mute pings and hide'
  if (dom.hint.dataset.msg !== hint) {
    dom.hint.innerHTML = hint
    dom.hint.dataset.msg = hint
  }
}

function share() {
  const url = new URL(location.href)
  url.search = ''
  url.hash = pack(game ? game.brain : memory, game?.district ?? save.district, game?.seed ?? 0)
  show('share', panels.sharePanel(url.href))
  $('input').select()
}
async function copy() {
  const input = $('input'),
    btn = $('[data-go="copy"]')
  input.select()
  try {
    await navigator.clipboard.writeText(input.value)
    btn.innerHTML = icon('check') + 'Link copied'
  } catch {
    btn.textContent = document.execCommand('copy') ? 'Link copied' : 'Copy selected text'
  }
}
function action(a) {
  audio.unlock()
  switch (a) {
    case 'sound':
      save.muted = audio.enabled
      audio.quiet(save.muted)
      audio.unlock()
      audio.sound('star')
      persist()
      tools()
      break
    case 'fullscreen':
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen().catch(() => notice('Full screen unavailable'))
      break
    case 'story':
    case 'rush':
    case 'daily':
    case 'rival':
      start(a)
      break
    case 'pause':
      pause()
      break
    case 'resume':
      hide()
      break
    case 'menu':
      menu()
      break
    case 'help':
      show('help', panels.guide(touch()))
      break
    case 'memory':
      memoryPanel()
      break
    case 'map':
      show('map', panels.mapPanel(save))
      break
    case 'reset':
      show('reset', panels.resetPanel())
      break
    case 'confirm':
      memory = new Memory()
      persist()
      memoryPanel()
      break
    case 'retry':
      start(game.mode, game.district, true)
      break
    case 'close':
      resume()
      break
    case 'replay':
      watch()
      break
    case 'finishReplay':
      endReplay()
      break
    case 'share':
      share()
      break
    case 'copy':
      copy()
      break
    case 'focus':
      focus = true
      break
    default:
      if (a?.startsWith('district')) start('story', Number(a.at(-1)))
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button')
  if (button?.dataset.go && (button !== dom.focus || !e.detail)) action(button.dataset.go)
})
dom.focus.onpointerdown = (e) => {
  e.preventDefault()
  audio.unlock()
  focus = true
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  resume()
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog && screen !== 'end') resume()
})
function inactive() {
  release()
  if (!dialog.open && game) pause()
}
window.addEventListener('blur', inactive)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) inactive()
})
const movement = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if (dialog.open) {
    if (screen === 'end' && e.code === 'KeyR') action('retry')
    return
  }
  if (e.code === 'Escape') {
    e.preventDefault()
    if (replay) endReplay()
    else if (game) pause()
    return
  }
  if (!game || replay) return
  if (movement.includes(e.code) || e.code === 'Space') {
    e.preventDefault()
    if (e.code === 'Space') focus = true
    else keys.add(e.code)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function drag(e) {
  if (stick !== e.pointerId) return
  const r = dom.pad.getBoundingClientRect()
  let x = (e.clientX - r.left - r.width / 2) / (r.width * 0.32),
    y = (e.clientY - r.top - r.height / 2) / (r.height * 0.32)
  const length = Math.max(1, Math.hypot(x, y))
  x /= length
  y /= length
  if (Math.abs(x) < 0.24) x = 0
  if (Math.abs(y) < 0.24) y = 0
  joy = { x, y }
  $('#pad i').style.transform = 'translate(' + x * r.width * 0.29 + 'px,' + y * r.width * 0.29 + 'px)'
}
dom.pad.onpointerdown = (e) => {
  e.preventDefault()
  stick = e.pointerId
  dom.pad.setPointerCapture(stick)
  drag(e)
}
dom.pad.onpointermove = drag
dom.pad.onlostpointercapture = (e) => {
  if (stick === e.pointerId) {
    stick = null
    joy = { x: 0, y: 0 }
    $('#pad i').style.transform = ''
  }
}
const down = (a, b) => Number(keys.has(a) || keys.has(b))
let last = performance.now()
function tick(now) {
  const dt = limit((now - last) / 1000, 0, 0.1)
  last = now
  if (game && !dialog.open) {
    if (replay) playFrame(dt)
    else {
      if (game.state !== 'end') {
        const x = joy.x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
        const y = joy.y + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp')
        game.step(dt, { x, y, focus })
        focus = false
        if (game.state === 'end') {
          score()
          release()
        }
      } else if ((finishDelay += dt) > 0.48) endPanel()
      scene.paint(game, now / 1000)
      refresh()
    }
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
function openChallenge() {
  rival = unpack(location.hash)
  if (rival) show('rival', panels.rivalPanel(rival))
  else if (location.hash.startsWith('#owl=')) notice('Invalid challenge. Your owl is unchanged.')
}
window.addEventListener('hashchange', () => {
  if (location.hash) {
    game = null
    replay = null
    dom.cover.hidden = false
    dom.play.hidden = true
    hide()
    openChallenge()
  }
})
openChallenge()
