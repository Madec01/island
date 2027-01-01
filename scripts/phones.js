import { chromium } from 'playwright'
import express from 'express'
import assert from 'node:assert/strict'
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
  const h = await open(base)
  await h.tap('[data-a=new]')
  await enter(h, 'Martin')
  await h.tap('[data-a=invite]')
  let link = await h.inputValue('dialog input')
  await h.tap('[data-a=close]')
  const g = await open(link)
  await enter(g, 'Léa')
  await h.waitForSelector('.member:nth-child(2)')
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
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  service.close()
}
