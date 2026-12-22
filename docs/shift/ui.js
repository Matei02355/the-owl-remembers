import { reel } from './clips.js'
import { reason } from './radio.js'
import { jobs, sources, modeNames } from './shift.js'
export const titleId = (id) => String(id + 1).padStart(2, '0')
export const btn = (action, text, attr = '') =>
  '<button data-action="' + action + '" ' + attr + '>' + text + '</button>'
export const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const close = (name = 'close') => btn(name, '×', 'class="x" aria-label="Close"')
export const clock = (n) =>
  String(Math.floor(Math.ceil(n) / 60)).padStart(2, '0') + ':' + String(Math.ceil(n) % 60).padStart(2, '0')
export const screen = `
<div id="assign"><span id="eyebrow"></span><h2 id="goal"></h2><section id="checklist"></section></div>
<div id="meters"><div><small>Core</small><strong id="degrees"></strong><i><em></em></i></div><div><small>Battery</small><strong id="cell"></strong><i><em></em></i></div><div class="count"><small id="remaining">Lab due</small><strong id="time"></strong></div></div>
<div id="aim"></div><div id="target"></div><div id="callout"></div>
<div id="controls"><div id="stick"><i></i></div><div id="walk"><kbd>WASD</kbd> Move <span>·</span> Drag to look <span>·</span> Shift to run</div>
<button data-action="pocket" id="pocket" aria-label="Open phone"><kbd>P</kbd><b>Phone</b></button>
<button data-action="assist" id="assist"><kbd>R</kbd><b>Guide</b></button>
<button data-action="quiet" id="quiet"><kbd>Q</kbd><b>Quiet</b></button>
<button data-action="radio" id="talk"><img src="shift/bit.svg" alt=""><b>Bit chat</b><kbd>T</kbd></button>
<button data-action="pause" id="pause" aria-label="Pause">Ⅱ</button>
</div>
<div id="tablet" hidden></div><div id="toast" hidden></div><div id="alarm" hidden></div>
<div id="radio" hidden></div><div id="phone" hidden></div><div id="pings" hidden></div>`
export function checklist(g) {
  return g.status
    .map(
      (v, i) =>
        '<span class="job v' +
        v +
        (g.serial === i ? ' here' : '') +
        '">' +
        (v === 2 ? '✓' : v === 3 ? 'BIT' : titleId(i)) +
        ' ' +
        jobs[i] +
        '</span>',
    )
    .join('')
}
const pad = (key, desc, cls = '') =>
  btn('solve', '<kbd>' + key + '</kbd>' + desc, 'data-key="' + key + '" class="' + cls + '"')
const colors = ['#ffc659', '#72e9eb', '#ff8a80']
const socket = (v, n, b) =>
  btn(
    'solve',
    '<kbd>' + (n + 1) + '</kbd><i></i><b>' + 'ABC'[v] + '</b>',
    'data-key="' +
      (n + 1) +
      '" style="--wire:' +
      colors[v] +
      '" class="port' +
      (b.links.includes(v) ? ' plugged' : '') +
      (n < 3 && b.wire === v ? ' picked' : '') +
      '"' +
      (b.links.includes(v) ? ' disabled' : ''),
  )
function cable(b) {
  return `<div class="board"><div>${colors.map((_, i) => socket(i, i, b)).join('')}</div>
  <div>${b.pool.map((v, i) => socket(v, i + 3, b)).join('')}</div>
  <svg viewBox="0 0 600 270" preserveAspectRatio="none">${b.links
    .map((i) => {
      const y = i * 90 + 45,
        z = b.pool.indexOf(i) * 90 + 45
      const path = 'M92 ' + y + ' C145 ' + (y + 86) + ' 385 ' + (z - 32) + ' 508 ' + z
      return (
        '<path stroke="#12181a" stroke-width="14" d="' +
        path +
        '"/><path stroke="' +
        colors[i] +
        '" stroke-width="8" d="' +
        path +
        '"/>'
      )
    })
    .join('')}</svg></div>`
}
function power(g) {
  const b = g.board
  return `<div class="watt"><div><small>LOAD / KW</small><strong>${String(g.power).padStart(3, '0')}</strong></div><span>➜</span><div><small>TARGET / KW</small>${b.revealed ? '<strong>' + String(b.watts).padStart(3, '0') + '</strong>' : btn('calculate', 'Show kW', 'class="calc"')}</div></div>
  <div class="fuses">${b.weights.map((w, i) => pad(i + 1, '<i><b></b></i><span>' + w + ' kW</span>', b.load & (1 << i) ? 'on' : '')).join('')}</div>`
}
function cooling(g) {
  const b = g.board
  return `<div class="coolant"><div class="readout"><small>PUMP 0${b.pumps + 1} / 0${b.need}</small><b>PSI</b></div>
  <div class="gauge"><span style="left:${(g.window - b.span) * 100}%;width:${b.span * 200}%"></span><i id="needle"></i></div>
  <div class="ticks"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div></div>
  ${btn('solve', 'Lock pressure <kbd>Space</kbd>', 'class="lock"')}`
}
function install(g) {
  const r = g.rack
  const chosen = r.picks.length
  const note = r.slide
    ? 'Sliding into the rack…'
    : r.ready
      ? 'Memory matched. Mount this server.'
      : chosen === 2
        ? 'Wrong total. Tap a lit stick to remove it.'
        : 'Pick two RAM sticks for this exact total.'
  return `<section class="bench build"><div class="plate"><span>Rack 04 / Server 0${r.mounted + 1} of 02</span>${close('leave')}</div>
 <div class="machine"><div class="readout"><h2>${r.mounted ? 'Build server' : 'CAD server'}</h2><strong class="capacity" data-target="${r.target}">${r.load} / ${r.target} GB</strong></div><p>${note}</p>
 <div class="dimms">${r.sticks
   .map(
     (
       gb,
       i,
     ) => `<button data-action="solve" data-key="${i + 1}" data-gb="${gb}" aria-pressed="${r.picks.includes(i)}" ${r.used.includes(i) || r.slide ? 'disabled' : ''}>
 <i><b></b><b></b><b></b><b></b></i><span><kbd>${i + 1}</kbd> ${r.used.includes(i) ? 'In use' : gb + ' GB'}</span></button>`,
   )
   .join('')}</div>
 ${btn('mount', (r.slide ? 'Installing…' : 'Install server') + ' <kbd>Space</kbd>', 'class="lock" ' + (!r.ready || r.slide ? 'disabled' : ''))}
 </div></section>`
}
export function repair(g) {
  if (g.panel === 3) return install(g)
  const b = g.board,
    id = g.panel
  const desc = [
    'Select a letter on the left, then its twin on the right.',
    'DC lab · 400 V × ' + b.watts * 2.5 + ' A ÷ 1,000 = ? kW. An overload trips the breaker.',
    'Lock each pump when the needle is inside the green band.',
  ]
  return `<section class="bench"><div class="plate"><span> BIT-5T / ${titleId(id)} — ${jobs[id]}</span>${close('leave')}</div>
 <div class="machine"><h2>${g.target.label}</h2><p>${desc[id]}</p>${id === 0 ? cable(b) : id === 1 ? power(g) : cooling(g)}
 <div class="machineFoot"><span><i></i>${id === 0 ? b.links.length + '/3 connected' : id === 1 ? 'AUTO TRIP' : b.pumps + '/' + b.need + ' pumps online'}</span><b class="bars"></b></div></div></section>`
}
const threads = [
  [
    'quick question. did you use degrees or radians?',
    'the whole bridge is upside down',
    'was that in the rubric?',
    'Mara sent a clip · “our demo tomorrow”',
  ],
  [
    'anyone have the FINAL final report?',
    'not the one called USE_THIS_ONE',
    'you mean final_v17_really.pdf?',
    'Eli sent a clip · “version control”',
  ],
  [
    'the prof just walked in',
    'why is the breadboard warm',
    'did you check ground?',
    'Mara sent a clip · “listen to this”',
  ],
  [
    'who booked the lab for 8 AM?',
    'the booking says 8 PM',
    'we have a lab today?',
    'Eli sent a clip · “how it started”',
  ],
]
const alerts = [
  ['Night crew', 'Mara', 'quick question. did you use degrees or radians?'],
  ['Loops', 'Campus', 'The TA said “there should be no smoke.”'],
  ['Stack', 'High score', 'Mara beat your tower. 5 floors. Your move.'],
  ['Ops', 'Cooling team', 'Spare coolant ready. Tap to drop 12°C.'],
]
export function banner(g) {
  const a = g.alert,
    [title, sender, copy] = alerts[a.index]
  const text =
    !a.work && (a.index === 0 || a.n > 2)
      ? [
          threads[g.messages % 4][0],
          'Lab partner sent another clip. Watch it?',
          'Your record is still up for grabs.',
        ][a.index]
      : copy
  return `<div class="alert a${a.index}"><button data-action="check"><i>${['#', '▶', '▤', '+'][a.index]}</i><div><b>${title} · ${sender}</b><span>${text}</span>${a.auto ? '<span class="takeover"></span>' : ''}</div><kbd>F</kbd></button>${close('ignore')}<em></em></div>`
}
export function phone(g) {
  const a = g.phone
  let body = ''
  if (a.screen === 'game') {
    const n = a.blocks.length - 1
    body = `<div class="stack"><b>${n} ${n === 1 ? 'floor' : 'floors'}</b><small>Beat Mara · 5</small>
   ${a.blocks
     .slice(-9)
     .map((b, i) => '<i style="left:' + b.x + '%;width:' + b.w + '%;bottom:' + i * 6 + '%"></i>')
     .join('')}
   ${a.over ? '<strong>Missed!</strong>' : '<i id="piece" style="width:' + a.blocks.at(-1).w + '%;bottom:' + Math.min(9, a.blocks.length) * 6 + '%"></i>'}
  </div>${btn('more', a.over ? 'One more try' : 'Drop block <kbd>F</kbd>', 'class="fun"')}`
  } else if (a.screen === 'clip') {
    body = '<div class="reelWell">' + reel(g.loops, a.direction) + '</div>'
  } else {
    const [opening, extra, reply, clip] = threads[a.thread]
    body = `<div class="bubble"><small>Capstone group · 4 members</small><p>${opening}</p><p>${extra}</p>
    ${a.count ? '<p class="mine">' + reply + '</p><p>' + clip + '</p>' : '<p class="seen">Eli is typing…</p>'}</div>
    ${btn('more', (a.count ? 'Watch clip' : 'Reply to Mara') + ' <kbd>F</kbd>', 'class="fun"')}`
  }
  return `<div class="device">
 <header><span>02:${17 + Math.floor(g.t / 60)}</span><i></i><b id="phoneClock"></b>${close('putAway')}</header>
 <nav>${[
   ['chat', 'Chat'],
   ['clip', 'Loops'],
   ['game', 'Stack'],
 ]
   .map(([app, title]) =>
     btn('app', title, 'data-app="' + app + '" aria-pressed="' + (a.screen === app) + '"'),
   )
   .join('')}</nav>
 ${body}<div class="phoneTime"></div><div class="phoneExit">
 ${btn('putAway', '<span>Put away</span> <kbd>Esc</kbd>', 'class="leave"')}
 ${btn('quiet', 'Focus <kbd>Q</kbd>', 'class="leave focus"')}</div>
 </div>`
}
export function radioShell(free) {
  return `<header><img src="shift/bit.svg" alt=""><div><h2>Bit–5T</h2><small>AI REPAIR DRONE / FICTIONAL 5T</small></div>${close('radio')}</header>
 <nav>${btn('commands', 'Shift radio', 'aria-pressed="' + !free + '"')}${btn('free', 'Free chat', 'aria-pressed="' + free + '"')}</nav>
 <div id="thread" role="log"></div><div id="prompts"></div>
 <form><input type="text" maxlength="180" placeholder="${free ? 'Message offline model…' : 'Tell Bit what to do…'}" autocomplete="off" aria-label="Message Bit"><button aria-label="Send">➜</button></form>
 <small id="pace"></small>`
}
export function radioText(g, history, language, free) {
  const log = free ? language.history : history
  const state = language.state
  let lines = log.map((a) => '<p class="' + a.role + '">' + escape(a.content) + '</p>').join('')
  const plan = free ? null : g.planner.recommend(g)
  if (!free && log.length === 0)
    lines =
      '<p>I have one repair charge. I use your repair times to compare our routes. Tell me which station to take.</p>' +
      (plan ? '<p>' + reason(g, plan) + '</p>' : '')
  if (free && state === 'off')
    lines =
      '<p>Want to talk off duty? Load SmolLM2, a small language model that runs in your browser. The download uses about 160 MB. Messages stay on your device. It can make mistakes and cannot control the shift.</p>'
  if (free && state === 'loading')
    lines = '<p>Downloading local model · ' + language.percent + '%<br>The shift radio still works.</p>'
  if (free && state === 'ready' && !lines)
    lines = '<p>Ready to chat. For repairs, switch back to Shift radio.</p>'
  if (free && state === 'thinking') lines += '<p>Thinking…</p>'
  if (free && state === 'failed')
    lines += '<p>Free chat couldn’t start on this device. The shift radio still works.</p>'
  const prompts = g
    ? [
        ...(plan ? ['Fix ' + jobs[plan.helper].toLowerCase(), 'Best plan?'] : []),
        ...(g.thief ? ['Catch thief'] : g.status[3] === 1 && g.rack.mounted < 2 ? ['Install servers'] : []),
        'What next?',
        'What distracts me?',
        'Work only',
      ]
    : []
  const chips = free
    ? ['off', 'failed'].includes(state)
      ? btn('load', 'Download model · 160 MB')
      : ''
    : prompts.map((q) => btn('ask', q)).join('')
  return { lines, chips, locked: free && state !== 'ready' }
}
export function report(g, record) {
  const win = g.done === 'win' || (g.endless && g.round > 0)
  const msg = {
    time: 'Deadline missed',
    power: 'Out of power',
    heat: 'Core overheated',
    win: 'Backup sent',
  }
  const pts = g.points
  const learning = g.planner.seconds
    .map(
      (v, i) => '<span>' + jobs[i] + ' <b>' + (g.planner.count[i] ? v.toFixed(1) + 's' : '—') + '</b></span>',
    )
    .join('')
  const rate = g.feed.odds(g.lastBait?.ctx ?? 0)
  const k = g.feed.choose(g.lastBait?.ctx ?? 0)
  const last = g.lastBait
  const insight = last
    ? 'The feed would try <b>' +
      sources[k] +
      '</b> next ' +
      ['in the aisle', 'at a repair', 'on the last leg'][last.ctx] +
      '. It estimates a ' +
      Math.round(rate[k] * 100) +
      '% chance you’ll engage.'
    : 'No personal alerts reached you.'
  return `<div class="sheet"><span class="eyebrow">${modeNames[g.mode]} / ${g.daily ? g.day : 'HALL 07'} &nbsp; · &nbsp; ${win ? 'ARCHIVED' : 'OFFLINE'}</span><h2>${g.endless ? g.round + (g.round === 1 ? ' backup sent' : ' backups sent') : msg[g.done]}</h2>
  <div class="stats"><div><small>Score</small><b>${pts}</b></div><div><small>Phone time</small><b>${g.lost.toFixed(1)}s</b></div><div><small>Filtered</small><b>${g.blocked}</b></div></div>
  <p class="receipt">${g.servers} ${g.servers === 1 ? 'server' : 'servers'} installed · ${g.recovered ? 'RAM recovered' : g.saved ? 'RAM saved' : g.thief?.stolen ? 'RAM missing' : 'Lab 07'}<br>${g.loops.history.length} ${g.loops.history.length === 1 ? 'clip' : 'clips'} · ${g.loops.total.toFixed(1)}s scrolling · ${g.high} ${g.high === 1 ? 'floor' : 'floors'} in Stack${g.pulls ? '<br>Resisted ' + g.resisted + ' of ' + g.pulls + ' automatic interruptions' : ''}</p>
  <p>${win ? (g.opened === 0 ? 'Stayed focused. +250 per quiet backup.' : 'The lab got your files. Dismiss distractions quickly for a 250-point bonus.') : { power: 'Fix Power earlier, or ask Bit to do it with T.', heat: 'Try Cooling first. Open Ops alerts for spare coolant.', time: 'Send Bit to a station and use Q to filter personal alerts.' }[g.done]}</p>
  <div class="learnt"><small>Bit’s repair time estimates</small><div>${learning}</div></div><p class="insight">${insight}</p><small>PERSONAL BEST &nbsp; ${record} &nbsp; / &nbsp; ERRORS &nbsp; ${g.mistakes}</small>
  <div class="actions">${btn('retry', 'Run again &nbsp; ↵', 'class="primary"')}${btn('menu', 'Main menu')}</div></div>`
}
export function pauseScreen() {
  return `<div class="sheet"><span class="eyebrow">BIT–5T / HALL 07</span><h2>Shift paused</h2>
 <p>Fix three systems. Follow the red arrows and catch the RAM thief. Install both servers at 04, then send the lab backup.</p>
 <div class="actions">${btn('resume', 'Resume', 'class="primary"')}${btn('guide', 'Controls')}${btn('menu', 'Exit')}</div></div>`
}
export function guide() {
  return `<div class="sheet guide">${close('back')}<span class="eyebrow">HALL 07 / OPERATOR 01</span><h2>Field manual</h2>
 <p><b>Finals week.</b> Your team’s capstone is stuck in Lab 07. Fix Network, Power and Cooling in any order before the battery dies or the core overheats.</p>
 <p><b>Walk</b> with WASD. Drag to look or turn with the arrow keys. Hold Shift to run. R toggles automatic steering while you walk forward. Use E near a station. On touch, steer with the stick, swipe to look, and tap the station prompt.</p>
 <p><b>Catch the RAM thief.</b> After two repairs follow the red arrows. Sprint past his dodge. Face him up close and press E. If he steals RAM, cut him off at a turn. At 04, pick two sticks for each server’s exact GB total. Press Space to install each machine, then E to submit.</p>
 <p><b>T · Bit.</b> Bit learns how long repairs take you and compares routes. Dispatch it for one job. Try “fix power”. Free chat is an optional language model. The 5T computer is fictional.</p>
 <p><b>Q · Quiet.</b> Mute distractions for 18s. × dismisses a ping. Some open Loops or Stack automatically. Close with Esc within 3s before interacting to keep your bonus. F checks pings. P opens Loops. Swipe, scroll or use ↑ ↓. Double tap to like. Comments last one run.</p>
 <p><b>Daily run</b> changes the setup at midnight UTC. <b>Overtime</b> keeps the clock running across backups until you lose a system.</p>
 ${btn('back', 'Got it', 'class="primary"')}</div>`
}
