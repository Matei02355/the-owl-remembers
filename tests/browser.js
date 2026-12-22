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
      : { viewport: { width: 1366, height: 768 } }
  )
  page.setDefaultTimeout(15500)
  page.on('pageerror', (e) => err.push(e.message))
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
const go = async (name) => {
  await page.keyboard.down('w')
  await until('.use', name)
  await page.waitForTimeout(210)
  await page.keyboard.up('w')
}
try {
  page = await open()
  await shot('menu')
  assert.ok(await $('#world').evaluate((c) => !!c.getContext('webgl2')))
  await act('guide')
  await until('.sheet', 'Field manual')
  await click('.guide .primary')
  await click('#play')
  await shot('start')
  await page.keyboard.down('w')
  await until('#pings', 'Night crew')
  await page.keyboard.up('w')
  await press('f')
  await until('.bubble', 'video')
  await press('f')
  await press('f')
  await until('.device', 'Drop block')
  await shot('phone')
  await press('Escape')
  await press('Escape')
  await until('.sheet', 'Shift paused')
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
  await act('free')
  await until('#thread', 'SmolLM2')
  await act('commands')
  await $('#radio input').fill('What distracts me?')
  await press('Enter')
  await until('#thread', '1 of 1')
  await shot('radio')
  await $('#radio input').fill('What is my battery?')
  await press('Enter')
  await until('#thread', 'seconds left')
  await $('#radio input').fill('Show cooling')
  await press('Enter')
  await until('#thread', 'Cooling is')
  await press('Escape')
  await press('1')
  await $('.port.picked').waitFor()
  await until('.bench h2', 'Patch the cables')
  await press('t')
  await $('#radio input').fill('Can you fix power?')
  await press('Enter')
  await $('#radio').waitFor({ state: 'hidden' })
  await press('q')
  await until('#quiet', 'Work only')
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
  await go('backup')
  await press('e')
  await until('.sheet', 'Backup sent')
  await shot('report')
  console.log(
    'Radio explained the feed estimate, Bit fixed Power, operator reconnected Network, timed Cooling and uploaded the backup'
  )
  await act('retry')
  await until('#goal', 'Patch')
  await press('Escape')
  await act('menu')
  for (const mode of ['daily', 'endless']) {
    await click('[data-start="' + mode + '"]')
    await until('#eyebrow', mode === 'daily' ? 'Daily' : 'Overtime')
    if (mode === 'daily') {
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
  await press('r')
  await go('Power')
  await press('e')
  await until('.bench', 'Restore power')
  await shot('power')
  const kw = Number(await $('.watt strong').last().textContent())
  for (const sw of await $('.fuses button').all()) {
    if (!(await $('.fuses').count())) break
    const w = parseInt(await sw.locator('span').textContent())
    if ((kw / 10) & (w / 10)) await sw.click()
  }
  await $('#tablet').waitFor({ state: 'hidden' })
  await until('#checklist', '✓ Power')
  console.log('Retry, Daily to Overtime prompt reset, route selection and manual power switches passed')
  await page.close()

  page = await open()
  await click('#quality')
  await click('#play')
  await page.keyboard.down('w')
  await until('#pings', 'Night crew')
  await page.keyboard.up('w')
  await act('ignore')
  await press('Escape')
  await act('menu')
  const feed = await page.evaluate(() => JSON.parse(localStorage.getItem('dnd.5t.1')).feed)
  assert.deepEqual(feed[0][0], [0, 1])
  await page.reload({ waitUntil: 'networkidle' })
  await $('#loading').waitFor({ state: 'hidden' })
  await click('#play')
  await page.keyboard.down('w')
  await until('#pings', 'Loop')
  await page.keyboard.up('w')
  console.log('Ignoring a notification survives exiting, reloading, and starting a new shift')
  await page.close()

  page = await open(true)
  await shot('touch-menu')
  await $('#play').tap()
  await shot('touch-hall')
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
    console.log('Emulated joystick travel and touch patching passed')
  } else {
    await $('#stick').tap({ position: { x: pad.width * 0.5, y: pad.height * 0.16 } })
    console.log('Touch radio, Quiet and joystick tap passed')
  }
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
