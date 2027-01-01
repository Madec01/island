// Transport de secours pour les Wi-Fi isolés. Le relais ne reçoit que
// des enveloppes chiffrées, les clés privées restent dans chaque navigateur.
const url = 'https://ile-salon-madec01.madec.chatgpt.site/v1'
const random = (n) => crypto.getRandomValues(new Uint8Array(n))
const token = () => Array.from(random(24), (x) => x.toString(16).padStart(2, '0')).join('')
const encode = (a) => btoa(String.fromCharCode(...new Uint8Array(a)))
const decode = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const algorithm = { name: 'ECDH', namedCurve: 'P-256' }
async function identity() {
  const { publicKey, privateKey } = await crypto.subtle.generateKey(algorithm, false, ['deriveKey'])
  return {
    pub: encode(await crypto.subtle.exportKey('raw', publicKey)),
    async connect(pub, code, id) {
      const publicKey = await crypto.subtle.importKey('raw', decode(pub), algorithm, false, [])
      const key = await crypto.subtle.deriveKey(
        { name: 'ECDH', public: publicKey },
        privateKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
      )
      const params = (iv, direction) => ({
        name: 'AES-GCM',
        iv,
        additionalData: new TextEncoder().encode(code + id + direction),
      })
      return {
        async seal(body, direction) {
          const iv = random(12)
          const ciphertext = await crypto.subtle.encrypt(
            params(iv, direction),
            key,
            new TextEncoder().encode(JSON.stringify(body)),
          )
          return encode(iv) + encode(ciphertext)
        },
        async read(body, direction) {
          const raw = decode(body)
          const plain = await crypto.subtle.decrypt(
            params(raw.slice(0, 12), direction),
            key,
            raw.slice(12),
          )
          return JSON.parse(new TextDecoder().decode(plain))
        },
      }
    },
  }
}
async function request(m) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4800)
  try {
    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(m),
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    if (!res.ok) throw Object.assign(Error('Relais ' + res.status), { status: res.status })
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}
// Les commandes sont conservées jusqu’à l’accusé de réception. Un seul
// instantané est utile, mais une attribution de place doit toujours arriver.
function mailbox(keys, side) {
  let out = [],
    serial = 0,
    received = 0,
    snapshot,
    stamp = 0,
    previous = 0
  return {
    push(raw) {
      const m = JSON.parse(raw)
      if (m.phase && !m.type) {
        snapshot = raw
        stamp++
        return
      }
      if (m.type === 'ping' || m.pong) return
      if (out.length < 160) out.push([++serial, raw])
    },
    async pack() {
      const items = []
      let length = 0
      for (const entry of out) {
        length += entry[1].length
        if (length > 10000) break
        items.push(entry)
      }
      return keys.seal({ items, ack: received, snapshot, stamp }, side)
    },
    async consume(raw, deliver) {
      const m = await keys.read(raw, 1 - side)
      if (!Array.isArray(m.items) || !Number.isSafeInteger(m.ack) || m.ack > serial) return
      out = out.filter(([n]) => n > m.ack)
      for (const [n, value] of m.items) {
        if (n !== received + 1 || typeof value !== 'string') continue
        received = n
        deliver(value)
      }
      if (side === 0 && m.snapshot && m.stamp > previous) {
        previous = m.stamp
        deliver(m.snapshot)
      }
    },
  }
}
export function hostRelay(code, accept, online, stopped) {
  const owner = token(),
    links = new Map()
  let done = false,
    started = false
  async function run() {
    const local = await identity()
    while (!done) {
      try {
        const data = []
        for (const [id, l] of links) {
          if (Date.now() - l.last > 21000) {
            l.socket.close()
            links.delete(id)
            continue
          }
          data.push({ id, body: await l.box.pack() })
        }
        if (done) return
        const result = await request({
          op: 'host',
          start: !started,
          code,
          owner,
          pub: local.pub,
          data,
        })
        if (done) return
        if (!started) {
          started = true
          await online()
        }
        for (const { id, pub, inbox } of result.links) {
          try {
            let l = links.get(id)
            if (!l) {
              if (links.size >= 24) continue
              const box = mailbox(await local.connect(pub, code, id), 1)
              const socket = accept(
                (raw) => box.push(raw),
                (reason) => box.push(JSON.stringify({ closing: reason || 1000 })),
              )
              if (!socket) continue
              l = { box, socket }
              links.set(id, l)
            }
            l.last = Date.now()
            await l.box.consume(inbox, (raw) => l.socket.receive(raw))
          } catch {}
        }
        await wait(links.size ? 110 : 950)
      } catch (e) {
        if (e.status === 409) {
          stopped()
          return
        }
        await wait(1700)
      }
    }
  }
  run().catch(stopped)
  return () => {
    done = true
    if (started) request({ op: 'end', code, owner }).catch(() => {})
  }
}
export async function guestRelay(code, claim, deliver, closed) {
  const local = await identity(),
    id = token()
  let box
  for (let i = 0; i < 5 && !closed(); i++) {
    try {
      const { pub } = await request({ op: 'find', code })
      box = mailbox(await local.connect(pub, code, id), 0)
      break
    } catch (e) {
      if (i === 4) throw e
      await wait(700)
    }
  }
  if (!box || closed() || !claim((raw) => box.push(raw))) return
  let last = Date.now(),
    lastBody
  while (!closed()) {
    try {
      const { outbox } = await request({
        op: 'client',
        id,
        code,
        pub: local.pub,
        data: await box.pack(),
      })
      if (closed()) return
      if (outbox && outbox !== lastBody) {
        await box.consume(outbox, deliver)
        lastBody = outbox
        last = Date.now()
      }
      await wait(100)
    } catch (e) {
      if (e.status === 404) throw e
      await wait(480)
    }
    if (Date.now() - last > 14000) throw Error('Hôte silencieux')
  }
}
