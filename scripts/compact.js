import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: 3390, LAB: '1' },
})
await once(server.stdout, 'data')
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu', '--no-sandbox'],
})
try {
  const p = await b.newPage({ viewport: { width: 320, height: 568 }, hasTouch: true })
  p.setDefaultTimeout(7500)
  const tap = (a) => p.tap('[data-a=' + a + ']')
  const lab = (o) => p.evaluate((opts) => postMessage({ lab: true, ...opts }, location.origin), o)
  const wait = (phase) => p.waitForSelector('main.' + phase)
  const inspect = async (phase) => {
    await p.waitForTimeout(300)
    const rect = await p.evaluate(() => {
      const scene = document.querySelector('.scene').getBoundingClientRect()
      const rows = [...document.querySelectorAll('main button, main .join, main .rank')]
        .filter((e) => e.offsetWidth)
        .map((e) => {
          if (e.closest('#details,#people')) e.scrollIntoView({ block: 'nearest' })
          const { top, left, width, height, bottom, right } = e.getBoundingClientRect()
          return [e.dataset.a || e.className, left, top, width, height, right, bottom]
        })
      for (const list of document.querySelectorAll('#details,#people')) list.scrollTop = 0
      return [
        scene.width,
        scene.height,
        rows.filter(
          ([a, x, y, w, h, r, b]) =>
            x < 0 ||
            y < 0 ||
            r > innerWidth + 0.5 ||
            b > innerHeight + 0.5 ||
            w < 47.9 ||
            (h < 47.9 && !['rank', 'join'].includes(a)),
        ),
      ]
    })
    console.log(phase, JSON.stringify(rect))
    await p.screenshot({
      path: (process.env.CAPTURE || '../scratch') + '/compact-' + phase + '.png',
    })
    assert(rect[1] >= (phase.startsWith('choice') || phase.startsWith('announce') ? 228 : 84))
    assert.deepEqual(rect[2], [])
  }
  await p.goto('http://127.0.0.1:3390/?lite=1&seed=37&game=C03')
  await tap('new')
  await p.fill('#name', 'Clémentines')
  await p.tap('form .go')
  await wait('lobby')
  await lab({ speed: 0 })
  for (let i = 1; i < 8; i++) {
    await tap('bot')
    await p.waitForSelector('[data-a=kickp' + (i + 1) + ']')
  }
  await inspect('lobby')
  await tap('begin')
  await wait('intro')
  for (const phase of [
    'announce',
    'choice',
    'lock',
    'reveal',
    'loot',
    'demo',
    'count',
    'play',
    'result',
    'evolve',
    'announce',
    'choice',
    'lock',
    'reveal',
    'loot',
    'demo',
    'count',
    'play',
    'result',
    'podium',
  ]) {
    await lab(
      phase === 'announce' && (await p.locator('main.evolve').count())
        ? { final: true }
        : { next: true },
    )
    await wait(phase)
    if (['announce', 'choice', 'play', 'podium'].includes(phase))
      await inspect(phase + (await p.locator('#title').innerText()).slice(0, 3).replaceAll(' ', ''))
  }
  await tap('again')
  await wait('lobby')
} finally {
  await b.close()
  server.kill()
}
