import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { startScenes, actScene, sceneView, finishScenes, tickScenes } from '../games/adventure.js'
import { encounters, duels } from '../games/adventure-data.js'
import { plans, casino } from '../games/adventure-port.js'
import { pets } from '../games/adventure-sites.js'
import { secrets, merchants } from '../games/catalog.js'

const dir = process.argv[2]
if (dir) await mkdir(dir, { recursive: true })
const all = [
  ...encounters,
  ...duels,
  ...plans,
  ...casino,
  ...pets,
  ...secrets,
  ...merchants.map((_, i) => ({ id: 'M0' + (i + 1) })),
  ...[1, 3, 4, 5, 6].map((i) => ({ id: 'P0' + i })),
].map((x) => x.id)
assert.equal(new Set(all).size, all.length)
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const checks = []
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 }, hasTouch: true })
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><html><meta charset="utf-8"><link rel="stylesheet" href="/style.css"><main class="phone explore"><section id="actions"></section></main></html>',
      })
    if (['/style.css', '/games/adventure-ui.js'].includes(path))
      return route.fulfill({
        contentType: path.endsWith('js') ? 'application/javascript' : 'text/css',
        body: await readFile('.' + path),
      })
    return route.abort()
  })
  await page.goto('http://check.test/')
  await page.evaluate(async () => {
    window.showScene = (await import('/games/adventure-ui.js')).showScene
    window.render = (s) => {
      const el = document.querySelector('#actions')
      window.answer = null
      showScene(el, s, (a) => {
        window.answer = a
      })
      const buttons = [...el.querySelectorAll('button')]
      return {
        height: el.offsetHeight,
        overflow:
          el.scrollWidth > el.clientWidth || buttons.some((b) => b.scrollWidth > b.clientWidth + 1),
        minSize: Math.min(...buttons.map((b) => Math.min(b.offsetHeight, b.offsetWidth))),
      }
    }
  })
  for (const id of all) {
    let seed = 12345
    const players = ['p1', 'p2'].map((id, i) => ({
      id,
      name: ['Christophe', 'Marguerite'][i],
      gold: 32,
      bank: 5,
      item: ['Inversion de gravité', 'Perroquet mécanique'][i],
      buddy: 'Caméléon',
      flags: { curse: 3 },
      receipt: [],
      mission: 15,
    }))
    const r = {
      players,
      match: 1,
      serial: 77,
      start: 1000,
      time: 1000,
      deadline: 13000,
      round: 4,
      rounds: 12,
      world: {
        quest: { name: 'Pierre', progress: 1, goal: 3 },
        nextDanger: 'Orage',
        nextMerchant: 6,
        mineGuaranteed: true,
        volcanoVisits: 2,
        buildings: [],
        fog: [{ id: 'L06', place: 'grotte' }],
      },
      results: { p1: { gain: 2 }, p2: { gain: 2 } },
      islandRandom: () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32,
    }
    startScenes(r, [{ id, players: /^[DP]/.test(id) ? ['p1', 'p2'] : ['p1'], place: 'plage' }])
    const metrics = []
    for (let i = 0; i < 6; i++) {
      const v = sceneView(r, players[0])
      const m = await page.evaluate((s) => render(s), { scene: v, players, world: r.world })
      metrics.push(m)
      if (m.overflow || m.height > 270 || m.minSize < 48) console.log(id, i, m)
      if (!i && dir && ['M01', 'L06', 'D01', 'K01', 'R07', 'C01'].includes(id))
        await page.locator('#actions').screenshot({ path: dir + '/' + id + '.png' })
      const button = v.actions.find((x) => !x.disabled)
      if (!button) break
      await page.locator('[data-scene-key="' + button.key + '"]').tap()
      const a = await page.evaluate(() => answer)
      assert.ok(a, id + ' : aucune commande')
      assert.ok(actScene(r, players[0], a), id + ' : entrée rejetée')
      assert.ok(!actScene(r, players[0], a), id + ' : rejeu accepté')
      r.time += 650
      tickScenes(r)
    }
    finishScenes(r)
    const after = players.map((p) => p.gold)
    finishScenes(r)
    assert.deepEqual(
      players.map((p) => p.gold),
      after,
    )
    assert.ok(r.scenes[0].done && r.world.scenes[0].done, id)
    await page.evaluate((s) => render(s), { scene: null, players, world: r.world })
    const n = await page.locator('button').count()
    assert.equal(n, 0, id + ' : touche privée côté spectateur')
    checks.push({
      id,
      steps: metrics.length,
      peak: Math.max(...metrics.map((m) => m.height)),
      overflow: metrics.some((m) => m.overflow),
      tooSmall: metrics.some((m) => m.minSize < 48),
    })
  }
  if (dir)
    await writeFile(
      dir + '/adventure.json',
      JSON.stringify({ browser: browser.version(), checks }, null, 2),
    )
  assert.deepEqual(
    checks.filter((x) => x.peak > 270 || x.overflow || x.tooSmall),
    [],
  )
  console.log(
    checks.length +
      ' scènes • entrées tactiles Chromium, 360 × 640, commande privée et vue spectateur',
  )
} finally {
  await browser.close()
}
