import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
const base = process.argv[2] || 'https://madec01.github.io/island/exploration/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--disable-gpu',
    '--no-sandbox',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const issues = []
let count = 0
async function open(url) {
  const p = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true })
  p.setDefaultTimeout(28000)
  await p.addInitScript(() => {
    localStorage.motion = 'off'
    Object.defineProperty(window, 'RTCPeerConnection', { value: undefined })
  })
  p.on('response', (r) => {
    if (r.url().endsWith('/v1')) {
      count++
      if (!r.ok()) console.log('Relais', r.status())
    }
  })
  p.on('pageerror', (e) => {
    issues.push(e.message)
    console.log(e.message)
  })
  p.on('requestfailed', (r) => {
    if (r.url().endsWith('/v1')) console.log('Relais', r.failure()?.errorText)
  })
  if (process.env.FIXTURE)
    await p.route('https://madec01.github.io/island/exploration/**', (r) => {
      const file = new URL(r.request().url()).pathname.split('/exploration/')[1] || 'index.html'
      return r.fulfill({ path: 'node_modules/.relay-test/' + file })
    })
  await p.goto(url)
  return p
}
const tap = (p, a) => p.tap('[data-a=' + a + ']')
async function enter(p, name) {
  await p.fill('#name', name)
  await p.tap('form .go')
  try {
    await p.waitForSelector('main.lobby')
  } catch (e) {
    console.log(await p.locator('#connectionStatus').allTextContents())
    throw e
  }
  console.log(name, 'dans le salon')
}
try {
  const h = await open(base)
  await tap(h, 'new')
  await enter(h, 'Lou')
  const code = await h.innerText('#codeText')
  await tap(h, 'invite')
  await h.waitForSelector('.shareQr[src]')
  const qr = PNG.sync.read(await h.locator('.shareQr').screenshot())
  const link = jsQR(qr.data, qr.width, qr.height).data
  assert.equal(new URL(link).searchParams.get('code'), code)
  const g = await open(link)
  await enter(g, 'Léa')
  await tap(h, 'close')
  const j = await open(base)
  await tap(j, 'join')
  await j.fill('#code', code.slice(0, 3).toLowerCase() + '-' + code.slice(3))
  await enter(j, 'Malo')
  await h.waitForSelector('.member:nth-child(3)')
  await g.reload()
  await g.waitForSelector('main.lobby')
  assert.equal(await h.locator('.member').count(), 3)
  console.log('QR, code manuel, reprise du second joueur sans doublon')
  const tv = await open(new URL('tv.html?v=23', base).href)
  await tv.setViewportSize({ width: 1280, height: 720 })
  await tap(h, 'pair')
  await h.locator('[data-a=pair]').filter({ hasText: code }).waitFor()
  await tv.fill('#code', code)
  await tv.tap('form .go')
  await tv.waitForSelector('main.lobby')
  await h.waitForSelector('[data-a=detach]')
  assert.equal(await h.locator('.member').count(), 3)
  console.log('Écran TV associé par code')
  await tap(h, 'intro')
  await tap(h, 'begin')
  const ps = [h, g, j]
  await Promise.all(ps.map((p) => p.waitForSelector('main.choice')))
  await Promise.all(
    ps.map(async (p, i) => {
      await tap(p, ['placevolcan', 'placegrotte', 'placeplage'][i])
      await tap(p, 'lock')
    }),
  )
  await Promise.all([...ps, tv].map((p) => p.waitForSelector('main.reveal')))
  const scores = await Promise.all(ps.map((p) => p.innerText('#money')))
  console.log('Scores', scores, 'requêtes relais', count)
  assert.deepEqual(scores, ['18', '12', '4'])
  assert(count > 0)
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
