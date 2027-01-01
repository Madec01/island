import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { games } from '../games/social-client.js'
const port = 3368,
  base = 'http://127.0.0.1:' + port + '/'
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: port, LAB: 1 },
})
await once(server.stdout, 'data')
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
async function open(path = '', tv = false) {
  const page = await browser.newPage({
    viewport: tv ? { width: 1280, height: 720 } : { width: 360, height: 640 },
    hasTouch: !tv,
  })
  page.on('pageerror', (e) => issues.push(e.message))
  page.setDefaultTimeout(25000)
  await page.addInitScript(() => (localStorage.motion = 'off'))
  page.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.phase) page.snap = m
    }),
  )
  await page.goto(base + path)
  return page
}
const act = (page, action) => page.tap('[data-a=' + action + ']')
const wait = (page, phase) => page.waitForSelector('main.' + phase)
async function enter(page, name) {
  await page.fill('#name', name)
  await page.tap('form .go')
  await wait(page, 'lobby')
  return page
}
try {
  const host = await open('?seed=98&lite=1')
  await act(host, 'quick')
  await enter(host, 'Martin')
  const lab = (options) =>
    host.evaluate((o) => postMessage({ lab: true, ...o }, location.origin), options)
  await lab({ speed: 0 })
  const phones = [
    host,
    ...(await Promise.all(
      ['Lou', 'Thomas', 'Manon'].map(async (name) =>
        enter(await open('?lite=1&code=' + host.snap.code), name),
      ),
    )),
  ]
  const all = [...phones]
  async function advance(phase) {
    await lab({ next: true })
    await Promise.all(all.map((p) => wait(p, phase)))
  }
  for (const tv of [false, true]) {
    if (tv) {
      await act(host, 'pair')
      await host.waitForFunction(() =>
        document.querySelector('[data-a=pair]').textContent.includes('TV ·'),
      )
      const screen = await open('tv.html?lite=1', true)
      await screen.fill('#code', host.snap.pair)
      await screen.click('form .go')
      await wait(screen, 'lobby')
      all.push(screen)
    }
    for (const code of Object.keys(games)) {
      await act(host, 'prefs')
      await host.selectOption('dialog select', code)
      await host.locator('[name=seated]').check()
      await host.tap('dialog .go')
      await host.waitForFunction(
        (title) => document.querySelector('[data-a=prefs]').textContent === title,
        games[code].title,
      )
      await act(host, 'begin')
      await wait(host, 'demo')
      await advance('count')
      assert(!host.snap.view.word)
      await advance('play')
      assert.equal(host.snap.game, code)
      await lab({ step: 1 })
      await host.waitForTimeout(300)
      for (const p of phones) {
        assert.equal(p.snap.tv, tv)
        assert(p.snap.me)
        const clips = await p.locator('#actions button').evaluateAll((nodes) =>
          nodes
            .filter((n) => {
              const r = n.getBoundingClientRect()
              return (
                r.height < 47.9 ||
                r.width < 47.9 ||
                r.y < 0 ||
                r.bottom > 640.1 ||
                r.x < 0 ||
                r.right > 360.1
              )
            })
            .map((n) => n.textContent),
        )
        assert.deepEqual(clips, [], code)
      }
      if (tv) {
        const screen = all.at(-1)
        assert.equal(screen.snap.me, null)
        assert.equal(screen.snap.view.word, undefined)
        assert.equal(await screen.locator('#actions button').count(), 0)
      }
      if (code === 'S01')
        await Promise.all(phones.map((p) => p.getByText('J’ai lu', { exact: true }).tap()))
      await advance('result')
      assert(host.snap.players.every((p) => [0, 1].includes(p.award.gain)))
      await advance('podium')
      await act(host, 'again')
      await wait(host, 'lobby')
      assert(host.snap.players.every((p) => p.gold === 0))
      console.log(code, tv ? 'écran' : 'mobile', 'OK')
    }
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
  server.kill()
}
