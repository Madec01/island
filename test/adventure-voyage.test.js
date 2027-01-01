import test from 'node:test'
import assert from 'node:assert/strict'
import { add, begin, room, input, project, tick, advance } from '../engine.js'
import { land, settle, afterChallenge, board } from '../games/voyage.js'
import { startScenes, sceneView, actScene, tickScenes } from '../games/adventure.js'

function ready(n = 4, opts = {}) {
  const r = room('ESSAIS', 2)
  r.intro = false
  for (let i = 0; i < n; i++) add(r, { name: 'Marin ' + i })
  begin(r, 1000, { ref: true, seed: 72, ...opts })
  return r
}
const act = (r, p, key) => actScene(r, p, { ...sceneView(r, p), key })

test('Trajet de référence · 0, 0, 12, 4 puis palier, achat et duel concomitants', () => {
  const r = ready()
  const [a, b, c, d] = r.players
  advance(r, r.deadline)
  for (const [p, place] of [
    [a, 'volcan'],
    [b, 'volcan'],
    [c, 'grotte'],
    [d, 'plage'],
  ])
    input(r, p, { type: 'pick', place, ready: true }, r.start)
  assert.equal(project(r, null, r.time).ready, 4)
  assert.ok(!JSON.stringify(project(r, null, r.time)).includes('"choice":'))
  while (r.phase !== 'loot') tick(r, r.deadline)
  assert.deepEqual(
    r.players.map((p) => p.gold),
    [0, 0, 12, 4],
  )
  while (!(r.round === 2 && r.phase === 'choice')) tick(r, r.deadline)
  for (const [p, place, scene] of [
    [a, 'jungle'],
    [b, 'jungle'],
    [c, 'plage', 'M01'],
    [d, 'grotte', 'L06'],
  ])
    input(r, p, { type: 'pick', place, scene, ready: true }, r.start)
  while (r.phase !== 'explore') tick(r, r.deadline)
  assert.deepEqual(r.requests.map((x) => x.id).sort(), ['D01', 'L06', 'M01'])
  r.islandRandom = () => 0.8
  const pre = d.gold
  assert.ok(act(r, d, 'try'))
  assert.ok(act(r, d, 'bank'))
  assert.equal(d.gold, pre + 14)
  const first = sceneView(r, c).actions.find((x) => !x.disabled && x.key.startsWith('O'))
  assert.ok(first)
  assert.ok(act(r, c, first.key))
  assert.ok(act(r, c, 'confirm'))
  assert.equal(project(r, null, r.time).scene, null)
  act(r, a, 'join')
  act(r, b, 'join')
  tick(r, r.start + 1200)
  act(r, a, '0')
  act(r, b, '2')
  tick(r, r.start + 8500)
  tick(r, r.deadline)
  assert.equal(r.phase, 'loot')
  assert.equal(d.stats[18], 1)
  assert.equal(d.stats[15], 1)
  assert.equal(c.stats[17], 1)
  while (r.round < 3) tick(r, r.deadline)
  assert.ok(r.world.fog.find((x) => x.id === 'L06').open)
})
test('Trois vols et catastrophe · pas de perte au-delà du quart et camp protégé', () => {
  for (const liquid of [0, 3, 35, 100]) {
    const r = ready()
    r.round = 3
    board(r)
    const x = r.places.find((x) => x.gold && !x.crack)
    const [p, ...thieves] = r.players
    p.gold = p.initial = liquid + 70
    p.bank = 70
    p.cap = Math.min(10, Math.floor(liquid / 4))
    p.choice = { place: x.id }
    x.danger = true
    for (const q of thieves) {
      q.item = 'Boomerang'
      q.choice = { place: x.id, use: true, target: p.id }
    }
    land(r)
    settle(r)
    assert.equal(p.loss, p.cap)
    assert.equal(p.bank, 70)
    const before = p.gold
    settle(r)
    land(r)
    assert.equal(p.gold, before)
  }
  const r = ready()
  r.round = 2
  board(r)
  const [p, q] = r.players
  p.gold = 57
  p.bank = 22
  p.cap = 8
  p.choice = { place: 'camp' }
  q.item = 'Boomerang'
  q.choice = { place: 'grotte', use: true, target: p.id }
  land(r)
  settle(r)
  assert.equal(p.bank, 57)
  assert.ok(p.gold >= 57)
  assert.equal(p.stats[16], 35)
})
test('Plafond cumulé du piège et du boomerang, déplacements imposés protégés', () => {
  for (const swapped of [false, true]) {
    const r = ready()
    r.round = 2
    board(r)
    const [p, q, h, t] = r.players
    const site = r.places.find((x) => x.id === 'plage')
    r.world.buildings.push({ owner: h.id, place: site.id, id: 'C07', round: 1 })
    site.trap = true
    p.gold = 35
    p.bank = 0
    p.cap = 8
    p.choice = { place: swapped ? 'grotte' : site.id }
    q.item = 'Boomerang'
    q.choice = { place: 'jungle', use: true, target: p.id }
    h.item = 'Boomerang'
    h.choice = { place: 'jungle', use: true, target: p.id }
    if (swapped) {
      t.item = 'Échange'
      t.choice = { place: site.id, use: true, target: p.id }
    }
    land(r)
    settle(r)
    assert.equal(p.loss, swapped ? 0 : 8)
  }
})
test('Boss · effets visibles le tour suivant, dépôt automatique et idempotence', () => {
  for (const code of ['B01', 'B02', 'B03', 'B04'])
    for (const win of [true, false]) {
      const r = ready()
      const p = r.players[0]
      p.gold = 83
      p.bank = 12
      r.round = 3
      r.game = code
      r.boss = p.id
      r.ctx = { scores: { [p.id]: win ? 0 : 1 } }
      afterChallenge(r)
      afterChallenge(r)
      assert.equal(p.bank, 47)
      r.round++
      board(r)
      assert.equal(r.world.aftermath.code, code)
      assert.equal(r.world.aftermath.win, win)
      if (code === 'B02' && win) assert.ok(r.places.some((x) => x.gold === 12 && !x.crack))
      if (code === 'B03' && win)
        assert.ok(r.places.some((x) => x.offers.find((o) => o.id === 'L09')))
    }
})

import { tools, buddies } from '../games/catalog.js'
test('Les 25 outils n’autorisent jamais deux activations par intention', () => {
  for (const tool of tools) {
    const r = ready()
    r.round = 3
    if (tool.id === 'O12') r.cal[r.round - 1].global = 'G10'
    if (tool.id === 'O17') r.cal[r.round - 1].global = 'G09'
    board(r)
    const [p, q] = r.players
    const x = r.places.find((x) => x.gold && !x.crack)
    p.item = tool.name
    p.choice = { place: x.id, use: true, target: q.id }
    q.choice = { place: x.id }
    q.gold = q.initial = 40
    q.cap = 10
    land(r)
    settle(r)
    const after = p.gold,
      used = p.stats[6]
    land(r)
    settle(r)
    assert.ok(used === 0 || used === 1)
    assert.equal(p.stats[6], used)
    assert.equal(p.gold, after)
    assert.ok(p.gold >= p.bank)
  }
})
test('Les 9 compagnons recrutés conservent une seule place, commencent au tour suivant et repartent', () => {
  for (const [i, buddy] of buddies.entries()) {
    const r = ready(4, { scene: 'A0' + (i + 1) })
    const p = r.players[0],
      x = r.places.find((x) => x.offers.length)
    p.choice = { place: x.id, scene: x.offers[0].id }
    land(r)
    r.start = r.time
    r.deadline = r.start + 12000
    startScenes(r, r.requests)
    assert.ok(act(r, p, 'adopt'), buddy)
    assert.notEqual(p.activeBuddy, buddy)
    for (let t = 2; t <= 5; t++) {
      r.round = t
      board(r)
      assert.equal(p.activeBuddy, t === 5 ? null : buddy)
    }
  }
})
test('Dépôt à la banque et revenus bornés des huit constructions', () => {
  for (let i = 1; i <= 8; i++) {
    const r = ready(4),
      [a, b] = r.players
    const building = { id: 'C0' + i, owner: a.id, place: 'plage', round: 1 }
    r.world.buildings.push(building)
    b.gold = 100
    for (let n = 2; n <= 10; n++) {
      r.round = n
      r.cal[n - 1].active = ['plage', 'grotte', 'volcan', 'camp']
      board(r)
      for (const p of r.players) p.choice = { place: p === b ? 'plage' : 'grotte' }
      b.choice.scene = i === 8 ? 'DEPOSIT' : building.id
      land(r)
      settle(r)
      r.game = 'I01'
      afterChallenge(r)
      assert.ok(!building.paid || building.paid <= [0, 8, 6, 0, 8, 0, 6, 0, 6][i])
      assert.ok(b.gold >= b.bank)
    }
    if (i === 8) assert.ok(b.bank > 0)
  }
})
test('Huit quêtes réalisables par les actions ordinaires, de deux à huit joueurs', () => {
  const routes = [
    ['plage', 'grotte', 'epave'],
    [],
    ['jungle', 'plage', 'epave'],
    ['grotte', 'volcan', 'temple'],
    ['jungle', 'jungle', 'jungle'],
    [],
    ['plage', 'temple', 'camp'],
    [],
  ]
  for (let n = 2; n <= 8; n++)
    for (let quest = 0; quest < 8; quest++)
      for (let seed = 0; seed < 12; seed++) {
        const r = ready(n, { quest, seed, ref: false })
        for (let t = 2; t <= r.rounds && !r.world.quest.done; t++) {
          r.round = t
          board(r)
          const options = r.places.map((x) => x.id)
          const choices = routes[quest].length
            ? routes[quest].filter((x) => !r.visited.includes(x))
            : quest === 1
              ? ['plage', 'grotte', 'epave', 'sable']
              : options.filter((x) => !r.visited.includes(x))
          const target = choices.find((x) => options.includes(x)) || options[0]
          const fallback = options.find((x) => x !== target)
          r.players.forEach((p, i) => (p.choice = { place: i ? fallback : target }))
          land(r)
          settle(r)
        }
        assert.ok(r.world.quest.done, JSON.stringify({ n, quest, seed, steps: r.visited }))
        assert.ok(Object.values(r.qPaid).every((x) => x <= 8))
      }
})
