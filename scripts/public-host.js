import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const base = process.argv[2] || 'https://madec01.github.io/island/exploration/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu', '--no-sandbox'],
})
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true })
  const failures = []
  page.on('pageerror', (e) => failures.push(e.message))
  page.setDefaultTimeout(30000)
  const res = await page.goto(base)
  assert.equal(res.status(), 200)
  await page.tap('[data-a=new]')
  await page.fill('#name', 'Martin')
  await page.tap('form .go')
  await page.waitForSelector('main.lobby')
  await page.tap('[data-a=invite]')
  const link = new URL(await page.inputValue('dialog input'))
  assert.equal(link.pathname, new URL(base).pathname)
  assert.equal(link.searchParams.get('code'), await page.innerText('#codeText'))
  console.log('Page publique, salon sur téléphone hôte, lien et code OK')
  await page.tap('[data-a=close]')
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await guest.goto(link.href)
  assert.equal(await guest.inputValue('#code'), link.searchParams.get('code'))
  assert(
    !(await guest.evaluate(() =>
      performance.getEntriesByType('resource').some((r) => r.name.includes('/session-')),
    )),
  )
  await page.tap('[data-a=bot]')
  await page.waitForSelector('.member:nth-child(2)')
  await page.tap('[data-a=intro]')
  await page.tap('[data-a=begin]')
  await page.waitForSelector('main.choice')
  await page.tap('[data-a=placegrotte]')
  await page.tap('[data-a=lock]')
  await page.waitForSelector('main.reveal')
  console.log('Choix et révélation avec un robot dans le salon public OK')
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
