import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../games/solo.js'
import { rng } from '../rules.js'

function setup(code, n = 2, bots = false, duration = 45) {
  const players = Array.from({ length: n }, (_, i) => ({
    id: 'p' + i,
    animal: i,
    name: 'J' + i,
    color: 'red',
  }))
  const c = {
    players,
    scores: Object.fromEntries(players.map((p) => [p.id, 0])),
    state: {},
    random: rng(2026),
    duration,
    t: 0,
    dt: 0.05,
    bots: bots ? players.map((p) => p.id) : [],
  }
  const g = games[code]
  g.init(c)
  return {
    c,
    g,
    p: c.state.p.p0,
    s: c.state,
    act: (a) => g.input(c, 'p0', a),
    to(t) {
      while (c.t < t - 0.001) {
        c.t = Math.round((c.t + c.dt) * 100) / 100
        g.tick(c)
      }
    },
  }
}
for (const code of Object.keys(games))
  for (const n of [2, 8]) {
    test(
      code + ' • ' + n + ' participants, reconnexion, expiration et simulation reproductible',
      () => {
        function run() {
          const { c, g, to } = setup(code, n, true, code === 'HELI' ? 38 : n === 2 ? 40 : 50)
          for (const a of [
            null,
            {},
            [],
            { x: NaN, y: Infinity },
            { k: -4 },
            { k: '0' },
            { x: -2 },
            { __proto__: null },
          ])
            g.input(c, 'p0', a)
          to(3)
          c.bots.shift()
          const v = JSON.parse(JSON.stringify(g.view(c, 'p0')))
          assert.ok(v.hint.length)
          to(5)
          c.bots.push('p0')
          to(c.duration)
          const end = structuredClone(c.scores)
          for (const a of [{ k: 0 }, { k: 1 }, { x: 0.5, y: 0.6 }]) g.input(c, 'p0', a)
          assert.deepEqual(end, c.scores)
          assert.ok(Object.values(end).every((x) => Number.isFinite(x) && x >= 0))
          if (code === 'HELI') assert.ok(Object.values(end).every((x) => x <= 6))
          assert.ok(Object.values(end).some((x) => x > 0))
          return end
        }
        assert.deepEqual(run(), run())
      },
    )
  }
test('I01 • coco, dorée, bombe et plancher', () => {
  const { s, c, act, to } = setup('I01')
  s.next = 30
  act({ x: 0.9 })
  s.items = [-2, 3, 1, -2].map((type, i) => ({ x: 0.9, type, at: i + 1 }))
  for (const [i, n] of [0, 3, 4, 2].entries()) {
    to(i + 1)
    assert.equal(c.scores.p0, n)
  }
})
test('I02 • alternance et plafond', () => {
  const { c, act, to } = setup('I02')
  to(0.05)
  act({ k: 0 })
  act({ k: 1 })
  to(0.3)
  act({ k: 0 })
  act({ k: 1 })
  assert.equal(c.scores.p0, 2)
})
test('I03 • faux départ définitif pour le lancer', () => {
  const { c, s, g, act, to } = setup('I03')
  to(0.05)
  act({ k: 0 })
  to(s.at + 0.15)
  act({ k: 0 })
  g.input(c, 'p1', { k: 0 })
  assert.deepEqual(c.scores, { p0: 0, p1: s.kg })
})
test('I04 • visée privée et tir simultané', () => {
  const { c, g, act, to } = setup('I04')
  act({ x: 0, y: 0.5 })
  assert.deepEqual(g.view(c, 'p0').shot, [-1, 0])
  for (const id of [null, 'p1']) assert.doesNotMatch(JSON.stringify(g.view(c, id)), /\[-1,0\]/)
  to(7.4)
  assert.deepEqual(c.scores, { p0: 3, p1: 0 })
})
test('I05 • séquence cachée, bonus sans répétition', () => {
  const { c, g, s, to, act } = setup('I05')
  to(4)
  assert.ok(!('seq' in g.view(c, null)))
  for (const k of s.seq) {
    act({ k })
    to(c.t + 0.25)
  }
  act({ k: 0 })
  assert.equal(c.scores.p0, 6)
})
test('I06 • saut réussi et chute', () => {
  const { c, to, act } = setup('I06')
  to(2.4)
  act({ k: 0 })
  to(6)
  assert.deepEqual(c.scores, { p0: 1, p1: 0 })
})
test('I07 • largeur restante dans le classement', () => {
  const { c, to, act } = setup('I07')
  to(0.55)
  act({ k: 0 })
  assert.ok(c.scores.p0 >= 1.6 && c.scores.p0 <= 1.65)
})
test('I08 • limite privée, gains mis à l’abri', () => {
  const { c, g, to, act } = setup('I08')
  to(0.1)
  act({ k: 0 })
  to(3)
  act({ k: 1 })
  assert.ok(!('limit' in g.view(c, null)))
  const score = c.scores.p0
  assert.ok(score > 0)
  to(10)
  act({ k: 0 })
  to(17.9)
  act({ k: 1 })
  assert.equal(c.scores.p0, score)
})
test('I09 • une prise par phare', () => {
  const { c, to, act } = setup('I09')
  act({ x: 0.85, y: 0.78 })
  to(4.4)
  assert.equal(c.scores.p0, 1)
})
test('I10 • présence, visibilité, pose et meilleur cliché', () => {
  const { c, to, act } = setup('I10')
  const t = 13.05
  act({
    x: 0.36 + 0.24 * Math.sin(t * 0.71),
    y: 0.5 + 0.15 * Math.cos(t * 1.03),
  })
  to(12.4)
  act({ k: 0 })
  to(45)
  assert.equal(c.scores.p0, 3)
})
test('HELI • collision et plafond à six pièces', () => {
  const { s, c, to, act } = setup('HELI', 2, false, 38)
  s.next = 40
  s.items = Array.from({ length: 27 }, (_, i) => ({ at: i + 1, x: 0.5 }))
  act({ x: 0.01 })
  to(38)
  assert.deepEqual(c.scores, { p0: 6, p1: 0 })
})
test('I04 • six tirs distincts, points de survie et expiration idempotente', () => {
  const { c, g, to } = setup('I04')
  to(45)
  assert.equal(c.state.r, 5)
  assert.deepEqual(c.scores, { p0: 6, p1: 6 })
  g.tick(c)
  assert.deepEqual(c.scores, { p0: 6, p1: 6 })
})
test('HELI • 6 pièces accessibles même à 30 secondes', () => {
  const { c, s, to, act } = setup('HELI', 2, false, 30)
  while (c.t < 30) {
    const first = s.items[0]
    if (first) act({ x: first.x < 0.5 ? 1 : 0 })
    to(c.t + 0.05)
  }
  assert.equal(c.scores.p0, 6)
})

test('I03 • réaction mesurée et départ du poisson gardé secret', () => {
  const { g, c, to, s, act } = setup('I03')
  to(0.25)
  assert.ok(!('at' in g.view(c, 'p0')))
  to(s.at + 0.35)
  act({ k: 0 })
  const v = g.view(c, 'p0')
  assert.ok(v.p.p0.reaction >= 350 && v.p.p0.reaction <= 400)
  assert.equal(v.p.p0.hit, v.r)
})

test('I10 • les photos de la galerie restent exactes après reconnexion et déplacement', () => {
  const { g, c, to, act } = setup('I10')
  to(13.2)
  const first = structuredClone(g.view(c, 'p0').gallery[0])
  act({ x: 1, y: 0 })
  to(45)
  const v = g.view(c, 'p0')
  assert.equal(v.gallery.length, 3)
  assert.deepEqual(v.gallery[0], first)
  assert.equal(v.scores.p0, Math.max(...v.gallery.map((s) => s.players.p0[2])))
  assert.equal(g.view(c, null).gallery, undefined)
})

test('I05 • dévoilement du glyphe en cours sans séquence future', () => {
  const { g, c, to } = setup('I05')
  to(0.2)
  const v = g.view(c, 'p0')
  assert.ok(v.show && v.lit >= 0 && v.lit < 4)
  assert.equal(v.seq, undefined)
  to(4.2)
  assert.equal(g.view(c, 'p0').lit, -1)
})
