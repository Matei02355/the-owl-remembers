import { racks, stations, route, waypoint } from './floor.js'
import { typical } from './dispatch.js'

const orange = '#ffae58',
  mint = '#85ffdb'
const scale = 14
const point = (p) => [204 + p.x * scale, 184 + p.z * scale].map((x) => +x.toFixed(2))
const points = stations.map(waypoint)
const name = (id) => stations[id].name

// Use the very same corner graph as the moving drone and the floor arrows.
function trace(origin, order, bot = false) {
  const path = [origin]
  for (const id of order) path.push(...route(path.at(-1), points[id]))
  const d = 'M' + path.map((p) => point(p).join(',')).join(' L')
  const color = bot ? mint : orange
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" data-path="${bot ? 'bit' : 'human'}">
    <path d="${d}" stroke="#0a1519" stroke-width="6"/>
    <path d="${d}" stroke="${color}" stroke-width="2.7" ${bot ? 'stroke-dasharray="4 6"' : ''}/>
    <circle r="3.1" fill="#ffffec" stroke="${color}" stroke-width="1.75" class="traveller">
      <animateMotion dur="${bot ? 3.2 : 5}s" repeatCount="indefinite" path="${d}"/>
    </circle>
  </g>`
}

const cabinets = racks
  .map((r) => {
    const [x, y] = point(r)
    return `<g transform="translate(${x} ${y})">
    <rect x="-18" y="-45" width="36" height="90" rx="3" fill="#20393b" stroke="#416062"/>
    ${Array.from(
      { length: 7 },
      (_, i) => `<g transform="translate(-14 ${i * 12 - 40})">
      <rect width="28" height="9" rx="1" fill="#102325"/><path d="M3 4.5h15" stroke="#345053" stroke-width="2"/>
      <circle cx="23" cy="4.5" r="1.25" fill="${i === 3 ? '#ffb361' : '#70c8ac'}"/></g>`,
    ).join('')}
  </g>`
  })
  .join('')
const labels = [
  [204, 22],
  [38, 182],
  [370, 182],
  [204, 350],
]
export function mapSvg(g, p) {
  const human = [...p.order, 3]
  const [x, y] = point(g.player),
    [bx, by] = point(g.bot)
  const nodes = stations
    .map((s, i) => {
      const [u, v] = point(points[i]),
        [a, b] = labels[i]
      const done = g.status[i] === 2,
        bot = i === p.helper
      const color = done ? '#86a39d' : bot ? mint : orange
      return `<g transform="translate(${u} ${v})">
      <circle r="9" fill="#0b181a" stroke="${color}" stroke-width="1.8"/>
      <text y="3.8" font-size="11.5" fill="${color}">${done ? '✓' : bot ? 'B' : human.indexOf(i) + 1}</text>
      <text x="${a - u}" y="${b - v + 4}" fill="${color}" font-size="13">${s.name.toUpperCase()}</text>
    </g>`
    })
    .join('')
  return `<svg class="routeMap" viewBox="0 0 408 368" role="img" aria-label="Your route through ${human.map(name).join(', ')}. ${p.helper < 0 ? 'Bit stays with you.' : 'Bit flies to ' + name(p.helper) + '.'}" text-anchor="middle">
    <defs><pattern id="grid07" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="#305051" stroke-width="0.6"/></pattern></defs>
    <path d="M96 35H312L322 45V324L312 334H96L86 324V45Z" fill="url(#grid07)" stroke="#406362"/>
    <path d="M90 62V46L97 39H113 M295 39H311L318 46V62 M90 306V323L97 330H113 M295 330H311L318 323V306" fill="none" stroke="#96b9af" stroke-width="2"/>
    ${cabinets}
    ${trace(g.player, human)}
    ${p.helper < 0 ? '' : trace(g.bot, [p.helper], true)}
    ${nodes}
    ${p.helper < 0 ? '' : `<g transform="translate(${bx} ${by})"><rect x="-8" y="-6" width="16" height="12" rx="4" stroke="${mint}" stroke-width="2" fill="#112222"/><path d="M-3 -2v4M3 -2v4" stroke="${mint}" stroke-width="2"/></g>`}
    <path transform="translate(${x} ${y}) rotate(${(g.player.yaw * 180) / Math.PI})" d="M0 -10 L7 7 0 4 -7 7Z" stroke="#0a1416" stroke-width="1.8" fill="#ffe1ac"/>
  </svg>`
}
function explanation(g, choice, plan) {
  const id = choice.helper
  if (choice.risk) {
    const warn = {
      Heat: 'The core could hit 100°C. Get coolant or reach Cooling sooner.',
      Battery: 'Power may cut out. Restore it sooner or sprint to the breaker.',
      Deadline: 'Too little time at walking speed. Sprint between stations.',
    }
    return warn[choice.risk]
  }
  if (id < 0) return 'Keep Bit’s charge. Earn more points by handling every repair yourself.'
  const t = g.planner.remaining(id).toFixed(1) + 's'
  const count = g.planner.count[id]
  const pace = g.planner.elapsed[id]
    ? 'You have about ' + t + ' left at ' + name(id)
    : count
      ? 'Your ' +
        name(id) +
        ' pace · ' +
        typical[id].toFixed(1) +
        's → ' +
        t +
        ' after ' +
        count +
        (count === 1 ? ' repair' : ' repairs')
      : 'I’ve allowed you ' + t + ' at ' + name(id)
  const diff = plan.solo.finish - choice.finish
  const gain =
    Math.abs(diff) < 0.05
      ? 'Tied with solo.'
      : 'Team route ' + (diff > 0 ? 'saves ' : 'adds ') + Math.abs(diff).toFixed(1) + 's.'
  return (
    pace +
    '. ' +
    (plan.solo.risk === 'Deadline'
      ? 'Solo runs past zero.'
      : plan.solo.risk
        ? 'Avoids a solo shutdown.'
        : gain)
  )
}
export function routeSheet(g, plan, selected = plan.best.helper) {
  const choice = plan.options.find((p) => p.helper === selected)
  const path = [...choice.order, 3].map(name).join(' → ')
  const rows = [...plan.options.slice(1), plan.solo]
    .map((p) => {
      const state =
        p === plan.best
          ? p.risk
            ? 'Least risk'
            : 'Bit’s pick'
          : p.risk || (g.planner.count[p.helper] ? 'Learned' : '')
      return `<button data-action="preview" data-duty="${p.helper}" aria-pressed="${p === choice}" class="${p.risk ? 'hazard' : ''}">
      <span>${p.helper === -1 ? 'Go solo' : name(p.helper)}</span>
      <small>${state}</small><b>${p.finish.toFixed(1)}s</b></button>`
    })
    .join('')
  return `<section class="planSheet" role="dialog" aria-modal="true" aria-labelledby="planTitle">
    <div class="planTop">
      <img src="shift/bit.svg" alt="">
      <h2 id="planTitle">Repair plan</h2>
      <small>Clock paused</small>
      <button class="x" data-action="exitPlan" aria-label="Close repair plan">×</button>
    </div>
    <div class="planBody">
      <div class="mapSide">
        ${mapSvg(g, choice)}
        <div class="legend"><span>You</span><span>${selected < 0 ? 'Bit on standby' : 'Bit → ' + name(selected)}</span></div>
        <div class="itinerary">${path}</div>
      </div>
      <div class="choices">
        <div class="assignTitle"><b>Assign Bit</b><small>To Uplink</small></div>
        <div class="duties">${rows}</div>
        <div class="forecast"><span>Peak heat <b>${choice.peak >= 100 ? '100+' : choice.peak > 99 ? '&gt;99' : Math.ceil(choice.peak)}°C</b></span>
         <span>Min battery <b>${choice.low > 0 && choice.low < 1 ? '&lt;1' : Math.max(0, Math.floor(choice.low))}%</b></span></div>
        <div class="why${choice.risk ? ' warn' : ''}">${explanation(g, choice, plan)}</div>
        <button data-action="acceptPlan" data-duty="${selected}" class="primary">
          ${selected < 0 ? 'Follow solo route' : 'Send Bit → ' + name(selected)} <span>↵</span>
        </button>
      </div>
    </div>
    <div class="assumptions">Estimates include walks and repairs. Allow extra time for the chase, phone and installs.</div>
  </section>`
}
