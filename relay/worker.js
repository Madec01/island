const origin = 'https://madec01.github.io'
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json',
}
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers })
const valid = (x) => typeof x === 'string' && /^[a-f0-9]{48}$/.test(x)
const packet = (x, max) => typeof x === 'string' && x.length <= max && /^[+a-zA-Z0-9/=]+$/.test(x)
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (path === '/')
      return new Response(
        'À la dérive · Relais des salons. Ouvre https://madec01.github.io/island/exploration/ pour jouer.',
        { headers: { 'Content-Type': 'text/plain;charset=utf-8' } },
      )
    if (request.method === 'OPTIONS') return new Response(null, { headers })
    if (path != '/v1' || request.method !== 'POST') return reply({}, 404)
    if (request.headers.has('origin') && request.headers.get('origin') !== origin)
      return reply({}, 403)
    if (+request.headers.get('content-length') > 400000) return reply({}, 413)
    const raw = await request.text()
    if (raw.length > 400000) return reply({}, 413)
    let m
    try {
      m = JSON.parse(raw)
    } catch {
      return reply({}, 400)
    }
    const { code, id, owner, pub, data, op } = m || {}
    if (typeof code !== 'string' || !/^[A-Z2-9]{6}$/.test(code)) return reply({}, 400)
    const now = Date.now(),
      sql = (q, ...a) => env.DB.prepare(q).bind(...a)
    if (op === 'host') {
      if (
        !valid(owner) ||
        !packet(pub, 96) ||
        !Array.isArray(data) ||
        data.length > 24 ||
        data.some((x) => !valid(x?.id) || !packet(x.body, 65536))
      )
        return reply({}, 400)
      const tasks = [
        sql(
          'INSERT INTO rooms(code,owner,pub,seen) VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET seen=excluded.seen,owner=excluded.owner,pub=excluded.pub WHERE rooms.owner=excluded.owner OR rooms.seen<? RETURNING code',
          code,
          owner,
          pub,
          now,
          now - 120000,
        ),
        ...data.map((x) =>
          sql(
            'UPDATE links SET outbox=? WHERE code=? AND id=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND owner=?)',
            x.body,
            code,
            x.id,
            code,
            owner,
          ),
        ),
        sql(
          'SELECT id,pub,inbox FROM links WHERE code=? AND seen>? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND owner=?) ORDER BY seen DESC LIMIT 24',
          code,
          now - 20000,
          code,
          owner,
        ),
      ]
      if (m.start || Math.random() < 0.01) {
        tasks.push(
          sql('DELETE FROM links WHERE seen<?', now - 120000),
          sql('DELETE FROM rooms WHERE seen<?', now - 120000),
        )
      }
      const rows = await env.DB.batch(tasks)
      if (!rows[0].results.length) return reply({}, 409)
      return reply({ links: rows[1 + data.length].results })
    }
    if (op === 'end' && valid(owner)) {
      await env.DB.batch([
        sql(
          'DELETE FROM links WHERE code=? AND EXISTS(SELECT 1 FROM rooms WHERE code=? AND owner=?)',
          code,
          code,
          owner,
        ),
        sql('DELETE FROM rooms WHERE code=? AND owner=?', code, owner),
      ])
      return reply({})
    }
    if (op === 'find') {
      const room = await sql(
        'SELECT pub FROM rooms WHERE code=? AND seen>?',
        code,
        now - 25000,
      ).first()
      return room ? reply(room) : reply({}, 404)
    }
    if (op === 'client' && valid(id) && packet(pub, 96) && packet(data, 32768)) {
      const message = await sql(
        'INSERT INTO links(code,id,pub,inbox,seen) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM rooms WHERE code=? AND seen>?) AND (EXISTS(SELECT 1 FROM links WHERE code=? AND id=?) OR (SELECT COUNT(*) FROM links WHERE code=? AND seen>?)<24) ON CONFLICT(code,id) DO UPDATE SET inbox=excluded.inbox,seen=excluded.seen WHERE links.pub=excluded.pub RETURNING outbox',
        code,
        id,
        pub,
        data,
        now,
        code,
        now - 25000,
        code,
        id,
        code,
        now - 20000,
      ).first()
      return message ? reply(message) : reply({}, 404)
    }
    return reply({}, 400)
  },
}
