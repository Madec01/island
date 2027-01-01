import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
let server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: 3324, LAB: 1 } })
await once(server.stdout, 'data')
let b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--disable-gpu',
    '--no-sandbox',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const base = 'http://127.0.0.1:3324/',
  errors = []
async function open(url = '', width = 390, height = 844) {
  let p = await b.newPage({ viewport: { width, height }, hasTouch: true })
  p.messages = []
  p.on('websocket', (w) => {
    w.on('framereceived', ({ payload }) => {
      let m = JSON.parse(payload)
      if (m.phase) p.snap = m
    })
    w.on('framesent', ({ payload }) => {
      if (JSON.parse(payload).type === 'act') p.messages.push(JSON.parse(payload).a)
    })
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() > 399) errors.push(r.url())
  })
  await p.goto(base + url)
  return p
}
try {
  let h = await open('?lite=1&seed=54'),
    tv = await open('tv.html?lite=1', 1920, 1080)
  let tap = (a) => h.tap('[data-a=' + a + ']')
  await tap('new')
  await h.fill('#name', 'Martin')
  await h.tap('form .go')
  await h.waitForSelector('.lobby')
  let lab = (opts) => h.evaluate((o) => postMessage({ lab: true, ...o }, location.origin), opts)
  await lab({ speed: 0 })
  await tap('bot')
  await tap('pair')
  await h.waitForFunction(() =>
    document.querySelector('[data-a=pair]').textContent.includes('TV ·'),
  )
  await tv.fill('#code', h.snap.pair)
  await tv.click('form .go')
  await tv.waitForSelector('.lobby')
  await tv.waitForFunction(() => document.querySelector('#qr').naturalWidth > 0)
  const png = PNG.sync.read(await tv.screenshot({ path: 'proofs/v11/tv1080.png' }))
  assert.equal(jsQR(png.data, png.width, png.height).data, base + '?code=' + h.snap.code)
  console.log('QR TV 1080p décodé avec le bon lien')
  for (let p of [h, tv]) {
    let perf = await p.evaluate(async () => {
      let frames = +document.querySelector('main').dataset.frames,
        dt = [],
        start = performance.now(),
        now = start
      await new Promise((r) => {
        let run = (t) => {
          if (t > now) dt.push(t - now)
          now = t
          if (t - start > 4000) r()
          else requestAnimationFrame(run)
        }
        requestAnimationFrame(run)
      })
      return {
        loadMs: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd),
        renduParSec: +(
          ((+document.querySelector('main').dataset.frames - frames) * 1000) /
          (now - start)
        ).toFixed(1),
        rafParSec: +((dt.length * 1000) / (now - start)).toFixed(1),
        p95ms: Math.round(dt.sort((a, b) => a - b)[Math.floor(dt.length * 0.95)]),
      }
    })
    console.log(p === h ? 'Mobile' : 'TV', perf)
  }
  let cdp = await h.context().newCDPSession(h)
  let heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1024)
  }
  let wait = async (phase) => Promise.all([h, tv].map((p) => p.waitForSelector('main.' + phase)))
  let next = async (phase) => {
    await lab({ next: true })
    await wait(phase)
  }
  for (let i = 1; i <= 10; i++) {
    let code = 'I' + String(i).padStart(2, '0')
    await lab({ force: code })
    await tap('begin')
    await wait('intro')
    await next('announce')
    for (let finale of [false, true]) {
      if (finale) {
        await lab({ final: true })
        await wait('announce')
      }
      for (let phase of ['choice', 'lock', 'reveal', 'loot', 'demo', 'count', 'play'])
        await next(phase)
      assert.equal(h.snap.game, finale ? 'HELI' : code)
      assert.equal(tv.snap.me, null)
      let t = finale ? 8 : { 3: 1, 4: 2, 5: 4.5, 8: 2, 10: 12.5 }[i] || 12
      await lab({ step: t })
      await h.waitForTimeout(200)
      let n = h.messages.length
      let a = h.locator('#actions button').first()
      await a.tap()
      await h.waitForTimeout(150)
      assert(h.messages.length > n, code)
      await next('result')
      assert(h.snap.players.every((p) => Number.isFinite(p.award.gain)))
    }
    await next('podium')
    await tap('again')
    await wait('lobby')
    assert(h.snap.players.every((p) => !p.gold && !p.award))
    console.log(code, '+ HELI · résultat et revanche', i, '· tas JS après GC (Kio)', await heap())
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  server.kill()
}
