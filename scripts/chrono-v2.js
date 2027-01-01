import { room, add, begin, tick, project } from '../engine.js'
const start = Date.now()
for (const n of [2, 4, 8])
  for (const rounds of [10, 12, 14]) {
    const r = room('CHRONO', 2)
    r.rounds = rounds
    for (let i = 0; i < n; i++) add(r, { name: 'Marin ' + i })
    begin(r, start, { seed: n + rounds, ref: n === 4 && rounds === 12 })
    let last = start,
      bytes = 0
    const phases = {}
    const timer = setInterval(() => {
      const now = Date.now()
      phases[r.phase] = (phases[r.phase] || 0) + (now - last)
      last = now
      tick(r, now)
      if (r.seq++ % (r.ctx ? 2 : 5) === 0)
        bytes += Buffer.byteLength(JSON.stringify(project(r, null, now)))
      if (r.phase === 'podium') {
        clearInterval(timer)
        console.log(
          JSON.stringify({
            n,
            rounds,
            seconds: (now - start) / 1000,
            bytes,
            phases,
            points: r.players.map((p) => p.gold),
          }),
        )
      }
    }, 50)
  }
