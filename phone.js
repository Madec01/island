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
    const relayEnabled =
      typeof location !== 'undefined' && location.protocol === 'https:' && !!crypto.subtle
    let peer,
      relayStarted = false,
      starting,
      missing = false
    const fail = (msg) => {
      if (this.readyState === 3) return
      this.onmessage?.({ data: JSON.stringify({ error: msg }) })
      this.close()
    }
    const incoming = (raw) => {
      if (typeof raw !== 'string' || this.readyState !== 1) return
      const msg = JSON.parse(raw)
      if (msg.closing) return this.end(msg.closing)
      if (msg.phase) this.hasState = true
      if (msg.phase || msg.error) clearTimeout(this.timer)
      this.onmessage?.({ data: raw })
    }
    const open = (send) => {
      if (this.readyState !== 0) return false
      clearTimeout(this.fallback)
      this.send = send
      this.readyState = 1
      this.onopen()
      return true
    }
    const clients = new Set()
    const accept = (deliver, close) => {
      if (!this.hub || clients.size >= 24 || this.readyState === 3) return
      const socket = channel(deliver, (reason) => {
        clients.delete(socket)
        close(reason)
      })
      this.hub.accept(socket)
      return socket
    }
    const startHost = () =>
      (starting ??= (async () => {
        const { serve } = await import('./session.js')
        if (this.readyState === 3) return
        const local = channel(incoming, () => {})
        const hub = (this.hub = {
          local,
          clients,
          on(event, fn) {
            this.accept = (c) => {
              clients.add(c)
              fn(c)
            }
          },
        })
        this.stop = serve(hub, { key, code: () => code })
        hub.accept(local)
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
      })().catch(() => fail('Impossible de créer le salon. Recharge le jeu.')))
    const fallback = async () => {
      if (
        !relayEnabled ||
        relayStarted ||
        this.readyState === 3 ||
        (!host && this.readyState === 1)
      )
        return
      relayStarted = true
      if (!host) toast('Essai par le relais Internet…')
      try {
        const { hostRelay, guestRelay } = await import('./relay.js')
        if (this.readyState === 3) return
        if (host) {
          this.stopRelay = hostRelay(code, accept, startHost, () => {})
          return
        }
        await guestRelay(
          code,
          (send) => {
            if (this.readyState !== 0) return false
            this.relay = true
            peer?.destroy()
            return open(send)
          },
          incoming,
          () => this.readyState === 3 || (!this.relay && this.readyState === 1),
        )
      } catch (e) {
        if (this.readyState === 3) return
        if (this.relay && this.hasState) return this.end(1006)
        if (this.relay || this.readyState === 0)
          fail(
            e.status === 404
              ? 'Salon indisponible. Garde la page hôte ouverte et scanne le QR actuel dans Inviter.'
              : 'Connexion au relais interrompue. Vérifie Internet puis réessaie.',
          )
      }
    }
    this.timer = setTimeout(
      () =>
        fail(
          missing
            ? 'Salon introuvable. Scanne le QR actuel dans Inviter.'
            : 'Pas de réponse de l’hôte. Vérifie Internet et garde la page du salon ouverte.',
        ),
      20000,
    )
    if (host) fallback()
    else this.fallback = setTimeout(fallback, info.type === 'resume' ? 350 : 1500)
    try {
      peer = this.peer = host
        ? new Peer(prefix + code, options)
        : new Peer(prefix + 'invite-' + key(), options)
    } catch {
      if (!relayEnabled) throw Error('WebRTC indisponible')
      fallback()
      return
    }
    peer.on('error', (e) => {
      if (this.readyState !== 0 || this.relay) return
      missing = e.type === 'peer-unavailable'
      if (relayEnabled) fallback()
      else
        fail(missing ? 'Salon introuvable. Vérifie le code.' : 'Connexion indisponible. Réessaie.')
    })
    peer.on('disconnected', () => {
      if (!peer.destroyed && this.readyState === 1 && !this.relay)
        setTimeout(() => {
          if (!peer.destroyed && peer.disconnected) peer.reconnect()
        }, 1500)
    })
    if (host)
      peer.on('connection', (conn) => {
        const socket = accept(
          (data) => {
            if (conn.open && (conn.bufferSize ?? 0) < 8) conn.send(data)
          },
          (reason) => {
            if (conn.open) {
              conn.send(JSON.stringify({ closing: reason || 1000 }))
              setTimeout(() => conn.close(), 150)
            }
          },
        )
        if (!socket) return conn.close()
        conn.on('data', (v) => socket.receive(v))
        conn.on('close', () => socket.close())
        conn.on('error', () => socket.close())
      })
    peer.on('open', () => {
      if (this.readyState !== 0 || this.relay) return
      if (host) return startHost()
      toast('Connexion au téléphone hôte…')
      const conn = peer.connect(prefix + code, { reliable: true, serialization: 'json' })
      const lost = () => {
        if (this.relay || this.readyState === 3) return
        if (this.readyState === 1) this.end(1006)
        else if (relayEnabled) fallback()
        else fail('Connexion interrompue. Réessaie.')
      }
      conn.on('open', () => {
        if (!this.relay) open((data) => conn.send(data))
      })
      conn.on('data', (raw) => {
        if (!this.relay) incoming(raw)
      })
      conn.on('close', lost)
      conn.on('error', lost)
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
    clearTimeout(this.fallback)
    this.stopRelay?.()
    this.stop?.()
    this.lock?.release()
    if (this.visible) document.removeEventListener('visibilitychange', this.visible)
    this.peer?.destroy()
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
    try {
      peer = new Peer(prefix + 'ecran-' + ticket, options)
    } catch {
      return fail()
    }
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
