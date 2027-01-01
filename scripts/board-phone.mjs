import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const dest = process.env.DEST || '/tmp/phone22'
await mkdir(dest, { recursive: true })
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const tap = (a) => p.tap('[data-a=' + a + ']')
  await p.goto(process.argv[2] || 'https://madec01.github.io/island/exploration/')
  await p.waitForSelector('.crew canvas[data-actors="3d"]')
  await p.waitForSelector('.isle canvas[data-board="3d"]')
  await p.screenshot({ path: dest + '/accueil.png' })
  console.log('Accueil animé OK')
  await tap('new')
  await p.fill('#name', 'Lou')
  await p.tap('form .go')
  await p.waitForSelector('main.lobby')
  await tap('bot')
  await p.waitForSelector('.member:nth-child(2)')
  await p.screenshot({ path: dest + '/salon.png' })
  await tap('intro')
  await tap('begin')
  await p.waitForSelector('main.choice')
  await p.screenshot({ path: dest + '/choix.png' })
  await tap('placegrotte')
  await tap('lock')
  await p.waitForSelector('main.reveal')
  await p.waitForTimeout(1700)
  await p.screenshot({ path: dest + '/arrivee.png' })
  console.log(
    'Hôte + robot, choix, déplacement et affichage',
    await p.locator('main canvas').evaluate((c) => [c.dataset.board, c.dataset.actors]),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
