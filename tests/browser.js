import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { mkdir } from 'node:fs/promises'
const safari = process.env.ENGINE === 'webkit'
const url = process.env.GAME_URL || 'http://127.0.0.1:4173/'
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
const err = [],
  dest = process.env.SHOTS
if (dest) await mkdir(dest, { recursive: true })
async function open(mobile) {
  const page = await browser.newPage(
    mobile
      ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.75 }
      : { viewport: { width: 1366, height: 768 } },
  )
  page.setDefaultTimeout(15500)
  page.on('pageerror', (e) => {
    if (!err.length) console.error(e.stack)
    err.push(e.message)
  })
  page.on('response', (x) => {
    if (x.status() >= 400) err.push(x.url())
  })
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 })
  await page.locator('#loading').waitFor({ state: 'hidden' })
  return page
}
console.log(safari ? 'WebKit' : 'Chrome', url)
let page
const press = (k) => page.keyboard.press(k)
const $ = (s) => page.locator(s)
const click = (s) => $(s).click()
const act = (name) => click('[data-action="' + name + '"]:visible')
const until = async (s, word) => $(s).filter({ hasText: word }).first().waitFor()
const shot = async (n) => {
  if (dest) await page.screenshot({ path: dest + '/' + n + '.jpg', quality: 94 })
}
// Watch the HUD like a player. A forced phone clears held keys, so
// explicitly close it and start moving again on the next frame.
const putAway = async () => {
  if (await $('#phone').isVisible()) {
    await press('Escape')
    await $('#phone').waitFor({ state: 'hidden' })
    return true
  }
  return false
}
const go = async (name, hunt = false) => {
  const end = Date.now() + 24000
  while (Date.now() < end) {
    if (hunt) await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await page.locator('.use:visible,#phone:not([hidden])').first().waitFor()
    if (await putAway()) {
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
      continue
    }
    if (hunt) {
      // The thief can leave reach between frames. Tag as soon as the
      // correct prompt appears, then let the caller check the outcome.
      if (await $('.catch').filter({ hasText: name }).isVisible()) {
        await press('e')
        await page.keyboard.up('w')
        await page.keyboard.up('Shift')
        return
      }
    } else if (await $('.use').filter({ hasText: name }).isVisible()) {
      await page.waitForTimeout(165)
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
      if (await putAway()) continue
      return
    }
    await page.waitForTimeout(35)
  }
  throw Error('Could not reach ' + name)
}
try {
  page = await open()
  await click('#play')
  await $('#routes').waitFor()
  const startTime = await $('#time').textContent()
  await press('v')
  await until('.planSheet', 'Repair plan')
  assert.equal(await $('.duties button').count(), 4)
  await shot('routes')
  assert.equal(await $('.routeMap [data-path=bit]').count(), 1)
  await click('.duties [data-duty="-1"]')
  assert.equal(await $('.routeMap [data-path=bit]').count(), 0)
  await until('[data-action=acceptPlan]', 'solo')
  await press('Escape')
  await $('#routes').waitFor()
  assert.equal(await $('#time').textContent(), startTime)
  await click('#routes')
  await click('.duties [data-duty="2"]')
  await until('[data-action=acceptPlan]', 'Cooling')
  await act('acceptPlan')
  await until('#command', 'Cooling')
  await until('#planInfo', 'Flying')
  assert.equal(await $('#routes').isVisible(), false)
  await page.close()
  console.log('Free route preview, solo option and custom dispatch passed')

  page = await open()
  await click('#play')
  // Project the station label to check both axes using only the public HUD.
  const marker = async () => {
    await page.waitForTimeout(140)
    const b = await $('#target').boundingBox()
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }
  const mouseOn = () => $('#hud.mouseLook').waitFor()
  const mouseOff = async () => {
    await $('#hud.mouseLook').waitFor({ state: 'hidden' })
    await page.waitForFunction(() => !document.pointerLockElement)
  }
  const center = await marker()
  await page.mouse.click(683, 465)
  await mouseOn()
  if (!safari) assert.ok(await page.evaluate(() => document.pointerLockElement?.id === 'world'))
  await page.mouse.move(840, 388, { steps: 5 })
  const right = await marker()
  assert.ok(right.x < center.x - 70 && right.y > center.y + 25, 'Moving right and up looks right and up')
  await shot('mouse-look')
  await press('Escape')
  await mouseOff()
  assert.equal(await $('#overlay').isVisible(), false)
  // Ordinary drag remains an alternative to mouse look.
  await page.mouse.move(761, 451)
  await page.mouse.down()
  await page.mouse.move(672, 451, { steps: 5 })
  await page.mouse.up()
  await mouseOff()
  assert.ok((await marker()).x > right.x + 80)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(260)
  await page.keyboard.up('ArrowLeft')
  assert.ok((await marker()).x > center.x + 40)
  assert.equal(await $('#time').textContent(), '01:30')
  await press('m')
  await mouseOn()
  await press('t')
  await mouseOff()
  await press('Escape')
  await press('q')
  await press('r')
  await press('m')
  await mouseOn()
  await go('Network')
  await page.mouse.click(686, 481)
  await until('.bench', 'Patch')
  await mouseOff()
  const lead = $('.board > div:first-child .port').first()
  const socket = $('.board > div:nth-child(2) .port').filter({ hasText: 'A' })
  await lead.dragTo(socket)
  await until('.machineFoot', '1/3 connected')
  await $('.board .fitted').waitFor({ state: 'attached' })
  await press('2')
  await press('p')
  await until('.reel', 'smoke')
  await page.waitForTimeout(1450)
  await press('Escape')
  await until('#toast', 'Cable B selected')
  await shot('return-to-cable')
  assert.equal(await $('.port.picked').getAttribute('data-signal'), '1')
  await press('v')
  await until('.planSheet', 'Clock paused')
  const frozen = await $('#time').textContent()
  await page.waitForTimeout(1200)
  assert.equal(await $('#time').textContent(), frozen)
  await press('v')
  await $('.port.picked').waitFor()
  console.log('Mouse look, free cursor, drag, arrow keys and station interaction passed')
  await page.close()
  page = await open()
  await shot('menu')
  assert.ok(await $('#world').evaluate((c) => !!c.getContext('webgl2')))
  await act('guide')
  await until('.sheet', 'Field manual')
  await click('.guide .primary')
  await click('#play')
  await shot('start')
  await until('#command', 'Send Bit')
  await until('#planInfo', 'faster')
  await page.keyboard.down('w')
  await until('#pings', 'Night crew')
  await page.keyboard.up('w')
  await press('f')
  await until('.bubble', 'radians')
  await shot('crew')
  await press('f')
  await press('f')
  await until('.reel', 'smoke')
  await page.waitForFunction(() => document.querySelector('.reel video')?.currentTime > 0.25)
  await shot('feed')
  await $('.reel').hover()
  await page.mouse.wheel(0, 200)
  await until('.reel', '11:58')
  await click('[data-reel=like]')
  await press('ArrowUp')
  await until('.reel', 'smoke')
  await press('ArrowDown')
  await until('.reel', '11:58')
  assert.equal(await $('[data-reel="like"]').getAttribute('aria-pressed'), 'true')
  await click('[data-app=game]')
  await until('.device', 'Drop block')
  await shot('phone')
  await press('Escape')
  await until('.focusOffer', 'Arm Auto Quiet')
  await $('.focusOffer').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  await shot('auto-quiet')
  await click('.focusOffer')
  await until('#quiet', 'Auto Quiet')
  await press('g')
  await until('#toast', 'Auto Quiet off')
  await press('Escape')
  await until('.sheet', 'Shift paused')
  await act('music')
  await until('.settings [data-action=music]', 'Off')
  await act('music')
  await until('.settings [data-action=music]', 'On')
  await shot('pause')
  const time = await $('#time').textContent()
  await page.waitForTimeout(1200)
  assert.equal(await $('#time').textContent(), time)
  await act('resume')
  console.log('3D hall, personal alert, playable phone interruption, pause and resume passed')
  await go('Network')
  await press('e')
  await until('.bench', 'Patch')
  await press('t')
  assert.equal(await $('#radio input').inputValue(), '')
  await until('.strategy', 'Solo')
  await shot('strategy')
  await click('.strategy .openRoutes')
  await until('.planSheet', 'Clock paused')
  await press('Escape')
  await $('#radio input').waitFor()
  await act('free')
  await until('#thread', 'SmolLM2')
  await act('commands')
  await $('#radio input').fill('What distracts me?')
  await press('Enter')
  await until('#thread', '1 of 1')
  await shot('radio')
  await $('#radio input').fill('Can you fix power?')
  await press('Enter')
  await $('#radio').waitFor({ state: 'hidden' })
  await press('q')
  await until('#quiet', 'Work only')
  // Give the player time to read the patch board. Six scripted keystrokes
  // can fit in a single frame and never register a hands-on timing sample.
  await page.waitForTimeout(500)
  for (let i = 0; i < 3; i++) {
    const j = await $('.board > div:nth-child(2) .port')
      .filter({ hasText: 'ABC'[i] })
      .getAttribute('data-key')
    await press(String(i + 1))
    await press(j)
    if (i === 1) await shot('patch')
  }
  await press('r')
  await go('Cooling')
  await press('e')
  await until('.bench', 'Start the pumps')
  await until('#pressure', 'PSI')
  await shot('cooling')
  for (let i = 0; i < 8; i++) {
    if (!(await $('#needle').count())) break
    await page.waitForFunction(() => {
      const e = document.querySelector('.gauge span')
      if (!e) return true
      const n = parseFloat(document.getElementById('needle').style.left)
      return n > parseFloat(e.style.left) + 7 && n < parseFloat(e.style.left) + parseFloat(e.style.width) - 7
    })
    await press('Space')
    await page.waitForTimeout(140)
  }
  await $('#tablet').waitFor({ state: 'hidden' })
  await until('#goal', 'thief')
  await shot('hunt')
  if (process.env.RECOVERY) {
    await press('p')
    await until('.phoneTime', 'RAM stolen')
    await shot('stolen')
    await press('Escape')
    await until('#goal', 'Recover')
    await page.waitForTimeout(8800)
    await putAway()
    await shot('escaped')
  }
  // A juke may take him out of range between the prompt and the keypress.
  for (let tries = 0; tries < 10; tries++) {
    await go(process.env.RECOVERY ? 'Recover RAM' : /Catch thief|Recover RAM/, true)
    const installed = $('#goal').filter({ hasText: 'Install servers' })
    if (
      await installed.waitFor({ timeout: 350 }).then(
        () => true,
        (err) => {
          if (err.name !== 'TimeoutError') throw err
          return false
        },
      )
    )
      break
  }
  await until('#goal', 'Install servers')
  await shot('catch')
  if (await putAway()) await page.waitForTimeout(100)
  await press('q')
  await go('Install')
  await press('e')
  await $('.dimms').waitFor()
  if (await $('#quiet').isEnabled()) await press('q')
  for (let i = 0; i < 2; i++) {
    await putAway()
    const target = Number(await $('.capacity').getAttribute('data-target'))
    for (const gb of [8, 16, 32, 64]) {
      if (gb & target)
        await $('.dimms [data-gb="' + gb + '"]:enabled')
          .first()
          .click()
    }
    await shot('mount' + i)
    if (process.env.RECOVERY) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForTimeout(300)
      await shot('portrait' + i)
      await page.setViewportSize({ width: 844, height: 390 })
      await page.waitForTimeout(300)
      await shot('landscape' + i)
      await page.setViewportSize({ width: 1366, height: 768 })
    }
    await putAway()
    await act('mount')
    if (!i) await until('.plate', '02 of 02')
  }
  await until('.use', 'Send backup')
  await shot('installed')
  await press('e')
  await until('.sheet', 'Backup sent')
  assert.equal(await $('.badges span').count(), 3)
  await until('.appTime', 'Loops')
  const seconds = (value) => Math.round(parseFloat(value) * 10)
  const split = (await $('.appTime b').allTextContents()).map(seconds)
  assert.equal(
    split.reduce((a, b) => a + b),
    seconds(await $('.stats b').nth(1).textContent()),
  )
  assert.equal(await $('#guardAgain').isChecked(), false)
  await click('.again')
  assert.equal(await $('#guardAgain').isChecked(), true)
  await shot('report')
  await page.setViewportSize({ width: 375, height: 760 })
  await shot('report-mobile')
  assert.ok(await $('.sheet').evaluate((s) => s.clientWidth >= s.scrollWidth))
  await page.setViewportSize({ width: 1366, height: 768 })
  if (process.env.RECOVERY) {
    await until('.receipt', 'RAM recovered')
    console.log('Theft while scrolling, recovery after escape, mobile rack layouts passed')
  }
  console.log(
    'Loops scroll, like and back, Bit, three systems, RAM interception, both installations and upload passed',
  )
  await act('retry')
  await until('#goal', 'Patch')
  await until('#quiet', 'Auto Quiet')
  await $('#partner').waitFor()
  await press('v')
  await click('.duties [data-duty="0"]')
  await until('.why', 'Your Network pace')
  await shot('learned-plan')
  await press('Escape')
  await press('b')
  await until('#planInfo', 'Flying')
  await shot('dispatch')
  await until('#quiet', 'Work only')
  await until('#toast', 'Bit blocked')
  assert.equal(await $('.alert').count(), 0)
  console.log('Retry with learned Auto Quiet filtered the next aisle ping')
  await press('Escape')
  await act('menu')
  await shot('personal-best')
  for (const mode of ['daily', 'endless']) {
    await click('[data-start="' + mode + '"]')
    await until('#eyebrow', mode === 'daily' ? 'Daily' : 'Overtime')
    if (mode === 'daily') {
      await press('q')
      await press('r')
      await go('Open')
    } else {
      await page.keyboard.down('w')
      await page.waitForTimeout(300)
      await page.keyboard.up('w')
      assert.equal(await $('.use').count(), 0, 'Previous station prompt leaked into Overtime')
    }
    await press('Escape')
    await act('menu')
  }
  await click('#play')
  await press('t')
  await $('#radio input').fill('Show power')
  await press('Enter')
  await press('Escape')
  await press('q')
  await press('r')
  await go('Power')
  await press('e')
  await until('.bench', 'Restore power')
  await shot('power')
  const amps = Number((await $('.machine p').textContent()).match(/× (\d+) A/)[1])
  await act('calculate')
  await $('.watt strong').nth(1).waitFor()
  const kw = Number(await $('.watt strong').last().textContent())
  assert.equal(kw, (400 * amps) / 1000)
  // Read all labels before the last correct switch closes the panel.
  const loads = await $('.fuses button span').allTextContents()
  assert.equal(loads.length, 4)
  for (const [i, label] of loads.entries()) {
    if ((kw / 10) & (parseInt(label) / 10)) await $('.fuses button').nth(i).click()
  }
  await $('#tablet').waitFor({ state: 'hidden' })
  await until('#checklist', '✓ Power')
  console.log('Retry, Daily to Overtime prompt reset, route selection and manual power switches passed')
  await page.close()
  page = await open(true)
  await shot('touch-menu')
  await $('#play').tap()
  await shot('touch-hall')
  await $('#routes').tap()
  await $('.duties [data-duty="1"]').tap()
  await until('[data-action=acceptPlan]', 'Power')
  await shot('touch-plan')
  await $('[data-action=exitPlan]').tap()
  await $('#pocket').tap()
  await until('.reel', 'smoke')
  await page.waitForTimeout(330)
  await shot('touch-loop')
  if (!safari) {
    const cdp = await page.context().newCDPSession(page)
    const b = await $('.reelWell').boundingBox()
    for (const [type, y] of [
      ['touchStart', 0.82],
      ['touchMove', 0.59],
      ['touchMove', 0.23],
      ['touchEnd', 0],
    ]) {
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y ? [{ id: 1, x: b.x + b.width * 0.5, y: b.y + b.height * y }] : [],
      })
    }
    await cdp.detach()
  } else await $('.reel [data-action=more]').tap()
  await until('.reel', '11:58')
  await $('[data-reel=comments]').tap()
  await shot('touch-comments')
  await $('[data-reel=hideComments]').tap()
  await $('.device .leave').first().tap()
  await $('#talk').tap()
  await until('#thread', 'charge')
  await $('#radio .x').tap()
  await $('#quiet').tap()
  await until('#quiet', 'Work only')
  const pad = await $('#stick').boundingBox()
  if (!safari) {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.16, id: 1 }],
    })
    await until('.use', 'Network')
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await $('.use').tap()
    await shot('touch-patch')
    await $('.port').first().tap()
    await $('.board>div:nth-child(2) .port').filter({ hasText: 'A' }).tap()
    await until('.machineFoot', '1/3 connected')
    const from = await $('.board > div:first-child .port').nth(1).boundingBox()
    const to = await $('.board>div:nth-child(2) .port').filter({ hasText: 'B' }).boundingBox()
    const finger = (type, fraction) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [
                {
                  x: from.x + from.width / 2 + (to.x - from.x) * fraction,
                  y: from.y + from.height / 2 + (to.y - from.y) * fraction,
                  id: 2,
                },
              ],
      })
    await finger('touchStart', 0)
    await finger('touchMove', 0.44)
    await finger('touchMove', 1)
    await finger('touchEnd', 1)
    await until('.machineFoot', '2/3 connected')
    await shot('touch-drag')
    await cdp.detach()
    console.log('Emulated phone swipe, joystick travel, touch patching and cable drag passed')
  } else {
    await $('#stick').tap({ position: { x: pad.width * 0.5, y: pad.height * 0.16 } })
    console.log('Touch radio, Quiet and joystick tap passed')
  }
  await page.close()
  page = await open()
  await click('#play')
  await press('m')
  await mouseOn()
  await page.keyboard.down('w')
  await until('.takeover', 'Loops')
  await page.keyboard.up('w')
  await shot('warning')
  await until('.phoneTime', 'resist')
  await mouseOff()
  await page.waitForFunction(() => document.querySelector('.reel video')?.currentTime > 0.25)
  assert.ok(await $('video').evaluate((v) => v.muted && v.loop && !v.paused && v.videoHeight > v.videoWidth))
  await shot('forced')
  await press('Escape')
  await until('#toast', 'Resisted')
  await press('p')
  await until('.reel', '11:58')
  await page.waitForFunction(() => document.querySelector('.reel video')?.currentTime > 0.25)
  const clip = await $('video').elementHandle()
  await click('[data-reel=volume]')
  assert.equal(await $('video').evaluate((v) => v.muted), false)
  await click('[data-reel=volume]')
  await $('.reel').dblclick()
  await $('[data-reel=like][aria-pressed=true]').waitFor()
  await $('.reel').click()
  await $('.mediaState').waitFor()
  await $('.reel').click()
  await $('.mediaState').waitFor({ state: 'hidden' })
  await click('[data-reel=save]')
  await click('[data-reel=comments]')
  await $('.comments [data-reel=react]').first().click()
  await $('.comments [data-reel=reply]').first().click()
  assert.match(await $('.comments input').inputValue(), /^@Eli /)
  await $('.comments input').fill('')
  await click('.comments input')
  const comment = 'PFTQW <b>my new TA</b>'
  await page.keyboard.type(comment)
  await press('Enter')
  assert.equal(await $('.comments li p').first().textContent(), comment)
  assert.equal(await $('.comments li p b').count(), 0)
  assert.ok(await clip.evaluate((v) => v.isConnected && !v.paused))
  await shot('comments')
  await click('[data-reel=hideComments]')
  await press('ArrowDown')
  await until('.reel', 'fluid mechanics')
  await click('[data-reel=library]')
  await until('.reel', '11:58')
  await click('[data-reel=comments]')
  await until('.comments', comment)
  assert.equal(await $('.comments [data-reel=react][aria-pressed=true]').count(), 1)
  await click('[data-reel=remove]')
  await until('.comments', '3 comments')
  await click('[data-reel=hideComments]')
  await click('[data-reel=save]')
  await until('.reel', 'fluid mechanics')
  const last = await $('video').elementHandle()
  await press('Escape')
  assert.ok(await last.evaluate((v) => !v.isConnected && v.paused))
  await $('.takeover').filter({ hasText: 'Stack' }).waitFor({ timeout: 30000 })
  await until('.device', 'Drop block')
  await shot('forced-stack')
  await press('q')
  await $('#phone').waitFor({ state: 'hidden' })
  await until('#quiet', 'Work only')
  console.log('Autoplay and close, comments, saves, double tap, pause, Stack takeover and Quiet passed')
  assert.deepEqual(err, [])
  console.log('PASS. No uncaught exceptions or HTTP errors.')
} catch (e) {
  if (page && !page.isClosed()) {
    await shot('issue')
    console.log((await $('body').innerText()).slice(-920))
  }
  throw e
} finally {
  await browser.close()
}
