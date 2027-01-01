// Real board phase, deterministic synthetic challenge scores (not human timings).
import { writeFile } from 'node:fs/promises'
import { rng, base, reset, calendar, reward } from '../rules.js'
import { board, initIsland, land, settle, afterChallenge } from '../games/voyage.js'
import { startScenes, actScene, sceneView, tickScenes } from '../games/adventure.js'
import assert from 'node:assert/strict'
const total = Number(process.argv[2] || 1000)
const styles = ['prudence', 'audace', 'exploration', 'commerce', 'occasion']
const seen = new Set(),
  periods = [],
  incomes = {}
let runCount = 0,
  negative = 0,
  missing = 0,
  maxLoss = 0,
  losses = 0,
  visits = 0,
  maxPayout = 0
const ratio = (x) => Math.round(x * 1000) / 1000
for (let n = 2; n <= 8; n++)
  for (const rounds of [10, 12, 14]) {
    const results = styles.map((profile) => ({
      profile,
      count: 0,
      gold: 0,
      bank: 0,
      wins: 0,
      loss: 0,
    }))
    for (let i = 0; i < total; i++) {
      const seed = n * 1e6 + rounds * 1e4 + i
      const f = rng(seed),
        choose = (arr) => arr[Math.floor(f() * arr.length)]
      const players = Array.from({ length: n }, (_, j) => ({
        id: 'p' + j,
        name: 'J' + j,
        style: (i + j) % styles.length,
      }))
      for (const p of players) reset(p)
      const r = {
        code: 'LAB',
        version: 2,
        match: 1,
        serial: 17,
        players,
        rounds,
        pots: { ...base },
        random: rng(seed + 1),
        islandRandom: rng(seed + 2),
        cal: calendar(n, rounds, f),
        options: { boat: true },
        program: Array.from({ length: rounds }, (_, j) => ({
          game: j % 5 === 3 && n > 2 ? 'B0' + ((j % 4) + 1) : 'I01',
        })),
      }
      initIsland(r)
      for (let turn = 1; turn <= rounds; turn++) {
        Object.assign(r, {
          round: turn,
          seed: seed + turn,
          time: turn * 100000,
          serial: turn,
          game: r.program[turn - 1].game,
        })
        r.start = r.time
        r.deadline = r.time + 12000
        board(r)
        assert.ok(r.places.some((x) => !x.danger && !x.crack && x.gold > 0))
        for (const p of players) {
          const places = r.places
          const common = choose(places)
          let dest = common
          if (p.style === 0)
            dest =
              choose(places.filter((x) => x.gold && !x.crack && !x.danger && !x.trap)) || common
          if (p.style === 1) dest = places.reduce((a, b) => (a.gold >= b.gold ? a : b))
          if (p.style === 2)
            dest = choose(places.filter((x) => x.offers.some((a) => a.id[0] === 'L'))) || common
          if (p.style === 3)
            dest =
              choose(
                places.filter((x) => x.offers.some((a) => a.id[0] === 'M' || a.id === 'WORK')),
              ) || common
          let offer = choose(dest.offers)
          if (p.style === 2) offer = choose(dest.offers.filter((a) => a.id[0] === 'L')) || offer
          if (p.style === 3)
            offer = dest.offers.find((a) => a.id[0] === 'M' || a.id === 'WORK') || offer
          p.choice = {
            place: dest.id,
            scene: p.style === 0 ? null : offer?.id,
            exit: 'plage',
            path: choose(['A', 'B']),
            use: !!p.item && f() < 0.72,
            target: choose(players.filter((x) => x !== p)).id,
          }
        }
        land(r)
        startScenes(r, r.requests)
        for (const req of r.requests) seen.add(req.id)
        for (let k = 0; k < 14 && r.scenes.some((s) => !s.done); k++) {
          tickScenes(r)
          for (const p of players) {
            const v = sceneView(r, p)
            if (!v || v.done) continue
            const allowed = v.actions.filter((a) => !a.disabled)
            if (!allowed.length) continue
            const prefs = [
              ['pass', 'bank', 'keep'],
              ['try', 'join', 'steal', 'risk'],
              ['stairs', 'join', 'try', 'play', 'hint'],
              ['confirm', 'join', 'offer', 'bet3'],
              ['keep', 'tool', 'adopt', 'join'],
            ][p.style]
            const opt =
              prefs.map((key) => allowed.find((a) => a.key === key)).find(Boolean) ||
              choose(allowed)
            const msg = { scene: v.scene, seq: v.seq, key: opt.key }
            if (!actScene(r, p, msg) || actScene(r, p, msg))
              throw Error('séquence ' + seed + ' ' + v.id)
          }
          r.time += 820
        }
        r.time = r.deadline
        settle(r)
        for (const p of players) {
          if (p.gold < 0 || p.bank > p.gold || p.bank < 0 || !Number.isSafeInteger(p.gold))
            negative++
          if (p.receipt.reduce((a, b) => a + b.delta, p.initial) !== p.gold)
            throw Error('journal ' + seed + ' ' + JSON.stringify(p))
          assert.ok(p.loss <= p.cap)
          assert.ok(p.loss <= 10)
          visits++
          if (p.loss > 0) losses++
          maxLoss = Math.max(maxLoss, p.loss)
          results[p.style].loss += p.loss
          for (const e of p.receipt) {
            if (!e.delta) continue
            const label = e.label.split(' · ')[0].replace(/J[0-9]+/g, 'joueur')
            incomes[label] = (incomes[label] || 0) + e.delta
          }
        }
        const boss = r.game[0] === 'B'
        r.boss = boss ? players[0].id : null
        const bossScore = Number(f() < 0.5)
        r.ctx = {
          scores: Object.fromEntries(
            players.map((p, k) => [
              p.id,
              boss ? (k ? 1 - bossScore : bossScore) : Math.floor(f() * 20),
            ]),
          ),
        }
        reward(r)
        afterChallenge(r)
      }
      if (!r.world.fog.some((x) => x.open)) missing++
      const highest = Math.max(...players.map((p) => p.gold))
      maxPayout = Math.max(maxPayout, highest)
      for (const p of players) {
        const t = results[p.style]
        t.count++
        t.gold += p.gold
        t.bank += p.bank
        if (p.gold === highest) t.wins++
      }
      runCount++
    }
    periods.push({
      n,
      rounds,
      profiles: results.map((x) => ({
        profile: x.profile,
        participants: x.count,
        mean: ratio(x.gold / x.count),
        secured: ratio(x.bank / x.count),
        loss: ratio(x.loss / x.count),
        top: ratio(x.wins / x.count),
      })),
    })
    console.log(n + ' × ' + rounds + ' · ' + runCount + ' parties')
  }
assert.equal(negative + missing, 0)
const summary = {
  runCount,
  visits,
  losses,
  lossRate: ratio(losses / visits),
  maxLoss,
  maxPayout,
  negative,
  missing,
  unique: seen.size,
}
console.log(summary)
if (process.argv[3])
  await writeFile(
    process.argv[3],
    JSON.stringify(
      {
        summary,
        method:
          'Décisions simulées, scores aléatoires individuels et boss. Avant finale et missions.',
        periods,
        incomes,
        scenes: [...seen].sort(),
      },
      null,
      2,
    ),
  )
