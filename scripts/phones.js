import { chromium } from 'playwright'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import express from 'express'
import assert from 'node:assert/strict'
const quick = !!process.env.QUICK
const sim = process.env.SIM === '1'
if (sim) {
  const { build } = await import('vite')
  await build({
    mode: 'phone',
    logLevel: 'error',
    resolve: { alias: { peerjs: process.cwd() + '/scripts/peer-simulation.js' } },
    build: { outDir: 'node_modules/.test-phone' },
  })
}
const service = express()
  .use('/island/amis', express.static(sim ? 'node_modules/.test-phone' : 'dist'))
  .listen(3466, '127.0.0.1')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--no-sandbox',
    '--disable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const base = process.argv[2] || 'http://127.0.0.1:3466/island/amis/'
const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true })
let errors = []
async function open(url) {
  const p = await context.newPage()
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().split('?')[0])
  })
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().split('?')[0])
  })
  p.on('websocket', (w) =>
    w.on('framereceived', (d) => {
      try {
        console.log('signal', JSON.parse(d.payload).type)
      } catch {}
    }),
  )
  await p.addInitScript(() => (localStorage.motion = 'off'))
  p.setDefaultTimeout(20000)
  await p.goto(url)
  return p
}
async function enter(p, name) {
  await p.fill('#name', name)
  await p.tap('form .go')
  await p.waitForTimeout(200)
  console.log(await p.innerText('#toast'))
  await p.waitForSelector('main.lobby')
  console.log('Salon', name)
}
try {
  const arcade = process.env.ARCADE
  const h = await open(arcade ? base + '?arcade=' + arcade : base)
  await h.tap(quick ? '[data-a=quick]' : '[data-a=new]')
  await enter(h, 'Martin')
  await h.tap('[data-a=invite]')
  let link = await h.inputValue('dialog input')
  await h.tap('[data-a=close]')
  const g = await open(link)
  await enter(g, 'Léa')
  await h.waitForSelector('.member:nth-child(2)')
  if (arcade) {
    await h.tap('[data-a=begin]')
    await Promise.all([h, g].map((p) => p.waitForSelector('main.play canvas[data-arcade]')))
    for (const p of [h, g]) {
      assert.equal(
        await p.innerText('#title'),
        arcade === 'port' ? 'Tour du port' : 'Slalom du lagon',
      )
      await p.locator('#actions button').first().tap()
    }
    await g.reload()
    await g.waitForSelector('main.play canvas[data-arcade]')
    console.log(arcade, '· hôte et invité, commandes et retour en jeu OK')
  } else if (quick) {
    const third = await open(link)
    await enter(third, 'Sacha')
    const tv = await open(base + 'tv.html')
    await tv.setViewportSize({ width: 1280, height: 720 })
    await tv.waitForSelector('#createQr[src]')
    const qr = PNG.sync.read(await tv.locator('#createQr').screenshot())
    const ticket = jsQR(qr.data, qr.width, qr.height).data
    assert(new URL(ticket).hash.startsWith('#ecran='))
    const inviter = await open(ticket)
    await inviter.tap('[data-room]')
    await tv.waitForSelector('main.lobby')
    await h.tap('[data-a=begin]')
    await g.bringToFront()
    await g.waitForSelector('main.play')
    await g.getByText('J’ai lu', { exact: true }).tap()
    await tv.waitForSelector('main.play')
    assert.equal(await tv.locator('#actions button').count(), 0)
    console.log('Jeux de salon, QR d’association, trois téléphones, écran et lecture privée OK')
  } else {
    await h.tap('[data-a=intro]')
    await h.tap('[data-a=begin]')
    await g.waitForSelector('main.choice')
    await h.tap('[data-a=placevolcan]')
    await h.tap('[data-a=lock]')
    await g.tap('[data-a=placegrotte]')
    await g.tap('[data-a=lock]')
    await h.waitForSelector('main.reveal')
    await g.reload()
    await g.waitForSelector('main.reveal')
    assert.equal(await h.innerText('#money'), '18')
    assert.equal(await g.innerText('#money'), '12')
    console.log('Choix, gains et reprise du second téléphone vérifiés')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  service.close()
}
