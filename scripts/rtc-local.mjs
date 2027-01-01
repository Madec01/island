// Test de transport natif, sans navigateur. Dépendances facultatives de laboratoire :
// npm install --prefix .rtc @roamhq/wrtc peer https-proxy-agent@7
// NODE_PATH="$PWD/.rtc/node_modules" node scripts/rtc-local.mjs
import { createRequire, registerHooks } from 'node:module'
import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'
import { WebSocket } from 'ws'
const require = createRequire(import.meta.url)
const rtc = require('@roamhq/wrtc')
const remote = process.env.SIGNAL === 'public'
const { PeerServer } = require('peer')
const port = 3377
const server = remote ? null : PeerServer({ host: '127.0.0.1', port, path: '/' })
Object.assign(globalThis, rtc, {
  WebSocket,
  window: globalThis,
  location: { protocol: 'http:' },
  document: new EventTarget(),
})
if (remote && process.env.HTTPS_PROXY) {
  const { HttpsProxyAgent } = require('https-proxy-agent')
  const agent = new HttpsProxyAgent(process.env.HTTPS_PROXY)
  globalThis.WebSocket = class extends WebSocket {
    constructor(url) {
      super(url, { agent })
      this.on('error', (e) => {
        failure = e
      })
    }
  }
}
// Charger les sources ESM de PeerJS et changer uniquement l’adresse de
// signalisation. Les connexions RTCDataChannel et les messages restent réels.
registerHooks({
  load(url, ctx, next) {
    const res = next(url, ctx)
    if (url.endsWith('/phone.js')) {
      let src = Buffer.from(res.source)
        .toString()
        .replace("from 'peerjs'", "from 'peerjs/dist/bundler.mjs'")
      if (!remote)
        src = src.replace(
          /const options = \{ secure: true \}/,
          "const options={host:'127.0.0.1',port:" + port + ',secure:false,config:{iceServers:[]}}',
        )
      assert(remote || src.includes('iceServers:[]'))
      return { ...res, source: src }
    }
    return res
  },
})
const { Phone } = await import('../phone.js')
const clients = []
let failure = null
async function until(fn) {
  for (let i = 0; i < 800; i++) {
    if (failure) throw failure
    if (fn()) return
    await delay(25)
  }
  throw Error('Expiration • ' + fn)
}
async function connect(type, data = {}) {
  const c = new Phone({ type, ...data }, () => {})
  clients.push(c)
  c.peer.on('error', (e) => {
    failure = e
  })
  c.onopen = () => c.send(JSON.stringify({ v: 1, type, version: 2, ...data }))
  c.onmessage = ({ data }) => {
    const msg = JSON.parse(data)
    if (msg.error) failure = Error(msg.error)
    if (msg.auth) c.auth = msg.auth
    if (msg.phase) c.state = msg
  }
  await until(() => c.state)
  return c
}
function send(c, type, data = {}) {
  const { match, round, serial, phase, code } = c.state
  c.seq = (c.seq || 0) + 1
  c.send(
    JSON.stringify({
      v: 1,
      type,
      code,
      match,
      serial,
      round,
      phase,
      id: String(c.seq),
      seq: c.seq,
      ...data,
    }),
  )
}
try {
  const quick = !!process.env.QUICK
  const host = await connect('new', { name: 'Martin', options: quick ? { quick: 'S01' } : {} })
  const code = host.state.code
  const guest = await connect('join', { code, name: 'Léa' })
  await until(() => host.state.players.length === 2)
  const conn = Object.values(guest.peer.connections).flat()[0]
  assert.equal(conn.dataChannel.readyState, 'open')
  assert.equal(conn.peerConnection.connectionState, 'connected')
  console.log('RTCDataChannel ouvert entre deux clients PeerJS locaux')
  send(host, 'pair')
  await until(() => host.state.pair)
  const tv = await connect('tv', { code, ticket: host.state.pair })
  assert.equal(tv.state.me, null)
  if (quick) {
    const ps = [
      host,
      guest,
      await connect('join', { code, name: 'Sacha' }),
      await connect('join', { code, name: 'Lou' }),
    ]
    await until(() => host.state.players.length === 4)
    send(host, 'begin')
    await until(() => clients.every((c) => c.state.phase === 'play'))
    assert.equal(tv.state.view.word, undefined)
    const words = ps.map((c) => c.state.view.word)
    assert.equal(new Set(words).size, 2)
    const minority = words.findIndex((w) => words.filter((v) => v === w).length === 1)
    assert(minority >= 0)
    for (const c of ps) send(c, 'act', { a: { k: 'read' } })
    for (let i = 0; i < 4; i++) {
      await until(
        () =>
          host.state.view.stage === 'clue' &&
          !ps.find((c) => c.state.me.id === host.state.view.speaker).played,
      )
      const c = ps.find((c) => c.state.me.id === host.state.view.speaker)
      c.played = true
      await until(() => c.state.view.speaker === c.state.me.id)
      send(c, 'act', { a: { k: 'next' } })
    }
    await until(() => clients.every((c) => c.state.view.stage === 'vote'))
    for (const [j, c] of ps.entries())
      send(c, 'act', {
        a: { k: 'vote', n: ps[j === minority ? (j + 1) % 4 : minority].state.me.id },
      })
    await until(() => clients.every((c) => c.state.view.stage === 'bluff'))
    assert.equal(tv.state.view.choices, undefined)
    send(ps[minority], 'act', { a: { k: 'guess', n: 0 } })
    await until(() => clients.every((c) => c.state.phase === 'result'))
    assert.deepEqual(
      tv.state.players.map((p) => p.gold),
      ps.map((_, j) => Number(j !== minority)),
    )
    await until(() => host.state.phase === 'podium')
    send(host, 'again')
    await until(() => clients.every((c) => c.state.phase === 'lobby'))
    assert(host.state.players.every((p) => !p.gold))
    console.log(
      'Quatre joueurs, mots privés, débat, votes, bluff, étoiles et revanche avec écran vérifiés',
    )
  } else {
    send(host, 'intro')
    await until(() => !host.state.intro)
    send(host, 'begin')
    await until(() => clients.every((c) => c.state.phase === 'choice'))
    send(host, 'pick', { place: 'volcan', ready: true })
    send(guest, 'pick', { place: 'grotte', ready: true })
    await until(() => clients.every((c) => c.state.phase === 'reveal'))
    for (const c of clients)
      assert.deepEqual(
        c.state.players.map((p) => p.gold),
        [18, 12],
      )
    const token = guest.auth
    guest.close()
    const resumed = await connect('resume', { code, token })
    assert.equal(resumed.state.me.id, 'p2')
    assert.equal(resumed.state.players[1].gold, 12)
    console.log('TV passive, choix secrets, gains et reprise du second joueur vérifiés')
  }
  for (const c of clients) c.close()
  server?.close?.()
  process.exit(0)
} catch (e) {
  console.error(e)
  process.exit(1)
}
