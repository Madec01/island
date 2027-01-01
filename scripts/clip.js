import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
let work = await mkdtemp(join(tmpdir(), 'derive-film-')),
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: 3319, LAB: 1 } })
await once(server.stdout, 'data')
let b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu', '--no-sandbox'],
})
try {
  let p = await b.newPage({ viewport: { width: 1760, height: 720 } })
  p.on('pageerror', console.error)
  await p.goto('http://127.0.0.1:3319/health')
  await p.goto('http://127.0.0.1:3319/?lite=1')
  await p.evaluate(() => {
    document.open()
    document.write(
      '<body style="margin:0;background:#032133;display:flex;align-items:center;justify-content:center;gap:12px"><style>iframe {border:0;border-radius:20px}</style>',
    )
    document.close()
  })
  async function pane(name, url, screen = false) {
    await p.evaluate(
      ([name, url, screen]) => {
        let f = document.createElement('iframe')
        f.name = name
        f.src = url
        f.width = screen ? 980 : 360
        f.height = screen ? 552 : 640
        document.body.append(f)
      },
      [name, url, screen],
    )
    await p.waitForSelector('iframe[name=' + name + ']')
    return p.frame({ name })
  }
  let tv = await pane('tv', 'tv.html?lite=1', true)
  let host = await pane('martin', 'index.html?lite=1&ref=1&seed=78')
  async function enter(f, name) {
    await f.fill('#name', name)
    await f.click('form .go')
    await f.waitForSelector('.lobby')
  }
  const hit = (f, a) => f.click('[data-a=' + a + ']')
  await hit(host, 'new')
  await enter(host, 'Martin')
  const lab = (opts) =>
    host.evaluate((o) => postMessage({ lab: true, ...o }, location.origin), opts)
  await lab({ speed: 0 })
  let code = await host.innerText('#codeText'),
    phones = [host]
  for (let [i, name] of ['Léa', 'Noé', 'Lou'].entries()) {
    let f = await pane('p' + i, 'index.html?lite=1&code=' + code)
    await enter(f, name)
    phones.push(f)
    if (i) await f.frameElement().then((el) => el.evaluate((n) => (n.style.display = 'none')))
  }
  await hit(host, 'pair')
  await host.waitForFunction(() =>
    document.querySelector('[data-a=pair]').textContent.includes('TV ·'),
  )
  await tv.fill('#code', (await host.innerText('[data-a=pair]')).split(' · ')[1])
  await tv.click('form .go')
  await tv.waitForSelector('.lobby')
  await hit(host, 'begin')
  await host.waitForSelector('.intro')
  let n = 0
  async function take(count = 1) {
    let buf = await p.screenshot({ type: 'jpeg', quality: 90 })
    for (let i = 0; i < count; i++)
      await (
        await import('node:fs/promises')
      ).writeFile(join(work, String(n++).padStart(4, '0') + '.jpg'), buf)
  }
  async function next(phase) {
    await lab({ next: true })
    await tv.waitForSelector('main.' + phase)
    await host.waitForSelector('main.' + phase)
    await p.waitForTimeout(140)
  }
  async function step(t) {
    await lab({ step: t })
    await p.waitForTimeout(205)
    await take()
  }
  await next('announce')
  await next('choice')
  await take(10)
  for (let i = 0; i < 4; i++) {
    let f = phones[i],
      id = ['volcan', 'volcan', 'grotte', 'plage'][i]
    await f.evaluate((id) => document.querySelector('[data-a=place' + id + ']').click(), id)
    if (i < 2) await take(6)
    await f.evaluate(() => document.querySelector('[data-a=lock]').click())
    await p.waitForTimeout(250)
  }
  await take(8)
  await next('lock')
  await next('reveal')
  for (let i = 0; i < 59; i++) await step(0.1)
  await next('loot')
  await take(17)
  await next('demo')
  for (let i = 0; i < 30; i++) await step(0.1)
  await next('count')
  await next('play')
  for (let i = 0; i < 30; i++) {
    for (const [j, f] of phones.slice(0, 2).entries()) {
      const b = f.locator('#actions button').last()
      const r = await b.boundingBox()
      await b.click({
        position: { x: r.width * (0.5 + 0.34 * Math.sin(i / 5 + j * 3)), y: 24 },
        force: true,
      })
    }
    await step(0.1)
  }
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-framerate',
    '10',
    '-i',
    join(work, '%04d.jpg'),
    '-pix_fmt',
    'yuv420p',
    '-preset',
    'veryfast',
    '-movflags',
    '+faststart',
    'proofs/v11/partie.mp4',
  ])
  console.log(n, 'images')
} finally {
  await b.close()
  server.kill()
  await rm(work, { recursive: true, force: true })
}
