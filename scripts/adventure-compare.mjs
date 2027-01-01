// Comparaison avec déplacements et coûts réels, résultats de défis synthétiques.
import { room, add, begin, advance, input } from '../engine.js'
import { rng, mix, compare } from '../rules.js'
import { sceneView, actScene, tickScenes } from '../games/adventure.js'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const runs = Number(process.argv[2] || 1000)
const names = [
  'sûr',
  'maximum',
  'second',
  'alternance',
  'explo',
  'marché',
  'opportuniste',
  'variable',
]
const inc = (map, k, delta = 1) => (map[k] = (map[k] || 0) + delta)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
function chooseDestination(r, p, f) {
  const pick = (xs) => xs[Math.floor(f() * xs.length)]
  const rows = [...r.places].sort((a, b) => b.gold - a.gold)
  const safe = rows.filter((x) => !x.crack && !x.trap && !x.danger)
  const safeTop = safe[0] || rows[0]
  const annex = rows.find((x) => x.offers?.some((o) => o.id.startsWith('L')))
  const market = rows.find((x) => x.offers?.some((o) => o.id.startsWith('M')))
  let dest
  switch (p.style) {
    case 0:
      dest = safeTop
      break
    case 1:
      dest = rows[0]
      break
    case 2:
      dest = rows[1]
      break
    case 3:
      dest = rows[(p.offset + r.round) % 2]
      break
    case 4:
      dest = annex || pick(rows.slice(0, 2))
      break
    case 5:
      dest = market || safeTop
      break
    case 6:
      dest = rows[0].gold >= safeTop.gold * 1.5 ? rows[0] : safeTop
      break
    default:
      dest = pick(rows.slice(0, 3))
  }
  if (!r.final && r.world?.event === 'G10') dest = pick(rows)
  const option = dest.offers?.find((o) =>
    p.style === 4 ? o.id.startsWith('L') : p.style === 5 ? o.id.startsWith('M') : false,
  )
  const target = pick(r.players.filter((q) => q !== p))
  input(
    r,
    p,
    {
      type: 'pick',
      scene: option?.id,
      place: dest.id,
      ready: true,
      exit: 'plage',
      path: pick(['A', 'B']),
      use: !!p.item && !r.final,
      target: target.id,
    },
    r.start + 5,
  )
}
function solutions(r, f, stats) {
  const { players } = r
  for (const s of r.scenes) {
    inc(stats.scenes, s.id)
    if (s.id.startsWith('M')) stats.market++
    if (s.id.startsWith('R')) stats.encounters++
  }
  for (let t = 850; t < 12000; t += 1130) {
    r.time = r.start + t
    tickScenes(r)
    if (r.scenes.every((x) => x.done)) break
    for (const p of players) {
      const v = sceneView(r, p)
      if (!v || v.done) continue
      const entries = v.actions.filter((x) => !x.disabled)
      if (!entries.length) continue
      const pick = (...keys) => keys.map((k) => entries.find((x) => x.key === k)).find(Boolean)
      let a = pick('confirm')
      if (v.id.startsWith('M')) {
        a ??= entries.find((x) => x.key.startsWith('O') || x.key.startsWith('X'))
      }
      if (v.track && v.track.index < 2 && p.style === 4) a = pick('try')
      a ??= pick(
        'join',
        'bank',
        'keep',
        'offer',
        'tool',
        'adopt',
        'friend',
        'safe',
        'chest',
        'touch',
        'share',
      )
      a ??= entries[Math.floor(f() * entries.length)]
      const old = p.gold
      const msg = { scene: v.scene, seq: v.seq, key: a.key }
      assert.ok(actScene(r, p, msg))
      assert.equal(actScene(r, p, msg), false)
      if (v.id.startsWith('M') && a.key === 'confirm' && p.gold < old) stats.buys++
    }
  }
}
function score(r, seed) {
  const f = rng(seed + 3289 * r.round + (r.final ? 177 : 0))
  const code = r.plan.game,
    family = code[0],
    boss = f() < 0.5,
    coop = f() < 0.5
  const group = r.plan.teams.map(() => Math.floor(f() * 25))
  Object.assign(r, r.plan)
  const scores = Object.fromEntries(
    r.players.map((p) => [
      p.id,
      r.final
        ? Math.floor(f() * 7)
        : family === 'B'
          ? Number(p.id === r.boss ? boss : !boss)
          : family === 'E'
            ? group[r.teams.findIndex((t) => t.includes(p.id))]
            : family === 'C'
              ? Number(coop)
              : family === 'F'
                ? 2 * Math.floor(f() * 5)
                : Math.floor(f() * 25),
    ]),
  )
  r.ctx = { scores }
  r.phase = 'play'
  advance(r, r.time + 45000)
}
function leaders(r) {
  const sorted = [...r.players].sort(compare)
  return sorted
    .filter((p) => compare(sorted[0], p) === 0)
    .map((p) => p.id)
    .sort()
    .join('+')
}
function run(n, rounds, index, version, stats, cluster = false) {
  const seed = n * 1e6 + rounds * 1e4 + index,
    f = rng(seed ^ 2387)
  const r = room('MATRIX', version)
  const { players } = r
  r.intro = false
  r.rounds = rounds
  const pool = cluster ? [1, 1, 2, 3, 6, 7, 1, 2] : names.map((_, i) => i)
  const styles = mix(pool, f)
  for (let j = 0; j < n; j++) {
    const p = add(r, { name: 'J' + j, bot: true })
    p.style = styles[j]
    p.offset = Math.floor(f() * 2)
  }
  begin(r, 1000, { seed })
  const totals = () => sum(players.map((p) => p.gold))
  let before = null,
    afterBoxes = null,
    afterRescue = null,
    board = 0,
    challenge = 0
  for (let turn = 1; turn <= rounds + 1; turn++) {
    assert.equal(r.phase, 'announce')
    if (r.final) before = leaders(r)
    const initial = totals()
    advance(r, r.deadline)
    for (const [j, p] of players.entries()) chooseDestination(r, p, rng(seed + turn * 117 + j))
    advance(r, r.deadline)
    advance(r, r.deadline)
    advance(r, r.deadline)
    if (r.phase === 'explore') {
      solutions(r, f, stats)
      advance(r, r.deadline)
    }
    assert.equal(r.phase, 'loot')
    if (r.final) {
      afterBoxes = leaders(r)
      stats.box += totals() - initial
    } else {
      board += totals() - initial
      for (const p of players) {
        if (r.results[p.id].fall) inc(stats, 'falls')
        if (version === 2) {
          assert.ok(p.loss <= p.cap && p.bank <= p.gold && p.bank >= 0)
          assert.equal(p.gold, p.initial + sum(p.receipt.map((x) => x.delta)))
          if (p.loss) inc(stats, 'losses')
          if (p.activeBuddy) {
            inc(stats.buddyTurns, p.activeBuddy)
            if (p.helped || (['Perroquet', 'Aigle'].includes(p.activeBuddy) && p.tip))
              inc(stats.buddyUses, p.activeBuddy)
            const direct = sum(
              p.receipt
                .filter((x) => x.label === p.activeBuddy && ['Singe', 'Chien'].includes(x.label))
                .map((x) => x.delta),
            )
            inc(stats.buddyGold, p.activeBuddy, direct)
          }
        }
        assert.ok(Number.isSafeInteger(p.gold) && p.gold >= 0)
      }
    }
    const inter = totals()
    score(r, seed)
    if (r.final) {
      afterRescue = leaders(r)
      stats.rescue += totals() - inter
    } else challenge += totals() - inter
    const total = totals()
    advance(r, r.deadline)
    if (r.final) {
      stats.mission += totals() - total
      break
    }
    advance(r, r.deadline)
    board += totals() - total
  }
  assert.equal(r.phase, 'podium')
  const top = leaders(r)
  stats.count++
  stats.seats += n
  stats.visits += n * rounds
  stats.gold += totals()
  stats.swapBox += Number(afterBoxes !== before)
  stats.swapRescue += Number(afterBoxes !== afterRescue)
  stats.swapMission += Number(top !== afterRescue)
  stats.swapTotal += Number(top !== before)
  stats.board += board
  stats.challenge += challenge
  if (version === 2 && r.visited.length) stats.progress++
  for (const [j, p] of players.entries()) {
    const won = top.split('+').includes(p.id) ? 1 / top.split('+').length : 0
    if (j === 0) stats.first += won
    const k = names[p.style]
    inc(stats.played, k)
    inc(stats.won, k, won)
    inc(stats.byStyle, k, p.gold)
    if (p.style === 1) inc(stats.maxPlayers, players.filter((q) => q.style === 1).length)
    if (p.style === 1) inc(stats.maxWins, players.filter((q) => q.style === 1).length, won)
  }
}
function init(version, n, rounds, cluster) {
  return {
    version,
    n,
    rounds,
    cluster,
    count: 0,
    seats: 0,
    visits: 0,
    gold: 0,
    board: 0,
    challenge: 0,
    box: 0,
    rescue: 0,
    mission: 0,
    progress: 0,
    first: 0,
    market: 0,
    buys: 0,
    encounters: 0,
    falls: 0,
    losses: 0,
    swapBox: 0,
    swapRescue: 0,
    swapMission: 0,
    swapTotal: 0,
    played: {},
    won: {},
    byStyle: {},
    scenes: {},
    buddyTurns: {},
    buddyUses: {},
    buddyGold: {},
    maxPlayers: {},
    maxWins: {},
  }
}
const out = []
for (const n of process.argv[4]?.split(',').map(Number) || [2, 3, 4, 5, 6, 7, 8])
  for (const rounds of [10, 12, 14]) {
    for (const version of [1, 2])
      for (const cluster of rounds === 12 ? [false, true] : [false]) {
        const stats = init(version, n, rounds, cluster)
        for (let i = 0; i < runs; i++) run(n, rounds, i, version, stats, cluster)
        assert.equal(
          stats.gold,
          stats.board + stats.challenge + stats.box + stats.rescue + stats.mission,
        )
        out.push(stats)
      }
    console.log(n, rounds, out.length * runs)
  }
await writeFile(process.argv[3] || 'proofs/v2/adventure/compare.json', JSON.stringify(out, null, 2))
