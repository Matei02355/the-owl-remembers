import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { mkdir } from 'node:fs/promises'

// Drive the public interface only. No injected model, input handler or state.
const target = process.env.GAME_URL || 'http://127.0.0.1:4173/owl.html'
const safari = process.env.ENGINE === 'webkit'
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
const errors = []
const shots = process.env.SHOTS
if (shots) await mkdir(shots, { recursive: true })
const shot = async (p, name) => {
  if (shots) await p.screenshot({ path: shots + '/' + name + '.png' })
}
const open = async (url = target, options = {}) => {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, ...options })
  p.setDefaultTimeout(12500)
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 })
  await p.evaluate(() => document.fonts.ready)
  return p
}
async function drawn(page) {
  const webgl = await page.locator('#world').evaluate((canvas) => !!canvas.getContext('webgl2'))
  if (!safari) assert.ok(webgl, 'Expected WebGL 2')
  const pic = await page.locator('#world').screenshot({ type: 'jpeg', quality: 80 })
  assert.ok(pic.length > 12000, 'Rendered city must be visible')
  console.log(webgl ? '3D scene' : '2D compatibility renderer', pic.length, 'bytes')
}
const click = (p, id) =>
  p
    .locator('[data-go="' + id + '"]:visible')
    .first()
    .click()
const txt = (p, css) => p.locator(css).first().textContent()
const shows = (p, css, part) =>
  p
    .locator(css + ':visible')
    .filter({ hasText: part })
    .first()
    .waitFor()
const title = (p, s) => shows(p, '#heading', s)
const leave = async (p) => {
  await click(p, 'pause')
  await click(p, 'menu')
}
async function deliver(p, focus) {
  await p.keyboard.down('ArrowRight')
  if (focus) {
    await p.waitForTimeout(1220)
    await p.keyboard.press('Space')
    await shows(p, '#focusState', 'Hidden')
  }
  await shows(p, '#goal', 'home')
  await p.keyboard.up('ArrowRight')
  await p.keyboard.down('ArrowLeft')
  if (focus) {
    await p.waitForTimeout(1610)
    await p.keyboard.press('Space')
    await shows(p, '#focusState', 'Hidden')
  }
  await title(p, 'Shard delivered')
  await p.keyboard.up('ArrowLeft')
}
try {
  const p = await open()
  console.log(safari ? 'WebKit' : 'Chrome', target)
  await shot(p, 'title')
  await click(p, 'lab')
  const send = async (phrase) => {
    await p.locator('.compose input').fill(phrase)
    await p.keyboard.press('Enter')
  }
  await send('train south')
  await shows(p, '#conversation', '33% → 64%')
  await send('cooling on')
  await shows(p, '#cooler', 'Cooling on')
  await p.locator('#shiftBtn').click()
  await p.locator('#supply').click()
  await p.locator('#cooler').click()
  for (const lane of [2, 0, 1]) await p.locator('[data-lane="' + lane + '"]').click()
  await shows(p, '#order', 'Shift complete')
  await shot(p, 'server')
  if (!safari) assert.ok(await p.locator('#racks').evaluate((canvas) => !!canvas.getContext('webgl2')))
  await p.locator('#face').click()
  await shows(p, '#forecast', 'Center')
  await leave(p)
  console.log('Server shift, chat training and challenge copy passed')
  await click(p, 'help')
  await title(p, 'One task tonight')
  await click(p, 'close')
  await click(p, 'story')
  await shows(p, '#forecast', 'Patrolling')
  await shot(p, 'heist')
  await click(p, 'camera')
  await shot(p, 'overhead')
  await click(p, 'camera')
  await deliver(p, false)
  assert.match(await txt(p, 'article'), /Center \(70%\)/)
  await shot(p, 'delivered')
  console.log('New player delivered, owl predicts Center at 70%')
  await click(p, 'retry')
  await p.keyboard.down('d')
  await title(p, 'Caught in the light')
  await p.keyboard.up('d')
  assert.match(await txt(p, 'article'), /predicted Center \(70%\)/)
  await click(p, 'replay')
  await shows(p, '#comment', 'Guessed Center 70%')
  await shows(p, '#comment', 'Fox took Center')
  await shot(p, 'replay')
  await title(p, 'Caught in the light')
  console.log('Rematch intercepted, replay labeled both routes')
  await click(p, 'retry')
  await deliver(p, true)
  await shows(p, 'article', 'Quiet delivery')
  await shot(p, 'focus')
  await click(p, 'share')
  const link = await p.locator('input').inputValue()
  assert.equal(new URL(link).hash.length, 424)
  const friend = await open(link)
  await title(friend, 'A rival owl')
  await click(friend, 'rival')
  await shows(friend, '#forecast', 'Center · 85%')
  await friend.keyboard.down('d')
  await title(friend, 'Caught in the light')
  await friend.keyboard.up('d')
  await click(friend, 'retry')
  await shows(friend, '#forecast', 'Center · 85%')
  await leave(friend)
  await click(friend, 'story')
  await shows(friend, '#forecast', 'Patrolling')
  await friend.close()
  console.log('Focused delivery, shared rival at 85%, retry and guest isolation')
  await p.reload({ waitUntil: 'networkidle' })
  await click(p, 'memory')
  await shows(p, 'article', '85%')
  await shot(p, 'journal')
  await click(p, 'close')
  await click(p, 'daily')
  await shows(p, '#goal', /Get the (north|south) key/i)
  const today = await txt(p, '#forecast')
  await drawn(p)
  await shot(p, 'daily')
  await p.keyboard.down('d')
  await p.keyboard.press('Shift')
  await shows(p, '#jump span', 's')
  await p.waitForTimeout(1750)
  await p.keyboard.up('d')
  await p.keyboard.press('Escape')
  await title(p, 'Heist paused')
  const left = await txt(p, '#seconds')
  await p.waitForTimeout(1100)
  assert.equal(await txt(p, '#seconds'), left)
  await click(p, 'retry')
  assert.equal(await txt(p, '#forecast'), today)
  await leave(p)
  await click(p, 'rush')
  await shows(p, '#seconds', '60s')
  await p.keyboard.down('d')
  await shows(p, '#hint', 'Caught 1')
  await p.keyboard.up('d')
  await leave(p)
  console.log('Personal memory persisted, daily initial state repeated, pause froze time, Rush respawned')
  for (const [d, name] of [
    [1, 'Lantern Market'],
    [2, 'Tideworks'],
  ]) {
    await click(p, 'map')
    await click(p, 'district' + d)
    await shows(p, '#district', name)
    await drawn(p)
    await shot(p, 'district' + d)
    await leave(p)
  }
  await p.close()

  const lost = await open()
  await click(lost, 'story')
  await lost.keyboard.down('d')
  await shows(lost, '.preview', 'Night Crew')
  await lost.waitForTimeout(380)
  await lost.keyboard.press('e')
  await shows(lost, '#score', '50')
  await shows(lost, '.phoneTax', '5s lost')
  await lost.keyboard.press('e')
  await shows(lost, '.phoneTax', '7s lost')
  await lost.keyboard.up('d')
  await title(lost, 'Caught in the light')
  await shows(lost, '.attention', '−7s')
  await lost.locator('dialog[open] [data-go="lab"]').click()
  await shows(lost, '#conversation', '7s')
  await lost.getByRole('button', { name: 'What distracts me?' }).click()
  await shows(lost, '#conversation', '67%')
  await shot(lost, 'chat')
  await lost.close()
  console.log('Separate first-time player caught after stopping on a ping')

  const mobile = await open(target, {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  await shot(mobile, 'mobile-menu')
  await mobile.locator('[data-go=lab]:visible').tap()
  await mobile.getByText('Train south', { exact: true }).tap()
  await shows(mobile, '#conversation', '33% → 64%')
  await mobile.locator('[data-pane="train"]').tap()
  await mobile.locator('#cooler').tap()
  await shows(mobile, '#cooler', 'Cooling on')
  await shot(mobile, 'mobile-room')
  await mobile.locator('.labTop [data-go=close]').tap()
  await mobile.locator('[data-go=story]').tap()
  await shot(mobile, 'mobile')
  const pad = await mobile.locator('#pad').boundingBox()
  if (!safari) {
    const cdp = await mobile.context().newCDPSession(mobile)
    const touch = async (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    const right = { x: pad.x + pad.width * 0.88, y: pad.y + pad.height * 0.5, id: 1 }
    const left = { ...right, x: pad.x + pad.width * 0.12 }
    const focusButton = await mobile.locator('#focus').boundingBox()
    const focus = {
      x: focusButton.x + focusButton.width / 2,
      y: focusButton.y + focusButton.height / 2,
      id: 2,
    }
    await touch('touchStart', [right])
    await mobile.waitForTimeout(1220)
    await touch('touchStart', [right, focus])
    await shows(mobile, '#focusState', 'Hidden')
    await shows(mobile, '#goal', 'home')
    await touch('touchEnd', [])
    await touch('touchStart', [left])
    await title(mobile, 'Shard delivered')
    await touch('touchEnd', [])
    await shows(mobile, 'article', 'Quiet delivery')
    await shot(mobile, 'mobile-win')
    console.log('Two-finger touch controls delivered with a mute')
  } else {
    await mobile.locator('#focus').tap()
    await shows(mobile, '#focusState', 'Hidden')
    await mobile.locator('#pad').tap({ position: { x: pad.width * 0.87, y: pad.height / 2 } })
    console.log('Touch layout and Focus tap responded')
  }
  await mobile.close()
  assert.deepEqual(errors, [])
  console.log('PASS. No uncaught page exceptions or HTTP errors.')
} finally {
  await browser.close()
}
