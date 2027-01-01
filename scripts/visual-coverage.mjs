import { chromium } from 'playwright'
import { createServer } from 'vite'
import { games, room, begin, add, tick, project } from '../engine.js'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = process.env.DEST || '/tmp/island-visuals'
await mkdir(dir, { recursive: true })
const lite = process.env.LITE === '1'
const app = await createServer({
  configFile: false,
  server: { hmr: false, host: '127.0.0.1', port: 6162 },
  plugins: [
    {
      name: 'coverage',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!req.url.startsWith('/visual?')) return next()
          res.setHeader('content-type', 'text/html;charset=utf-8')
          res.end('<link rel="icon" href="data:,"><body style="margin:0;background:#124052">')
        })
      },
    },
  ],
})
await app.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto(app.resolvedUrls.local[0] + 'visual?lite=' + Number(lite))
  await page.evaluate(async () => {
    const [{ draw3D }, { games: solo }, { games: crew }, { games: party }] = await Promise.all(
      ['/art/activities.js', '/games/solo.js', '/games/group.js', '/games/social-client.js'].map(
        (x) => import(x),
      ),
    )
    const all = { ...solo, ...crew, ...party }
    window.show = (s, mobile) => {
      if (window.key !== s.game + mobile) {
        window.key = s.game + mobile
        const c = document.createElement('canvas')
        c.width = 960
        c.height = 540
        c.dataset.mobile = mobile ? '1' : '0'
        document.body.replaceChildren(c)
      }
      const c = document.querySelector('canvas'),
        v = s.view
      all[s.game].render(c, v, s.players, s.me?.id || null, v.t)
      if (!['I11', 'I12'].includes(s.game)) draw3D(c, s, v.t)
      return c.dataset.arcade || c.dataset.actors
    }
  })
  for (const code of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(games).sort()) {
    const r = room('TEST', 2)
    for (const name of ['Anna', 'Noé', 'Léo', 'Maya']) add(r, { name })
    r.options.seated = true
    begin(r, 50000, { force: code, seed: 869 })
    if (code === 'HELI') r.round = r.rounds
    for (let i = 0; i < 20 && r.phase !== 'play'; i++) tick(r, r.deadline)
    assert.equal(r.game, code)
    tick(r, r.start + 2750)
    for (const mobile of [false, true]) {
      const s = project(r, mobile ? r.players[0].id : null, r.time)
      const expected = lite ? 'lite' : ['I11', 'I12'].includes(code) ? 'webgl' : '3d'
      await page.waitForFunction(([s, m, k]) => show(s, m) === k, [s, mobile, expected], {
        polling: 100,
        timeout: 16000,
      })
      const data = await page.evaluate(
        async ([s, m]) => {
          for (let i = 0; i < 4; i++) {
            await new Promise((r) => setTimeout(r, 65))
            show(s, m)
          }
          const c = document.querySelector('canvas')
          return [
            c.width,
            c.height,
            c.toDataURL('image/png').split(',')[1],
            c.dataset.arcade || c.dataset.actors,
          ]
        },
        [s, mobile],
      )
      assert.equal(data[3], expected, code)
      assert.deepEqual(data.slice(0, 2), mobile ? [660, 600] : [960, 540])
      await writeFile(
        dir + '/' + code + (mobile ? '-mobile' : '-tv') + '.png',
        Buffer.from(data[2], 'base64'),
      )
    }
    console.log(code, 'OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await app.close()
}
