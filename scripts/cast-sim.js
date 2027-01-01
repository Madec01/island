import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { build } from 'vite'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
const work = await mkdtemp(join(tmpdir(), 'cast-sim-'))
let browser, server
try {
  await build({
    define: { 'import.meta.env.VITE_CAST_APP_ID': JSON.stringify('TESTONLY') },
    logLevel: 'error',
    build: { outDir: join(work, 'dist') },
  })
  server = spawn(process.execPath, [resolve('server.js')], {
    cwd: work,
    env: { ...process.env, PORT: 3318 },
  })
  await once(server.stdout, 'data')
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-gpu'],
  })
  let h = await browser.newPage(),
    tv = await browser.newPage(),
    messages = [],
    errors = [],
    ack = 0
  for (let p of [h, tv]) {
    p.setDefaultTimeout(20000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('websocket', (w) =>
      w.on('framereceived', ({ payload }) => {
        let m = JSON.parse(payload)
        if (m.phase) p.snap = m
      }),
    )
  }
  await tv.exposeFunction('reply', async (ns, id, m) => {
    ack++
    await h.evaluate(([ns, m]) => window.response(ns, JSON.stringify(m)), [ns, m])
  })
  await h.exposeFunction('transmit', async (ns, m) => {
    messages.push(m)
    if (messages.length > 1)
      await tv.evaluate(
        ([ns, m]) => {
          if (ns === window.channel) window.receive({ data: m, senderId: 'host' })
        },
        [ns, m],
      )
  })
  await tv.route('https://www.gstatic.com/cast/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
window.cast={framework:{system:{MessageType:{JSON:'json'}},CastReceiverOptions:class{},CastReceiverContext:{getInstance(){return {
addCustomMessageListener(ns,fn){window.channel=ns;window.receive=fn},
start(options){window.options=options},sendCustomMessage:window.reply}}}}}`,
    }),
  )
  await h.route('https://www.gstatic.com/cv/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
chrome.cast={AutoJoinPolicy:{ORIGIN_SCOPED:'scoped'}}
window.cast={framework:{CastContextEventType:{SESSION_STATE_CHANGED:'changed'},CastContext:{getInstance(){return {
setOptions(o){window.opts=o},addEventListener(_,fn){this.update=fn},
async requestSession(){this.update({sessionState:'SESSION_STARTED'})},
getCurrentSession(){return {addMessageListener(ns,fn){window.response=fn},sendMessage:window.transmit}},
endCurrentSession(){this.update({sessionState:'SESSION_ENDED'})}}}}}}
window.__onGCastApiAvailable(true)`,
    }),
  )
  let url = 'http://127.0.0.1:3318/'
  await tv.goto(url + 'receiver.html?lite=1')
  await tv.waitForFunction(
    () =>
      window.options?.skipPlayersLoad && window.options.customNamespaces[window.channel] === 'json',
  )
  await h.goto(url + '?lite=1')
  await h.click('[data-a=new]')
  await h.fill('#name', 'Martin')
  await h.click('form .go')
  assert.equal(await h.evaluate(()=>!!window.opts),false)
  await h.click('[data-a=cast]')
  await h.waitForFunction(() => window.opts?.receiverApplicationId === 'TESTONLY')
  await h.click('[data-a=cast]')
  await tv.waitForSelector('main.lobby')
  await h.waitForFunction(() => document.querySelector('#cast').textContent === 'Télé connectée')
  assert.equal(tv.snap.me, null)
  assert.equal(tv.snap.code, h.snap.code)
  assert.equal(ack, 1)
  assert.deepEqual(Object.keys(messages[1]).sort(), ['code', 'ticket', 'v'])
  assert.equal(messages[0].ticket, messages[1].ticket)
  await h.click('[data-a=bot]')
  await h.waitForFunction(() => !document.querySelector('[data-a=begin]').disabled)
  await h.click('[data-a=begin]')
  await tv.waitForSelector('.intro')
  await tv.reload()
  await tv.waitForSelector('.intro')
  assert(!tv.snap.me)
  await tv.close()
  await h.waitForTimeout(600)
  assert.equal(h.snap.tv, false)
  assert.deepEqual(errors, [])
  console.log(
    'SDK simulés · message perdu, répétition, ticket, ACK, TV publique, reprise et perte TV vérifiés',
  )
} finally {
  await browser?.close()
  server?.kill()
  await rm(work, { recursive: true, force: true })
}
