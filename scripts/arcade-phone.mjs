import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const base = process.argv[2] || 'https://madec01.github.io/island/exploration/'
try {
  for (const [key, title, count] of [
    ['lagon', 'Slalom du lagon', 3],
    ['port', 'Tour du port', 1],
  ]) {
    const p = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const act = (a) => p.tap('[data-a=' + a + ']')
    await p.goto(base + '?arcade=' + key)
    await act('new')
    await p.fill('#name', 'Lou')
    await p.tap('form .go')
    await p.waitForSelector('main.lobby')
    assert.equal(await p.innerText('[data-a=prefs]'), title)
    await act('bot')
    await p.waitForSelector('.member:nth-child(2)')
    await act('begin')
    await p.waitForSelector('main.play canvas[data-arcade=webgl]')
    const buttons = p.locator('#actions button')
    assert.equal(await buttons.count(), count)
    await p.waitForTimeout(710)
    await buttons.first().tap()
    await p.waitForTimeout(500)
    assert.deepEqual(errors, [])
    console.log(title, '· hôte + robot, commandes et rendu WebGL OK')
    await p.close()
  }
} finally {
  await browser.close()
}
