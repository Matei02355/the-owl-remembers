import { tower } from './stack.js'
import { reel } from './clips.js'
import { stations } from './floor.js'
import { reason } from './radio.js'
import { places, phases } from './focus.js'
import { jobs, modeNames } from './shift.js'
export const titleId = (id) => String(id + 1).padStart(2, '0')
export const btn = (action, text, attr = '') =>
  '<button data-action="' + action + '" ' + attr + '>' + text + '</button>'
export const escape = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const close = (name = 'close') => btn(name, '×', 'class="x" aria-label="Close"')
export const clock = (n) =>
  String(Math.floor(Math.ceil(n) / 60)).padStart(2, '0') + ':' + String(Math.ceil(n) % 60).padStart(2, '0')
export const screen = `
<div id="assign"><span id="eyebrow"></span><span id="score"></span><h2 id="goal"></h2><section id="checklist"></section></div>
<div id="meters"><div><small>Core</small><strong id="degrees"></strong><i><em></em></i></div><div><small>Battery</small><strong id="cell"></strong><i><em></em></i></div><div class="count"><small id="remaining">Lab due</small><strong id="time"></strong></div></div>
<div id="aim"></div><div id="target"></div><div id="callout"></div>
<div id="partnerTools" hidden>
  <button id="partner" data-action="sendBit" hidden><img src="shift/bit.svg" alt=""><span><b id="command"></b><span id="planInfo"></span></span><kbd>B</kbd><em></em></button>
  <button id="routes" data-action="routes" title="Compare repair routes" aria-label="Compare repair routes">
   <svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 16H18a3 3 0 0 0 0-6H6a3 3 0 0 1 0-6h10m-3-3 3 3-3 3"/><circle cx="4" cy="16" r="2.3"/></svg>
   <span>Plan <kbd>V</kbd></span>
  </button>
</div>
<div id="controls"><div id="stick"><i></i></div><div id="walk"></div>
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
function socket(v, n, b) {
  const plugged = b.links.includes(v)
  const code = b.codes?.[v]
  const label = code ? (n < 3 ? code.toString(2).padStart(4, '0') : code) : 'ABC'[v]
  const color = code && !plugged && n >= 3 ? '#e5f4ed' : colors[v]
  const picked = n < 3 && b.wire === v
  return btn(
    'solve',
    '<kbd>' + (n + 1) + '</kbd><i></i><b>' + label + '</b>',
    `data-key="${n + 1}" data-signal="${v}" style="--wire:${color}" class="port${plugged ? ' plugged' : ''}${picked ? ' picked' : ''}" ${plugged ? 'disabled' : ''} aria-label="Jack ${n + 1}, ${label}"`,
  )
}
function cable(b) {
  return `<div class="board${b.codes ? ' binary' : ''}"><div>${colors.map((_, i) => socket(i, i, b)).join('')}</div>
  <div>${b.pool.map((v, i) => socket(v, i + 3, b)).join('')}</div>
  <svg aria-hidden="true"></svg></div>`
}
function power(g) {
  const b = g.board
  return `<div class="watt"><div><small>LOAD / KW</small><strong>${String(g.power).padStart(3, '0')}</strong></div><span>➜</span><div><small>TARGET / KW</small>${b.revealed ? '<strong>' + String(b.watts).padStart(3, '0') + '</strong>' : btn('calculate', 'Show kW', 'class="calc"')}</div></div>
  <div class="loadRail" aria-hidden="true"><div style="width:${(g.power * 100) / 150}%"></div>${b.revealed ? '<i style="left:' + (b.watts * 100) / 150 + '%"></i>' : ''}</div>
  <div class="fuses">${b.weights.map((w, i) => pad(i + 1, '<i><b></b></i><span>' + w + ' kW</span>', b.load & (1 << i) ? 'on' : '')).join('')}</div>`
}
function cooling(g) {
  const b = g.board
  return `<div class="coolant"><div class="readout"><small>PUMP 0${b.pumps + 1} / 0${b.need}</small><span>${Math.ceil(100 * (g.window - b.span))}–${Math.floor(100 * (g.window + b.span))} PSI</span><b id="pressure"></b></div>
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
        ? Math.abs(r.load - r.target) +
          ' GB ' +
          (r.load > r.target ? 'over' : 'short') +
          '. Tap a lit stick to swap.'
        : chosen
          ? r.sticks.some((v, i) => !r.used.includes(i) && !r.picks.includes(i) && v === r.target - r.load)
            ? 'Fit ' + (r.target - r.load) + ' GB in the other slot.'
            : 'No pair fits. Swap the lit stick.'
          : 'Fill both slots to reach ' + r.target + ' GB.'
  return `<section class="bench build"><div class="plate"><span>Rack 04 / Server 0${r.mounted + 1} of 02</span>${close('leave')}</div>
 <div class="machine"><div class="readout"><h2>${r.mounted ? 'Build server' : 'CAD server'}</h2><strong class="capacity" data-target="${r.target}">${r.load} / ${r.target} GB</strong></div><p>${note}</p>
 <div class="sockets">${[0, 1].map((n) => '<span class="' + (r.picks[n] != null ? 'loaded' : '') + '">DIMM ' + (n ? 'B' : 'A') + ' &nbsp; ' + (r.picks[n] != null ? r.sticks[r.picks[n]] + ' GB' : 'EMPTY') + '</span>').join('')}</div>
 <div class="dimms">${r.sticks
   .map(
     (
       gb,
       i,
     ) => `<button data-action="solve" data-key="${i + 1}" data-gb="${gb}" aria-pressed="${r.picks.includes(i)}" ${r.used.includes(i) || r.slide ? 'disabled' : ''}>
 <i><b></b><b></b><b></b><b></b></i><span><kbd>${i + 1}</kbd> ${r.used.includes(i) ? 'In use' : gb + ' GB'}</span></button>`,
   )
   .join('')}</div>
 ${btn('mount', (r.slide ? 'Installing…' : 'Install server') + ' <kbd>Space</kbd>', 'class="lock' + (r.slide ? ' sliding' : '') + '" ' + (!r.ready || r.slide ? 'disabled' : ''))}
 </div></section>`
}
export function repair(g) {
  if (g.panel === 3) return install(g)
  const b = g.board,
    id = g.panel
  const desc = [
    b.codes
      ? 'Match binary to decimal. From left to right, each bit is worth 8, 4, 2 or 1.'
      : 'Drag between matching letters, or tap the left jack and then its twin.',
    'DC lab · 400 V × ' + b.watts * 2.5 + ' A ÷ 1,000 = ? kW. An overload trips the breaker.',
    'Lock each pump when the needle crosses the green band.',
  ]
  return `<section class="bench"><div class="plate"><span> BIT-5T / ${titleId(id)} — ${jobs[id]}</span>${close('leave')}</div>
 <div class="machine"><h2>${stations[id].label}</h2><p>${desc[id]}</p>${id === 0 ? cable(b) : id === 1 ? power(g) : cooling(g)}
 <div class="machineFoot"><span><i></i>${id === 0 ? b.links.length + '/3 connected' : id === 1 ? (b.revealed ? b.watts - g.power + ' kW needed' : 'Auto trip') : b.pumps + '/' + b.need + ' pumps online'}</span><b class="bars"></b></div></div></section>`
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
export function focusOffer(g) {
  const { ctx, cost } = g.focus.plan
  return btn(
    'autoQuiet',
    `<img src="shift/bit.svg" alt=""><span><b>Arm Auto Quiet</b>
    <small>${places[ctx]} · ~${cost.toFixed(1)}s lost per ping</small></span><kbd>G</kbd>`,
    'class="focusOffer"',
  )
}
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
    body = tower(a, g.high) + btn('more', a.over ? 'One more try' : 'Drop block <kbd>F</kbd>', 'class="fun"')
  } else if (a.screen === 'clip') {
    body = '<div class="reelWell">' + reel(g.loops, a.direction) + '</div>'
  } else {
    const [opening, extra, reply, clip] = threads[a.thread]
    body = `<div class="bubble"><small>Night crew · 4 members</small><div class="speaker"><span>M</span>Mara</div><p>${opening}</p><p>${extra}</p>
    ${a.count ? '<p class="mine">' + reply + '</p><div class="speaker"><span>' + clip[0] + '</span>' + clip.split(' ')[0] + '</div><p class="shared">▶ &nbsp;' + clip.slice(clip.indexOf('“')) + '</p>' : '<p class="seen">Eli is typing<i></i><i></i><i></i></p>'}</div>
    ${btn('more', (a.count ? 'Watch clip' : 'Reply to Mara') + ' <kbd>F</kbd>', 'class="fun"')}`
  }
  return `<div class="device${a.forced ? ' interrupted' : ''}">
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
 ${body}<div class="phoneTime"></div><div class="resistBar" hidden></div><div class="phoneExit">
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
  if (!free && !log.length) {
    if (plan) lines = '<p>' + reason(g, plan) + '</p>'
    else if (g.thief)
      lines =
        '<p>Follow the red trail. Sprint and face the thief up close. Wait for the dodge to end, then catch him.</p>'
    else if (g.task) lines = '<p>Working on ' + jobs[g.task.id] + '. Head to ' + jobs[g.serial] + '.</p>'
    else
      lines =
        '<p>My repair charge is spent. I can help with directions, puzzles and your attention stats.</p>'
  }
  if (plan) {
    const route = [...(plan.safer ? plan.order : plan.soloOrder), 3].map((i) => jobs[i]).join(' → ')
    const times = [
      ['Solo', plan.solo],
      ['With Bit', plan.finish],
    ]
      .map(
        ([label, time]) =>
          '<div>' +
          label +
          '<span><i style="width:' +
          (100 * time) / Math.max(plan.solo, plan.finish) +
          '%"></i></span><b>' +
          time.toFixed(1) +
          's</b></div>',
      )
      .join('')
    lines =
      '<section class="strategy"><small>Repair estimate · ' +
      (g.planner.count.some(Boolean) ? 'learned pace' : 'starting pace') +
      '</small>' +
      times +
      '<footer>' +
      (plan.safer ? 'Bit → ' + jobs[plan.helper] : 'Bit on standby') +
      '<br>You → ' +
      route +
      (g.hunting ? '' : btn('routes', 'Compare routes ↗', 'class="openRoutes"')) +
      '</footer></section>' +
      lines
  }
  if (!free && log.at(-2)?.content.toLowerCase().includes('what distracts me') && g.lastBait) {
    const ctx = g.lastBait.ctx
    lines +=
      '<section class="strategy"><small>Predicted engagement · ' +
      ['walking', 'repairing', 'returning'][ctx] +
      '</small>' +
      g.feed
        .odds(ctx)
        .map((value, i) => {
          const pct = Math.round(value * 100)
          return (
            '<div>' +
            ['Chat', 'Loops', 'Stack'][i] +
            '<span><i style="width:' +
            pct +
            '%"></i></span><b>' +
            (g.feed.rows[ctx][i][1] ? pct + '%' : 'new') +
            '</b></div>'
          )
        })
        .join('') +
      '</section>'
  }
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
        g.panel >= 0 ? 'Hint' : 'What next?',
        'What distracts me?',
        ...(g.focus.armed ? ['Cancel Auto Quiet'] : g.focus.plan && !g.focus.blocks ? ['Auto Quiet'] : []),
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
export function badges(marks) {
  return ['Focus', 'Precision', 'Security']
    .map((name, i) => `<span class="${marks?.[i] ? 'earned' : ''}">${marks?.[i] ? '◆' : '◇'} ${name}</span>`)
    .join('')
}
function phoneTime(g) {
  if (!g.lost) return ''
  const entries = [
    ['Chat', g.appTime.chat],
    ['Loops', g.appTime.clip],
    ['Stack', g.appTime.game],
  ]
  const bands = entries.map(([, t]) => `<i style="width:${(100 * t) / g.lost}%"></i>`).join('')
  // Apportion the displayed tenths so the three labels add up to Phone time.
  const tenths = entries.map(([, t]) => Math.floor(t * 10))
  const left = Math.round(Number(g.lost.toFixed(1)) * 10) - tenths.reduce((a, b) => a + b)
  const fractions = entries.map(([, t], i) => t * 10 - tenths[i])
  const order = [0, 1, 2].sort((a, b) => fractions[b] - fractions[a])
  for (const i of order.slice(0, left)) tenths[i]++
  const labels = entries
    .map(([name], i) => `<span>${name} <b>${(tenths[i] / 10).toFixed(1)}s</b></span>`)
    .join('')
  return `<section class="appTime" aria-label="Phone time by app"><div aria-hidden="true">${bands}</div><div>${labels}</div></section>`
}
function replayPlan(g) {
  const plan = g.focus.plan
  if (!plan || g.daily) return ''
  return `<label class="again"><img src="shift/bit.svg" alt="">
    <span><b>Auto Quiet on retry</b><span>Block the first personal ping ${phases[plan.ctx]}.<br>Bit estimates ${plan.cost.toFixed(1)}s lost per ping there.</span></span>
    <input type="checkbox" id="guardAgain" aria-label="Auto Quiet on retry"></label>`
}
export function report(g, record, best = false) {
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
      (v, i) =>
        '<span>' + jobs[i] + ' <b>' + (g.planner.count[i] ? '' : '~') + v.toFixed(1) + 's' + '</b></span>',
    )
    .join('')
  const blocked = g.focus.blocks
  const assist = blocked
    ? 'Bit filtered ' + blocked + (blocked === 1 ? ' ping' : ' pings') + ' with Auto Quiet'
    : g.focus.armed
      ? 'Auto Quiet never triggered'
      : ''
  return `<div class="sheet"><span class="eyebrow">${modeNames[g.mode]} / ${g.daily ? g.day : 'HALL 07'} &nbsp; · &nbsp; ${best ? 'NEW BEST' : win ? 'ARCHIVED' : 'OFFLINE'}</span><h2>${g.endless ? g.round + (g.round === 1 ? ' backup sent' : ' backups sent') : msg[g.done]}</h2>
  <div class="stats"><div><small>Score</small><b>${pts}</b></div><div><small>Phone time</small><b>${g.lost.toFixed(1)}s</b></div><div><small>Filtered</small><b>${g.blocked}</b></div></div>
  ${phoneTime(g)}
  <div class="badges">${badges(g.marks)}</div>
  <p class="receipt">${g.servers} ${g.servers === 1 ? 'server' : 'servers'} installed · ${g.recovered ? 'RAM recovered' : g.saved ? 'RAM saved' : g.thief?.stolen ? 'RAM missing' : 'Lab 07'}${g.pulls ? ' · ' + g.resisted + '/' + g.pulls + ' resisted' : ''}${assist ? '<br>' + assist : ''}</p>
  <p>${win ? (!g.marks[0] ? 'Earn Focus and +250 by dismissing every personal alert.' : !g.marks[1] ? 'Earn Precision by finishing without a repair error.' : !g.marks[2] ? 'Catch the thief before he grabs RAM to earn Security.' : 'All three badges earned. Can you beat your time?') : { power: 'Fix Power earlier, or ask Bit to do it with T.', heat: 'Try Cooling first. Open Ops alerts for spare coolant.', time: 'Send Bit to a station and use Q to filter personal alerts.' }[g.done]}</p>
  <div class="learnt"><small>Bit’s repair estimates · ${g.planner.count.some(Boolean) ? 'updated' : 'starting pace'}</small><div>${learning}</div></div>
  ${replayPlan(g)}
  <small>BEST &nbsp; ${record} &nbsp; / &nbsp; ERRORS &nbsp; ${g.mistakes} &nbsp; / &nbsp; ${g.t.toFixed(1)}s</small>
  <div class="actions">${btn('retry', 'Run again &nbsp; ↵', 'class="primary"')}${btn('menu', 'Main menu')}</div></div>`
}
export function pauseScreen(on, music, low, look) {
  return `<div class="sheet"><span class="eyebrow">BIT–5T / HALL 07</span><h2>Shift paused</h2>
 <p>Fix three systems. Follow the red arrows and catch the RAM thief. Install both servers at 04, then send the lab backup.</p>
 <div class="settings">
 ${btn('audio', 'Sound <b>' + (on ? 'On' : 'Off') + '</b>')}
 ${btn('music', 'Music <b>' + (music ? 'On' : 'Off') + '</b>')}
 ${btn('quality', 'Effects <b>' + (low ? 'Low' : 'High') + '</b>')}
 ${btn('sensitivity', 'Look <b>' + look + '%</b>')}
 </div>
 <div class="actions">${btn('resume', 'Resume', 'class="primary"')}${btn('guide', 'Controls')}${btn('menu', 'Exit')}</div></div>`
}
export function guide() {
  return `<div class="sheet guide">${close('back')}<span class="eyebrow">HALL 07 / OPERATOR 01</span><h2>Field manual</h2>
 <p><b>Finals week.</b> Your team’s capstone is stuck in Lab 07. Fix Network, Power and Cooling in any order before the battery dies or the core overheats.</p>
 <p><b>WASD</b> moves. Shift runs. Click the hall or press M for mouse look. M or Esc frees the cursor. You can also drag or turn with ← →. R toggles steering. Press E to interact. On touch, move with the stick, swipe to look and tap a prompt.</p>
 <p><b>Catch the RAM thief.</b> After two repairs follow the red arrows. Sprint past his dodge. Face him up close and press E. If he steals RAM, cut him off at a turn. At 04, pick two sticks for each server’s exact GB total. Press Space to install each machine, then E to submit.</p>
 <p><b>B · Send Bit.</b> Your drone learns how long your repairs take and compares routes. Use its suggestion or press <b>T</b> for the shift radio. Try “fix power”. One repair per shift. Free chat is an optional language model. The 5T computer is fictional.</p>
 <p><b>Q · Quiet.</b> Mute distractions for 18s. X or × dismisses a ping. Some open Loops or Stack automatically. Close with Esc within 3s before interacting to keep your bonus. F checks pings. P opens Loops. Swipe, scroll or use ↑ ↓. Double tap to like. Comments last one run.</p>
 <p><b>V · Plan.</b> Compare drone assignments and a solo route. Bit predicts travel, repair time, peak temperature and battery use. Previewing a route pauses the shift. Follow the orange path when you commit.</p>
 <p><b>G · Auto Quiet.</b> After a ping pulls you in, Bit learns where you lose time. Arm it with G, the prompt or Shift radio. Bit spends one regular Quiet charge on a personal alert there when ready. Ops still gets through. Press G again to cancel before it fires.</p>
 <p><b>Earn the three badges.</b> Finish a backup without engaging with your phone, without repair errors, or before any RAM is stolen. You can earn each badge on a different run.</p>
 <p><b>Daily run</b> changes at midnight UTC. <b>Overtime</b> keeps the clock running across backups. Expect binary patching on the daily board and after your first overtime upload.</p>
 ${btn('back', 'Got it', 'class="primary"')}</div>`
}
