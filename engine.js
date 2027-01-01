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
  missions as originalMissions,
  targets as originalTargets,
  rng,
  events,
} from './rules.js'
import { games as solo } from './games/solo.js'
import { games as group } from './games/group.js'
import { games as social, duration, pay, winners } from './games/social.js'
import { defaults, prepare, socialList, arcade } from './games/program.js'
import { initIsland, board, land, settle, afterChallenge } from './games/voyage.js'
import { startScenes, tickScenes, actScene, sceneView } from './games/adventure.js'
const missions = [
  ...originalMissions,
  'Participer à 2 découvertes',
  'Déposer 15 au camp',
  'Rencontrer 2 marchands différents',
  'Encaisser au 3e palier',
  'Aider la quête deux fois',
]
const targets = [...originalTargets, 2, 15, 2, 1, 2]
export const games = { ...solo, ...group, ...social }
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
export function room(code, version = 1) {
  return {
    code,
    version,
    options: { ...defaults },
    history: {},
    world: null,
    quick: false,
    ctx: null,
    game: null,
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
  r.ref = !!opt.ref
  r.quick = r.version === 2 && !!r.options.quick
  if (
    r.quick &&
    !arcade.includes(r.options.quick) &&
    (!socialList(r).length ||
      (r.options.quick !== 'series' && !socialList(r).includes(r.options.quick)))
  )
    return
  r.match++
  r.time = now
  r.skipped = new Set()
  const stream = (salt) =>
    rng(opt.seed != null ? Number(opt.seed) ^ salt : crypto.getRandomValues(new Uint32Array(1))[0])
  r.islandRandom = stream(0x613852)
  r.botRandom = stream(0x1145da)
  r.socialRandom = stream(0x41680)
  r.random = opt.seed != null ? rng(opt.seed) : Math.random
  r.cal = calendar(players.length, rounds, r.random)
  r.program =
    r.version === 2
      ? prepare(r, opt)
      : schedule(players, rounds, r.random, opt.ref && players.length === 4 && rounds === 12)
  if (opt.force) {
    if (opt.force === 'S13') r.options.seated = true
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
  if (r.version === 2 && !r.quick) initIsland(r, opt)
  let options = mix(
    targets
      .map((_, i) => i)
      .filter(
        (i) =>
          (i < 15 || r.version === 2) &&
          (r.version !== 2 || i !== 11 || r.program.some((x) => x.game[0] === 'C')) &&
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
    if (r.version === 2)
      Object.assign(p, {
        flags: {},
        bank: 0,
        buddy: null,
        buddyUntil: 0,
        tip: '',
        receipt: [],
        stats: Array(20).fill(0),
      })
    p.mission = options.pop()
    p.friend = mix(
      players.filter((q) => q !== p),
      r.random,
    )[0].id
  }
  if (r.quick) return quickRound(r, now)
  if (r.intro) enter(r, 'intro', 14, now)
  else nextRound(r, now)
}
function quickRound(r, now) {
  r.plan = r.program[r.round++]
  for (const p of r.players) p.award = null
  demoRound(r, now)
}
function demoRound(r, now) {
  Object.assign(r, r.plan)
  create(r, true)
  enter(r, 'demo', r.version === 2 ? 5 : 7, now)
}
function replaceSocial(r, now) {
  r.skipped.add(r.game)
  const available = (k) => !r.skipped.has(k) && !r.program.some((x) => x.game === k)
  const game =
    socialList(r).find((k) => available(k) && k.startsWith('S')) ||
    Object.keys(solo).find((k) => k.startsWith('I') && available(k)) ||
    'C01'
  r.plan = r.program[r.round - 1] = { game, teams: [], boss: null }
  demoRound(r, now)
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
    r.world = null
    r.places = [8, 15, 30].map((gold, i) => ({
      id: ['plage', 'camp', 'epave'][i],
      name: 'Coffre ' + gold,
      gold,
      crack: i === 2,
    }))
    r.plan = { game: 'HELI', teams: [], boss: null }
  } else {
    r.round++
    r.places = r.version === 2 ? board(r) : places(r)
    r.plan = r.program[r.round - 1]
  }
  enter(r, 'announce', r.version === 2 ? 5 : 6, now)
}
const auto = (p, now) => p.bot || !!(p.away && now - p.away > 3500)
function create(r, demo) {
  let c = {
    version: r.version,
    options: r.options,
    history: r.history,
    ref: r.ref,
    demo,
    latency: 0,
    players: r.players.map(({ id, name, color, animal, bot, away }) => ({
      away: !!away,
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
    random: social[r.game] ? r.socialRandom : r.random,
    bots: r.players.filter((p) => demo || p.bot).map((p) => p.id),
  }
  if (social[r.game]) c.duration = duration(r.game, c.duration, c.players.length)
  games[r.game].init(c)
  r.ctx = c
}
function record(r, label) {
  for (let p of r.players)
    p.ledger.push({ label, delta: p.gold - (p.ledger.at(-1)?.total || 0), total: p.gold })
}
export function advance(r, now) {
  const v2 = r.version === 2,
    voyage = v2 && !r.final && !r.quick
  r.time = now
  switch (r.phase) {
    case 'intro':
    case 'evolve':
      return nextRound(r, now)
    case 'announce':
      return enter(r, 'choice', v2 ? 12 : 15, now)
    case 'choice':
      return enter(r, 'lock', 0.4, now)
    case 'lock':
      if (voyage) land(r)
      else {
        resolve(r)
        record(r, r.final ? 'Coffres' : 'Île ' + r.round)
      }
      return enter(r, 'reveal', v2 ? 5 : 6, now)
    case 'reveal':
      if (voyage && r.requests?.length) {
        enter(r, 'explore', 12, now)
        startScenes(r, r.requests)
        if (r.scenes.length) return
      }
    case 'explore':
      if (voyage) {
        settle(r)
        record(r, 'Île ' + r.round)
      }
      return enter(r, 'loot', v2 ? 4 : 3, now)
    case 'loot':
      return demoRound(r, now)
    case 'demo':
      create(r, false)
      r.ctx.countdown = true
      if (
        r.ctx.cancelled ||
        (r.version === 2 && r.game === 'F02' && r.players.some((p) => p.away || p.bot))
      )
        return replaceSocial(r, now)
      return enter(r, 'count', 3, now)
    case 'count':
      r.ctx.countdown = false
      return enter(r, 'play', r.ctx.duration, now)
    case 'play':
      if (r.ctx.cancelled) return replaceSocial(r, now)
      if (r.quick) {
        const best = Math.max(...Object.values(r.ctx.scores))
        const wins = social[r.game]
          ? winners(r.ctx, r.game)
          : r.players.filter((p) => r.ctx.scores[p.id] === best && best > 0).map((p) => p.id)
        for (const p of r.players) {
          const gain = Number(wins.includes(p.id))
          p.gold += gain
          p.award = { gain, score: r.ctx.scores[p.id] }
        }
      } else if (social[r.game]) {
        const gains = pay(r.ctx, r.game),
          won = winners(r.ctx, r.game)
        for (const p of r.players) {
          const gain = gains[p.id]
          p.gold += gain
          p.award = { gain, score: r.ctx.scores[p.id], win: won.includes(p.id) }
        }
      } else reward(r)
      if (voyage) afterChallenge(r)
      record(r, r.game)
      return enter(r, 'result', v2 ? 6 : 8, now)
    case 'result':
      r.ctx = null
      r.game = null
      r.teams = []
      r.boss = null
      if (r.quick)
        return r.round < r.program.length ? quickRound(r, now) : enter(r, 'podium', 0, now)
      if (!r.final) return enter(r, 'evolve', v2 ? 3 : 4, now)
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
  r.time = now
  if (r.phase === 'explore') {
    tickScenes(r)
    if (r.scenes.every((s) => s.done)) r.deadline = Math.min(r.deadline, now + 700)
  }
  let t = (now - r.start) / 1000
  if (r.phase === 'choice') {
    const choose = r.version === 2 ? r.botRandom : r.random
    for (let p of r.players)
      if (!p.ready && auto(p, now) && t >= p.think) {
        p.choice ??= {
          place: mix(
            p.bot
              ? r.places
              : r.places.filter((x) => !x.crack && (r.version !== 2 || (x.gold && !x.danger))),
            choose,
          )[0].id,
          use: p.bot && !!p.item,
          target:
            p.bot && ['Boomerang', 'Échange', 'Fausse carte'].includes(p.item)
              ? mix(
                  r.players.filter((q) => q !== p),
                  choose,
                )[0].id
              : null,
          assisted: !p.bot,
        }
        if (p.bot && r.version === 2 && !r.final && choose() < 0.6)
          p.choice.scene = r.places.find((x) => x.id === p.choice.place)?.offers?.[0]?.id
        p.ready = true
      }
    if (r.players.every((p) => p.ready)) r.deadline = Math.min(r.deadline, now + 350)
  }
  if (['demo', 'play'].includes(r.phase)) {
    let c = r.ctx,
      demo = r.phase === 'demo'
    c.bots = r.players.filter((p) => auto(p, now) || (demo && !p.practice)).map((p) => p.id)
    if (social[r.game]) c.players.forEach((p, i) => (p.away = !!r.players[i].away))
    if (
      r.version === 2 &&
      !demo &&
      r.game === 'F02' &&
      c.state.pub.stage !== 'end' &&
      r.players.some((p) => p.away || p.bot)
    ) {
      c.missingAt ??= now
      if (now - c.missingAt >= 4000 || now >= r.deadline) return replaceSocial(r, now)
      return
    }
    delete c.missingAt
    let target = Math.min(t, c.duration)
    while (c.t + 0.049999 <= target) {
      c.t = Math.round((c.t + 0.05) * 100) / 100
      games[r.game].tick(c)
      if (c.cancelled) return replaceSocial(r, now)
      if (c.done && !demo) return advance(r, now)
    }
  }
  if (now >= r.deadline) {
    if (r.phase === 'demo') for (let p of r.players) p.practice = false
    advance(r, now)
  }
}
export function input(r, p, m, now) {
  if (!p || (r.deadline && now >= r.deadline)) return
  r.time = now
  if (r.phase === 'explore' && m.type === 'scene') return actScene(r, p, m.a)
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
    if (m.use && ['Boomerang', 'Échange', 'Fausse carte'].includes(p.item) && !target && m.ready)
      return
    p.choice = { place: m.place, use: !!m.use, target: m.use ? target : null }
    if (r.version === 2 && !r.final) {
      const remote = m.use && ['Grappin', 'Téléporteur'].includes(p.item)
      if (
        r.places.some(
          (x) =>
            (x.id === m.place || (remote && /^L/.test(m.scene))) &&
            x.offers?.some((o) => o.id === m.scene),
        )
      )
        p.choice.scene = m.scene
      if (['plage', 'temple'].includes(m.exit)) p.choice.exit = m.exit
      if (['A', 'B'].includes(m.path)) p.choice.path = m.path
    }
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
  const challenge = r.version === 2 && !!r.game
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
    version: r.version,
    options: r.options,
    quick: r.quick,
    available: lobby && r.version === 2 ? socialList(r) : undefined,
    world: challenge ? undefined : publicWorld(r.world),
    scene: me && phase === 'explore' ? sceneView(r, me) : null,
    sunken: lobby ? null : r.sunken,
    code,
    match,
    serial,
    round,
    rounds,
    phase,
    start,
    deadline,
    ...(challenge ? {} : { places: privatePlaces(r, me), event, results, log }),
    host,
    intro,
    muted,
    final,
    game,
    teams,
    boss,
    seed: r.version === 2 ? r.round : seed,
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
      ...(!lobby && r.version === 2 ? { buddy: p.buddy, bank: p.bank } : {}),
      reaction: now - p.reactAt < 1800 ? p.reaction : '',
      award: p.award,
      ...(end
        ? {
            rank: ranked.findIndex((q) => !compare(p, q)) + 1,
            mission: r.quick ? { label: 'Jeux de salon' } : mission(r, p),
            bonus: p.bonus,
            before: p.before,
            chest: p.ledger.at(-3)?.delta,
            rescue: p.ledger.at(-2)?.delta,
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
          choice: challenge ? undefined : me.choice,
          ...(!challenge && !lobby && r.version === 2
            ? {
                zoom:
                  me.item === 'Longue-vue' && me.choice?.use
                    ? r.world?.fog.find((z) => !z.open && z.place === me.choice.place)?.name
                    : null,
                receipt: me.receipt,
                pocket: me.gold - me.bank,
                cap: me.cap,
                tip: me.tip,
                flags: me.flags,
                buddyUntil: me.buddyUntil,
              }
            : {}),
          ...(!lobby && !r.quick ? { mission: mission(r, me) } : {}),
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

function publicWorld(w) {
  if (!w) return null
  const { merchant, quest, omen, aftermath, event, note, scenes, buildings, camp } = w
  return {
    merchant,
    quest,
    omen,
    aftermath,
    event,
    note,
    scenes,
    buildings,
    camp,
    fog: w.fog.map((z) => (z.open ? z : { ...z, name: undefined })),
  }
}
function privatePlaces(r, p) {
  if (!r.world || !['announce', 'choice'].includes(r.phase)) return r.places
  const mask =
    !r.world.lights &&
    r.world.event === 'G10' &&
    !(
      (p?.choice?.use && p.item === 'Torche') ||
      p?.flags?.torch ||
      r.world.buildings.some((x) => x.id === 'C03' && x.owner === p?.id)
    )
  return mask ? r.places.map((x) => (x.gold ? { ...x, gold: null, masked: true } : x)) : r.places
}
