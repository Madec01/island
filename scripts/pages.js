import { chromium } from 'playwright'
import express from 'express'
import assert from 'node:assert/strict'
const service = express().use('/island', express.static('dist')).listen(3397, '127.0.0.1')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 640 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('websocket', () => errors.push('WebSocket'))
  p.setDefaultTimeout(5000)
  await p.addInitScript(() => {
    const now = Date.now
    let delta = 0
    Date.now = () => now() + delta
    window.pass = () => (delta += 60000)
  })
  await p.goto(process.argv[2] || 'http://127.0.0.1:3397/island/')
  await p.click('[data-a=new]')
  await p.fill('#name', 'Martin')
  await p.click('form .go')
  await p.waitForSelector('main.lobby')
  assert.equal(await p.locator('.member').count(), 4)
  await p.click('[data-a=begin]')
  for (let i = 0; i < 180; i++) {
    if (await p.locator('main.podium').count()) break
    await p.evaluate(() => window.pass())
    await p.waitForTimeout(140)
  }
  await p.waitForSelector('main.podium')
  await p.click('[data-a=again]')
  await p.waitForSelector('main.lobby')
  assert.deepEqual(errors, [])
  console.log('Pages • 4 personnages, podium et revanche, sans WebSocket')
} finally {
  await browser.close()
  service.close()
}
