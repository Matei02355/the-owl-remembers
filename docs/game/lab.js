import { ServerRoom, percent, respond } from './operator.js'
import { routes } from './brain.js'
import { icon } from './icons.js'
import { ink } from './draw.js'
import { owl } from './actors.js'
import { mountServers } from './server-scene.js'
import { sound } from './sound.js'

const promptList = [
  'My last run',
  'What distracts me?',
  'Predict my route',
  'Train south',
  'How do I win?',
  'Tell me a joke',
]
const esc = icon('x')

export const labUI = () => `
  <div class="labTop">
    <div><small>Clocktower sublevel 01</small><h2 id="heading">Owl Data Center</h2></div>
    <button class="round" data-go="close" aria-label="Leave data center">${esc}</button>
  </div>
  <div class="labTabs"><button data-pane="chat">Chat with Owl</button><button data-pane="train">Server room</button></div>
  <div class="labBody">
    <div class="racks">
      <div class="serverArt"><canvas id="racks" width="1000" height="424" aria-label="The clockwork owl floating between animated servers"></canvas>
      <span class="telemetry">SIMULATED · 5T PARAMETERS</span><div class="heat"><i></i></div></div>
      <div class="sensors">
        <span><small>Core</small><strong id="degrees"></strong></span>
        <span><small>Power</small><strong id="power"></strong></span>
        <button id="supply" aria-pressed="false" title="Switch between Eco and Turbo power">Eco ×1</button>
        <button id="cooler" aria-pressed="false" title="Water cooling lowers temperature but draws extra power">Cooling off</button>
      </div>
      <div class="bench">
        <div class="benchHeader"><b>Train a rival</b><button id="restore">Reset copy</button></div>
        <p>Pick a bridge to teach this copy of your owl. Its prediction changes with every lesson.</p>
        <div id="lanes">${routes.map((r, i) => '<button data-lane="' + i + '"><strong></strong><span>' + r + '</span><i></i></button>').join('')}</div>
        <div class="reads"><span id="status"></span><span id="lessons"></span></div>
        <div class="shift"><span id="order"></span><button id="shiftBtn">Start shift</button></div>
        <button id="face" class="carved primary">${icon('play')} Face this owl</button>
      </div>
    </div>
    <div class="labChat">
      <div class="chatHead"><img src="art/mark.svg" alt=""><div><h3>Owl-5T</h3><span>Fictional model · Local game chat</span></div><button id="wipe">Clear</button></div>
      <div id="conversation" role="log" aria-live="polite"></div>
      <div class="prompts">${promptList.map((s) => '<button type="button">' + s + '</button>').join('')}</div>
      <form class="compose"><input aria-label="Message the owl" maxlength="240" autocomplete="off" placeholder="Ask the owl or type “train north”"><button type="submit" aria-label="Send message">${icon('send')}</button></form>
      <p class="about">The chat uses scripted replies and your game stats. The real AI learns which bridge you’ll use next.</p>
    </div>
  </div>`

function drawServers(canvas, room, t) {
  const c = canvas.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  const { oval, poly, line, shape, rect, grad, glow, star } = ink(c)
  const hot = room.temp >= 80
  const energy = hot ? '#ff8b67' : '#75ffeb'
  rect(0, 0, 500, 212, 0, grad(0, 212, '#0c152c', '#214263', '#172940', '#08132a'))
  glow(250, 110, 171, energy + '45')
  for (let i = 0; i < 18; i++) {
    const x = i * 36 - 50
    line([x, 211, 250 + (x - 250) * 0.23, 123], '#76ebea36', 0.9)
    line([x, 0, 250 + (x - 250) * 0.29, 78], '#76ebea23')
  }
  for (const y of [146, 153, 163, 178, 201]) line([0, y, 500, y], '#76ebea23')
  for (const side of [-1, 1]) {
    c.save()
    c.translate(250, 0)
    c.scale(side, 1)
    for (let i = 0; i < 4; i++) {
      const x = 77 + 32 * i + 5 * i * i,
        w = 27 + 9 * i,
        h = 69 + 26 * i,
        y = 105 - h / 2
      poly([x, y, x + w, y - 11, x + w, y + h + 14, x, y + h], '#10172d', '#528387', 1)
      poly(
        [x + w - 6, y - 9, x + w, y - 11, x + w, y + h + 14, x + w - 6, y + h + 12],
        '#302b3e',
        '#d29c50',
        1
      )
      line([x + 2, y + 2, x + 2, y + h - 2], '#be9b68', 1.8)
      for (let j = 0; j < 9; j++) {
        const py = y + 1 + (j * (h - 5)) / 9,
          ph = (h - 5) / 9 - 1
        const rise = (j - 4) * 2
        poly(
          [x + 4, py, x + w - 8, py + rise, x + w - 8, py + ph + rise, x + 4, py + ph],
          j % 3 ? '#1f3551' : '#213f55',
          '#090f26',
          1
        )
        for (let l = 0; l <= i + 1; l++) {
          const px = x + 7 + l * 5,
            dy = py + ph / 2 + ((3 + 5 * l) / (w - 8)) * rise
          const color = (l + j) % 5 === 0 ? '#ffbb6e' : energy
          const lit = Math.sin(j * 23 + side * 7 + l * 82 + i * 4 + t * (room.cooling ? 4 : 2.4)) > -0.26
          oval(px, dy, 1.3, 1.4, lit ? color : '#142234')
          if (lit) glow(px, dy, 5, color + '7a')
        }
      }
      for (let l = 0; l < 2; l++) {
        const wire = new Path2D()
        wire.moveTo(x + 6 + l * 7, y + h + 2)
        wire.bezierCurveTo(x, y + h + 13 + l * 3, 98, 203 + l * 6, 27 + l * 18, 179)
        shape(wire, null, '#071224', 5)
        shape(wire, null, l ? '#fbba6ead' : energy + '99', 1.4)
      }
    }
    c.restore()
  }
  c.save()
  c.translate(250, 103)
  for (const dir of [-1, 1]) {
    c.save()
    c.scale(dir, 1)
    for (let i = 0; i < 4; i++) {
      line([0, -95 + i * 2, 36, -95 + i * 2, 65, -80 + i * 2, 66, -61 + i * 2], '#bd8961', 1)
    }
    c.restore()
  }
  c.restore()
  for (let i = 3; i >= 0; i--) {
    oval(250, 172 + i * 5, 82 - i * 3, 19, '#13223c', i % 2 ? '#d89d55' : energy, 1.6)
  }
  oval(250, 172, 65, 13, '#246066', energy, 1)
  glow(250, 173, 85, energy + '77')
  rect(186, 19, 128, 154, 0, grad(19, 154, energy + '00', energy + '0f', energy + '30'))
  for (let i = 0; i < 3; i++) {
    const y = 170 - ((t * 32 + i * 53) % 155)
    oval(250, y, 63, 12, null, energy + '46', 0.8)
  }
  for (let i = 0; i < 44; i++) {
    const x = 190 + ((i * 71) % 121),
      y = 171 - ((i * 33 + t * (14 + (i % 9))) % 151)
    star(x, y, 1 + (i % 3), energy + 'c9')
  }
  c.save()
  c.translate(250, 127 + Math.sin(t * 2) * 4)
  c.scale(1.3, 1.3)
  owl(c, { x: 0, y: 0, angle: t * 0.7 }, t * 0.55, hot)
  c.restore()
  if (room.cooling) {
    for (let i = 0; i < 36; i++) {
      const side = i % 2 ? 1 : -1
      const x = 250 + side * (91 + ((i * 43) % 162)),
        y = 202 - ((i * 95 + t * 88) % 197)
      line([x, y, x + 2, y - 14], '#99f7ff6b', 1.4)
    }
  }
}

export function mountLab(container, base, district, previous, startRival, habits) {
  const sel = (id) => container.querySelector(id)
  const room = new ServerRoom(base, district, previous)
  room.habits = habits
  const pane = (side) => {
    container.dataset.pane = side
    container
      .querySelectorAll('[data-pane]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.pane === side)))
  }
  const placeholder = sel('#racks')
  const draw = mountServers(placeholder) ?? ((room, t) => drawServers(placeholder, room, t))
  const canvas = sel('#racks')
  const history = sel('#conversation')
  const input = sel('.compose input')
  const pad = sel('#lanes')
  let turn = 0,
    stopped = false,
    frame = 0,
    last = performance.now()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function add(text, kind = 'owlLine') {
    let el = document.createElement('div')
    el.className = kind
    el.textContent = text
    history.append(el)
    while (history.children.length > 42) history.firstElementChild.remove()
    history.scrollTop = history.scrollHeight
    return el
  }
  function greet() {
    history.replaceChildren()
    const seen = room.model.seen
    const body = seen
      ? 'I remember ' + seen + ' crossings. ' + room.predictReply()
      : 'I’m the owl above the city. I haven’t seen you cross yet. Teach me a route here, then try to fool me.'
    add(body)
    if (previous) add(respond('my last run', room))
  }
  function ask(value) {
    const text = value.trim().slice(0, 240)
    if (!text) return
    input.value = ''
    add(text, 'mine')
    const reply = respond(text, room, turn++)
    const el = add('•••', 'owlLine thinking')
    setTimeout(() => {
      if (stopped || !el.isConnected) return
      el.textContent = reply
      el.classList.remove('thinking')
      history.scrollTop = history.scrollHeight
      sound('key')
    }, 280)
    update()
  }
  function update() {
    const p = room.plan
    for (const [i, btn] of [...pad.children].entries()) {
      btn.querySelector('strong').textContent = percent(p.probs[i])
      btn.style.setProperty('--chance', percent(p.probs[i]))
      btn.classList.toggle('picked', p.lane === i)
      btn.disabled = room.throttled
    }
    sel('#supply').textContent = room.turbo ? 'Turbo ×3' : 'Eco ×1'
    sel('#supply').setAttribute('aria-pressed', String(room.turbo))
    sel('#degrees').textContent = Math.round(room.temp) + ' °C'
    sel('#degrees').classList.toggle('red', room.temp >= 80)
    sel('#power').textContent = room.watts + ' kW'
    sel('#cooler').textContent = room.cooling ? 'Cooling on' : 'Cooling off'
    sel('#cooler').setAttribute('aria-pressed', String(room.cooling))
    sel('#status').textContent = room.throttled
      ? 'Too hot · Cool to 63 °C'
      : p.lane < 0
        ? 'Patrolling'
        : 'Guards ' + routes[p.lane]
    sel('#lessons').textContent = room.model.seen + (room.model.seen === 1 ? ' crossing' : ' crossings')
    sel('#order').textContent = room.goal
    sel('#shiftBtn').textContent = room.shift ? (room.shift.finished ? 'Retry' : 'Stop') : 'Start shift'
    sel('#shiftBtn').classList.toggle('finish', room.shift?.finished && room.shift.done === 3)
    container.classList.toggle('turbo', room.turbo)
  }
  function render(now) {
    if (stopped) return
    if (now - last >= (reduced ? 250 : 42)) {
      const frozen = room.throttled,
        flag = room.shift?.finished
      room.tick(Math.min((now - last) / 1000, 0.4))
      last = now
      sel('.heat i').style.width = room.temp + '%'
      if (canvas.clientWidth) draw(room, reduced ? 0 : room.ticks)
      if (room.shift) sel('#order').textContent = room.goal
      if (frozen !== room.throttled || flag !== room.shift?.finished) update()
      else {
        sel('#degrees').textContent = Math.round(room.temp) + ' °C'
        sel('#degrees').classList.toggle('red', room.temp >= 80)
        sel('#power').textContent = room.watts + ' kW'
      }
    }
    frame = requestAnimationFrame(render)
  }
  sel('.compose').onsubmit = (e) => {
    e.preventDefault()
    ask(input.value)
  }
  sel('.prompts').onclick = (e) => {
    if (e.target.matches('button')) ask(e.target.textContent)
  }
  pad.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const lane = Number(button.dataset.lane)
    if (room.teach(lane)) {
      update()
      add(
        'Lesson ' + room.samples.length + ' · ' + routes[lane] + ' is now ' + percent(room.plan.probs[lane]),
        'systemLine'
      )
      sound('key')
    }
  }
  sel('#restore').onclick = () => {
    room.reset()
    update()
    add('Training copy restored.', 'systemLine')
  }
  sel('#supply').onclick = () => {
    room.turbo = !room.turbo
    update()
    sound('start')
  }
  sel('#shiftBtn').onclick = () => {
    if (room.shift && !room.shift.finished) {
      room.shift = null
      update()
      return
    }
    room.startShift()
    add(
      'New shift · ' + room.goal + ' · Turbo trains faster. Cooling clears heat. Both drain the battery.',
      'systemLine'
    )
    update()
    sound('start')
  }
  sel('#cooler').onclick = () => {
    room.cooling = !room.cooling
    update()
    sound('focus')
  }
  sel('#face').onclick = () => startRival(room.snapshot)
  sel('#wipe').onclick = () => {
    turn = 0
    greet()
  }
  sel('.labTabs').onclick = (e) => {
    if (e.target.dataset.pane) pane(e.target.dataset.pane)
  }
  pane('chat')
  greet()
  update()
  draw(room, 0)
  frame = requestAnimationFrame(render)
  return () => {
    stopped = true
    cancelAnimationFrame(frame)
    delete container.dataset.pane
    container.classList.remove('turbo')
  }
}
