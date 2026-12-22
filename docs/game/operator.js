import { Memory, routes } from './brain.js'

// The server room is fiction. Its training bench uses the same real model as
// the game, on a private copy. Nothing here edits a player's saved weights.
export const percent = (v) => Math.round(100 * v) + '%'
export const preferred = (plan) => plan.probs.indexOf(Math.max(...plan.probs))
export const rank = (plan) => routes.map((_, i) => i).sort((a, b) => plan.probs[a] - plan.probs[b])
export const describe = (plan) => routes.map((name, i) => name + ' ' + percent(plan.probs[i])).join(' · ')
export const bridgeName = (i) => (i < 0 ? 'Patrol' : routes[i])
export function summary(game) {
  const first = game.choices[0] ?? game.plan
  return {
    predicted: first.lane,
    guess: first.confidence,
    actual: first.actual,
    pings: game.pings,
    mutes: game.mutes,
    lost: game.lost || 0,
    reason: game.reason || 'live',
    bank: game.bank,
    won: !!game.won,
    crossings: game.choices.map((c) => routes[c.actual]).slice(-5),
  }
}

const budget = 1850
export class ServerRoom {
  constructor(memory, district = 0, last = null) {
    this.source = memory.save()
    this.district = district
    this.last = last
    this.reset()
  }
  reset() {
    this.model = new Memory(this.source)
    this.samples = []
    this.cooling = false
    this.temp = 38
    this.throttled = false
    this.ticks = 0
    this.topic = null
    this.turbo = false
    this.shift = null
  }
  get plan() {
    return this.model.predict({ district: this.district })
  }
  get watts() {
    return (
      (this.throttled ? 14 : this.turbo ? 94 : 38) +
      (this.cooling ? 36 : 0) +
      Math.round((this.temp - 30) * 0.22)
    )
  }
  startShift() {
    this.reset()
    this.shift = { clock: 25, targets: [2, 0, 1], done: 0, energy: 0, finished: false }
  }
  get goal() {
    const s = this.shift
    if (!s) return 'Reach 70% on 3 orders in 25s with 1,850 kJ.'
    if (s.finished)
      return (
        (s.done === 3 ? 'Shift complete!' : s.energy >= budget ? 'Out of power.' : 'Time’s up.') +
        ' ' +
        s.done +
        '/3 · ' +
        Math.ceil(s.energy) +
        ' kJ used'
      )
    return (
      'Order ' +
      (s.done + 1) +
      '/3  ·  ' +
      routes[s.targets[s.done]] +
      ' ≥70%  ·  ' +
      Math.ceil(s.clock) +
      's · ' +
      Math.ceil(budget - s.energy) +
      ' kJ'
    )
  }
  get heat() {
    return this.throttled ? 'Cooling down' : this.cooling ? 'Coolant on' : 'Standby'
  }
  tick(dt) {
    this.ticks += dt
    const s = this.shift
    if (s && !s.finished) {
      const step = Math.min(s.clock, dt)
      s.energy = Math.min(budget, s.energy + this.watts * step)
      s.clock -= step
      if (s.clock <= 0 || s.energy >= budget) s.finished = true
    }
    this.temp = Math.max(this.cooling ? 30 : 38, this.temp - dt * (this.cooling ? 13 : 2.5))
    if (this.throttled && this.temp < 63) this.throttled = false
  }
  teach(lane) {
    if (!Number.isInteger(lane) || lane < 0 || lane > 2 || this.throttled) return false
    const reps = this.turbo ? 3 : 1
    for (let i = 0; i < reps; i++) {
      this.model.observe(this.plan, lane)
      this.samples.push(lane)
    }
    const s = this.shift
    if (s && !s.finished && lane === s.targets[s.done] && this.plan.probs[lane] >= 0.7) {
      s.done++
      if (s.done === s.targets.length) s.finished = true
    }
    this.temp = Math.min(100, this.temp + (this.turbo ? 42 : 16) - (this.cooling ? 5 : 0))
    if (this.temp >= 95) this.throttled = true
    return true
  }
  get snapshot() {
    return { saved: this.model.save(), district: this.district, seed: 0 }
  }
  predictReply() {
    const p = this.plan,
      k = preferred(p)
    return (
      (p.lane < 0
        ? 'Too close to call. I’ll patrol. ' + routes[k] + ' is at '
        : 'I’m guarding ' + routes[k] + '. My confidence is ') +
      percent(p.probs[k]) +
      '. I commit at 49%. ' +
      (p.lane < 0 ? 'Teach me a bridge to change that.' : 'Think you can bait me?')
    )
  }
}

// Small offline intent matcher. Score domain phrases, then build each answer
// from live game values. The conversational character is explicitly fictional.
const examples = {
  habit:
    'what distracts me|what do i open|what will you send|attention|weakness|bait|which notifications|which distraction|my weak spot|which ping|my habits|analytics',
  advice:
    'advice|how can i win|how do i win|how to win|beat you|escape|dodge|strategy|give me a tip|tip|tips|plan|safest|sneak|what route|what bridge|best route|help me win|counter|cheat|trick',
  forecast:
    'predict|predicting|prediction|forecast|odds|confidence|north|south|center|centre|guard|ambush|guess|probability|going|next route|path|which bridge|which lane',
  stats:
    'what did i do|last|my route|caught|i lose|i die|did i win|i lost|my run|recap|roast|recent|me last|analyze|analyse|happened|my stats|my score|how did i do|my game',
  brain:
    'how do you work|you learn|learn|how did you know|memory|model|neural|real|fake|parameters|gpt|ai|5t|llm|training|algorithm|who made you|logistic|intelligent',
  focus:
    'focus|chat|phone|distract|distraction|distracted|pings|notification|notifications|scroll|study|mute|silence|productivity|procrastinate|concentrate|messages',
  greeting: 'hello|hi|hey|hiya|sup|yo|morning|evening|how are you|who are you|what are you|name|salut|buna',
  joke: 'joke|funny|laugh|pun|story|bored|fun|love|hoot|meme',
  room: 'heat|servers|eco|turbo|power budget|shift|fan|energy|temperature|rack|cooling|coolant|server|power|gpu|watts|data center|overheat|simulate|how to train',
  challenge: 'friend|share|link|challenge you|play you|fight|race',
  help: 'help|what can you do|controls|commands|play|what do i do|teach|tutorial|how to play|explain',
  world: 'daily|key|vault|market|gates|tideworks|current|rush|district|shard|stars|points',
}
const tokens = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
export function intent(raw) {
  const s = ' ' + tokens(raw) + ' '
  let name = 'unknown',
    best = 0
  for (const [kind, words] of Object.entries(examples)) {
    let score = 0
    for (const cue of words.split('|')) if (s.includes(' ' + cue + ' ')) score += cue.length + 4
    if (score > best) {
      name = kind
      best = score
    }
  }
  return name
}

export function respond(raw, room, turn = 0) {
  const text = tokens(raw),
    plan = room.plan,
    last = room.last
  const risk = rank(plan),
    safe = routes[risk[0]]
  const teach =
    /\b(?:train|teach|learn|practice|boost|simulate|add)\b.*?\b(north|center|centre|south)\b/.exec(text)
  if (/^(?:switch to |enable |turn on |turn )?(?:turbo|boost|power high)(?: on| mode)?$/.test(text)) {
    room.turbo = true
    return 'Turbo enabled. Three examples per lesson, hotter racks. Watch the temperature.'
  }
  if (/^(?:eco|power low|turbo off|boost off)$/.test(text)) {
    room.turbo = false
    return 'Eco mode. One example per lesson. The lights in the rest of the city are back on.'
  }
  if (text === 'start shift') {
    room.startShift()
    return 'Training copy reset. ' + room.goal + ' · Type “train south” or use the bridge buttons.'
  }
  if (teach) {
    const lane = ['north', 'center', 'south'].indexOf(teach[1].replace('centre', 'center'))
    const before = percent(plan.probs[lane])
    if (!room.teach(lane)) return 'The racks are too hot. Switch on cooling and let them drop below 63 °C.'
    return (
      'Trained on ' +
      routes[lane] +
      '. ' +
      before +
      ' → ' +
      percent(room.plan.probs[lane]) +
      '. ' +
      room.predictReply()
    )
  }
  if (
    /^(?:turn on |enable |start )?(?:fans?|coolant|cooling)(?: on)?$|^turn (?:cooling|fans?|coolant) on$|^cool (?:down|it)$/.test(
      text
    )
  ) {
    room.cooling = true
    return 'Cooling on. You can watch the temperature fall. A cool owl is a very dangerous owl.'
  }
  if (
    /^(?:turn off |disable |stop )(?:fans?|coolant|cooling)$|^(?:turn )?(?:fans?|coolant|cooling) off$/.test(
      text
    )
  ) {
    room.cooling = false
    return 'Fans off. Back to passive cooling. Watch the heat if you keep teaching me routes.'
  }
  if (text.includes('thank')) return 'Any time, little fox. I’ll see you on the rooftops.'
  const followup = /^(?:why|how come|explain that|tell me more)$/.test(text)
  const topic = followup ? room.topic || 'brain' : intent(text)
  room.topic = topic
  if (followup && topic === 'forecast')
    return 'I make a prediction before you cross. When I see your actual bridge I adjust 36 weights. Try “train south” and watch the numbers change.'
  switch (topic) {
    case 'habit': {
      const data = room.habits
      if (!data || !data.counts.slice(3).some(Boolean))
        return 'No evidence yet. Play Story and try opening or ignoring a notification. I’ll compare group chats, likes and clips.'
      const k = data.best
      return (
        'I’d try ' +
        ['a group chat', 'a like', 'a short clip'][k] +
        ' first. I estimate a ' +
        percent(data.odds[k]) +
        ' chance you’ll open it. You opened ' +
        data.counts[k] +
        ' of ' +
        data.counts[k + 3] +
        ' so far. I start each type with one imaginary open and one ignore.'
      )
    }
    case 'forecast':
      return room.predictReply() + ' ' + describe(plan) + '.'
    case 'stats': {
      if (!last)
        return 'No run to review yet. Cross a bridge in Story and come back. I’ll compare my guess with your route.'
      const pred =
        last.predicted === -1
          ? 'I was patrolling.'
          : 'I predicted ' + routes[last.predicted] + ' at ' + percent(last.guess) + '.'
      const path = last.crossings.length
        ? ' You took ' + last.crossings.join(' → ') + '.'
        : ' You hadn’t reached the first bridge.'
      const outcome =
        last.reason === 'caught'
          ? ' You stayed in my light too long.'
          : last.reason === 'time'
            ? ' Time ran out.'
            : last.won
              ? ' You banked ' + last.bank + ' points.'
              : ''
      const cost = last.lost
        ? ' The phone cost you ' + last.lost + 's.'
        : ' You kept your hands off the feed.'
      return (
        pred +
        path +
        outcome +
        cost +
        (text.includes('roast') ? ' I’ve seen sundials with faster reactions.' : '')
      )
    }
    case 'brain':
      return (
        '“5T” is my fictional server-room persona. My real brain is a 36-weight route predictor. I’ve seen ' +
        room.model.seen +
        ' crossings and called ' +
        room.model.hits +
        ' correctly. I learn locally after each crossing. This chat uses game rules and live stats.'
      )
    case 'advice':
      return (
        (plan.lane < 0
          ? 'My patrol starts away from Center. Take the middle and keep moving.'
          : 'My weakest guess is ' + safe + ' at ' + percent(plan.probs[risk[0]]) + '. Try that bridge.') +
        ' Save Focus for the light. Check your phone after the delivery.'
      )
    case 'focus':
      return (
        (last?.lost ? 'Last time your phone cost ' + last.lost + 's. ' : '') +
        'Let the previews pass. A reply or another clip costs 2s. Space mutes the notification and hides you for 1.6s. In real life, try one quiet work block and check the group chat when it ends.'
      )
    case 'greeting':
      return (
        'Hoot! I’m the owl on the roofs. I’ve seen ' +
        room.model.seen +
        ' crossings so far. Ask me about your last run or type “train south” and watch my forecast move.'
      )
    case 'room':
      return (
        'The simulator is at ' +
        Math.round(room.temp) +
        ' °C, drawing ' +
        room.watts +
        ' kW. ' +
        (room.shift ? room.goal + '. ' : '') +
        'Type “turbo” for triple training, or “eco” for lower power. Training heats the racks. Turn on cooling for faster recovery. The lesson changes the copy of the owl you can challenge here.'
      )
    case 'challenge':
      return 'Teach me a habit here, then press “Face this owl”. After a run, Share owl gives your friend a link to the trained copy.'
    case 'world':
      return 'Story is one delivery. Daily needs a key before the shard. Rush is a one-minute haul. The market has timed gates, and Focus helps you swim against the current in Tideworks.'
    case 'joke':
      return [
        'An owl walks into a server room. “Who’s caching my hoots?”',
        'I turned off my notifications. The silence was un-bell-ievable.',
        'What’s my favorite key? The space bar. It’s the only one that lets you disappear.',
      ][turn % 3]
    case 'help':
      return 'Try “predict my route”, “how do I win?”, “my last run”, “train north”, “cooling on”, “turbo”, “start shift”, or “tell me a joke”. I’m a game character, so my answers stay in this world.'
    default:
      return [
        'That’s outside my little tower. Ask about your last run or teach me a route, like “train center”.',
        'I know bridges, pings and bad owl jokes. Want a prediction or a tip?',
      ][turn % 2]
  }
}
