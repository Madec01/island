import { chromium } from 'playwright'
import { createServer } from 'vite'
import { games } from '../games/group.js'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const server = await createServer({
  configFile: false,
  server: { port: 6197, host: '127.0.0.1' },
  plugins: [
    {
      name: 'crew-check',
      configureServer(v) {
        v.middlewares.use('/crew-check', (req, res) => {
          res.setHeader('content-type', 'text/html')
          res.end(
            '<style>body{margin:0;background:#023} canvas{width:100%;display:block;object-fit:contain} #ctrl{height:160px;width:100%}button{margin:0}</style><canvas width="960" height="540"></canvas><div id="ctrl"></div>',
          )
        })
      },
    },
  ],
})
await server.listen()
const dir = process.argv[2] || '../scratch/group'
await mkdir(dir, { recursive: true })
try {
  const page = await browser.newPage({ hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0] + 'crew-check')
  await page.evaluate(async () => {
    window.catalogue = (await import('/games/group.js')).games
    window.setup = (await import('/scripts/crew-balance.js')).setup
  })
  let gestures = 0,
    direct = 0
  for (const code of Object.keys(games)) {
    for (const mode of ['tv', 'p0', 'p1']) {
      await page.setViewportSize(
        mode === 'tv' ? { width: 960, height: 540 } : { width: 330, height: 460 },
      )
      const found = await page.evaluate(
        ([code, mode]) => {
          const g = catalogue[code],
            id = mode === 'tv' ? null : mode,
            canvas = document.querySelector('canvas'),
            el = document.querySelector('#ctrl')
          const c = setup(code, 8, 7)
          canvas.dataset.mobile = id ? '1' : '0'
          window.prepared = { c, g, canvas, el, id }
          el.replaceChildren()
          window.calls = []
          let sample = false
          for (let i = 0; i < 900; i++) {
            if (i % 20 === 0) {
              const v = JSON.parse(JSON.stringify(g.view(c, id)))
              g.render(canvas, v, c.players, id, c.t)
              if (id)
                g.controls(el, v, c.players, id, (a) => {
                  calls.push(a)
                  g.input(c, id, a)
                })
              if (
                i >= (['E02', 'E03'].includes(code) ? 0 : 40) &&
                (!id || el.querySelector('button:enabled'))
              ) {
                sample = true
                break
              }
            }
            c.t = (i + 1) / 20
            g.tick(c)
          }
          return sample
        },
        [code, mode],
      )
      await page.screenshot({ path: dir + '/' + code + '-' + mode + '.png' })
      if (mode !== 'tv' && found) {
        const b = page.locator('button:enabled').first()
        if (code === 'F02') {
          const secret = await page.evaluate(() => prepared.g.view(prepared.c, prepared.id).card)
          assert.ok(secret)
          const box = await b.boundingBox()
          const hidden = await b.innerText()
          assert.ok(!hidden.includes(secret))
          await page.mouse.move(box.x + 35, box.y + 35)
          await page.mouse.down()
          assert.equal(await b.innerText(), secret)
          await page.mouse.up()
          assert.equal(await b.innerText(), hidden)
          assert.equal(await page.evaluate(() => calls.length), 0)
        } else {
          await b.tap()
          assert.ok(await page.evaluate(() => calls.length), code + ' : geste tactile absent')
        }
        assert.deepEqual(
          await page.evaluate(() => [prepared.canvas.width, prepared.canvas.height]),
          [660, 600],
        )
        const target = {
          E01: 'row',
          E02: mode === 'p1' ? 'put' : null,
          E03: mode === 'p0' ? 'put' : null,
          E04: 'drag',
          E05: 'drag',
          B01: 'drag',
          B02: 'zone',
          B03: 'drag',
          B04: 'drag',
          C01: 'patch',
          C02: 'step',
        }[code]
        if (target) {
          direct++
          await page.evaluate(() => {
            calls.length = 0
          })
          await page.touchscreen.tap(code === 'E03' ? 76 : 165, code === 'E02' ? 176 : 135)
          assert.ok(
            await page.evaluate((k) => calls.some((a) => a.k === k), target),
            code + ' : geste direct absent pour ' + mode,
          )
        }
        gestures++
      }
    }
  }
  // Deuxième passe avec la vraie feuille de style du jeu. Chaque siège conserve
  // ses propres éléments entre deux instants de la même épreuve.
  await page.setViewportSize({ width: 360, height: 640 })
  await page.addStyleTag({ url: '/style.css' })
  await page.evaluate(async () => {
    await import('/node_modules/@fontsource/fredoka/latin-700.css')
    await import('/node_modules/@fontsource/lilita-one/latin-400.css')
    await document.fonts.ready
    window.mount = () => {
      document.body.innerHTML =
        '<main class="phone challenge play"><header><h2 id="title"></h2><b id="time"></b><button class="settings">⚙</button></header><section class="scene"><canvas data-mobile="1"></canvas></section><div id="brief"></div><div id="viewSwitch"></div><section id="actions"></section></main>'
    }
    window.draw = (code, c, id, pad) => {
      const g = catalogue[code],
        main = document.querySelector('main')
      const v = JSON.parse(JSON.stringify(g.view(c, id)))
      main.classList.toggle('pad', pad)
      main.classList.toggle('has-screen', pad)
      document.querySelector('#viewSwitch').innerHTML = pad
        ? '<button class="viewToggle">Jouer sur mon téléphone</button>'
        : ''
      document.querySelector('#brief').textContent = v.hint
      document.querySelector('#title').textContent = g.title
      document.querySelector('#time').textContent = Math.ceil(c.duration - c.t) + ' s'
      const el = document.querySelector('#actions'),
        scene = document.querySelector('.scene canvas')
      g.controls(el, v, c.players, id, (a) => {
        calls.push(a)
        g.input(c, id, a)
      })
      g.render(scene, v, c.players, id, c.t)
      const rect = scene.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) throw Error(code + ' ' + id + ' scène invisible')
      for (const b of el.querySelectorAll('button')) {
        const r = b.getBoundingClientRect()
        if (
          r.x < -0.01 ||
          r.right > 360.1 ||
          r.y < 0 ||
          r.bottom > 640.1 ||
          r.height < 47.9 ||
          r.width < 47.9
        )
          throw Error(code + ' ' + id + ' contrôle hors limites ' + JSON.stringify(r))
      }
      return v
    }
  })
  let roleViews = 0
  for (const code of Object.keys(games)) {
    roleViews += await page.evaluate((code) => {
      let count = 0
      for (let seat = 0; seat < 8; seat++) {
        mount()
        const id = 'p' + seat,
          c = setup(code, 8, 7),
          g = catalogue[code]
        if (code === 'F02') c.bots = []
        const stages = new Set()
        for (const time of [0, 2.3, 3.2, 7.5, 14, 19.4, 21, 23, 28, 30, 34, 37, 42.5, 45]) {
          while (c.t < time - 0.001) {
            c.t = Math.round((c.t + 0.05) * 20) / 20
            g.tick(c)
          }
          const before = JSON.stringify(c.scores)
          const full = draw(code, c, id, false)
          const controls = document.querySelector('#actions').firstChild
          const pad = draw(code, c, id, true)
          if (controls !== document.querySelector('#actions').firstChild)
            throw Error('Contrôles remplacés lors du changement de mode')
          if (JSON.stringify(full) !== JSON.stringify(pad) || JSON.stringify(c.scores) !== before)
            throw Error('Mutation par affichage ' + code)
          if (
            code === 'F02' &&
            full.stage !== 'end' &&
            !full.options &&
            document.body.innerText.includes(c.state.place)
          )
            throw Error('Carte visible sans appui')
          if (
            code === 'F02' &&
            full.stage === 'end' &&
            !document.body.innerText.includes(c.state.place)
          )
            throw Error('Verdict manquant')
          if (full.stage) stages.add(full.stage)
          count += 2
        }
        if (code === 'F02' && stages.size !== 5) throw Error('Étape pirate manquante')
      }
      return count
    }, code)
  }
  console.log(
    roleViews +
      ' vues vérifiées en 360 × 640 • huit sièges, deux modes, quatorze instants par défi',
  )
  for (const [code, id, time, tag] of [
    ['E01', 'p0', 1.75, 'duo'],
    ['E02', 'p0', 0, 'chef'],
    ['E03', 'p0', 0, 'bombe'],
    ['E03', 'p1', 0, 'guide'],
    ['E04', 'p1', 2.35, 'vol'],
    ['E05', 'p1', 0.25, 'grue'],
    ['B01', 'p1', 0.35, 'charge'],
    ['B02', 'p0', 2.3, 'kraken'],
    ['B03', 'p0', 0.35, 'lave'],
    ['B04', 'p0', 2, 'rayon'],
    ['C01', 'p0', 1.8, 'fuites'],
    ['C02', 'p1', 5.3, 'vent'],
    ['C03', 'p1', 4, 'fusee'],
    ['F01', 'p1', 19.75, 'pacte'],
    ['F02', 'p1', 3, 'prive'],
    ['F02', 'p1', 22, 'vote'],
    ['F02', 'p1', 44, 'verdict'],
  ]) {
    await page.evaluate(
      ([code, id, time]) => {
        mount()
        const c = setup(code, 8, 7)
        while (c.t < time - 0.001) {
          c.t = Math.round((c.t + 0.05) * 20) / 20
          catalogue[code].tick(c)
        }
        draw(code, c, id, false)
      },
      [code, id, time],
    )
    await page.screenshot({ path: dir + '/' + code + '-' + tag + '.png' })
  }
  // Le doigt reste appuyé pendant l'association puis la perte d'un écran.
  await page.evaluate(() => {
    mount()
    window.hold = setup('B04', 8, 7)
    hold.bots = []
    draw('B04', hold, 'p0', false)
  })
  const padBox = await page.locator('#actions button').boundingBox()
  await page.mouse.move(padBox.x + 80, padBox.y + 80)
  await page.mouse.down()
  await page.evaluate(() => {
    if (!hold.state.pub.beam) throw Error('Aspiration absente')
    for (const on of [true, false]) {
      for (let i = 0; i < 6; i++) {
        hold.t += 0.05
        catalogue.B04.tick(hold)
      }
      draw('B04', hold, 'p0', on)
      if (!hold.state.pub.beam) throw Error('Aspiration interrompue')
    }
  })
  await page.mouse.up()
  assert.equal(await page.evaluate(() => hold.state.pub.beam), false)
  await page.evaluate(() => {
    mount()
    window.secret = setup('F02', 8, 7)
    secret.bots = []
    draw('F02', secret, secret.state.pirate, false)
  })
  const secretButton = page.locator('#actions button').first()
  const secretBox = await secretButton.boundingBox()
  await page.mouse.move(secretBox.x + 60, secretBox.y + 60)
  await page.mouse.down()
  assert.match(await secretButton.innerText(), /Pirate/)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.doesNotMatch(await secretButton.innerText(), /Pirate/)
  await page.mouse.up()
  console.log(
    direct +
      ' interventions sur la scène, maintien pendant le changement de mode et carte masquée à la perte du focus',
  )
  assert.deepEqual(errors, [])
  assert.equal(gestures, 28)
  console.log('14 défis, 42 rendus et ' + gestures + ' gestes dans Chromium')
} finally {
  await browser.close()
  await server.close()
}
