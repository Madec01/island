import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { games, duration } from '../games/social.js'
const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { watch: null, hmr: false, host: '127.0.0.1', port: 6110, strictPort: true },
  plugins: [
    {
      name: 'check',
      configureServer(v) {
        v.middlewares.use('/social-check', (req, res) => {
          res.setHeader('content-type', 'text/html')
          res.end(
            '<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style.css"><main class="phone play" style="width:330px;padding:0"><canvas data-mobile=1 style="position:static;width:330px;height:300px"></canvas><div id=actions style="height:158px"></div></main>',
          )
        })
      },
    },
  ],
})
await vite.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:6110/social-check')
  await page.evaluate(async () => {
    window.catalogue = (await import('/games/social-client.js')).games
  })
  const touch = await page.context().newCDPSession(page)
  const players = ['Martin', 'Séverine', 'Thomas', 'Gabriel', 'Zoé', 'Léo', 'Alix', 'Juliette'].map(
    (name, i) => ({ name, id: 'p' + i, animal: i, color: '#064455' }),
  )
  const button = (text) => page.getByRole('button', { name: text, exact: true })
  async function play(code, count = 4) {
    const c = {
      players: players.slice(0, count),
      t: 0,
      dt: 0.05,
      duration: duration(code, 45, count),
      random: () => 0.35,
      ref: true,
    }
    const g = games[code]
    g.init(c)
    async function show(id) {
      const v = g.view(c, id)
      await page.evaluate(
        ([code, v, ps, id]) => {
          const game = window.catalogue[code]
          window.sent = []
          const el = document.querySelector('#actions'),
            canvas = document.querySelector('canvas')
          canvas.dataset.mobile = id ? '1' : '0'
          game.render(canvas, v, ps, id, v.t)
          if (id) game.controls(el, v, ps, id, (a) => window.sent.push(a))
          else el.replaceChildren()
          if (id)
            for (const b of el.querySelectorAll('button')) {
              if (
                b.offsetHeight < 48 ||
                b.scrollHeight > b.clientHeight + 2 ||
                b.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom + 1
              )
                throw Error([code, v.stage, b.textContent, b.offsetHeight, b.scrollHeight])
            }
        },
        [code, v, c.players, id],
      )
      return v
    }
    async function flush(id) {
      for (const a of await page.evaluate(() => sent.splice(0))) g.input(c, id, a)
    }
    const stages = []
    const tapFirst = () => page.locator('#actions button').first().tap()
    for (let turn = 0; turn < 90 && !c.done && !c.cancelled; turn++) {
      const { stage } = await show(null)
      stages.push(stage)
      for (const { id } of c.players) {
        const v = await show(id)
        if (code === 'S01' && stage === 'read') {
          const b = button('Maintenir pour voir')
          const rect = await b.boundingBox()
          assert.ok(!(await page.content()).includes(v.word))
          await page.mouse.move(rect.x + 4, rect.y + 6)
          await page.mouse.down()
          assert.equal(await button(v.word).textContent(), v.word)
          await page.mouse.up()
          assert.ok(!(await page.content()).includes(v.word))
          await button('J’ai lu').tap()
        }
        if (code === 'S01' && stage === 'vote' && id !== 'p2') await button('Thomas').tap()
        if (code === 'S01' && stage === 'bluff' && id === 'p2') await button('piscine').tap()
        if (process.env.SHOTS && id === 'p0' && stages.indexOf(stage) === turn)
          await page.screenshot({ path: 'scripts/social-check/' + code + '-' + stage + '.png' })
        if (stage === 'number') {
          await page.locator('input').fill('18')
          await button('Valider').tap()
        }
        if (stage === 'vote' && code === 'S02') await tapFirst()
        if (v.canPick && !v.locked) await tapFirst()
        if (stage === 'line') await button(String(+id[1] + 1)).tap()
        if (stage === 'dilemma' && v.performer === id) await tapFirst()
        if (stage === 'observe' && v.detective === id) await tapFirst()
        if (stage === 'taboo' && v.speaker === id) {
          c.t += 0.5
          await button('Trouvé !').tap()
        }
        if (stage === 'map' && !v.witness) {
          const { x, y } = await page.locator('canvas').boundingBox()
          for (const [type, dx, dy] of [
            ['touchStart', 60, 274],
            ['touchMove', 107, 104],
            ['touchEnd', 0, 0],
          ]) {
            await touch.send('Input.dispatchTouchEvent', {
              type,
              touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }],
            })
          }
          assert.deepEqual(await page.evaluate(() => sent), [{ k: 'place', slot: 0, n: 0 }])
        }
        if (stage === 'portrait' && !v.witness) {
          await page.locator('select').first().selectOption('0')
        }
        if (stage === 'barter') {
          if (v.incoming.length) await button('Accepter').tap()
          else await button('Proposer').tap()
        }
        if (stage === 'counting') {
          await button('Je parle !').tap()
          assert.equal((await page.evaluate(() => sent)).length, 1)
        }
        if (stage === 'compose' && v.options) await tapFirst()
        await flush(id)
      }
      c.t = c.state.pub.until
      g.tick(c)
    }
    assert.ok(stages.includes('verdict'))
    if (code === 'S01') assert.equal(c.state.pub.bonus, 2)
    if (code === 'S02') assert.equal(c.state.pub.numbers.p0, 18)
    if (code === 'S06') assert.ok(c.scores.p0 >= 1)
    if (code === 'S11') assert.ok(c.state.serial > 0)
    if (code === 'S16') assert.ok(stages.includes('pick'))
    console.log(code, count, [...new Set(stages)].join(', '))
  }
  if (!process.env.ONLY) await play('S01')
  for (const code of Object.keys(games))
    if (!process.env.ONLY || process.env.ONLY.includes(code)) await play(code, 8)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await vite.close()
}
