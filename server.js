import express from 'express'
import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import { randomBytes, randomInt } from 'node:crypto'
import { room, add, begin, tick, advance, input, project } from './engine.js'
const app = express(),
  http = createServer(app),
  lab = process.env.LAB === '1' && process.env.NODE_ENV !== 'production'
const pendingScreens = new Map()
const rooms = new Map(),
  rate = new Map(),
  key = () => randomBytes(24).toString('base64url'),
  code = () =>
    Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')
const allowed = (process.env.ORIGINS || '').split(',').filter(Boolean)
app.get('/health', (_, res) => res.json({ ok: true, version: 1, lab }))
app.use(
  express.static('dist', {
    setHeaders(res, path) {
      if (path.endsWith('.html')) res.set('Cache-Control', 'no-store')
    },
  }),
)
let wss = new WebSocketServer({
  server: http,
  maxPayload: 2048,
  verifyClient: ({ origin, req }) => {
    let ip = req.socket.remoteAddress,
      tries = rate.get(ip) || 0
    rate.set(ip, tries + 1)
    return (
      tries < 250 &&
      !!origin &&
      (allowed.length
        ? allowed.includes(origin)
        : ['http://', 'https://'].some((x) => origin === x + req.headers.host))
    )
  },
})
setInterval(() => rate.clear(), 60000)
function send(ws, data) {
  if (ws.readyState === 1 && ws.bufferedAmount < 64000) ws.send(JSON.stringify(data))
}
// Le QR de la page TV désigne une connexion en attente. Il ne contient
// aucun droit de rejoindre ou de contrôler le salon.
function waitForHost(ws) {
  if (ws.pending) pendingScreens.delete(ws.pending)
  ws.pending = key()
  ws.expires = Date.now() + 120000
  pendingScreens.set(ws.pending, ws)
  send(ws, { screen: ws.pending, expires: ws.expires })
}
function attachScreen(host, ticket) {
  const peer = pendingScreens.get(ticket),
    r = host.r
  if (!peer || peer.readyState !== 1 || peer.expires <= Date.now() || r.auths.size >= 24) {
    send(host, { notice: 'QR expiré. Scanne le nouveau code de l’écran.' })
    return
  }
  const auth = { token: key(), p: null, tv: true }
  r.auths.set(auth.token, auth)
  bind(peer, r, auth)
  send(host, { attached: true })
}
function bind(ws, r, auth) {
  if (ws.pending) {
    pendingScreens.delete(ws.pending)
    ws.pending = null
  }
  ws.r = r
  ws.auth = auth
  ws.ids = auth.ids ??= new Set()
  auth.audio = false
  let old = auth.ws
  auth.ws = ws
  if (old) old.close(4001, 'Session transférée')
  if (auth.p) {
    auth.p.away = 0
    if (!r.players.some((p) => p.id === r.host && !p.away)) r.host = auth.p.id
  }
  r.last = Date.now()
  send(ws, { auth: auth.token, code: r.code, tv: auth.tv, lab })
  snapshot(ws)
}
function snapshot(ws) {
  let { r, auth } = ws,
    now = Date.now(),
    view = project(r, auth.p?.id, now)
  view.tv = [...r.auths.values()].some((a) => a.tv && a.ws)
  let music = [...r.auths.values()].find((a) => a.tv && a.ws && a.audio)
  view.music = music ? music === auth : !!auth.p && auth.p.id === r.host
  view.pair = auth.p && auth.p.id === r.host && r.pair?.expires > now ? r.pair.code : null
  view.speed = r.speed
  view.now = r.time
  send(ws, view)
}
function join(ws, m) {
  let r = rooms.get(m.code),
    now = Date.now()
  if (m.type === 'new' && rooms.size >= 500) return false
  if (m.type === 'new') {
    let c = code()
    while (rooms.has(c)) c = code()
    r = Object.assign(room(c), { auths: new Map(), time: now, speed: 1, wall: now })
    rooms.set(c, r)
  }
  if (m.type === 'tv' && typeof m.ticket !== 'string') return false
  if (m.type === 'tv')
    r = [...rooms.values()].find((x) => x.pair?.code === m.ticket && x.pair.expires > now)
  if (!r) return false
  if (m.type === 'resume') {
    let a = r.auths.get(m.token)
    if (!a) return false
    bind(ws, r, a)
    return true
  }
  if (!['new', 'join', 'tv', 'cast'].includes(m.type) || r.auths.size >= 24) return false
  let tv = ['tv', 'cast'].includes(m.type)
  if (m.type === 'cast') {
    if (!r.ticket || r.ticket.value !== m.ticket || r.ticket.expires <= now) return false
    r.ticket = null
  }
  if (m.type === 'tv') r.pair = null
  let p = tv ? null : add(r, { name: m.name, color: m.color, animal: m.animal })
  if (!tv && r.phase === 'lobby' && !p) return false
  let token = key(),
    auth = {
      token,
      p,
      tv,
      waiting: !tv && !p ? { name: m.name, color: m.color, animal: m.animal } : null,
    }
  r.auths.set(token, auth)
  bind(ws, r, auth)
  return true
}
function act(ws, m) {
  let { r, auth } = ws,
    p = auth.p,
    now = Date.now()
  if (m.type === 'leave') {
    r.auths.delete(auth.token)
    auth.ws = null
    if (p) {
      if (r.phase === 'lobby') r.players = r.players.filter((q) => q !== p)
      else {
        p.away = Date.now()
        p.bot = true
      }
    }
    ws.close()
    return
  }
  if (m.type === 'audio') {
    auth.audio = !!m.on
    return
  }
  if (
    !p ||
    m.match !== r.match ||
    m.serial !== r.serial ||
    m.round !== r.round ||
    m.phase !== r.phase ||
    m.code !== r.code ||
    !Number.isSafeInteger(m.seq) ||
    m.seq <= ws.seq ||
    typeof m.id !== 'string' ||
    ws.ids.has(m.id)
  )
    return
  ws.seq = m.seq
  ws.ids.add(m.id)
  if (ws.ids.size > 512) ws.ids.delete(ws.ids.values().next().value)
  input(r, p, m, r.time)
  if (p.id !== r.host) return
  if (m.type === 'attach') return attachScreen(ws, m.screen)
  if (m.type === 'detach') {
    r.ticket = null
    r.pair = null
    for (const [token, a] of r.auths)
      if (a.tv) {
        r.auths.delete(token)
        if (a.ws) {
          let peer = a.ws
          a.ws = null
          peer.close(4003, 'Écran retiré')
        }
      }
  }
  if (m.type === 'pair') r.pair = { code: code(), expires: now + 120000 }
  if (m.type === 'ticket') {
    r.ticket = { value: key(), expires: now + 45000 }
    send(ws, { ticket: r.ticket.value, code: r.code })
  }
  if (m.type === 'mute') r.muted = !r.muted
  if (r.phase === 'lobby') {
    if (m.type === 'bot') add(r, { name: 'Mousse ' + r.uid, bot: true })
    if (m.type === 'remove') r.players = r.players.filter((q) => !q.bot || q.id !== m.player)
    if (m.type === 'intro') r.intro = !r.intro
    if (m.type === 'rounds' && [10, 12, 14].includes(m.value)) r.rounds = m.value
    if (m.type === 'begin') begin(r, r.time, lab ? m : {})
  }
  if (m.type === 'skipIntro' && r.phase === 'intro') advance(r, r.time)
  if (m.type === 'again' && r.phase === 'podium') {
    let fresh = room(r.code)
    Object.assign(r, fresh, {
      players: r.players,
      host: r.host,
      match: r.match,
      serial: r.serial + 1,
      uid: r.uid,
      rounds: r.rounds,
      intro: r.intro,
      final: false,
      event: '',
      seed: null,
      start: r.time,
    })
    for (let q of r.players)
      Object.assign(q, { ready: false, gold: 0, item: null, choice: null, award: null })
    for (let a of r.auths.values())
      if (a.waiting && a.ws) {
        a.p = add(r, a.waiting)
        if (a.p) a.waiting = null
      }
  }
  if (lab && m.type === 'lab') {
    if ([0, 1, 2, 5, 10, 20, 50, 100].includes(m.speed)) r.speed = m.speed
    if (Number.isFinite(m.step) && m.step > 0 && r.deadline) {
      r.time = Math.min(r.deadline, r.time + m.step * 1000)
      tick(r, r.time)
    }
    if (m.next && r.deadline) {
      r.time = r.deadline
      tick(r, r.time)
    }
    if (m.final && r.deadline) {
      r.round = r.rounds
      r.ctx = null
      r.game = null
      r.phase = 'evolve'
      advance(r, r.time)
    }
    r.seq++
    for (let a of r.auths.values()) if (a.ws) snapshot(a.ws)
  }
}
wss.on('connection', (ws) => {
  ws.seq = -1
  ws.ids = new Set()
  ws.count = 0
  ws.alive = true
  ws.on('pong', () => (ws.alive = true))
  ws.on('error', () => ws.terminate())
  ws.on('message', (raw) => {
    if (++ws.count > 100) return
    try {
      let m = JSON.parse(raw)
      if (m?.v !== 1) return
      if (m.type === 'ping') return send(ws, { pong: m.at, now: ws.r?.time || Date.now() })
      if (!ws.r) {
        if (m.type === 'screen' && !ws.pending) return waitForHost(ws)
        if (!join(ws, m)) {
          send(ws, { error: 'Code inconnu, expiré ou salon complet.' })
          ws.close()
        }
        return
      }
      if (ws.auth.ws === ws) act(ws, m)
    } catch (e) {
      if (lab) console.error(e.message)
    }
  })
  ws.on('close', () => {
    if (ws.pending) pendingScreens.delete(ws.pending)
    let a = ws.auth
    if (a?.ws === ws) {
      a.ws = null
      a.left = Date.now()
      if (a.p) a.p.away = Date.now()
    }
  })
})
let frames = 0
setInterval(() => {
  let now = Date.now()
  frames++
  for (let ws of wss.clients) {
    if (ws.pending && now >= ws.expires) waitForHost(ws)
    if (frames % 20 === 0) ws.count = 0
    if (frames % 200 === 0) {
      if (!ws.alive || (!ws.r && !ws.pending)) ws.terminate()
      else {
        ws.alive = false
        ws.ping()
      }
    }
  }
  for (let r of rooms.values()) {
    r.time += (now - r.wall) * r.speed
    r.wall = now
    let active = r.players.filter((p) => !p.bot && !p.away)
    if (active.length) r.last = now
    if (now - r.last > 1800000) {
      for (let a of r.auths.values()) a.ws?.close()
      rooms.delete(r.code)
      continue
    }
    if (
      active.length &&
      !active.some((p) => p.id === r.host) &&
      now - (r.players.find((p) => p.id === r.host)?.away || 0) > 5000
    )
      r.host = active[0].id
    for (let [token, a] of r.auths)
      if (!a.ws && now - a.left > 120000 && (r.phase === 'lobby' || !a.p)) {
        r.auths.delete(token)
        r.players = r.players.filter((p) => p !== a.p)
      }
    let serial = r.serial
    tick(r, r.time)
    if (serial !== r.serial || frames % (r.ctx ? 2 : 5) === 0) {
      r.seq++
      for (let a of r.auths.values()) if (a.ws) snapshot(a.ws)
    }
  }
}, 50)
const port = Number(process.env.PORT) || 3000
http.listen(port, lab ? '127.0.0.1' : '0.0.0.0', () => {
  console.log(
    lab
      ? 'Laboratoire local · http://127.0.0.1:' + port + '/lab.html'
      : 'À la dérive · serveur prêt',
  )
  if (!lab)
    for (let info of Object.values(networkInterfaces()).flat())
      if (!info.internal && info.family === 'IPv4')
        console.log(
          'Téléphones   http://' +
            info.address +
            ':' +
            port +
            '/\nÉcran commun http://' +
            info.address +
            ':' +
            port +
            '/tv.html',
        )
})
