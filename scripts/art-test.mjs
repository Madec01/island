import { controls } from './art-ui.mjs'
import { showcase } from './art-scene.mjs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dest = process.env.DEST || 'art/checks'
const lite = process.env.LITE === '1'
await mkdir(dest, { recursive: true })
const app = await createServer({
  configFile: false,
  optimizeDeps: {
    include: [
      'three',
      'three/addons/loaders/GLTFLoader.js',
      'three/addons/utils/BufferGeometryUtils.js',
    ],
  },
  server: {
    host: '127.0.0.1',
    port: Number(process.env.ART_PORT || 6112),
    strictPort: true,
    hmr: false,
  },
  plugins: [
    {
      name: 'art',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!req.url.startsWith('/proof?')) return next()
          res.setHeader('content-type', 'text/html;charset=utf-8')
          res.end(
            '<link rel="icon" href="data:,"><meta name="viewport" content="width=device-width"><body style="margin:0;background:#143045"><section style="position:relative"><canvas width="960" height="540"></canvas></section></body>',
          )
        })
      },
    },
  ],
})
await app.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: lite
    ? ['--disable-gpu']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-accelerated-2d-canvas'],
})
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => console.log(e.text()))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await p.goto(app.resolvedUrls.local[0] + 'proof?lite=' + Number(lite))
  await p.evaluate(async () => {
    await import('/node_modules/@fontsource/lilita-one/index.css')
    const { draw3D, paintModel } = await import('/art/activities.js')
    const { avatar } = await import('/games/common.js')
    const { helicopter, coconut } = await import('/games/solo-draw.js')
    const { fin, crystal, flyingSaucer, crate, craft } = await import('/games/crew-art.js')
    window.el = document.querySelector('canvas')
    const c = el.getContext('2d')
    const players = ['Nora', 'Micka', 'Lora', 'Marie', 'Sami', 'Tessa', 'Manu', 'Martin'].map(
      (name, animal) => ({
        name,
        animal,
        id: 'p' + animal,
        gold: 5,
        color: [
          '#f57d76',
          '#47da8c',
          '#559ddd',
          '#ffb755',
          '#25c8df',
          '#fa7155',
          '#b695e7',
          '#44ccab',
        ][animal],
      }),
    )
    window.s = { game: 'S01', phase: 'play', version: 2, players, view: { stage: 'talk' } }
    el.camp = null
    window.step = (t = 1) => {
      c.clearRect(0, 0, 960, 540)
      draw3D(el, s, t)
      c.fillStyle = '#10536d'
      c.fillRect(0, 0, 960, 540)
      helicopter(c, t)
      coconut(c, 89, 65, 79, 1, t)
      crate(c, 234, 65, 62)
      craft(c, 807, 132, t)
      fin(c, 102, 244, -1, t)
      crystal(c, 267, 237, t)
      flyingSaucer(c, 459, 225, t)
      paintModel(c, 'B02', 620, 244, 166)
      players.forEach((q, i) => avatar(c, q, 60 + i * 120, 425, 110))
      for (let i = 0; i < 9; i++) paintModel(c, 'A0' + (i + 1), 65 + i * 96, 503, 65)
    }
    step()
  })
  if (lite) {
    await p.waitForTimeout(350)
    await p.evaluate(() => step(2.3))
    assert.equal(await p.evaluate(() => el.dataset.actors), 'lite')
  } else {
    await p.waitForFunction(
      () => {
        step()
        return el.dataset.actors === '3d'
      },
      {},
      { timeout: 90000, polling: 150 },
    )
    await p.waitForTimeout(250)
    const images = []
    for (const t of [1.15, 2.3]) {
      await p.waitForTimeout(75)
      images.push(
        await p.evaluate((t) => {
          step(t)
          const actor = document.createElement('canvas')
          actor.width = actor.height = 108
          const c = actor.getContext('2d')
          c.translate(54, 54)
          if (!el.drawPawn?.(c, s.players[0], 108)) throw Error('Pas de figurine WebGL')
          return actor.toDataURL()
        }, t),
      )
    }
    assert.ok(images[0].length > 3000)
    assert.notEqual(...images)
    await p.screenshot({ path: dest + '/studio.png' })
    console.log('WebGL 2 actif, atelier de figurines')
  }
  await showcase(p, dest)
  await controls(p, dest)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await app.close()
}
