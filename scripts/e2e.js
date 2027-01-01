import { once } from 'node:events'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { reference } from '../rules.js'
const old = process.env.V1 === '1'
const port = +(process.env.PORT || 3311),
  base = 'http://127.0.0.1:' + port + '/'
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: port, LAB: 1 },
  stdio: ['ignore', 'pipe', 'inherit'],
})
await once(server.stdout, 'data')
server.stdout.pipe(process.stdout)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: [
    '--no-sandbox',
    '--disable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
  ],
})
const errors = [],
  forbidden = []
let standalone = true
async function open(url = '', tv = false) {
  let p = await browser.newPage({
    viewport: tv ? { width: 1280, height: 720 } : { width: 360, height: 640 },
    hasTouch: !tv,
  })
  p.setDefaultTimeout(22000)
  await p.route('**/*', (route) => {
    const url = route.request().url()
    if (url.includes('gstatic.com') || (standalone && /\/(receiver|tv)\.html/.test(url))) {
      forbidden.push(url)
      return route.abort()
    }
    return route.continue()
  })
  if (process.env.LIGHT) await p.addInitScript(() => (localStorage.motion = 'off'))
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('response', (r) => {
    if (r.status() > 399) errors.push(r.url())
  })
  p.inputs = []
  p.on('websocket', (w) =>
    w.on('framesent', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.type === 'act') p.inputs.push(m.a)
    }),
  )
  p.on('websocket', (w) =>
    w.on('framereceived', ({ payload }) => {
      let m = JSON.parse(payload)
      if (m.phase) {
        p.snap = m
        if (standalone && m.tv) errors.push('Écran inattendu')
      }
    }),
  )
  await p.goto(base + url)
  return p
}
const tap = (p, a) => p.locator('[data-a="' + a + '"]').tap()
const wait = (p, phase) => p.waitForSelector('main.' + phase)
async function enter(p, name) {
  await p.fill('#name', name)
  await p.tap('form .go')
  await wait(p, 'lobby')
}
async function shoot(p, title) {
  await p.waitForTimeout(300)
  await p.screenshot({
    path:
      (process.env.DEST ? process.env.DEST + '/' : 'proofs/v2/') +
      (standalone ? 'mobile-' : 'tv-') +
      title +
      '.png',
  })
}
async function run(n, withScreen = false) {
  standalone = !withScreen
  let h = await open('?ref=1&seed=78&lite=1' + (old ? '&v1=1' : '')),
    clients = [h]
  await tap(h, 'new')
  await enter(h, 'Martin')
  const code = h.snap.code
  let lab = (opts) => h.evaluate((o) => postMessage({ lab: true, ...o }, location.origin), opts)
  await lab({ speed: 0 })
  let screen
  if (withScreen) {
    await tap(h, 'pair')
    await h.waitForFunction(() =>
      document.querySelector('[data-a=pair]').textContent.includes('TV ·'),
    )
    screen = await open('tv.html?lite=1', true)
    await screen.fill('#code', h.snap.pair)
    await screen.click('form .go')
    await wait(screen, 'lobby')
  }
  await tap(h, 'invite')
  const invitation = await h.locator('dialog input').inputValue()
  assert.equal(new URL(invitation).searchParams.get('code'), code)
  await tap(h, 'close')
  for (let i = 1; i < n; i++) {
    let p = await open(i === 1 ? '?lite=1' : '?lite=1&code=' + code)
    if (i === 1) {
      await tap(p, 'join')
      await p.fill('#code', code)
    }
    clients.push(p)
    await enter(p, ['', 'Léa', 'Noé', 'Lou', 'Sacha', 'Pierre', 'Jade', 'Mona'][i])
  }
  await lab({ step: 3 })
  await h.waitForTimeout(400)
  if (n === 4) await shoot(screen || h, 'salon')
  await tap(h, 'begin')
  await wait(h, 'intro')
  async function next(phase) {
    await lab({ next: true })
    await wait(h, phase)
  }
  let seen = []
  for (let i = 0; i < 13; i++) {
    await next('announce')
    if (!old && n === 4 && i === 4) {
      assert.equal(h.snap.world.aftermath?.code, 'B02')
      await shoot(screen || h, 'apres-kraken')
    }
    await next('choice')
    if (!old && n === 4 && i === 1) {
      for (const [j, p] of clients.entries()) {
        await tap(p, 'place' + ['grotte', 'jungle', 'jungle', 'plage'][j])
        const offer = ['L06', '', '', 'M01'][j]
        if (offer) {
          if (await p.locator('#offer').count()) await p.selectOption('#offer', offer)
          else await tap(p, 'offer' + offer)
        }
        await tap(p, 'lock')
      }
      await h.waitForTimeout(380)
      assert.equal(h.snap.me.choice.scene, 'L06')
    }
    if (n === 4 && i === 0) {
      for (let j of [0, 1, 2, 3]) {
        let p = clients[j]
        await wait(p, 'choice')
        await tap(p, 'place' + ['volcan', 'volcan', 'grotte', 'plage'][j])
        if (!j) await shoot(p, 'secret')
        await tap(p, 'lock')
      }
      await h.waitForTimeout(350)
      if (screen) {
        assert.equal(screen.snap.me, null)
        assert.deepEqual(screen.snap.results, {})
        assert(!JSON.stringify(screen.snap).includes('mission'))
        await shoot(screen, 'ile')
      }
    }
    await next('lock')
    await next('reveal')
    if (n === 4 && i === 0) {
      assert.deepEqual(
        h.snap.players.map((p) => p.gold),
        [0, 0, 12, 4],
      )
      await lab({ step: 4.48 })
      await h.waitForTimeout(350)
      await shoot(screen || h, 'chute')
    }
    await lab({ next: true })
    await h.waitForSelector('main.explore,main.loot')
    if (!old && n === 4 && i === 1) {
      await Promise.all(clients.map((p) => wait(p, 'explore')))
      assert.deepEqual(
        clients.map((p) => p.snap.scene?.id),
        ['L06', 'D01', 'D01', 'M01'],
      )
      if (screen) assert.equal(screen.snap.scene, null)
      await Promise.all(
        clients.map((p, j) => shoot(p, ['cascade', 'duel', 'duel2', 'marchand'][j])),
      )
      await h.tap('[data-scene-key=try]')
      await h.getByText('Encaisser 14', { exact: true }).tap()
      await h.waitForTimeout(480)
      assert(h.snap.me.flags.deep)
      await shoot(screen || h, 'palier14')
    }
    if (h.snap.phase === 'explore') await next('loot')
    await next('demo')
    await next('count')
    await next('play')
    seen.push(h.snap.game)
    if (!old && n === 4 && i === 2) {
      await Promise.all(clients.map((p) => wait(p, 'play')))
      assert.deepEqual(
        clients.map((p) => p.snap.view.word),
        ['piscine', 'piscine', 'plage', 'piscine'],
      )
      if (screen) assert.equal(screen.snap.view.word, undefined)
      await lab({ step: 22 })
      await h.waitForTimeout(420)
      await clients[2].reload()
      await wait(clients[2], 'play')
      assert.equal(clients[2].snap.view.stage, 'debate')
      await lab({ step: 10 })
      await h.waitForTimeout(450)
      await shoot(screen || h, 'vote')
      await shoot(h, 'bulletin')
      for (const [j, p] of clients.entries())
        await p
          .locator('#actions button')
          .filter({ hasText: j === 2 ? 'Léa' : 'Noé' })
          .first()
          .tap()
      await h.waitForTimeout(400)
      if (screen) assert(!('votes' in screen.snap.view))
      await lab({ step: 5 })
      await h.waitForTimeout(450)
      assert.equal(h.snap.view.stage, 'bluff')
      await clients[2].getByText('piscine', { exact: true }).tap()
      await h.waitForTimeout(400)
      await lab({ step: 4 })
      await h.waitForTimeout(400)
      assert.equal(h.snap.view.stage, 'verdict')
      await shoot(screen || h, 'verdict')
    }
    await Promise.all(
      clients.map(async (p) => {
        await wait(p, 'play')
        assert.equal(p.snap.tv, withScreen)
        assert(p.snap.view.hint)
        assert((await p.locator('#actions button').count()) > 0)
      }),
    )
    if (n === 4 && i === 1) {
      // Un aller simple retardé pour chacun des deux partenaires.
      for (const [client, delay] of [
        [clients[1], 80],
        [clients[2], 240],
      ]) {
        await client.evaluate((delay) => postMessage({ lab: true, delay }, location.origin), delay)
        const before = client.inputs.length
        await client.locator('#actions button').first().tap()
        await client.waitForTimeout(delay + 150)
        assert(client.inputs.length > before)
      }
      await clients[1].evaluate(() => postMessage({ lab: true, delay: 0 }, location.origin))
      await shoot(h, 'duo')
      await lab({ step: 0.6 })
      await h.waitForTimeout(300)
      assert(h.snap.view.groups.some((g) => g.dist > 0))
      console.log('E01 · rames reçues après délais simulés de 80 et 240 ms')
      await clients[2].reload()
      await wait(clients[2], 'play')
      assert.equal(clients[2].snap.me.id, 'p3')
    }
    if (n === 4 && i === (old ? 2 : 3)) {
      const boss = clients.find((p) => p.snap.me.id === h.snap.boss)
      for (const j of [0, 2]) {
        await boss.locator('#actions button').nth(j).tap()
        await h.waitForTimeout(100)
        await lab({ step: 0.1 })
      }
      await h.waitForTimeout(300)
      await lab({ step: 2.4 })
      await h.waitForTimeout(300)
      for (const p of clients) assert.deepEqual(p.snap.view.zones, [0, 2])
      await shoot(screen || h, 'kraken')
      if (screen) {
        const p = clients[1],
          before = h.snap.serial
        await tap(p, 'view')
        await wait(p, 'pad')
        await tap(h, 'view')
        await wait(h, 'pad')
        await tap(h, 'view')
        assert(!(await h.locator('main.pad').count()))
        await p.evaluate(() => (window.control = document.querySelector('#actions button')))
        await screen.close()
        await p.waitForFunction(
          () => !document.querySelector('.pad') && !document.querySelector('.has-screen'),
        )
        assert.equal(await p.evaluate(() => window.control.isConnected), true)
        assert.equal(h.snap.serial, before)
        await tap(h, 'settings')
        await tap(h, 'pair')
        await h.waitForFunction(() =>
          document.querySelector('dialog [data-a=pair]').textContent.includes('TV ·'),
        )
        await tap(h, 'close')
        screen = await open('tv.html?lite=1', true)
        await screen.fill('#code', h.snap.pair)
        await screen.click('form .go')
        await wait(screen, 'play')
        await p.waitForSelector('main.has-screen')
        assert.equal(screen.snap.serial, before)
        assert.deepEqual(screen.snap.view.zones, [0, 2])
        await tap(p, 'view')
        await wait(p, 'pad')
        await tap(p, 'view')
        assert(!(await p.locator('main.pad').count()))
        assert.equal(await p.evaluate(() => window.control.isConnected), true)
        await lab({ step: 1 })
        await h.waitForTimeout(320)
        assert.equal(h.snap.view.hits, 2)
        assert.equal(screen.snap.view.hits, 2)
        console.log(
          'Kraken · retrait physique simulé, rattachement, deux bascules indépendantes et contrôles conservés',
        )
      }
    }
    if (screen && i === (old ? 3 : 5)) {
      const p = clients[1]
      await tap(p, 'view')
      await wait(p, 'pad')
      const b = p.locator('#actions button').first(),
        box = await b.boundingBox()
      const x = box.x + box.width * 0.7,
        y = box.y + box.height * 0.7
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move(x - box.width * 0.3, y - box.height * 0.3, { steps: 4 })
      await tap(h, 'settings')
      await tap(h, 'detach')
      await p.waitForFunction(() => !document.querySelector('.has-screen'))
      const count = p.inputs.length
      await p.mouse.up()
      await p.waitForTimeout(200)
      assert.equal(p.inputs.length, count + 1)
      const shot = p.inputs.at(-1)
      assert(
        Math.abs(shot.x - 0.8) < 0.015 && Math.abs(shot.y - 0.695) < 0.015,
        JSON.stringify(shot),
      )
      console.log('I04 · visée conservée et envoi unique après retrait manuel', shot)
      await screen.waitForSelector('#createQr')
      await tap(h, 'settings')
      await tap(h, 'pair')
      await h.waitForFunction(() =>
        document.querySelector('dialog [data-a=pair]').textContent.includes('TV ·'),
      )
      await tap(h, 'close')
      await screen.fill('#code', h.snap.pair)
      await screen.click('form .go')
      await wait(screen, 'play')
      await p.waitForSelector('main.has-screen')
      assert.equal(await p.locator('main.pad').count(), 0)
    }
    if (n === 4 && i === 12) {
      await lab({ step: 11 })
      await h.waitForTimeout(300)
      await shoot(screen || h, 'helicoptere')
    }
    if (n === 4 && i === 0) {
      await h.touchscreen.tap(155, 525)
      await h.waitForTimeout(150)
    }
    await next('result')
    if (screen) {
      await wait(screen, 'result')
      assert.deepEqual(
        screen.snap.players.map((p) => p.award),
        h.snap.players.map((p) => p.award),
      )
    }
    if (i !== 12) await next('evolve')
  }
  await next('podium')
  if (n === 4) {
    assert.deepEqual(seen, [
      ...(old ? reference : 'I01 E01 S01 B02 S05 I04 C03 S07 B03 E04 S11 I06'.split(' ')),
      'HELI',
    ])
    await shoot(screen || h, 'podium')
    await shoot(h, 'classement')
  }
  assert.equal(new Set(seen).size, 13)
  for (let p of h.snap.players) assert.equal(p.gold, p.before + p.chest + p.rescue + p.bonus)
  await tap(h, 'again')
  await wait(h, 'lobby')
  assert(h.snap.players.every((p) => !p.gold))
  assert.equal(h.snap.players.length, n)
  if (screen) {
    await wait(screen, 'lobby')
    await tap(h, 'detach')
    await screen.waitForSelector('#createQr')
    await h.waitForFunction(() => !document.querySelector('.has-screen'))
    assert(!h.snap.tv)
    await screen.close()
  }
  await Promise.all(clients.map((p) => p.close()))
  console.log(
    standalone ? 'Mobiles' : 'Avec TV',
    n,
    'joueurs',
    seen.join(' '),
    'podium et revanche OK',
  )
}
try {
  for (const key of process.argv.length > 2 ? process.argv.slice(2) : ['4', '2', '8', 'tv'])
    await run(key === 'tv' ? 4 : Number(key), key === 'tv')
  assert.deepEqual(forbidden, [])
  console.log('Aucun SDK Cast chargé · aucune page publique dans le parcours mobile')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.kill()
}
