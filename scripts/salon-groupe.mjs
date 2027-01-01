import { chromium } from 'playwright'
import { build } from 'vite'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { games } from '../engine.js'
import assert from 'node:assert/strict'

// Build et serveur isolés pour pouvoir jouer sur le port habituel pendant la recette.
const work = await mkdtemp(join(tmpdir(), 'derive-groupe-'))
const port = Number(process.env.CREW_PORT || 3389)
const base = 'http://127.0.0.1:' + port + '/'
const out = process.env.CREW_SHOTS
if (out) await mkdir(out, { recursive: true })
const errors = []
let browser, server
async function open(url = '', tv = false) {
  const p = await browser.newPage({
    viewport: tv ? { width: 1280, height: 720 } : { width: 360, height: 640 },
    hasTouch: !tv,
  })
  p.setDefaultTimeout(process.env.ARCADE_GL ? 30000 : 9000)
  await p.addInitScript(() => {
    localStorage.motion = 'off'
  })
  // Keep the board lightweight when five software WebGL contexts run concurrently.
  if (process.env.ARCADE_GL)
    await p.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, opts) {
        return opts?.failIfMajorPerformanceCaveat ? null : context.call(this, type, opts)
      }
    })
  p.inputs = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('response', (r) => {
    if (r.status() > 399) errors.push(r.url())
  })
  p.on('websocket', (w) => {
    w.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.phase) p.snap = m
    })
    w.on('framesent', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.type === 'act') p.inputs.push(m.a)
    })
  })
  await p.goto(base + (process.env.ARCADE_GL ? url.replace('lite=1', 'lite=0') : url))
  return p
}
const act = (p, a) => p.locator('[data-a="' + a + '"]').tap()
const wait = (p, phase) => p.waitForSelector('main.' + phase)
async function enter(p, name) {
  await p.fill('#name', name)
  await p.tap('form .go')
  await wait(p, 'lobby')
}
async function drag(p, b, from = 0.33, to = 0.86) {
  const { x, y, width, height } = await b.boundingBox()
  await p.mouse.move(x + width * 0.5, y + height * from)
  await p.mouse.down()
  await p.mouse.move(x + width * 0.5, y + height * to, { steps: 5 })
  await p.mouse.up()
}
async function check(p, code) {
  const me = p.snap.me.id,
    v = p.snap.view
  assert.equal(p.snap.game, code)
  assert.ok(v.hint.length)
  const sizes = await p.locator('#actions button').evaluateAll((nodes) =>
    nodes.map((n) => {
      const { x, y, width, height } = n.getBoundingClientRect()
      return [x, y, width, height]
    }),
  )
  assert.ok(sizes.length)
  for (const [x, y, w, h] of sizes)
    assert.ok(
      w >= 47.9 && h >= 47.9 && x >= 0 && y >= 0 && x + w <= 360.1 && y + h <= 640.1,
      code + ' ' + me + ' ' + [x, y, w, h],
    )
  const buttons = p.locator('#actions button:enabled')
  if (!(await buttons.count())) return
  if (code === 'C01') await drag(p, buttons.last(), 0.9, 0.12)
  else if (code === 'E05' || code === 'B03') await drag(p, buttons.first())
  else if (code === 'B04' && p.snap.boss === me) await drag(p, buttons.last())
  else await buttons.first().tap()
  await p.waitForTimeout(80)
  assert.ok(p.inputs.length, code + ' ' + me + ' aucun geste envoyé')
}
async function run(code, withScreen) {
  const host = await open('?game=' + code + '&seed=841&lite=1')
  await act(host, 'new')
  await enter(host, 'Martin')
  const lab = (opts) =>
    host.evaluate((o) => postMessage({ lab: true, ...o }, location.origin), opts)
  await lab({ speed: 0 })
  const phones = [
    host,
    ...(await Promise.all(
      ['Jade', 'Sacha', 'Lou'].map(async (name) => {
        const p = await open('?code=' + host.snap.code + '&lite=1')
        await enter(p, name)
        return p
      }),
    )),
  ]
  let tv
  if (withScreen) {
    await act(host, 'pair')
    await host.waitForFunction(() =>
      document.querySelector('[data-a=pair]').textContent.includes('TV ·'),
    )
    tv = await open('tv.html?lite=1', true)
    await tv.fill('#code', host.snap.pair)
    await tv.click('form .go')
    await wait(tv, 'lobby')
  }
  await act(host, 'begin')
  await wait(host, 'intro')
  for (const phase of ['announce', 'choice', 'lock', 'reveal', 'loot', 'demo', 'count', 'play']) {
    await lab(phase === 'announce' && code === 'HELI' ? { final: true } : { next: true })
    await wait(host, phase)
  }
  const pages = tv ? [tv, ...phones] : phones
  await Promise.all(pages.map((p) => wait(p, 'play')))
  await lab({ step: { F02: 22, I05: 4.5, I10: 12.5, HELI: 8 }[code] || 1.75 })
  await host.waitForTimeout(350)
  for (const p of phones) {
    assert.equal(p.snap.tv, withScreen)
    assert(p.snap.me)
    assert.deepEqual(
      await p
        .locator('main canvas')
        .first()
        .evaluate((c) => [c.width, c.height]),
      [660, 600],
      code,
    )
  }
  if (tv) {
    assert.equal(tv.snap.me, null)
    assert.equal(tv.snap.game, code)
    for (const key of [
      'pick',
      'codes',
      'pirate',
      'place',
      'orders',
      'send',
      'options',
      'actions',
      'msg',
      'radio',
    ])
      assert.ok(!(key in tv.snap.view), code + ' fuite ' + key)
  }
  const shared = tv || host
  if (['I11', 'I12'].includes(code)) {
    const backend = process.env.ARCADE_GL ? 'webgl' : 'lite'
    await Promise.all(pages.map((p) => p.waitForSelector('canvas[data-arcade="' + backend + '"]')))
  }
  if (out)
    await Promise.all(
      pages.map((p, i) =>
        p.screenshot({ path: join(out, (tv ? 'pc-' : 'mobile-') + code + '-' + i + '.png') }),
      ),
    )
  const water = shared.snap.view.water
  await Promise.all(phones.map((p) => check(p, code)))
  const inputs = phones.flatMap((p) => p.inputs)
  assert.ok(inputs.length)
  await lab({ step: 0.5 })
  await host.waitForTimeout(300)
  if (code === 'F01') assert.equal(shared.snap.view.ready, 4)
  if (code === 'F02') assert.equal(shared.snap.view.count, 4)
  if (code === 'C01') assert.ok(shared.snap.view.water < water - 5)
  if (code === 'E01') assert.ok(shared.snap.view.groups.every((r) => r.dist > 0))
  if (code === 'B02') assert.deepEqual(shared.snap.view.zones, [0])
  if (code === 'C03') assert.ok(phones.every((p) => p.snap.view.msg != null))
  await lab({ next: true })
  await Promise.all(pages.map((p) => wait(p, 'result')))
  for (const p of shared.snap.players) assert.ok(Number.isFinite(p.award.gain))
  console.log(
    code,
    inputs.length,
    'messages de commande transmis, résultat affiché sur',
    pages.length,
    'écrans',
  )
  await Promise.all(pages.map((p) => p.close()))
}
try {
  await build({ logLevel: 'error', build: { outDir: join(work, 'dist') } })
  server = spawn(process.execPath, [resolve('server.js')], {
    cwd: work,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      PORT: String(port),
      LAB: '1',
    },
    stdio: 'inherit',
  })
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      ...(process.env.ARCADE_GL
        ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
        : ['--disable-gpu']),
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  })
  for (const code of process.argv.length > 2
    ? process.argv.slice(2)
    : Object.keys(games).filter((k) => !k.startsWith('S')))
    for (const mode of [false, true]) {
      try {
        await run(code, mode)
      } catch (e) {
        console.error(code, mode, e)
        errors.push(code)
        for (const ctx of browser.contexts()) await ctx.close()
      }
    }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server?.kill()
  await rm(work, { recursive: true, force: true })
}
