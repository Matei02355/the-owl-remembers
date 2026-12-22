import { icon } from './icons.js'
import { sources } from './distractions.js'

// All content here belongs to the fictional phone. No device permissions.
const hooks = [
  [
    'Mina',
    'send the photo before Theo deletes it',
    'wait. is that YOU on the roof??',
    'I’m crying. Look at his face.',
  ],
  [
    'Luca',
    'everyone’s picking teams, you in?',
    'we need one more for tonight',
    'ok I saved you the last spot',
  ],
  [
    'Juno',
    'they’re talking about your escape',
    'you need to read this right now',
    'you made the front page of the tower!',
  ],
]
const titles = [
  'When the bass drops at 2 am',
  'POV you said “one more run”',
  'Trying to sneak past the owl',
  'My last two brain cells',
]
const actions = ['Wait, show me', 'Like back', 'One more clip']
const chatPosts = ['No way', 'Show me the next one', 'What did he say?', 'Hold up, seriously?', 'And then?']
const chatAnswers = [
  'Theo sent the whole video 💀',
  'You’re STILL online?',
  'Now everyone wants the sequel.',
  'Ok wait there’s more…',
  'We made it the group photo!',
]
const art = (variant = 0) => `<div class="tinyMovie film${variant % 3}">
  <div class="reelMoon"></div><div class="reelStars"></div>
  <div class="dancer"><svg viewBox="0 0 170 150" fill="none">
  <g stroke="#281e36" stroke-linecap="round" stroke-linejoin="round" stroke-width="5">
  <path d="M66 128C30 135 9 111 18 98Q31 87 39 107" stroke="#f8a049" stroke-width="14"/>
  <path d="M56 93Q39 137 59 141H108Q126 134 107 92" fill="#fc8d3e"/>
  <ellipse cx="83" cy="117" rx="18" ry="19" fill="#ffefcd" stroke="none"/>
  <path d="M35 55L29 10L63 28Q82 22 107 28L139 10L133 56Q151 100 85 104Q18 99 35 55" fill="#ff9940"/>
  <path d="M42 70Q63 69 84 78Q103 70 126 71Q120 97 84 98Q49 94 42 70" fill="#fff5df" stroke="none"/>
  <path d="M55 60q8 11 15 0m26 0q8 11 15 0M79 75l5 4 5-4m-5 5q-5 9-12 3m12-3q4 9 12 3"/>
  <path d="M32 63C29 4 133 1 136 62" stroke="#2b2649" stroke-width="12"/>
  <rect x="21" y="46" width="22" height="32" rx="9" fill="#50edc6"/>
  <rect x="126" y="46" width="22" height="32" rx="9" fill="#50edc6"/>
  <path d="M55 99Q85 113 114 99L105 115H60Z" fill="#51e6ce"/>
  </g></svg></div>
  <span>LOOP · ${variant + 1}/9</span><strong>${titles[variant % titles.length]}</strong>
  </div>`

function portrait(type) {
  return '<span class="pfp pfp' + type + '">' + icon(['ping', 'heart', 'play'][type]) + '</span>'
}
function listing(alert) {
  const n = alert.sequence,
    i = Math.floor(n / 3) % hooks.length
  const txt = [
    hooks[i][0] + ' · ' + hooks[i][2],
    ['Theo liked your photo + 18 others', 'Mina just liked your reply', 'Juno reacted to your story'][i],
    titles[i],
  ][alert.type]
  const title = ['Night Crew (7)', 'New likes', 'For you'][alert.type]
  return `<div class="preview phoneCard"><div class="messageBody">${portrait(alert.type)}
    <div><small>${title} <em>now</em></small><strong>${txt}</strong></div>
    <button data-go="dismiss" aria-label="Ignore notification">${icon('x')}</button></div>
    <div class="phoneChoice"><button data-go="openPhone"><kbd>E</kbd> Open +50 · −5s</button>
    <button class="silence" data-go="focus">Mute · +2s</button></div>
    <div class="timerLine"></div>
    </div>`
}
function expanded(g, feed) {
  const { type, depth, sequence } = feed
  const chat = hooks[Math.floor(sequence / 3) % hooks.length]
  let body
  if (type === 0) {
    body =
      '<div class="chatMessages"><small>' +
      chat[0] +
      '</small><p>' +
      chat[1] +
      '</p><p>' +
      chat[2] +
      '</p><small>Theo</small><p>' +
      chat[3] +
      '</p>'
    for (let i = 0; i < depth; i++)
      body +=
        '<p class="you">' +
        (i === 0 ? actions[0] : chatPosts[(i - 1) % 5]) +
        '</p><p>' +
        chatAnswers[i % 5] +
        '</p>'
    body += '</div>'
  } else if (type === 1) {
    body =
      art(depth) +
      '<div class="likes">' +
      icon('heart') +
      ' ' +
      (19 + depth * 47) +
      ' likes · ' +
      (depth ? 'You liked it too' : 'Theo liked your post') +
      '</div>'
  } else body = art(depth)
  const title = ['Night Crew (7)', 'Activity', 'For you'][type]
  const next =
    depth && type === 0 ? chatPosts[(depth - 1) % 5] : depth && type === 1 ? 'See next post' : actions[type]
  return `<div class="expanded phoneCard">
    <div class="phoneHead">${portrait(type)}<b>${title}</b><button aria-label="Close phone" data-go="dismiss">${icon('x')}</button></div>
    <div class="phoneBody">${body}</div>
    <div class="phoneTax">Clock running · ${g.lost}s lost to your phone</div>
    ${depth < 8 ? '<button class="oneMore" data-go="more">' + next + ' · −2s</button>' : ''}
    <button class="putAway" data-go="dismiss">Put phone away <kbd>Q</kbd></button>
  </div>`
}

export function paintPhone(el, g, frame) {
  const live = g?.state === 'live' && !frame
  const id = !live
    ? ''
    : g.phone
      ? 'opened' + g.phone.type + ':' + g.phone.depth
      : g.alert
        ? 'alert' + g.alert.sequence + ':' + g.alert.type
        : ''
  if (el.dataset.id !== id) {
    el.dataset.id = id
    el.innerHTML = !id ? '' : g.phone ? expanded(g, g.phone) : listing(g.alert)
    el.hidden = !id
    const thread = el.querySelector('.chatMessages')
    if (thread) thread.scrollTop = thread.scrollHeight
  }
  if (live && g.alert) {
    el.style.setProperty('--remaining', Math.max(0, (g.alert.until - g.t) / 3.8) * 100 + '%')
    const mute = el.querySelector('.silence')
    if (!mute) return
    mute.disabled = g.cooldown > 0
    const copy = mute.disabled ? 'Focus in ' + g.cooldown.toFixed(1) + 's' : 'Mute · +2s'
    if (mute.textContent !== copy) mute.textContent = copy
  }
}
export function navMessage(g) {
  if (g.phone) return 'Phone open · The owl can still catch you'
  if (g.alert)
    return g.alert.learned
      ? 'AI bait · ' +
          sources[g.alert.type] +
          ' ' +
          Math.round(100 * g.habits.odds[g.alert.type]) +
          '% open chance'
      : 'Ignore it or use Focus for +2s'
  return ''
}
