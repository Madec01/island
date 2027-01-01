import express from 'express'
import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import { randomBytes, randomInt } from 'node:crypto'
import { serve } from './session.js'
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
serve(wss, { lab, key, code, rooms, pendingScreens })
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
