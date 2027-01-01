export { ids, name, choose, index, mapPlayers } from './crew-kit.js'
import { ids, mapPlayers, choose } from './crew-kit.js'
export function mix(c, arr) {
  const a = arr.slice()
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(c.random() * (k + 1))
    ;[a[k], a[j]] = [a[j], a[k]]
  }
  return a
}
export function rotate(arr, id) {
  const i = arr.indexOf(id)
  return arr.slice(i).concat(arr.slice(0, i))
}
export function fresh(c, values, key = '', skip = []) {
  const hist = c.state.memory,
    k = c.state.pub.code + key
  const seen = (hist[k] ??= [])
  const options = values.filter((x) => !skip.includes(x))
  if (!options.length) {
    c.cancelled = true
    return undefined
  }
  while (seen.length && options.every((x) => seen.includes(x))) seen.shift()
  const value = choose(
    c,
    options.filter((v) => !seen.includes(v)),
  )
  seen.push(value)
  return value
}
export function topic(c, bank, key = 'topic', filter = () => true) {
  const all = bank.map((_, i) => i).filter((i) => filter(bank[i]))
  const selected = fresh(c, all, key)
  // Aucune distribution en cas d’épuisement du filtre. La vue annulée
  // ne projette ni le contenu de la banque ni les rôles.
  return bank[selected] ?? []
}
export function actor(c, key = 'actor', skip = []) {
  return fresh(c, ids(c), key, skip)
}
export function phase(c, stage, length, heading, speaker = null) {
  Object.assign(c.state.pub, {
    stage,
    from: c.t,
    until: Math.min(c.duration, c.t + length),
    heading,
    speaker,
  })
}
export function finish(c, heading, win, reward) {
  const s = c.state
  s.win = win
  s.reward = mapPlayers(c, reward)
  s.pub.scores = { ...c.scores }
  s.pub.winners = win
  phase(c, 'verdict', 4, heading)
}
export function coop(c, ok, heading) {
  c.scores = mapPlayers(c, () => +ok)
  finish(c, heading ?? (ok ? 'Objectif atteint !' : 'Objectif manqué'), ok ? ids(c) : [], () =>
    ok ? 4 : 0,
  )
}
export function individual(c, heading, bonus = 0) {
  const all = ids(c),
    s = c.state
  const metric = (id) => c.scores[id] / (s.chances?.[id] || 1)
  const rank = (id) => all.filter((i) => metric(i) > metric(id)).length
  finish(
    c,
    heading,
    all.filter((i) => !rank(i)),
    (id) => ([6, 4, 3][rank(id)] ?? 2) + bonus,
  )
}
export function teams(c, heading) {
  const best = Math.max(...Object.values(c.scores)),
    winners = ids(c).filter((i) => c.scores[i] === best)
  const draw = winners.length === c.players.length
  finish(c, draw ? 'Égalité !' : heading, draw ? [] : winners, (id) =>
    draw ? 3 : winners.includes(id) ? 5 : 2,
  )
}
