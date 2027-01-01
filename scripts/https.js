import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:https'
import { connect } from 'node:net'
import { rm, mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'
import assert from 'node:assert/strict'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import express from 'express'
const tmp = await mkdtemp(join(tmpdir(), 'island-https-')),
  ip = '127.0.0.1',
  base = 'https://127.0.0.1:3321/island/'
let browser, server, assets, wss
try {
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-keyout',
      'key',
      '-out',
      'cert',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
    ],
    { cwd: tmp, stdio: 'ignore' },
  )
  let tls = { key: await readFile(join(tmp, 'key')), cert: await readFile(join(tmp, 'cert')) }
  await build({
    logLevel: 'error',
    build: { outDir: join(tmp, 'dist') },
    define: {
      'import.meta.env.VITE_WS_URL': JSON.stringify('wss://127.0.0.1:3322/'),
      'import.meta.env.VITE_PUBLIC_BASE_URL': JSON.stringify(base),
    },
  })
  server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: 3323, ORIGINS: new URL(base).origin, NODE_ENV: 'production' },
  })
  await once(server.stdout, 'data')
  let site = express()
  site.use('/island', express.static(join(tmp, 'dist')))
  assets = createServer(tls, site).listen(3321, ip)
  wss = createServer(tls)
  wss.on('upgrade', (req, socket, head) => {
    let back = connect(3323, ip)
    back.on('error', () => socket.destroy())
    socket.on('error', () => back.destroy())
    back.write(
      'GET / HTTP/1.1\r\n' +
        Object.entries(req.headers)
          .map(([k, v]) => k + ': ' + v + '\r\n')
          .join('') +
        '\r\n',
    )
    back.write(head)
    back.pipe(socket)
    socket.pipe(back)
  })
  wss.listen(3322, ip)
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--disable-gpu', '--no-sandbox'],
  })
  let errors = []
  async function open(url) {
    const p = await browser.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() > 399) errors.push(r.url())
    })
    p.on('websocket', (w) => {
      p.ws = w.url()
      w.on('framereceived', ({ payload }) => {
        let m = JSON.parse(payload)
        if (m.phase) p.snap = m
      })
    })
    await p.goto(url)
    return p
  }
  let h = await open(base)
  await h.tap('[data-a=new]')
  await h.fill('#name', 'Martin')
  await h.tap('form .go')
  await h.waitForSelector('main.lobby')
  assert.equal(h.ws, 'wss://127.0.0.1:3322/')
  let code = h.snap.code,
    id = h.snap.me.id
  await h.reload()
  await h.waitForSelector('main.lobby')
  assert.equal(h.snap.me.id, id)
  assert.equal(h.snap.code, code)
  await h.tap('[data-a=pair]')
  await h.waitForFunction(() =>
    document.querySelector('[data-a=pair]').textContent.includes('TV ·'),
  )
  let tv = await open(base + 'tv.html')
  await tv.setViewportSize({ width: 1280, height: 720 })
  await tv.fill('#code', h.snap.pair)
  await tv.click('form .go')
  await tv.waitForSelector('main.lobby')
  await tv.reload()
  await tv.waitForFunction(() => document.querySelector('#qr')?.naturalWidth > 0)
  const png = PNG.sync.read(await tv.screenshot())
  const url = jsQR(png.data, png.width, png.height).data
  assert.equal(url, base + '?code=' + code)
  let guest = await open(url)
  assert.equal(await guest.inputValue('#code'), code)
  await guest.fill('#name', 'Mia')
  await guest.tap('form .go')
  await guest.waitForSelector('main.lobby')
  assert.equal(guest.snap.players.length, 2)
  assert.equal(tv.snap.me, null)
  assert.equal((await h.request.get(base + 'receiver.html')).status(), 200)
  assert.deepEqual(errors, [])
  console.log(
    'HTTPS /island/ + WSS séparé en boucle locale, certificat de test · 2 joueurs, TV 720p, QR décodé et suivi, rechargements et receiver.html HTTP 200',
  )
} finally {
  await browser?.close()
  assets?.close()
  wss?.close()
  server?.kill()
  await rm(tmp, { recursive: true, force: true })
}
