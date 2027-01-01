import { chromium } from 'playwright'
import { createServer } from 'vite'
import { games } from '../games/solo.js'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const server = await createServer({
  configFile: false,
  server: { port: 6157, host: '127.0.0.1' },
  plugins: [
    {
      name: 'solo-check',
      configureServer(v) {
        v.middlewares.use('/solo-check', (req, res) => {
          res.setHeader('content-type', 'text/html')
          res.end(
            '<style>body{margin:0;background:#023} canvas{width:100%;display:block} #ctrl{height:170px;width:100%}button{margin:0}</style><canvas width="960" height="540"></canvas><div id="ctrl"></div>',
          )
        })
      },
    },
  ],
})
await server.listen()
const dir = process.argv[2] || '../scratch/solo'
await mkdir(dir, { recursive: true })
try {
  const page = await browser.newPage({ hasTouch: true })
  const errors = [],
    matrix = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0] + 'solo-check')
  await page.evaluate(async () => {
    window.catalogue = (await import('/games/solo.js')).games
    window.rng = (await import('/rules.js')).rng
    window.players = ['Martin', 'Lou', 'Pierre', 'Sacha', 'Ange', 'Léna', 'Georges', 'Charlie'].map(
      (name, i) => ({
        name,
        id: 'p' + i,
        animal: i,
        color: [
          '#ff735a',
          '#6dd153',
          '#bb96ff',
          '#f2a347',
          '#57cee8',
          '#ff86bc',
          '#ffdf40',
          '#4389ff',
        ][i],
      }),
    )
  })
  for (const code of Object.keys(games)) {
    let expected
    for (const mode of ['mobile', 'tv']) {
      await page.setViewportSize(
        mode === 'tv' ? { width: 960, height: 540 } : { width: 330, height: 470 },
      )
      await page.evaluate(
        ([code, mode]) => {
          const g = catalogue[code],
            id = mode === 'tv' ? null : 'p0',
            canvas = document.querySelector('canvas'),
            el = document.querySelector('#ctrl')
          canvas.dataset.mobile = id ? '1' : '0'
          const c = {
            players,
            scores: Object.fromEntries(players.map((p) => [p.id, 0])),
            state: {},
            random: rng(2026),
            duration: code === 'HELI' ? 38 : 45,
            t: 0,
            dt: 0.05,
            bots: players.map((p) => p.id).filter((p) => p !== 'p0'),
          }
          g.init(c)
          if (id) window.calls = []
          window.events = []
          const sampleAt = { I03: 1, I04: 2, I05: 4.5, I08: 2, I10: 28.5 }[code] || 12
          function draw() {
            const v = JSON.parse(JSON.stringify(g.view(c, id)))
            g.render(canvas, v, players, id, c.t)
            if (id)
              g.controls(el, v, players, id, (a) => {
                calls.push(a)
                g.input(c, id, a)
              })
          }
          function run(until) {
            while (c.t < until) {
              c.t = Math.round((c.t + c.dt) * 100) / 100
              g.tick(c)
              const row = JSON.stringify(c.scores)
              if (events.at(-1)?.[1] !== row) events.push([c.t, row])
              if (Math.round(c.t * 20) % 20 === 0) draw()
            }
            draw()
          }
          run(sampleAt)
          window.before = JSON.stringify(c.state.p.p0)
          window.verify = () => {
            if (!id) for (const a of calls) g.input(c, 'p0', a)
            const changed = before !== JSON.stringify(c.state.p.p0)
            run(c.duration)
            return { changed, events, t: sampleAt, actions: calls, final: JSON.stringify(c.state) }
          }
        },
        [code, mode],
      )
      await page.screenshot({ path: dir + '/' + code + '-' + mode + '.png' })
      if (mode === 'mobile') {
        assert.equal(await page.evaluate(() => document.querySelector('canvas').height), 600)
        await page.touchscreen.tap(81, 391)
        assert.ok(await page.evaluate(() => calls.length), code + ' : commande absente')
        const count = await page.evaluate(() => calls.length)
        await page.touchscreen.tap(204, 159)
        assert.ok(
          (await page.evaluate(() => calls.length)) > count,
          code + ' : toucher direct absent',
        )
        if (['I01', 'I04', 'I09', 'I10', 'HELI'].includes(code)) {
          await page.mouse.move(254, 128)
          await page.mouse.down()
          await page.mouse.move(68, 220, { steps: 6 })
          if (code === 'I04') {
            const shot = await page.evaluate(() => document.querySelector('canvas').previewShot)
            assert.ok(shot[0] > 0.8 && shot[1] < 0)
          }
          await page.mouse.up()
        }
      }
      const result = await page.evaluate(() => verify())
      assert.ok(result.changed, code + ' : geste sans effet')
      if (mode === 'mobile') expected = result
      else {
        assert.deepEqual(result, expected, code + ' : la simulation diffère selon l’écran')
        matrix.push({
          code,
          seed: 2026,
          players: 8,
          at: result.t,
          actions: result.actions,
          scoreChanges: result.events.length,
          finalScores: JSON.parse(result.events.at(-1)[1]),
          mobile: true,
          tv: true,
          replayIdentical: true,
        })
      }
    }
  }
  assert.deepEqual(errors, [])
  await writeFile(
    dir + '/matrix.json',
    JSON.stringify({ browser: browser.version(), matrix }, null, 2),
  )
  console.log(
    '11 défis, 22 rendus, 22 touchers, 5 glissements et 11 relectures identiques dans Chromium',
  )
} finally {
  await browser.close()
  await server.close()
}
