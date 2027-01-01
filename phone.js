import { Peer } from 'peerjs'
const random = (n) => crypto.getRandomValues(new Uint8Array(n))
const key = () => Array.from(random(24), (x) => x.toString(16).padStart(2, '0')).join('')
const prefix = 'ile-madec01-v2-'
const options = { secure: true }
function channel(deliver, disconnect) {
  const callbacks = {}
  return {
    readyState: 1,
    bufferedAmount: 0,
    on(k, fn) {
      callbacks[k] = fn
    },
    send: deliver,
    receive(raw) {
      if (this.readyState === 1 && typeof raw === 'string') callbacks.message(raw)
    },
    ping() {
      callbacks.pong()
    },
    terminate() {
      this.close()
    },
    close(code) {
      if (this.readyState === 3) return
      this.readyState = 3
      callbacks.close()
      disconnect(code)
    },
  }
}
export class Phone {
  readyState = 0
  constructor(info, toast) {
    const host = info.type === 'new'
    const code = host
      ? Array.from(random(6), (x) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('')
      : info.code
    const peer = (this.peer = host ? new Peer(prefix + code, options) : new Peer(options))
    const fail = (msg) => {
      if (this.readyState !== 0) return
      this.onmessage?.({ data: JSON.stringify({ error: msg }) })
      this.close()
    }
    this.timer = setTimeout(
      () => fail('Connexion impossible. Vérifiez le Wi-Fi et le code.'),
      16500,
    )
    peer.on('error', (e) => {
      if (this.readyState === 0)
        fail(
          e.type === 'peer-unavailable'
            ? 'Salon introuvable. Vérifie le code.'
            : 'Connexion indisponible. Réessaie.',
        )
    })
    peer.on('disconnected', () => {
      if (!peer.destroyed && this.readyState === 1)
        setTimeout(() => {
          if (!peer.destroyed && peer.disconnected) peer.reconnect()
        }, 1500)
    })
    const deliver = (data) => this.onmessage?.({ data })
    const open = (send) => {
      toast('')
      clearTimeout(this.timer)
      this.send = send
      this.readyState = 1
      this.onopen()
    }
    peer.on('open', async () => {
      if (this.readyState !== 0) return
      if (host) {
        const clients = new Set(),
          local = channel(deliver, () => {})
        const hub = {
          local,
          clients,
          on(event, fn) {
            this.accept = (c) => {
              clients.add(c)
              fn(c)
            }
          },
        }
        const { serve } = await import('./session.js')
        if (this.readyState === 3) return
        this.stop = serve(hub, { key, code: () => code })
        hub.accept(local)
        peer.on('connection', (conn) => {
          if (clients.size >= 24) return conn.close()
          const socket = channel(
            (data) => {
              if (conn.open && (conn.bufferSize ?? 0) < 8) conn.send(data)
            },
            (reason) => {
              clients.delete(socket)
              if (conn.open) {
                conn.send(JSON.stringify({ closing: reason || 1000 }))
                setTimeout(() => conn.close(), 150)
              }
            },
          )
          hub.accept(socket)
          conn.on('data', (v) => socket.receive(v))
          conn.on('close', () => socket.close())
          conn.on('error', () => socket.close())
        })
        const wake = () =>
          navigator.wakeLock
            ?.request('screen')
            .then((lock) => (this.lock = lock))
            .catch(() => {})
        this.visible = () => {
          if (!document.hidden) wake()
        }
        document.addEventListener('visibilitychange', this.visible)
        wake()
        open((raw) => local.receive(raw))
      } else {
        const conn = peer.connect(prefix + code, { reliable: true, serialization: 'json' })
        conn.on('open', () => open((data) => conn.send(data)))
        conn.on('data', (raw) => {
          if (typeof raw !== 'string') return
          try {
            const msg = JSON.parse(raw)
            if (msg.closing) return this.end(msg.closing)
            deliver(raw)
          } catch {}
        })
        conn.on('close', () =>
          this.readyState === 0 ? fail('Connexion interrompue. Réessaie.') : this.end(1006),
        )
        conn.on('error', () => this.end(1006))
      }
    })
  }
  end(code) {
    if (this.readyState === 3) return
    this.close()
    this.onclose?.({ code })
  }
  close() {
    this.readyState = 3
    clearTimeout(this.timer)
    this.stop?.()
    this.lock?.release()
    if (this.visible) document.removeEventListener('visibilitychange', this.visible)
    this.peer.destroy()
  }
}

// Le grand écran publie une adresse éphémère. Le seul message de réponse
// contient un code public. Le jeton du joueur reste dans son onglet.
export function screenBeacon(onTicket, join, fail) {
  let peer,
    expires,
    ended = false
  function close() {
    ended = true
    clearTimeout(expires)
    peer?.destroy()
  }
  function rotate() {
    peer?.destroy()
    const ticket = key()
    peer = new Peer(prefix + 'ecran-' + ticket, options)
    const current = peer
    current.on('error', () => {
      if (!ended && peer === current) fail()
    })
    current.on('open', () => {
      if (ended || peer !== current) return
      onTicket(ticket)
      expires = setTimeout(rotate, 120000)
    })
    current.on('connection', (conn) => {
      conn.on('error', () => {})
      conn.on('data', (code) => {
        if (ended || peer !== current || typeof code !== 'string' || !/^[A-Z2-9]{6}$/.test(code))
          return
        ended = true
        conn.send('ok')
        clearTimeout(expires)
        setTimeout(() => {
          close()
          join(code)
        }, 250)
      })
    })
  }
  rotate()
  return close
}
export function inviteScreen(peer, screen, code) {
  return new Promise((resolve, reject) => {
    if (!peer || !/^[a-f0-9]{48}$/.test(screen)) return reject()
    const link = peer.connect(prefix + 'ecran-' + screen, { reliable: true, serialization: 'json' })
    const timer = setTimeout(() => {
      link.close()
      reject()
    }, 13000)
    link.on('open', () => link.send(code))
    link.on('error', () => {
      clearTimeout(timer)
      reject()
    })
    link.on('data', (v) => {
      if (v === 'ok') {
        clearTimeout(timer)
        resolve()
      }
    })
  })
}
