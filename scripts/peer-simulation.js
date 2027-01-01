// Adaptateur réservé au test navigateur. Les onglets distincts partagent ici une origine de laboratoire.
class Channel {
  callbacks = {}
  on(k, f) {
    ;(this.callbacks[k] ??= []).push(f)
  }
  emit(k, ...args) {
    for (const f of this.callbacks[k] || []) f(...args)
  }
}
class Link extends Channel {
  open = true
  bufferSize = 0
  constructor(id, side) {
    super()
    this.ch = new BroadcastChannel(id)
    this.ch.onmessage = (e) => {
      if (e.data === null) this.emit('open')
      else this.emit('data', e.data)
    }
    if (side) this.ch.postMessage(null)
  }
  send(s) {
    this.ch.postMessage(s)
  }
  close() {
    this.open = false
    this.ch.close()
  }
}
export class Peer extends Channel {
  constructor(id) {
    super()
    if (typeof id === 'string') {
      this.ch = new BroadcastChannel(id)
      this.ch.onmessage = (e) => this.emit('connection', new Link(e.data, true))
    }
    setTimeout(() => this.emit('open'), 5)
  }
  connect(code) {
    this.ch = new BroadcastChannel(code)
    const key = crypto.randomUUID(),
      link = new Link(key, false)
    this.ch.postMessage(key)
    return link
  }
  destroy() {
    this.ch?.close()
    this.destroyed = true
  }
}
