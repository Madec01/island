import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import WebSocket from 'ws'
import test from 'node:test'
import assert from 'node:assert/strict'
const port = 3314,
  url = 'ws://127.0.0.1:' + port,
  origin = 'http://127.0.0.1:' + port
async function until(fn) {
  for (let i = 0; i < 200; i++) {
    if (fn()) return
    await wait(50)
  }
  throw Error('délai épuisé ' + fn.toString())
}
async function client(hello) {
  let ws = new WebSocket(url, { origin }),
    seq = 0
  let ret = {
    ws,
    send(type, data = {}) {
      let { code, match, serial, round, phase } = ret.state || {}
      let msg = JSON.stringify({
        type,
        v: 1,
        code,
        match,
        serial,
        round,
        phase,
        seq: ++seq,
        id: String(seq),
        ...data,
      })
      ws.send(msg)
      return msg
    },
  }
  ws.on('message', (buf) => {
    let m = JSON.parse(buf)
    if (m.screen) ret.screen = m.screen
    if (m.notice) ret.notice = m.notice
    if (m.auth) ret.auth = m
    if (m.phase) ret.state = m
    if (m.ticket) ret.ticket = m.ticket
    if (m.error) ret.error = m.error
  })
  await once(ws, 'open')
  ret.send(hello.type, hello)
  await until(() => ret.state || ret.error || ret.screen)
  return ret
}
test('WebSocket production • autorité, spectateur, ticket, expiration, migration, reprise', async () => {
  let server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, NODE_ENV: 'production', LAB: '1', PORT: port },
  })
  try {
    await once(server.stdout, 'data')
    let ws = new WebSocket(url, { origin: 'https://example.invalid' })
    let [err] = await once(ws, 'error')
    assert.match(err.message, /40[13]/)
    let h = await client({ type: 'new', name: '<script>Martin!' })
    let { code } = h.state
    assert.equal(h.auth.lab, false)
    assert.equal(h.state.players[0].name, 'scriptMarti')
    let q = await client({ type: 'join', code, name: 'Léa', bot: true })
    assert(!q.state.players[1].bot)
    q.send('begin')
    h.send('ticket')
    await until(() => h.ticket)
    let hello = { type: 'cast', code, ticket: h.ticket },
      tv = await client(hello)
    assert.equal(tv.state.me, null)
    assert(!tv.state.pair)
    assert((await client(hello)).error)
    tv.send('bot')
    h.send('lab', { speed: 100 })
    let same = h.send('bot')
    h.ws.send(same)
    await wait(450)
    assert.equal(q.state.players.length, 3)
    assert.equal(q.state.phase, 'lobby')
    assert.equal(q.state.speed, 1)
    h.send('intro')
    h.send('begin', { force: 'F02' })
    await until(() => q.state.phase === 'announce')
    h.ws.close()
    await until(() => q.state.host === q.state.me.id)
    await until(() => q.state.phase === 'choice')
    let old = q.send('pick', { place: 'grotte', ready: false })
    await wait(120)
    q.send('pick', { place: 'volcan', ready: true })
    q.ws.send(old)
    await wait(400)
    assert.equal(q.state.me.choice.place, 'volcan')
    assert(!tv.state.me)
    assert(!JSON.stringify(tv.state).includes('mission'))
    let back = await client({ type: 'resume', code, token: h.auth.auth })
    assert.equal(back.state.me.id, h.state.me.id)
    assert.equal(back.state.host, q.state.me.id)
    let late = await client({ type: 'join', code, name: 'Zoé' })
    assert.equal(late.state.me, null)
    let thief = await client({ type: 'resume', code, token: 'incorrect' })
    assert(thief.error)
    tv.ws.close()
    await until(() => !back.state.tv)
    let tv2 = await client({ type: 'resume', code, token: tv.auth.auth })
    assert(!tv2.state.me)
    assert.equal(tv2.state.phase, 'choice')
  } finally {
    server.kill()
  }
})
test('Association par QR • hôte, ticket unique, attribution du son et retrait définitif', async () => {
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: port },
  })
  try {
    await once(server.stdout, 'data')
    const h = await client({ type: 'new', name: 'Martin' }),
      code = h.state.code
    const p = await client({ type: 'join', code, name: 'Lou' }),
      tv = await client({ type: 'screen' })
    const msg = { screen: tv.screen }
    p.send('attach', msg)
    await wait(300)
    assert(!tv.auth && !h.state.tv)
    h.send('attach', msg)
    await until(() => tv.state && p.state.tv)
    assert.equal(tv.state.me, null)
    assert.equal(tv.state.players.length, 2)
    assert(h.state.music && !p.state.music && !tv.state.music)
    tv.send('audio', { on: true })
    await until(() => tv.state.music && !h.state.music)
    h.send('attach', msg)
    await until(() => h.notice)
    p.send('detach')
    await wait(350)
    assert(tv.state.music && h.state.tv)
    h.send('detach')
    const [reason] = await once(tv.ws, 'close')
    assert.equal(reason, 4003)
    await until(() => !p.state.tv && h.state.music)
    assert((await client({ type: 'resume', code, token: tv.auth.auth })).error)
  } finally {
    server.kill()
  }
})
