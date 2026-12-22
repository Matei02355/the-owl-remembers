import { jobs, sources } from './shift.js'
import { phases } from './focus.js'
import { distance, stations } from './floor.js'
const nameOf = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const matches = (x, words) => words.split('|').some((w) => (' ' + x + ' ').includes(' ' + w + ' '))
const nodes = [
  'network|cables|wires|rack|networking|patch|patching|1|01|link',
  'power|electric|battery|breaker|grid|electricity|2|02|watts',
  'cooling|coolant|cooler|cool|thermal|fans|pumps|water|pump|temperature|heat|3|03',
  'uplink|upload|send backup|4|04',
]
const hints = [
  'Match each left socket to the same letter on the right. You can also use 1–3, then 4–6.',
  'DC power in kW is volts times amps divided by 1,000. Tap Show kW if you want to check. Match the load with the switches.',
  'Wait for the needle to enter the green band. Tap Lock once for each pump.',
  'At 04, fit two sticks per server and mount both servers before uploading.',
]
export function reason(g, p) {
  if (!p.safer) {
    return (
      'Keep my charge. Take ' +
      p.soloOrder.map((i) => jobs[i]).join(' → ') +
      (p.risk
        ? '. We’re at risk. Check the repair plan before moving.'
        : '. I can’t get you to Uplink any faster.')
    )
  }
  const id = p.helper,
    learned = g.planner.count[id]
  return (
    'I have one repair charge. I’d take ' +
    jobs[id] +
    '. ' +
    (learned ? 'Your repairs there average about ' : 'My first estimate is ') +
    g.planner.seconds[id].toFixed(1) +
    's. ' +
    (p.urgent
      ? 'We’re close to a shutdown. '
      : p.gain
        ? 'We could save ' + p.gain + 's working together. '
        : '') +
    'You head to ' +
    jobs[p.order[0] ?? 3] +
    '.'
  )
}
export function answer(raw, g) {
  const s = nameOf(raw)
  if (matches(s, 'auto quiet|autoquiet')) {
    if (matches(s, 'cancel|off|disable|stop')) return g.autoQuiet(false)
    const plan = g.focus.armed ?? g.focus.plan
    if (g.focus.blocks || !plan) return g.autoQuiet(true)
    const risk = 'I estimate ' + plan.cost.toFixed(1) + 's lost per ping ' + phases[plan.ctx] + '. '
    if (matches(s, 'how|what|why')) return risk + 'Auto Quiet spends your 18s filter there once per shift.'
    g.autoQuiet(true)
    return risk + 'I’ll use Quiet on the next personal ping there when it’s ready. Ops still gets through.'
  }
  if (
    matches(s, 'thief|theft|stolen|raccoon|chase|stealing|robber') ||
    (g.thief && matches(s, 'help|what next|what now|ram|where next'))
  ) {
    if (g.secured) return 'RAM secured. You can install both servers at 04 after repairs.'
    if (!g.thief) return 'Watch for a raccoon after the second repair. Stop him with E when you get close.'
    return (
      (g.thief.stolen
        ? 'He took ' + g.thief.gb + ' GB of RAM. '
        : 'You have ' + Math.ceil(g.thief.remaining) + ' seconds to stop the theft. ') +
      'R guides you. Sprint with Shift + W past his dodge. Face him and press E up close to catch him.'
    )
  }
  if (
    matches(s, 'install|servers|server|ram|memory|rack 04|dimms') ||
    (g.serial === 3 && matches(s, 'help|what next|what now|hint|next'))
  ) {
    if (g.thief) return 'Recover the RAM first. R tracks the thief as you walk. Press E to catch him.'
    if (g.rack.mounted === 2) return 'Both servers are online. Use E at 04 to submit the lab backup.'
    if (g.status[3] !== 1)
      return 'Finish three repairs and stop the RAM thief. Then head to 04. Only you can rack the servers.'
    const gb = g.rack.target
    return (
      'At 04 pick ' +
      [8, 16, 32, 64].filter((n) => n & gb).join(' GB and ') +
      ' GB to make ' +
      gb +
      ' GB. Use Space to mount the server. Finish both and press E to upload.'
    )
  }
  if (matches(s, 'scroll|clips|doomscroll|loops|scrolling')) {
    const f = g.loops
    return (
      'You spent ' +
      f.total.toFixed(1) +
      's in Loops across ' +
      f.history.length +
      ' posts. P opens Loops. Q blocks takeovers for 18s. Close a takeover with Esc within 3s before interacting to resist it.'
    )
  }
  if (matches(s, 'best plan|suggest|recommend|optimal|plan the shift|which job|which repair|plan')) {
    const p = g.planner.recommend(g)
    if (!p)
      return g.task
        ? 'I’m doing ' + jobs[g.task.id] + '. Take ' + jobs[g.serial] + '.'
        : 'You’re up. ' + hints[g.serial]
    return reason(g, p)
  }
  let id = nodes.findIndex((words) => matches(s, words))
  if (
    matches(
      s,
      'which notification|what distracts me|what do i open|what did i open|attention|habits|feed|how does the ai work|why that ping|bait|what did you learn',
    )
  ) {
    const a = g.lastBait
    if (!a)
      return 'Once a personal alert lands I can tell you why the feed picked it. The feed learns separately while you walk, repair, and head home.'
    const [hits, n] = g.feed.rows[a.ctx][a.index]
    if (!n)
      return (
        'The feed is trying ' +
        sources[a.index] +
        ' ' +
        phases[a.ctx] +
        '. There’s no response history for this combination yet.'
      )
    const focus = g.focus
    const followup = focus.blocks
      ? ' Auto Quiet has filtered ' + focus.blocks + (focus.blocks === 1 ? ' ping.' : ' pings.')
      : focus.armed
        ? ' Auto Quiet is armed ' + phases[focus.armed.ctx] + '.'
        : focus.plan
          ? ' I’d use Auto Quiet ' + phases[focus.plan.ctx] + '.'
          : ' It also tests less familiar distractions.'
    return (
      'During ' +
      ['a walk', 'repairs', 'the final dash'][a.ctx] +
      ', the feed chose ' +
      sources[a.index] +
      '. You engaged with ' +
      hits +
      ' of ' +
      n +
      ' resolved alerts like that. Its new estimate is ' +
      Math.round(g.feed.odds(a.ctx)[a.index] * 100) +
      '%.' +
      followup
    )
  }
  if (
    matches(
      s,
      'quiet|silence|dnd|quiet mode|work only|mute|block|do not disturb|no distractions|turn off notifications',
    )
  ) {
    return g.quiet()
      ? 'Work only. I’ll let the cooling crew through.'
      : g.silent
        ? 'Quiet mode has ' + Math.ceil(g.silent) + 's left.'
        : 'The filter recharges in ' + Math.ceil(g.cooldown) + 's.'
  }
  if (matches(s, 'what are you|who are you|model|5t|real ai|are you real')) {
    return 'I’m Bit, the repair drone. The 5T computer is fiction. This radio runs game commands. Free chat can run a small language model on your device.'
  }
  if (matches(s, 'you doing|your status|where are you')) {
    return g.task
      ? 'I’m headed to ' + jobs[g.task.id] + '. Keep going.'
      : 'I’m nearby. I follow you around the server racks.'
  }
  const how = matches(s, 'how|where|what|directions|tip|explain|hint|myself|teach|find|show')
  const dispatch = matches(
    s,
    'take|handle|fix|do|repair|dispatch|send|work on|restore|start|solve|go to|switch on|turn on|run|cover|help with|help me with|take care of|can you|cool it down|cool down|patch the cables|patch network|you get|you do|cool the core|use your charge',
  )
  if (dispatch && !how && !matches(s, 'don t|not|never|stop|dont|cancel')) {
    if (id < 0) {
      if (matches(s, 'this|current|it|this one|this station|this job|this task')) id = g.serial
      else if (matches(s, 'best job|your pick|best one')) id = g.planner.recommend(g)?.helper ?? g.serial
      else return 'Which system should I take? Try “fix power”, “repair cooling” or “handle network”.'
    }
    if (id === 3) return 'I can repair a system, but the backup needs your hand on the uplink.'
    if (g.status[id] === 2) return jobs[id] + ' is already online. Try ' + jobs[g.serial] + '.'
    if (g.spent)
      return g.task
        ? 'I’m already on ' + jobs[g.task.id] + '. Only one repair charge per shift.'
        : 'I used my repair charge. I can still give you directions and hints.'
    if (g.dispatch(id))
      return (
        'On it. I’m flying to ' +
        jobs[id] +
        '. ' +
        (g.serial === 3
          ? 'Wait for my signal near the uplink.'
          : 'You take ' + jobs[g.serial] + '. Follow the yellow arrows.')
      )
  }
  if (
    id >= 0 &&
    (how || matches(s, 'lead|route|locate|mark|target|guide|waypoint') || nodes[id].split('|').includes(s))
  ) {
    if (g.status[id] === 3) return 'I have that one covered. Give me a few seconds.'
    if (g.status[id] === 2) return jobs[id] + ' is online. Next up, ' + jobs[g.serial] + '.'
    if (g.status[id] === 0) return 'The uplink unlocks after all three repairs.'
    g.setTarget(id)
    return (
      jobs[id] +
      ' is ' +
      Math.ceil(distance(g.player, stations[id])) +
      ' m away. Follow the floor arrows. ' +
      (id === 0 && g.board.codes
        ? 'Patch each four-bit number to its decimal value. The bits are worth 8, 4, 2 and 1.'
        : hints[id])
    )
  }
  if (matches(s, 'hi|hello|sup|hey|yo|salut|oi|morning'))
    return (
      'Hey, operator. My tool pack has ' +
      (g.spent ? 'no charges left.' : 'one repair in it. Tell me which job to take, and I’ll fly there.')
    )
  if (matches(s, 'thanks|thank you|good bot|nice')) return 'Any time. See you in the aisle.'
  if (matches(s, 'power level|temperature|status|time|how long|report|battery|heat|how hot'))
    return (
      Math.ceil(g.heat) +
      '°C, battery ' +
      Math.ceil(g.battery) +
      '%. ' +
      Math.ceil(g.left) +
      ' seconds left. ' +
      (g.heat > 75
        ? 'Prioritize cooling.'
        : g.battery < 40
          ? 'Head for the power station.'
          : 'You have time for ' + jobs[g.serial] + '.')
    )
  if (matches(s, 'phone|notification|notifications|scroll|pings|focus'))
    return 'Q filters personal pings for 18 seconds. Ops messages can cool the core. Opening your own phone leaves the clock running.'
  if (matches(s, 'joke|funny')) return 'I tried to quit this job. They put me on standby.'
  if (matches(s, 'help|how|where|next|route|hint|what now|what should i do|what do i do|objective')) {
    if (g.panel === 0) {
      const b = g.board
      const next = b.wire ?? [0, 1, 2].find((i) => !b.links.includes(i))
      if (b.codes)
        return (
          b.codes[next].toString(2).padStart(4, '0') +
          ' in binary is ' +
          b.codes[next] +
          ' in decimal. Count 8, 4, 2 and 1 from left to right, adding the positions with a 1.'
        )
      return (
        'Patch ' +
        'ABC'[next] +
        ' from jack ' +
        (next + 1) +
        ' to jack ' +
        (4 + b.pool.indexOf(next)) +
        '. Drag the cable or tap each end.'
      )
    }
    if (g.panel === 2)
      return (
        'Lock the pressure between ' +
        Math.ceil(100 * (g.window - g.board.span)) +
        ' and ' +
        Math.floor(100 * (g.window + g.board.span)) +
        ' PSI. Use Space as the needle crosses the band.'
      )
    if (g.panel === 1)
      return (
        'The target is ' +
        g.board.watts +
        ' kW. Try the ' +
        g.board.weights.filter((w) => ((g.board.watts / 10) & (w / 10)) !== 0).join(' and ') +
        ' kW switches.'
      )
    return (
      'Go to ' +
      g.target.tag +
      ' · ' +
      g.target.name +
      '. ' +
      hints[g.serial] +
      (g.spent ? '' : ' Or ask me to fix one station for you.')
    )
  }
  return 'I understand shift commands like “fix power”, “show cooling” and “what distracts me?”. Switch to Free chat to talk about anything else.'
}
export class Language {
  constructor(change) {
    this.change = change
    this.state = 'off'
    this.history = []
    this.percent = 0
  }
  enable() {
    if (!['off', 'failed'].includes(this.state)) return
    this.state = 'loading'
    this.percent = 0
    this.worker = new Worker(new URL('./language.js', import.meta.url), { type: 'module' })
    this.worker.onerror = () => this.fail()
    this.worker.onmessage = ({ data }) => {
      if (data.kind === 'failure') {
        this.fail()
        return
      }
      if (data.kind === 'progress') this.percent = data.percent
      if (data.kind === 'line')
        this.history.push({
          role: 'assistant',
          content: data.text || 'I lost my train of thought. Try another question.',
        })
      if (data.kind === 'ready' || data.kind === 'line') {
        clearTimeout(this.timeout)
        this.state = 'ready'
      }
      this.change()
    }
    this.timeout = setTimeout(() => this.fail(), 200000)
    this.worker.postMessage({ kind: 'load' })
    this.change()
  }
  fail() {
    clearTimeout(this.timeout)
    this.worker?.terminate()
    this.state = 'failed'
    this.change()
  }
  ask(text) {
    if (this.state !== 'ready') return
    this.state = 'thinking'
    this.history.push({ role: 'user', content: text })
    if (this.history.length > 15) this.history.splice(0, 2)
    this.worker.postMessage({ kind: 'chat', messages: this.history.slice(-5) })
    this.timeout = setTimeout(() => this.fail(), 60000)
    this.change()
  }
}
