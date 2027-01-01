import { games, room, begin, add, tick, project } from '../engine.js'
const start = Date.now()
for (let rounds of [10, 12, 14]) {
  let r = room('CHRONO')
  r.rounds = rounds
  for (let i = 0; i < 4; i++) add(r, { bot: true })
  begin(r, start, { ref: rounds === 12, seed: rounds })
  let active = 0,
    bytes = 0,
    last = start
  let timer = setInterval(async () => {
    let now = Date.now()
    if (r.phase === 'play') active += now - last
    last = now
    if (r.phase === 'loot' && !games[r.plan.game]) {
      let file = r.plan.game.startsWith('B') ? 'boss' : 'team'
      Object.assign(games, await import('../games/crew-' + file + '.js?v=' + r.round))
    }
    let phase = r.phase
    tick(r, now)
    if (r.seq++ % (r.ctx ? 2 : 5) === 0)
      bytes += Buffer.byteLength(JSON.stringify(project(r, null, now)))
    if (phase !== r.phase)
      console.log(rounds, r.round, r.phase, r.game || '-', (now - start) / 1000)
    if (r.phase === 'podium') {
      clearInterval(timer)
      console.log(
        JSON.stringify({
          rounds,
          total: (now - start) / 1000,
          active: active / 1000,
          bytes,
          points: r.players.map((p) => p.gold),
        }),
      )
    }
  }, 50)
}
