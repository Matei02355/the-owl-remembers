import { districts } from './world.js'
import { routes, dayKey } from './brain.js'
import { modes } from './sim.js'
import { icon } from './icons.js'

const btn = (action, name, svg, style = 'soft') =>
  '<button class="' + style + '" data-go="' + action + '">' + (svg ? icon(svg) : '') + name + '</button>'
const primary = (a, n, i) => btn(a, n, i, 'carved primary')
const row = (...items) => '<div class="row">' + items.join('') + '</div>'
const head = (tag, title) => '<small>' + tag + '</small><h2 id="heading">' + title + '</h2>'
const list = (glyph, title, body) =>
  '<div class="item">' + icon(glyph) + '<p><strong>' + title + '</strong> ' + body + '</p></div>'
const mini = (value, name) => '<div><strong>' + value + '</strong><small>' + name + '</small></div>'
const stats = (...nums) => '<div class="stats">' + nums.join('') + '</div>'
const shareBtn = () => btn('share', 'Challenge a friend', 'share')
const exit = () => btn('menu', 'Main menu', 'home', 'link')
const close = '<button class="round close" aria-label="Close" data-go="close">' + icon('x') + '</button>'

export function guide(touch) {
  return (
    close +
    head('Field guide', 'One task tonight') +
    list(
      'gem',
      'Steal the shard.',
      'Move right from home, then bring the blue crystal back left before time runs out. ' +
        (touch ? 'Drag the stick to move. Tap Focus.' : 'Use WASD or arrows. Press Space for Focus.')
    ) +
    list(
      'ping',
      'Pings are tempting.',
      'Each one gives 50 points but steals 5 seconds and draws the owl. Gold stars are safe. Finish without opening a ping for a 60-point bonus.'
    ) +
    list(
      'focus',
      'Mute the noise.',
      'Focus hides and speeds you up for 1.6s. Touch a ping while focused to gain 2s instead. Recharge takes 4.8s from activation.'
    ) +
    list(
      'owl',
      'Break the habit.',
      'The owl learns which bridges you take. Escape its light within half a second. Hide on crescent tiles or take another bridge.'
    ) +
    primary('close', 'Got it', 'check')
  )
}
function badges(mask, detail = false) {
  return (
    '<span class="badges">' +
    ['Delivered', 'No pings opened', '4+ stars']
      .map(
        (name, i) =>
          '<span class="' +
          (mask & (1 << i) ? 'lit' : '') +
          '" aria-label="' +
          name +
          (mask & (1 << i) ? ' earned' : ' unearned') +
          '">' +
          icon('star') +
          (detail ? name : '') +
          '</span>'
      )
      .join('') +
    '</span>'
  )
}

export function mapPanel(save) {
  return (
    close +
    head('Story mode', 'Choose a district') +
    districts
      .map(
        (d, i) =>
          '<button data-go="district' +
          i +
          '" class="district zone' +
          i +
          '"><div class="emblem">' +
          icon(['home', 'ping', 'focus'][i]) +
          '</div><div><h3>' +
          d.name +
          badges(save.badges[i]) +
          '</h3><p>' +
          d.tip +
          '</p><small>' +
          d.time +
          's  ·  ' +
          (save.best[i] ? 'Best ' + save.best[i] : 'Uncleared') +
          '</small></div>' +
          icon('play') +
          '</button>'
      )
      .join('') +
    '<p class="fine">Earn a mark for delivery, opening no pings and collecting 4 stars. Rush uses your last district.</p>'
  )
}
function chart(memory, district) {
  const pred = memory.predict({ district })
  return (
    '<div class="chart">' +
    pred.probs
      .map(
        (v, i) =>
          '<div><span>' +
          routes[i] +
          '</span><span class="bar"><i style="width:' +
          v * 100 +
          '%"></i></span><b>' +
          Math.round(v * 100) +
          '%</b></div>'
      )
      .join('') +
    '</div>'
  )
}
export function journal(save, memory, district) {
  return (
    close +
    head('Your clockwork rival', 'Owl memory') +
    stats(mini(memory.seen, 'Crossings'), mini(memory.hits, 'Predicted'), mini(save.wins, 'Wins')) +
    '<p>Next outbound prediction in <strong>' +
    districts[district].name +
    '</strong></p>' +
    chart(memory, district) +
    '<p>Your owl learns on this device during Story and Rush. Below 49% it patrols. Send a snapshot to let a friend face it in Story.</p>' +
    '<p class="fine">Rush best ' +
    save.rush +
    ' &ensp;•&ensp; Daily best ' +
    (save.day === dayKey() ? save.daily : 0) +
    ' &ensp;•&ensp; Resets at 00:00 UTC</p>' +
    row(shareBtn(), btn('reset', 'Forget routes'))
  )
}
export const resetPanel = () =>
  close +
  head('Start fresh', 'Forget your routes?') +
  '<p>Your owl will lose all its predictions. Your wins and best scores stay on this device.</p>' +
  row(btn('close', 'Cancel'), btn('confirm', 'Forget routes'))
export function rivalPanel(info) {
  return (
    close +
    head('A friend sent a challenge', 'A rival owl') +
    '<p>Face a snapshot trained on <strong>' +
    info.saved.seen +
    ' crossings</strong> in ' +
    districts[info.district].name +
    '. Each attempt starts from that snapshot. Your own owl stays separate.</p>' +
    primary('rival', 'Face this owl', 'owl')
  )
}
export function pausePanel(g) {
  return (
    close +
    head(modes[g.mode] + ' · ' + districts[g.district].name, 'Heist paused') +
    '<p>' +
    districts[g.district].tip +
    '</p>' +
    primary('resume', 'Resume', 'play') +
    row(btn('retry', 'Restart', 'replay'), btn('help', 'How to play', 'book')) +
    row(btn('sound', 'Sound', 'speaker'), exit())
  )
}

function learned(g) {
  const first = g.choices[0] || g.plan
  if (g.mode === 'rush')
    return 'Each star in a haul is worth more. A capture costs 3 seconds and the contents of your satchel.'
  if (g.reason === 'time')
    return 'Every open ping costs 5 seconds. Use Focus just before a red bubble to turn it into extra time.'
  const line =
    first.lane < 0
      ? 'The owl patrolled.'
      : 'The owl predicted ' + routes[first.lane] + ' (' + Math.round(first.confidence * 100) + '%).'
  if (first.actual === null) return line + ' Try a different bridge or use Focus to slip through the light.'
  if (!g.won)
    return (
      line + ' You took ' + routes[first.actual] + '. Try Focus before entering the beam, or switch bridges.'
    )
  if (g.mode !== 'story')
    return (
      line +
      ' You took ' +
      routes[first.actual] +
      '. Retry to improve your score against the same starting owl.'
    )
  const next = g.brain.predict({ district: g.district })
  return (
    line +
    ' You took ' +
    routes[first.actual] +
    '. ' +
    (next.lane < 0
      ? 'It’s still learning your routes.'
      : 'It now expects ' +
        routes[next.lane] +
        ' (' +
        Math.round(100 * next.confidence) +
        '%) on your next trip out.')
  )
}

export function results(g, record, save) {
  const complete = g.mode === 'story' && g.district === 2 && save.best.every((n) => n > 0)
  const title = g.rush
    ? 'Midnight tolls'
    : g.won
      ? complete
        ? 'The city sleeps'
        : 'Shard delivered'
      : g.reason === 'caught'
        ? 'Caught in the light'
        : 'Out of time'
  const medal = g.won ? 'star' : 'owl'
  const top = modes[g.mode] + ' · ' + districts[g.district].name
  const story = g.mode === 'story',
    next = (g.district + 1) % 3
  const action =
    story && g.won && g.district < 2
      ? primary('district' + next, 'Next · ' + districts[next].name, 'play')
      : primary('retry', g.rush ? 'Rush again' : 'One more try', 'replay')
  return (
    '<div class="medal">' +
    icon(medal) +
    '</div>' +
    head(top, title) +
    stats(
      mini(g.bank, record ? 'New best' : 'Banked'),
      mini(g.rush ? g.deliveries : Math.ceil(g.left) + 's', g.rush ? 'Hauls' : 'Time left'),
      mini(g.mutes, 'Muted'),
      mini(g.pings, 'Opened')
    ) +
    (story && g.won ? badges(g.badges, true) : '') +
    (g.bonus && !g.rush ? '<strong class="quiet-bonus">Quiet delivery &nbsp; +60</strong>' : '') +
    '<p>' +
    (complete && g.won ? 'Three shards light the desk. Your work is done. ' : '') +
    learned(g) +
    '</p>' +
    action +
    row(
      ...(story && g.won && g.district < 2 ? [btn('retry', 'Rematch', 'replay')] : []),
      btn('replay', 'Watch replay', 'play')
    ) +
    row(exit(), btn('share', 'Share owl', 'share', 'link'))
  )
}
export function sharePanel(url) {
  return (
    close +
    head('Challenge link', 'Send your owl') +
    '<p>Share this link to challenge a friend to a Story heist. It carries the owl’s route weights and counts, never your replay.</p>' +
    '<input aria-label="Challenge URL" readonly value="' +
    url +
    '">' +
    primary('copy', 'Copy link', 'share')
  )
}
