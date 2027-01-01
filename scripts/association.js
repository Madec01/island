import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
const port = 3356,
  base = 'http://127.0.0.1:' + port + '/'
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: port, NODE_ENV: 'production' },
})
await once(server.stdout, 'data')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-gpu'],
})
async function scan(page, selector) {
  const img = page.locator(selector)
  await page.waitForFunction((sel) => document.querySelector(sel)?.naturalWidth > 0, selector)
  const p = PNG.sync.read(await img.screenshot())
  return jsQR(p.data, p.width, p.height).data
}
try {
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 360, height: 640 } })
  const h = await ctx.newPage()
  await tv.goto(base + 'tv.html')
  const first = await scan(tv, '#createQr')
  assert(first.startsWith(base + '#ecran='))
  const old = await tv.locator('#createQr').getAttribute('src')
  await h.goto(base)
  await h.tap('[data-a=new]')
  await h.fill('#name', 'Martin')
  await h.tap('form .go')
  await h.tap('[data-a=invite]')
  const code = await h.innerText('#codeText')
  assert.equal(await scan(h, '.shareQr'), base + '?code=' + code)
  assert.equal(await h.inputValue('dialog input'), base + '?code=' + code)
  await h.screenshot({ path: 'proofs/v11/partage.png' })
  await h.tap('[data-a=close]')
  const tab = await h.context().newPage()
  await tab.goto(first)
  await tab.waitForSelector('[data-room="' + code + '"]')
  console.log('Salon existant proposé et lien mobile décodé.')
  await tv.waitForFunction((prev) => document.querySelector('#createQr').src !== prev, old, {
    timeout: 135000,
  })
  await tab.tap('[data-room]')
  await h.waitForSelector('text=QR expiré', { timeout: 3500 })
  assert(await tv.locator('#createQr').count())
  const second = await scan(tv, '#createQr')
  assert.notEqual(first, second)
  await tab.goto(second)
  await tab.tap('[data-room]')
  await tv.waitForSelector('main.lobby')
  assert.equal(await scan(tv, '#qr'), base + '?code=' + code)
  assert.equal(await h.locator('.member').count(), 1)
  await h.tap('[data-a=detach]')
  await tv.waitForSelector('#createQr')
  console.log(
    'Rotation à deux minutes, ancien QR refusé, nouvelle association sans place supplémentaire, retrait réussi.',
  )
} finally {
  await browser.close()
  server.kill()
}
