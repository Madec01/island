import test from 'node:test'
import assert from 'node:assert/strict'
import { add, room, begin, advance, project, tick, input, games } from '../engine.js'
import {
  resolve,
  schedule,
  rng,
  reward,
  compare,
  events,
  base,
  calendar,
  targets,
} from '../rules.js'
function match(n = 4, bots = false, rounds = 12, seed = 12) {
  let r = room('TEST42')
  r.rounds = rounds
  for (let i = 0; i < n; i++) add(r, { bot: bots, name: 'P' + i })
  begin(r, 0, { seed, ref: false })
  advance(r, 0)
  advance(r, 0)
  return r
}
test('42 000 programmes sans doublon avec et sans robots', () => {
  let rand = rng(43)
  for (let n = 2; n <= 8; n++)
    for (let rounds of [10, 12, 14])
      for (let bot of [true, false]) {
        let ps = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, bot: i === 1 && bot }))
        for (let i = 0; i < 1000; i++) {
          let list = schedule(ps, rounds, rand)
          assert.equal(list.length, rounds)
          assert.equal(new Set(list.map((x) => x.game)).size, rounds)
          assert.match(list[0].game, /I0[126]/)
          if (n === 4) {
            let count = [0, 0, 0, 0, 0]
            for (let x of list) count['IEBCF'.indexOf(x.game[0])]++
            assert.deepEqual(
              count,
              rounds === 10 ? [4, 2, 2, 1, 1] : rounds === 12 ? [5, 3, 2, 1, 1] : [5, 4, 2, 2, 1],
            )
          }
          let bosses = []
          for (let { game, teams, boss } of list) {
            let g = games[game]
            assert(g && game !== 'HELI')
            assert(n >= (g.min || 2) && n <= (g.max || 8))
            assert(!g.even || n % 2 === 0)
            if (game === 'F02') assert(!bot)
            if (game[0] === 'B') {
              assert(boss)
              bosses.push(boss)
            }
            if (game[0] === 'E') {
              assert(teams.every((t) => t.length >= 2))
              assert.equal(new Set(teams.flat()).size, n)
            }
          }
          assert.equal(new Set(bosses.slice(0, n)).size, Math.min(n, bosses.length))
        }
      }
})
test('référence, pas de secrets avant le verrouillage, pot délaissé', () => {
  let r = match()
  for (let [i, place] of ['volcan', 'volcan', 'grotte', 'plage'].entries())
    input(r, r.players[i], { type: 'pick', place, ready: true }, 1)
  let pub = project(r, null, 2)
  assert.equal(pub.ready, 4)
  assert(!pub.me)
  assert.deepEqual(pub.results, {})
  assert(!/"(mission|choice|target)":/.test(JSON.stringify(pub)))
  advance(r, 2)
  advance(r, 3)
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [0, 0, 12, 4],
  )
  assert.equal(r.pots.jungle, 9)
  assert.equal(r.pots.volcan, 18)
  advance(r, 4)
  assert.equal(r.players[2].gold, 12)
})
function resolveItems(items, places, gold = 10) {
  let r = match(items.length)
  for (let [i, p] of r.players.entries()) {
    p.item = items[i]
    p.choice = { use: true, target: 'p' + (((i + 1) % items.length) + 1), place: places[i] }
  }
  r.places.find((x) => x.id === 'plage').gold = gold
  resolve(r)
  return r
}
test('parties entières, aimant, pelle et bouée', () => {
  let r = resolveItems(['Aimant', null, null, 'Pelle'], ['plage', 'plage', 'plage', 'grotte'])
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [6, 3, 3, 16],
  )
  r = resolveItems(['Bouée', null], ['volcan', 'volcan'])
  assert.equal(r.players[0].gold, 4)
})
test('fantôme, ancre avant déplacement et protection', () => {
  for (let item of ['Fantôme', 'Ancre']) {
    let r = resolveItems([item, null], ['volcan', 'volcan'])
    assert.deepEqual(
      r.players.map((p) => p.gold),
      [9, 9],
    )
  }
  let r = resolveItems(['Échange', 'Ancre', null], ['plage', 'volcan', 'volcan'])
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [9, 10, 9],
  )
  for (let x of ['Boomerang', 'Échange']) {
    let r = resolveItems([x, 'Bouclier'], ['plage', 'grotte'])
    assert.equal(r.players[0].item, x)
  }
})
test('pas de double échange, vol plafonné, objet plein', () => {
  let r = resolveItems(['Échange', 'Échange', 'Échange'], ['plage', 'grotte', 'volcan'])
  assert.equal(r.players.filter((p) => p.item).length, 2)
  r = resolveItems(['Boomerang', null], ['grotte', 'plage'], 2)
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [14, 0],
  )
  r.players[0].item = 'Ancre'
  reward({ ...r, game: 'I01', ctx: { scores: { p1: 5, p2: 1 } } })
  assert.equal(r.players[0].gold, 22)
})
test('égalité et rangs sautés, comparaison finale', () => {
  let r = match()
  reward({ ...r, game: 'I02', ctx: { scores: { p1: 4, p2: 4, p3: 3, p4: 0 } } })
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [6, 6, 3, 2],
  )
  let [a, b] = r.players
  assert.equal(compare(a, b), 0)
  b.stats[0]++
  assert(compare(a, b) > 0)
})
test('21 parties complètes, soldes et missions', () => {
  for (let n = 2; n <= 8; n++)
    for (let rounds of [10, 12, 14]) {
      let r = match(n, true, rounds, n * rounds)
      let guard = 0
      while (r.phase !== 'podium') {
        assert(++guard < 250)
        if (r.phase === 'choice') {
          assert(r.places.some((x) => !x.crack))
          assert(r.places.filter((x) => x.gold).length >= 2)
          assert(r.places.length >= 3)
        }
        tick(r, r.deadline)
        assert(!JSON.stringify(project(r, null, r.start)).includes('NaN'))
      }
      for (let p of r.players) {
        assert(Number.isInteger(p.gold) && p.gold >= 0)
        assert.equal(p.bonus, p.stats[p.mission] >= targets[p.mission] ? 8 : 0)
        assert.equal(
          p.gold,
          p.ledger.reduce((n, x) => n + x.delta, 0),
        )
        assert.equal(p.ledger.length, rounds * 2 + 3)
      }
    }
})
test('marée, objet et calendrier sur les trois durées', () => {
  for (let count = 2; count <= 8; count++)
    for (let n of [10, 12, 14])
      for (let i = 1; i <= 100; i++) {
        let cal = calendar(count, n, rng(i))
        assert(!cal[0].event)
        assert.equal(new Set(cal.map((x) => x.event).filter(Boolean)).size, 6)
        assert(cal.filter((x) => x.active.includes('grotte')).length >= 2)
        assert(
          cal.filter((x) => x.active.includes('epave') || x.active.includes('camp')).length >= 2,
        )
        for (let x of cal) {
          assert.equal(new Set(x.active).size, x.active.length)
          assert(x.active.filter((k) => base[k]).length >= 2)
          assert(!x.active.includes(x.sunken))
        }
      }
})
