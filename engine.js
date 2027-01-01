import {
  base,
  reset,
  schedule,
  mix,
  calendar,
  places,
  resolve,
  reward,
  compare,
  missions,
  targets,
  rng,
  events,
} from './rules.js'
import { games as solo } from './games/solo.js'
import { games as group } from './games/group.js'
export const games = { ...solo, ...group }
export const palette = [
  '#ff735a',
  '#6dd153',
  '#bb96ff',
  '#f2a347',
  '#57cee8',
  '#ff86bc',
  '#ffdf40',
  '#4389ff',
]
export function add(room, data) {
  let players = room.players
  if (players.length >= 8 || room.phase !== 'lobby') return
  let available = (key, a) => a.filter((v) => !players.some((p) => p[key] === v))
  let animals = available(
      'animal',
      palette.map((_, i) => i),
    ),
    colors = available('color', palette)
  let id = 'p' + room.uid++,
    name =
      String(data.name || '')
        .normalize()
        .replace(/[^\p{L}\p{N} -]/gu, '')
        .trim()
        .slice(0, 11) || 'Marin ' + id.slice(1)
  if (players.some((p) => p.name === name)) name += ' ' + id.slice(1)
  let p = {
    id,
    name,
    animal: animals.includes(data.animal) ? data.animal : animals[0],
    color: colors.includes(data.color) ? data.color : colors[0],
    bot: !!data.bot,
    away: 0,
  }
  reset(p)
  players.push(p)
  return p
}
export function room(code) {
  return {
    code,
    players: [],
    uid: 1,
    phase: 'lobby',
    serial: 0,
    match: 0,
    round: 0,
    rounds: 12,
    seq: 0,
    deadline: 0,
    start: Date.now(),
    places: [],
    results: {},
    log: [],
    intro: true,
  }
}
function enter(r, phase, duration, now) {
  Object.assign(r, {
    phase,
    start: now,
    deadline: duration ? now + duration * 1000 : 0,
    serial: r.serial + 1,
  })
}
export function begin(r, now, opt = {}) {
  if (r.phase !== 'lobby' || r.players.length < 2) return
  let { players, rounds } = r
  r.match++
  r.random = opt.seed != null ? rng(opt.seed) : Math.random
  r.cal = calendar(players.length, rounds, r.random)
  r.program = schedule(players, rounds, r.random, opt.ref && players.length === 4 && rounds === 12)
  if (opt.force) {
    let found = r.program.findIndex((x) => x.game === opt.force)
    if (found >= 0) [r.program[0], r.program[found]] = [r.program[found], r.program[0]]
    else if (Object.hasOwn(games, opt.force)) {
      let g = games[opt.force],
        ids = players.map((p) => p.id),
        n = ids.length
      if (opt.force !== 'HELI' && n >= (g.min || 2) && (!g.even || n % 2 === 0)) {
        let teams = [],
          size = ['E02', 'E03'].includes(opt.force) ? Math.ceil(n / 2) : 2
        if (opt.force[0] === 'E') while (ids.length) teams.push(ids.splice(0, size))
        r.program[0] = { game: opt.force, teams, boss: opt.force[0] === 'B' ? ids[0] : null }
      }
    }
  }
  if (events.includes(opt.event))
    r.cal[0] = {
      event: opt.event,
      active: [...r.cal[0].active, ...(opt.event === events[0] ? ['sable'] : [])],
    }
  if (opt.event === events[5]) r.cal[0].active[2] = 'pirate'
  r.pots = { ...base }
  r.round = 0
  r.final = false
  let options = mix(
    targets
      .map((_, i) => i)
      .filter(
        (i) =>
          (i !== 10 || r.program.some((x) => x.game[0] === 'E')) &&
          (i !== 5 || r.cal.filter((x) => x.active.includes('grotte')).length >= 2) &&
          (i !== 14 ||
            r.cal.some(
              (x, j) =>
                j > 1 &&
                x.active.some(
                  (k) =>
                    base[k] && r.cal.slice(0, j).filter((y) => y.active.includes(k)).length >= 2,
                ),
            )),
      ),
    r.random,
  )
  for (let p of players) {
    reset(p)
    p.mission = options.pop()
    p.friend = mix(
      players.filter((q) => q !== p),
      r.random,
    )[0].id
  }
  if (r.intro) enter(r, 'intro', 14, now)
  else nextRound(r, now)
}
function nextRound(r, now) {
  r.results = {}
  r.log = []
  r.sunken = null
  r.seed = Math.floor(r.random() * 2 ** 31)
  r.event = ''
  r.final = r.round === r.rounds
  for (let p of r.players) {
    p.choice = null
    p.ready = false
    p.award = null
    p.think = 3 + r.random() * 9
    if (r.final) p.before = p.gold
  }
  if (r.final) {
    r.places = [8, 15, 30].map((gold, i) => ({
      id: ['plage', 'camp', 'epave'][i],
      name: 'Coffre ' + gold,
      gold,
      crack: i === 2,
    }))
    r.plan = { game: 'HELI', teams: [], boss: null }
  } else {
    r.round++
    r.places = places(r)
    r.plan = r.program[r.round - 1]
  }
  enter(r, 'announce', 6, now)
}
const auto = (p, now) => p.bot || !!(p.away && now - p.away > 3500)
function create(r, demo) {
  let c = {
    players: r.players.map(({ id, name, color, animal, bot }) => ({
      id,
      name,
      color,
      animal,
      bot,
    })),
    teams: r.teams,
    boss: r.boss,
    state: {},
    scores: Object.fromEntries(r.players.map((p) => [p.id, 0])),
    t: 0,
    duration: r.final ? 38 : 15 + r.rounds * 2.5,
    dt: 0.05,
    random: r.random,
    bots: r.players.filter((p) => demo || p.bot).map((p) => p.id),
  }
  games[r.game].init(c)
  r.ctx = c
}
function record(r, label) {
  for (let p of r.players)
    p.ledger.push({ label, delta: p.gold - (p.ledger.at(-1)?.total || 0), total: p.gold })
}
export function advance(r, now) {
  switch (r.phase) {
    case 'intro':
    case 'evolve':
      return nextRound(r, now)
    case 'announce':
      return enter(r, 'choice', 15, now)
    case 'choice':
      return enter(r, 'lock', 0.4, now)
    case 'lock':
      resolve(r)
      record(r, r.final ? 'Coffres' : 'Île ' + r.round)
      return enter(r, 'reveal', 6, now)
    case 'reveal':
      return enter(r, 'loot', 3, now)
    case 'loot':
      Object.assign(r, r.plan)
      create(r, true)
      return enter(r, 'demo', 7, now)
    case 'demo':
      create(r, false)
      return enter(r, 'count', 3, now)
    case 'count':
      return enter(r, 'play', r.ctx.duration, now)
    case 'play':
      reward(r)
      record(r, r.game)
      return enter(r, 'result', 8, now)
    case 'result':
      r.ctx = null
      r.game = null
      r.teams = []
      r.boss = null
      if (!r.final) return enter(r, 'evolve', 4, now)
      for (let p of r.players) {
        p.bonus = p.stats[p.mission] >= targets[p.mission] ? 8 : 0
        p.gold += p.bonus
      }
      record(r, 'Mission')
      return enter(r, 'podium', 0, now)
  }
}
export function tick(r, now) {
  if (!r.deadline) return
  let t = (now - r.start) / 1000
  if (r.phase === 'choice') {
    for (let p of r.players)
      if (!p.ready && auto(p, now) && t >= p.think) {
        p.choice ??= {
          place: mix(p.bot ? r.places : r.places.filter((x) => !x.crack), r.random)[0].id,
          use: p.bot && !!p.item,
          target:
            p.bot && ['Boomerang', 'Échange'].includes(p.item)
              ? mix(
                  r.players.filter((q) => q !== p),
                  r.random,
                )[0].id
              : null,
          assisted: !p.bot,
        }
        p.ready = true
      }
    if (r.players.every((p) => p.ready)) r.deadline = Math.min(r.deadline, now + 350)
  }
  if (['demo', 'play'].includes(r.phase)) {
    let c = r.ctx,
      demo = r.phase === 'demo'
    c.bots = r.players.filter((p) => auto(p, now) || (demo && !p.practice)).map((p) => p.id)
    let target = Math.min(t, c.duration)
    while (c.t + 0.049999 <= target) {
      c.t = Math.round((c.t + 0.05) * 100) / 100
      games[r.game].tick(c)
    }
  }
  if (now >= r.deadline) {
    if (r.phase === 'demo') for (let p of r.players) p.practice = false
    advance(r, now)
  }
}
export function input(r, p, m, now) {
  if (!p || (r.deadline && now >= r.deadline)) return
  if (
    m.type === 'reaction' &&
    ['😂', '💦', '❤️', '😱'].includes(m.value) &&
    now - (p.reactAt || 0) > 2000
  ) {
    p.reaction = m.value
    p.reactAt = now
  }
  if (
    r.phase === 'choice' &&
    m.type === 'pick' &&
    !p.ready &&
    r.places.some((x) => x.id === m.place)
  ) {
    let target = r.players.find((q) => q !== p && q.id === m.target)?.id
    if (m.use && ['Boomerang', 'Échange'].includes(p.item) && !target && m.ready) return
    p.choice = { place: m.place, use: !!m.use, target: m.use ? target : null }
    p.ready = !!m.ready
  }
  if (['demo', 'play'].includes(r.phase) && m.type === 'act' && m.a && typeof m.a === 'object') {
    if (r.phase === 'demo') p.practice = true
    let c = r.ctx
    c.latency = Math.max(0, Math.min(0.15, (now - Number(m.at || now)) / 1000)) || 0
    games[r.game].input(c, p.id, m.a)
  }
}
function mission(r, p) {
  return {
    label:
      missions[p.mission] + (p.mission === 8 ? r.players.find((q) => q.id === p.friend).name : ''),
    value: Math.min(targets[p.mission], p.stats[p.mission]),
    target: targets[p.mission],
  }
}
export function project(r, id, now) {
  let me = r.players.find((p) => p.id === id),
    end = r.phase === 'podium',
    lobby = r.phase === 'lobby',
    ranked = end ? [...r.players].sort(compare) : r.players
  let {
    code,
    match,
    serial,
    round,
    rounds,
    phase,
    start,
    deadline,
    places,
    event,
    results,
    log,
    host,
    intro,
    muted,
    final,
    game,
    teams,
    boss,
    seed,
  } = r
  return {
    v: 1,
    sunken: lobby ? null : r.sunken,
    code,
    match,
    serial,
    round,
    rounds,
    phase,
    start,
    deadline,
    places,
    event,
    results,
    log,
    host,
    intro,
    muted,
    final,
    game,
    teams,
    boss,
    seed,
    now,
    seq: r.seq,
    ready: r.players.filter((p) => p.ready).length,
    players: ranked.map((p) => ({
      id: p.id,
      name: p.name,
      animal: p.animal,
      color: p.color,
      bot: p.bot,
      away: !!p.away,
      gold: p.gold,
      reaction: now - p.reactAt < 1800 ? p.reaction : '',
      award: p.award,
      ...(end
        ? {
            rank: ranked.findIndex((q) => !compare(p, q)) + 1,
            mission: mission(r, p),
            bonus: p.bonus,
            before: p.before,
            chest: p.ledger.at(-3).delta,
            rescue: p.ledger.at(-2).delta,
            solo: p.stats[0],
            wins: p.stats[9],
            title: title(p),
          }
        : {}),
    })),
    me: me
      ? {
          id,
          item: me.item,
          ready: me.ready,
          choice: me.choice,
          ...(!lobby ? { mission: mission(r, me) } : {}),
        }
      : null,
    view: r.ctx ? games[game].view(r.ctx, me?.id || null) : null,
  }
}

function title(p) {
  const s = p.stats
  if (p.falls >= 3) return 'Roi du plongeon · ' + p.falls
  if (s[10] >= 2) return 'Capitaine des duos · ' + s[10]
  if (s[9] >= 2) return 'As des défis · ' + s[9]
  if (s[0] >= 3) return 'Loup solitaire · ' + s[0]
  if (s[2] >= 2) return 'Tête brûlée · ' + s[2]
  if (s[6] >= 2) return 'Bricoleur · ' + s[6]
  if (s[3] >= 4) return 'Globe-trotter · ' + s[3] + ' lieux'
  return 'Bon camarade · ' + s[1] + ' partages'
}
