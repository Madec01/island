import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu', '--no-sandbox', '--no-proxy-server'],
})
const base = process.argv[2] || 'http://127.0.0.1:3334/',
  errors = []
async function open(url, w = 360, h = 640) {
  let p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true })
  await p.route('**/*', (route) => {
    if (!route.request().url().startsWith(base)) {
      errors.push('Hors réseau local')
      return route.abort()
    }
    return route.continue()
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() > 399) errors.push(r.url())
  })
  p.on('websocket', (w) => {
    if (w.url() !== base.replace(/^http/, 'ws')) errors.push('WebSocket externe')
  })
  p.on('websocket', (w) =>
    w.on('framereceived', ({ payload }) => {
      let m = JSON.parse(payload)
      if (m.phase) p.snap = m
    }),
  )
  await p.goto(url)
  return p
}
async function scan(tv, selector) {
  await tv.waitForFunction((sel) => document.querySelector(sel)?.naturalWidth > 0, selector)
  const png = PNG.sync.read(await tv.screenshot())
  return jsQR(png.data, png.width, png.height).data
}
async function enter(p, name) {
  await p.fill('#name', name)
  await p.tap('form .go')
  await p.waitForSelector('main.lobby')
}
try {
  let tv = await open(base + 'tv.html', 1280, 720)
  await tv.waitForTimeout(500)
  await tv.screenshot({ path: 'proofs/v2/local-demarrage.png' })
  let url = await scan(tv, '#createQr')
  assert(url.startsWith(base + '#ecran='))
  let h = await open(url)
  await h.screenshot({ path: 'proofs/v2/local-accueil.png' })
  await h.tap('[data-a=new]')
  await enter(h, 'Martin')
  await h.tap('[data-a=confirm]')
  await tv.waitForSelector('main.lobby')
  url = await scan(tv, '#qr')
  assert.equal(url, base + '?code=' + h.snap.code)
  let q = await open(url, 430, 932)
  await enter(q, 'Léa')
  await h.tap('[data-a=intro]')
  await h.waitForTimeout(500)
  console.log('Deux QR décodés et ouverts, deux téléphones et une TV sur adresse réseau.')
  await h.tap('[data-a=begin]')
  await h.waitForSelector('main.choice')
  await h.tap('[data-a=placevolcan]')
  await h.tap('[data-a=lock]')
  await q.tap('[data-a=placegrotte]')
  await q.tap('[data-a=lock]')
  await tv.waitForSelector('main.reveal')
  assert.deepEqual(
    tv.snap.players.map((p) => p.gold),
    [18, 12],
  )
  assert.equal(tv.snap.me, null)
  await h.waitForSelector('main.play')
  console.log('Gains 18 et 12, premier défi', h.snap.game)
  for (let i = 0; i < 6; i++) {
    await h
      .locator('#actions button')
      .nth(i % (await h.locator('#actions button').count()))
      .tap()
    await h.waitForTimeout(350)
  }
  await tv.waitForSelector('main.result', { timeout: 55000 })
  assert(tv.snap.players.every((p) => p.award.gain >= 2))
  assert.deepEqual(errors, [])
  console.log('Geste et résultat à vitesse normale, aucune erreur navigateur')
} finally {
  await b.close()
}
