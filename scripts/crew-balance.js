import { games } from '../games/group.js'
import { rng } from '../rules.js'
export function setup(code, n, seed = 1, duration = 45) {
  const players = Array.from({ length: n }, (_, i) => ({
    id: 'p' + i,
    animal: i,
    name: ['Mika', 'Alix', 'Jade', 'Léo', 'Mona', 'Rosalie', 'Ada', 'Ninon'][i],
    color: ['#34aaf3', '#ff5975', '#ff8a43', '#96df45'][i % 4],
  }))
  const ids = players.map((p) => p.id),
    teams = []
  const pending = ids.slice()
  if (code[0] === 'E')
    while (pending.length)
      teams.push(pending.splice(0, ['E02', 'E03'].includes(code) ? Math.ceil(n / 2) : 2))
  const c = {
    players,
    bots: ids,
    teams,
    t: 0,
    dt: 0.05,
    duration,
    boss: ids[0],
    state: {},
    scores: Object.fromEntries(ids.map((i) => [i, 0])),
    random: rng(seed),
  }
  games[code].init(c)
  return c
}
export function run(code, n, seed = 1, duration = 45) {
  const c = setup(code, n, seed, duration)
  for (let i = 1; i <= duration * 20; i++) {
    c.t = i / 20
    games[code].tick(c)
  }
  return c
}
if (typeof process !== 'undefined' && process.argv[1]?.endsWith('crew-balance.js')) {
  for (const code of Object.keys(games).filter((k) => ['B', 'C'].includes(k[0]))) {
    for (const n of [3, 4, 6, 8]) {
      const scores = [],
        values = []
      for (let i = 1; i <= Number(process.argv[2] || 50); i++) {
        const c = run(code, n, i)
        scores.push(c.scores.p0)
        const v = c.state.pub
        values.push(v.total ?? v.hits ?? v.progress ?? v.water)
        values.goal = v.goal
      }
      const avg = (a) => +(a.reduce((x, y) => x + y) / a.length).toFixed(2)
      console.log(
        code,
        n,
        avg(scores),
        avg(values),
        values.goal || '',
        Math.min(...values),
        Math.max(...values),
      )
    }
  }
}
