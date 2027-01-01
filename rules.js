import { tools } from './games/catalog.js'
import { give as grant } from './games/wallet.js'
function prize(r, p, last = false) {
  return r.version === 2
    ? grant(r, p, tools[Math.floor(r.islandRandom() * 20)].name)
    : give(p, r.random, last)
}
export const items = [
  'Bouclier',
  'Boomerang',
  'Échange',
  'Aimant',
  'Bouée',
  'Fantôme',
  'Pelle',
  'Ancre',
]
export const effects = [
  'Bloque échanges et vols',
  'Vole jusqu’à 3 pièces',
  'Permute deux destinations',
  'Double ta part',
  'Sauve la moitié en cas de chute',
  'Poids nul',
  '+4 si seul sur un trésor',
  'Stabilise ton lieu pour tous',
]
export const events = [
  'Marée basse',
  'Pluie d’or',
  'Crabes chapardeurs',
  'Cargaison perdue',
  'Séisme',
  'Navire pirate',
]
export const notes = [
  'Un banc de sable sûr apparaît',
  'Pots doublés, plafond de 30',
  'Deux pots intervertis',
  'Objet offert aux poches vides',
  'Une fissure de plus',
  'Coffre fissuré de 22 pièces',
]
export const base = { volcan: 18, grotte: 12, plage: 4, jungle: 6, temple: 8, epave: 0, camp: 0 }
const names = ['Volcan', 'Grotte', 'Plage', 'Jungle', 'Temple', 'Épave', 'Campement']
export const missions = [
  '3 trésors en solo',
  '3 trésors partagés',
  '2 collectes sur fissure',
  '4 lieux différents',
  '3 visites au même lieu',
  '2 visites à la grotte',
  'Utiliser 2 objets',
  '15 pièces en une prise',
  'Partager avec ',
  'Gagner en solo',
  'Gagner en équipe',
  'Gagner en coopération',
  '3 collectes de suite',
  '3 lieux à pièces en 3 tours',
  'Prendre un pot grossi deux fois',
]
export const targets = [3, 3, 2, 4, 3, 2, 2, 15, 1, 1, 1, 1, 3, 3, 1]
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function mix(list, r) {
  let a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const reference = 'I01 E01 B02 I04 C03 E03 I07 F01 B03 I10 E04 I06'.split(' ')
export function schedule(players, n, r = Math.random, ref = false) {
  let count = players.length,
    even = count % 2 === 0,
    ids = players.map((p) => p.id),
    bosses = mix(ids, r)
  let all = (f, k) =>
    mix(
      Array.from({ length: k }, (_, i) => f + '0' + (i + 1)),
      r,
    )
  let I = mix([...all('I', 9), 'I10'], r),
    E = count < 4 ? [] : even ? all('E', 5) : mix(['E02', 'E03'], r),
    F = mix(
      [...(even ? ['F01'] : []), ...(count >= 4 && !players.some((p) => p.bot) ? ['F02'] : [])],
      r,
    )
  let first = I.splice(
    I.findIndex((x) => ['I01', 'I02', 'I06'].includes(x)),
    1,
  )[0]
  let rest = [
    ...E.slice(0, n / 2 - 3),
    ...all('B', 4).slice(0, count === 2 ? 0 : count === 3 ? 4 : 2),
    ...all('C', 3).slice(0, count === 2 ? 3 : !even ? 2 : n === 14 ? 2 : 1),
    ...F.slice(0, 1),
  ]
  rest = mix([...rest, ...I.slice(0, n - rest.length - 1)], r)
  let list = [first]
  while (rest.length) {
    let i = rest.findIndex((x) => x[0] !== list.at(-1)[0])
    list.push(rest.splice(Math.max(i, 0), 1)[0])
  }
  return assign(players, ref ? reference : list, r, bosses)
}
export function assign(
  players,
  list,
  r,
  bosses = mix(
    players.map((p) => p.id),
    r,
  ),
) {
  const ids = players.map((p) => p.id),
    count = ids.length
  let last = [],
    b = 0
  return list.map((game) => {
    let teams = [],
      boss = null
    if (game[0] === 'E') {
      for (let tries = 0; tries < 40; tries++) {
        let a = mix(ids, r)
        teams = []
        let size = ['E02', 'E03'].includes(game) ? Math.ceil(count / 2) : 2
        while (a.length) teams.push(a.splice(0, size))
        if (
          !teams.some((g) =>
            last.some((h) => g.length === h.length && g.every((x) => h.includes(x))),
          )
        )
          break
      }
      last = teams
    }
    if (game[0] === 'B') boss = bosses[b++ % count]
    return { game, teams, boss }
  })
}
export function calendar(count, n, r) {
  let keys = Object.keys(base),
    size = [0, 0, 3, 4, 5, 6, 6, 7, 7][count],
    ev = mix(events, r)
  let out = []
  for (let i = 0; i < n; i++) {
    let event = i ? ev[i - 1] || '' : ''
    let k = size - (i >= n - 2 && size >= 5 ? 1 : 0)
    let active = i === 0 ? keys.slice(0, k) : [keys[i % 5], keys[(i + 2) % 5], keys[5 + (i % 2)]]
    if (i > 0)
      for (let key of mix(keys, r)) if (!active.includes(key) && active.length < k) active.push(key)
    // La même épave reste sous l’eau sur les deux dernières manches.
    const sunken = k < size ? 'epave' : null
    if (sunken && active.includes(sunken))
      active[active.indexOf(sunken)] = keys.find((id) => id !== sunken && !active.includes(id))
    if (event === events[5]) active[2] = 'pirate'
    if (event === events[0]) active.push('sable')
    out.push({ event, active, sunken })
  }
  return out
}
export function give(p, r, final = false) {
  if (p.item || final) {
    p.gold += 2
    return '+2 pièces'
  }
  p.item = items[[0, 0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7][Math.floor(16 * r())]]
  return p.item
}
export function places(room) {
  let { event, active } = room.cal[room.round - 1]
  room.event = event
  room.sunken = room.cal[room.round - 1].sunken
  if (event === events[3]) for (let p of room.players) if (!p.item) prize(room, p)
  let places = active.map((id, i) => ({
    id,
    name: names[Object.keys(base).indexOf(id)] || (id === 'sable' ? 'Banc de sable' : 'Pirate'),
    gold: room.pots[id] ?? (id === 'sable' ? 9 : 22),
    crack:
      id === 'volcan' ||
      id === 'pirate' ||
      (room.round > 1 && !active.includes('volcan') && i === 0),
  }))
  if (event === events[1]) places.forEach((p) => (p.gold = Math.min(30, p.gold * 2)))
  if (event === events[2]) [places[0].gold, places[1].gold] = [places[1].gold, places[0].gold]
  if (event === events[4]) places.find((p) => !p.crack).crack = true
  return places
}
export function reset(p) {
  Object.assign(p, {
    gold: 0,
    item: null,
    stats: Array(15).fill(0),
    visits: {},
    chain: 0,
    route: [],
    falls: 0,
    ledger: [],
    choice: null,
    ready: false,
  })
}
export function resolve(room) {
  const v2 = room.version === 2 && !room.final
  let { players, places, final } = room,
    log = [],
    results = {},
    swapped = new Set(),
    stable = new Set(),
    order = mix(players, rng(room.seed))
  for (let p of order) {
    let a = p.choice || {},
      place = places.find((x) => x.id === a.place)?.id
    results[p.id] = {
      place:
        place ||
        (v2 && places.find((x) => x.gold && !x.crack && !x.danger)?.id) ||
        places.find((x) => !x.crack).id,
      auto: !place || !!a.assisted,
      item: !final && a.use ? p.item : null,
      who: players.find((q) => q.id === a.target && p !== q)?.id,
    }
  }
  let used = (p) => {
    let v = results[p.id]
    log.push(
      p.name +
        ' · ' +
        v.item +
        (v.who
          ? ' → ' + players.find((q) => q.id === v.who).name
          : v.item === 'Ancre'
            ? ' → ' + places.find((x) => x.id === v.place).name
            : ''),
    )
    p.item = null
    p.stats[6]++
  }
  for (let p of order) {
    let v = results[p.id]
    if (v.item === 'Ancre' || v.item === 'Rayon réducteur') stable.add(v.place)
    if (v.item && (v2 ? v.item !== 'Échange' : !['Échange', 'Boomerang'].includes(v.item))) used(p)
  }
  for (let p of order) {
    let v = results[p.id],
      q = results[v.who]
    if (v.item !== 'Échange') continue
    if (!q || q.item === 'Bouclier' || swapped.has(p.id) || swapped.has(v.who)) {
      log.push(
        p.name + ' · échange rendu ' + (q ? '→ ' + players.find((x) => x.id === v.who).name : ''),
      )
      continue
    }
    ;[v.place, q.place] = [q.place, v.place]
    swapped.add(p.id)
    swapped.add(v.who)
    used(p)
  }
  for (let x of places) {
    let g = players.filter((p) => results[p.id].place === x.id),
      n = g.length
    if (!n) {
      if (base[x.id]) room.pots[x.id] = Math.min(24, room.pots[x.id] + 3)
      continue
    }

    let fall =
      x.crack && !stable.has(x.id) && g.filter((p) => results[p.id].item !== 'Fantôme').length >= 2
    if (v2 && !fall) room.remainders += x.gold % n
    for (let p of g) {
      let v = results[p.id],
        s = p.stats,
        part = Math.floor(x.gold / n)
      let gain = fall
        ? v.item === 'Bouée'
          ? Math.floor(part / 2)
          : 0
        : part * (v.item === 'Aimant' ? 2 : 1) + (v.item === 'Pelle' && n === 1 && part ? 4 : 0)
      if (v2) {
        const entry =
          !fall && p.choice?.place === x.id && x.offers?.find((o) => o.id === p.choice.scene)
        if (entry?.replace) gain = 0
        v.count = n
        v.part = part
      }
      p.gold += gain
      v.fall = fall
      v.gain = gain
      v.text = fall
        ? 'Plouf ! ' + n + ' visiteurs · +' + gain
        : x.gold
          ? x.gold + ' ÷ ' + n + ' → +' + gain
          : p.item
            ? prize(room, p)
            : x.id === 'camp'
              ? (p.item = 'Bouée')
              : prize(room, p)
      if (final) continue
      let visits = p.visits
      visits[x.id] = (visits[x.id] || 0) + 1
      s[3] = Object.keys(visits).length
      s[4] = Math.max(...Object.values(visits))
      s[5] = visits.grotte || 0
      if (fall) p.falls++
      p.chain = fall ? 0 : p.chain + 1
      s[12] = Math.max(s[12], p.chain)
      p.route = !fall && part ? [...p.route, x.id].slice(-3) : []
      s[13] = Math.max(s[13], new Set(p.route).size)
      if (!fall) {
        if (x.crack) s[2]++
        if (part) {
          s[n === 1 ? 0 : 1]++
          s[7] = Math.max(s[7], gain)
          if (g.some((q) => q.id === p.friend)) s[8] = 1
          if (room.pots[x.id] >= base[x.id] + 6) s[14] = 1
        }
      }
    }
    if (x.id in base) room.pots[x.id] = base[x.id]
  }
  for (let p of order) {
    let v = results[p.id],
      q = players.find((q) => q.id === v.who)
    if (v2 || v.item !== 'Boomerang') continue
    if (!q || results[q.id].item === 'Bouclier' || !q.gold) {
      log.push(p.name + ' · vol rendu ' + (q ? '→ ' + q.name : ''))
      continue
    }
    let take = Math.min(3, q.gold)
    q.gold -= take
    p.gold += take
    used(p)
    log[log.length - 1] += ' (+' + take + ')'
  }
  room.log = log
  room.results = results
}
export function reward(room) {
  if (room.version === 2 && room.game.startsWith('S')) throw Error('paiement social séparé')
  let { players, game, ctx, teams = [], boss } = room,
    f = game[0],
    winners = [],
    a = ctx.scores,
    top = Math.max(...Object.values(a)),
    tie = teams.length && teams.every((g) => a[g[0]] === top)
  for (let p of players) {
    let score = a[p.id],
      win = score === top,
      rank = players.filter((q) => a[q.id] > score).length
    let gain =
      f === 'I'
        ? [6, 4, 3, 2][Math.min(3, rank)]
        : f === 'E'
          ? tie
            ? 3
            : win
              ? 5
              : 2
          : f === 'B'
            ? score
              ? p.id === boss
                ? 6
                : 5
              : 2
            : f === 'C'
              ? score
                ? 4
                : 0
              : score
    p.gold += gain
    p.award = { score, gain }
    if (f === 'I' && win) {
      p.stats[9]++
      winners.push(p)
    }
    if (f === 'E' && win && !tie) {
      p.stats[10]++
      winners.push(p)
    }
    if (f === 'B' && p.id === boss && score) winners.push(p)
    if (f === 'C' && score) p.stats[11]++
  }
  if (winners.length) {
    let p = mix(winners, room.random)[0]
    p.award.item = prize(room, p, room.round === room.rounds)
  }
}
export function compare(a, b) {
  return b.gold - a.gold || b.stats[0] - a.stats[0] || b.stats[9] - a.stats[9]
}
