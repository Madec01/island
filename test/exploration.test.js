import test from 'node:test'
import assert from 'node:assert/strict'
import { add, room, begin, tick, input, project } from '../engine.js'
import { configure, route } from '../games/program.js'
function table(options = {}, opt = {}) {
  const r = room('VOYAGE', 2)
  for (const name of ['Martin', 'Léa', 'Thomas', 'Lou']) add(r, { name })
  configure(r, options)
  begin(r, 100000, { seed: 78, ref: true, ...opt })
  return r
}
function to(r, phase) {
  for (let i = 0; i < 180 && r.phase !== phase; i++) tick(r, r.deadline)
  assert.equal(r.phase, phase)
}
test('Exploration · une seule visite, trois scènes simultanées, bilan et coffre', () => {
  const r = table()
  assert.deepEqual(
    r.program.map((p) => p.game),
    route,
  )
  to(r, 'choice')
  function choose(places, scenes = []) {
    for (const [i, p] of r.players.entries())
      input(r, p, { type: 'pick', place: places[i], scene: scenes[i], ready: true }, r.start + 1)
    const tv = project(r, null, r.start + 2)
    assert.equal(tv.me, null)
    assert(
      !JSON.stringify(tv).match(
        /"choice":|"mission"|"flags"|"receipt"|"nextDanger"|"nextMerchant"/,
      ),
    )
    assert.deepEqual(tv.results, {})
    assert.notEqual(tv.seed, r.seed)
  }
  choose(['volcan', 'volcan', 'grotte', 'plage'])
  to(r, 'reveal')
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [0, 0, 12, 4],
  )
  to(r, 'choice')
  choose(['grotte', 'jungle', 'jungle', 'plage'], ['L06', null, null, 'M01'])
  to(r, 'explore')
  const view = (id) => project(r, id, r.time).scene
  assert.equal(view(null), null)
  assert.deepEqual(
    r.players.map((p) => view(p.id).id),
    ['L06', 'D01', 'D01', 'M01'],
  )
  for (const key of ['try', 'bank']) {
    const { scene, seq } = view('p1')
    const m = { type: 'scene', a: { scene, seq, key } }
    assert(!input(r, r.players[1], m, r.time + 1))
    assert(input(r, r.players[0], m, r.time + 1))
    assert(!input(r, r.players[0], m, r.time + 1))
  }
  assert(r.players[0].flags.deep)
  to(r, 'podium')
  for (const p of r.players) {
    assert.equal(p.ledger.length, 27)
    assert.equal(
      p.gold,
      p.ledger.reduce((n, x) => n + x.delta, 0),
    )
    assert(p.bank >= 0 && p.bank <= p.gold)
  }
})
test('Salon libre · compte à rebours neutre, intrus sans marqueur, remplacement sans prime', () => {
  const r = table({ quick: 'S01' })
  assert.equal(r.phase, 'demo')
  to(r, 'count')
  assert(!project(r, 'p3', r.time).view.word)
  to(r, 'play')
  const views = r.players.map((p) => project(r, p.id, r.time).view)
  assert.deepEqual(
    views.map((v) => v.word),
    ['piscine', 'piscine', 'plage', 'piscine'],
  )
  assert.deepEqual({ ...views[0], word: null }, { ...views[2], word: null })
  assert.doesNotMatch(JSON.stringify(project(r, null, r.time)), /piscine|plage|odd|vote[s]"/)
  input(r, r.players[0], { type: 'act', a: { k: 'pass' } }, r.start + 1)
  tick(r, r.start + 100)
  assert.equal(r.phase, 'demo')
  assert.notEqual(r.game, 'S01')
  assert(r.players.every((p) => !p.gold && !p.ledger.length))
  to(r, 'podium')
  assert(r.players.every((p) => p.gold <= 1 && p.ledger.length === 1))
})
test('Salon libre · série sans plateau, 5 jeux inédits, égalités partagées', () => {
  const r = table({ quick: 'series' })
  assert.equal(new Set(r.program.map((x) => x.game)).size, 5)
  to(r, 'podium')
  assert.equal(r.round, 5)
  for (const p of r.players) assert(p.ledger.every((x) => [0, 1].includes(x.delta)))
  const tv = project(r, null, r.time)
  for (const p of tv.players)
    assert.equal(p.rank, tv.players.filter((q) => q.gold > p.gold).length + 1)
})
test('Éclipse · torche privée et aucune valeur de pot masqué sur la télévision', () => {
  const r = table({}, { global: 'G10' })
  to(r, 'choice')
  const p = r.players[0]
  p.item = 'Torche'
  const see = (id) => project(r, id, r.time).places.some((x) => x.gold > 0)
  assert(!see(null))
  input(r, p, { type: 'pick', place: 'plage', use: true }, r.time + 1)
  assert(see(p.id))
  assert(!see('p2') && !see(null))
})
test('Promesses F01 · pictogramme privé, indépendant de la décision', () => {
  const r = table({ quick: 'F01', silent: true })
  to(r, 'play')
  const [id, mate] = r.ctx.state.pub.pairs[0]
  input(
    r,
    r.players.find((p) => p.id === id),
    { type: 'act', a: { k: 'promise', n: 0 } },
    r.start + 1,
  )
  assert.equal(project(r, mate, r.time).view.matePromise, 0)
  assert.equal(project(r, null, r.time).view.matePromise, undefined)
  assert.equal(r.ctx.state.pub.ready, 0)
})
