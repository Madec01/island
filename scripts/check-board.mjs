import { chromium } from 'playwright'
import { createServer } from 'vite'
import { base } from '../rules.js'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.env.DEST || 'proofs/plateau'
await mkdir(dir, { recursive: true })
const vite = await createServer({
  configFile: false,
  plugins: [
    {
      name: 'board-spec',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!req.url.startsWith('/board-spec?')) return next()
          res.setHeader('content-type', 'text/html;charset=utf-8')
          res.end(
            '<link rel="icon" href="data:,"><body style="margin:0"><canvas width="1280" height="720"></canvas></body>',
          )
        })
      },
    },
  ],
  server: {
    hmr: false,
    port: Number(process.env.ART_PORT || 6112),
    host: '127.0.0.1',
    strictPort: true,
  },
})
await vite.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-accelerated-2d-canvas',
  ],
})
try {
  for (const lite of process.env.TOUCH_ONLY ? [1] : [1, 0]) {
    const page = await browser.newPage({
      hasTouch: true,
      viewport: { width: 1280, height: 720 },
    })
    page.on('console', (e) => {
      if (e.type() === 'error') console.warn(e.text())
    })
    page.on('pageerror', console.error)
    const url = new URL('board-spec', vite.resolvedUrls.local[0])
    url.searchParams.set('lite', lite)
    await page.goto(url.href)
    const state = {
      players: ['Nora', 'Lucien', 'Milo', 'Nina', 'Ali', 'Clara', 'Lola', 'Ari'].map((name, i) => ({
        id: i,
        name,
        animal: i,
        color: ['red', 'lime', 'plum', 'orange', 'cyan', 'pink', 'yellow', 'blue'][i],
        gold: 19,
      })),
      phase: 'choice',
      rounds: 12,
      round: 1,
      results: {},
      places: Object.entries({ ...base, sable: 9 }).map(([id, gold], i) => ({
        id,
        gold,
        crack: id === 'volcan',
        name: [
          'Volcan',
          'Grotte',
          'Plage',
          'Jungle',
          'Temple',
          'Épave',
          'Campement',
          'Banc de sable',
        ][i],
      })),
    }
    await page.evaluate(async (s) => {
      await import('/node_modules/@fontsource/lilita-one/index.css')
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (...a) {
        const c = get.apply(this, a)
        if (a[0] === 'webgl2') window.gl = c
        return c
      }
      window.draw = (await import('/board.js')).drawBoard
      window.board = document.querySelector('canvas')
      draw(board, s, 0)
      await document.fonts.ready
    }, state)
    await page.waitForFunction(
      ([s, lite]) => {
        draw(board, s, 0)
        return board.dataset.board === (lite ? 'lite' : '3d')
      },
      [state, lite],
      { timeout: 90000, polling: 150 },
    )
    async function shot(key, t = 3) {
      const mode = await page.evaluate(
        ([s, t]) => {
          draw(board, s, t)
          return board.dataset.board
        },
        [state, t],
      )
      console.log(key, mode)
      await page.screenshot({ path: dir + '/' + key + '-' + mode + '.png' })
      assert.equal(mode, lite ? 'lite' : '3d')
    }
    if (process.env.TOUCH_ONLY) {
      await handheldChecks(page, state)
      await page.close()
      continue
    }
    const sample = structuredClone(state)
    await shot('choix')
    if (lite) {
      state.phase = 'reveal'
      for (let i = 0; i < 8; i++) state.results[i] = { place: 'volcan', fall: true, gain: 0 }
      for (let p of state.places) {
        for (let v of Object.values(state.results)) v.place = p.id
        await page.evaluate((s) => draw(board, s, 2.4), state)
        if (process.env.ALL_GROUPS) await shot(p.id, 2.4)
      }
      for (let v of Object.values(state.results)) v.place = 'volcan'
      await shot('fissure', 2.92)
      await shot('eau', 4.72)
      state.players.length = 4
      state.places.length = 5
      state.results[2] = { place: 'grotte', gain: 12 }
      state.results[3] = { place: 'plage', gain: 4 }
      await shot('envol', 3.89)
      state.phase = 'lobby'
      await page.evaluate((s) => draw(board, s, 0), state)
      await page.waitForTimeout(2900)
      await shot('salon')
      state.phase = 'intro'
      for (let t of [0, 5, 8, 13]) await page.evaluate(([s, t]) => draw(board, s, t), [state, t])
      await shot('partage', 6.4)
      Object.assign(state, {
        phase: 'choice',
        final: true,
        round: 12,
        places: [8, 15, 30].map((gold, i) => ({
          gold,
          name: 'Coffre ' + gold,
          id: ['plage', 'camp', 'epave'][i],
          crack: i === 2,
        })),
      })
      await shot('coffres')
      await handheldChecks(page, sample)
    } else {
      await page.evaluate(() => window.gl.getExtension('WEBGL_lose_context').loseContext())
      await page.waitForTimeout(100)
      assert.equal(
        await page.evaluate((s) => {
          draw(board, s, 4)
          return board.dataset.board
        }, state),
        'lite',
      )
      console.log('Repli WebGL confirmé')
    }
    await page.close()
  }
} finally {
  await browser.close()
  await vite.close()
}
async function handheldChecks(page, source) {
  const s = structuredClone(source)
  s.me = { id: 0, ready: false }
  await page.setViewportSize({ width: 360, height: 640 })
  await page.evaluate(async () => {
    await import('/style.css')
    const box = document.createElement('section')
    box.className = 'scene'
    document.body.append(box)
    box.append(board)
    board.dataset.mobile = '1'
    window.picks = []
    board.onPlace = (id) => {
      picks.push(id)
      board.dataset.selected = id
    }
  })
  const draw = (w, h, t = 2.9) =>
    page.evaluate(
      ([s, w, h, t]) => {
        board.parentNode.style.cssText = 'position:relative;width:' + w + 'px;height:' + h + 'px'
        window.draw(board, s, t)
      },
      [s, w, h, t],
    )
  const shot = async (name) =>
    page.locator('.scene').screenshot({ path: dir + '/portrait-' + name + '.png' })
  async function check(w, h) {
    await draw(w, h)
    const sizes = await page.evaluate(() =>
      [...document.querySelectorAll('button[data-place]')].map((b) => {
        const r = b.getBoundingClientRect()
        return { x: r.x, y: r.y, w: r.width, h: r.height }
      }),
    )
    assert.equal(sizes.length, s.places.length)
    for (let i = 0; i < sizes.length; i++) {
      const a = sizes[i]
      assert(
        a.w >= 48 && a.h >= 48 && a.x >= 0 && a.y >= 0 && a.x + a.w <= w + 1 && a.y + a.h <= h + 1,
        JSON.stringify({ w, h, a }),
      )
      for (const b of sizes.slice(i + 1))
        assert(
          a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
          'Recouvrement',
        )
      await page.touchscreen.tap(a.x + a.w / 2, a.y + a.h / 2)
    }
    assert.deepEqual(
      await page.evaluate(() => picks.splice(0)),
      s.places.map((p) => p.id),
    )
    await draw(w, h)
    assert.equal(await page.locator('[aria-pressed=true]').count(), 1)
  }
  await check(330, 340)
  await page.waitForTimeout(350)
  await draw(330, 340)
  await shot('huit')
  await check(300, 228)
  await shot('paysage')
  s.places.pop()
  s.places[s.places.findIndex((p) => p.id === 'camp')] = {
    id: 'pirate',
    name: 'Pirate',
    gold: 22,
    crack: true,
  }
  await check(330, 340)
  await shot('pirate')
  s.players.length = 4
  s.places.length = 5
  await check(330, 340)
  await shot('quatre')
  s.me.ready = true
  await draw(330, 340)
  assert.equal(await page.locator('button').count(), 0)
  s.phase = 'reveal'
  for (let i = 0; i < 4; i++)
    s.results[i] = {
      place: ['volcan', 'volcan', 'grotte', 'plage'][i],
      gain: [0, 0, 12, 4][i],
      fall: i < 2,
    }
  for (const [name, t] of [
    ['fissure', 2.8],
    ['envol', 3.85],
    ['impact', 4.67],
    ['butin', 5.6],
  ]) {
    await draw(330, 430, t)
    await shot(name)
  }
  s.phase = 'choice'
  s.final = true
  s.round = 12
  s.me.ready = false
  s.places = [8, 15, 30].map((gold, i) => ({
    gold,
    name: 'Coffre ' + gold,
    id: ['plage', 'camp', 'epave'][i],
    crack: i === 2,
  }))
  await check(330, 340)
  await shot('coffres')
  // A direct tap on the chest below its label is also valid.
  await page.touchscreen.tap(165, 196)
  assert.deepEqual(await page.evaluate(() => picks.splice(0)), ['camp'])
  s.me = null
  await draw(330, 340)
  assert.equal(await page.locator('button').count(), 0)
  s.phase = 'lobby'
  s.places = []
  s.final = false
  s.round = 0
  await draw(330, 230)
  await page.waitForTimeout(2900)
  await draw(330, 230)
  await shot('salon')
  console.log('Portrait, rotation, 48 px, appuis et rôles vérifiés')
}
