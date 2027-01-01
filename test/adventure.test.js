import test from 'node:test'
import assert from 'node:assert/strict'
import { startScenes, sceneView, actScene, tickScenes, finishScenes } from '../games/adventure.js'

function game(id, n = 1) {
  const r = {
    round: 3,
    rounds: 12,
    match: 1,
    serial: 5,
    time: 1000,
    start: 1000,
    deadline: 13000,
    world: { buildings: [], fog: [] },
    islandRandom: () => 0.85,
    results: {},
    players: Array.from({ length: Math.max(2, n) }, (_, i) => ({
      id: 'p' + i,
      name: 'A' + i,
      gold: 24,
      bank: 4,
      flags: {},
      receipt: [],
    })),
  }
  for (const p of r.players) r.results[p.id] = { place: 'plage', gain: 2 }
  startScenes(r, [{ id, place: 'plage', players: r.players.slice(0, n).map((p) => p.id) }])
  const [p, q] = r.players
  const view = (who = p) => sceneView(r, who)
  const act = (key, who = p) => actScene(r, who, { ...view(who), key })
  return { r, p, q, view, act, s: r.scenes[0] }
}
test('Cascade · palier, rejeu, départ et encaissement unique', () => {
  const { r, p, act, view } = game('L06')
  const old = view()
  assert.deepEqual(old.track, { levels: [4, 8, 14, 22, 35], index: 1, risk: 30 })
  assert.ok(act('try'))
  assert.equal(view().track.index, 2)
  assert.equal(actScene(r, p, { ...old, key: 'try' }), false)
  p.away = 123
  tickScenes(r)
  finishScenes(r)
  finishScenes(r)
  assert.equal(p.gold, 38)
  assert.equal(p.flags.deep, true)
})
test('Une descente ratée ne vide pas le sac', () => {
  const { r, p, act } = game('L01')
  r.islandRandom = () => 0
  act('try')
  finishScenes(r)
  assert.equal(p.gold, 24)
})
test('Pirate · aperçu et achat explicite, rejets et silence', () => {
  const { r, p, act, view } = game('M01')
  assert.ok(act(view().actions[0].key))
  assert.equal(p.gold, 24)
  assert.ok(act('confirm'))
  assert.ok(p.item)
  assert.equal(p.gold, 20)
  assert.ok(!act('confirm'))
  assert.equal(JSON.stringify(r.world).includes(p.item), false)
  const b = game('M01')
  b.p.gold = b.p.bank
  assert.ok(!b.act(b.view().actions[0].key))
  finishScenes(b.r)
  assert.equal(b.p.item, undefined)
})
test('D01 · choix simultanés, absence, accord et non-divulgation', () => {
  const { r, p, q, act, view } = game('D01', 2)
  act('join')
  act('join', q)
  r.time += 1000
  const prior = view(q)
  act('0')
  assert.deepEqual(view(q), prior)
  act('2', q)
  r.time += 7100
  tickScenes(r)
  finishScenes(r)
  assert.equal(p.gold, 28)
  assert.equal(q.gold, 24)
  const b = game('D01', 2)
  b.q.away = 45
  tickScenes(b.r)
  assert.equal(b.view().done, true)
  assert.equal(b.p.gold, 24)
})

import { encounters, duels } from '../games/adventure-data.js'
import { pets } from '../games/adventure-sites.js'

test('Catalogue, décision alternative et expiration sans débit', () => {
  for (const id of [...encounters, ...duels, ...pets]
    .map((x) => x.id)
    .concat(
      'M01 M02 M03 M04 M05 L01 L02 L04 L05 L06 L07 L08 L09 L10 P01 P03 P04 P05 P06'.split(' '),
    )) {
    const n = /^[DP]/.test(id) ? 2 : 1
    function ready() {
      const g = game(id, n)
      g.p.item = 'Pelle'
      g.q.item = 'Bouée'
      g.r.world.nextDanger = 'Tornade'
      g.r.world.fog = [{ id: 'L06', place: 'grotte' }]
      g.r.world.nextMerchant = 4
      g.r.world.quest = { name: 'Carte', progress: 1, goal: 3 }
      startScenes(g.r, [{ id, place: 'epave', players: g.r.players.slice(0, n).map((q) => q.id) }])
      return g
    }
    const f = ready()
    const v = f.view()
    assert.ok(v.title && v.icon, id)
    assert.ok(v.actions.length, id)
    assert.ok(!JSON.stringify(v).includes('islandRandom'))
    finishScenes(f.r)
    assert.ok(f.p.gold >= 24, id)
    for (const btn of v.actions.filter((x) => !x.disabled)) {
      const z = ready()
      assert.ok(z.act(btn.key), id + ' ' + btn.key)
      if (!z.view().done && z.view().actions.some((x) => x.key === 'confirm' && !x.disabled))
        z.act('confirm')
      finishScenes(z.r)
      const after = z.p.gold
      finishScenes(z.r)
      assert.equal(z.p.gold, after, id)
      assert.ok(after >= z.p.bank, id)
    }
  }
})
test('Risques chiffrés au cratère et remboursement du palier après silence', () => {
  const g = game('R16')
  g.r.islandRandom = () => 0.399
  g.act('try')
  assert.equal(g.p.gold, 22)
  const z = game('R12')
  z.act('enter')
  finishScenes(z.r)
  assert.equal(z.p.gold, 26)
})
test('P01, désaccord sans perte, vol et double vol', () => {
  for (const answers of [
    ['steal', 'share', 26, 22],
    ['steal', 'steal', 22, 22],
    ['share', 'share', 24, 24],
  ]) {
    const { p, q, act } = game('P01', 2)
    act('join')
    act('join', q)
    act(answers[0])
    act(answers[1], q)
    assert.deepEqual([p.gold, q.gold], answers.slice(2))
  }
  const { p, q, act } = game('P01', 2)
  act('join')
  act('pass', q)
  assert.deepEqual([p.gold, q.gold], [24, 24])
})
test('P03, offres privées et paiement unique au plus offrant', () => {
  const { r, p, q, act, view } = game('P03', 2)
  const before = view(q)
  act('more')
  act('offer')
  assert.deepEqual(view(q), before)
  act('offer', q)
  finishScenes(r)
  assert.ok(p.item)
  assert.equal(p.gold, 22)
  assert.equal(q.gold, 24)
})
test('P04, accord collectif avec fenêtre tolérante', () => {
  const { r, p, q, act } = game('P04', 3)
  act('touch')
  r.time += 495
  act('touch', q)
  act('pass', r.players[2])
  finishScenes(r)
  assert.equal(p.gold, 27)
  assert.equal(q.gold, 27)
  assert.equal(r.players[2].gold, 24)
})
test('P05, proposition, achat atomique, refus', () => {
  const { r, p, q, act } = game('P05', 2)
  act('price3')
  act('accept', q)
  finishScenes(r)
  assert.deepEqual([p.gold, q.gold], [23, 25])
  const b = game('P05', 2)
  b.act('price5')
  b.act('pass', b.q)
  assert.deepEqual([b.p.gold, b.q.gold], [24, 24])
})
test('P06, le troc ne change la poche qu’après accord mutuel', () => {
  const { r, p, q, act } = game('P06', 2)
  p.item = 'Ancre'
  q.item = 'Pelle'
  startScenes(r, [{ id: 'P06', players: ['p0', 'p1'], place: 'camp' }])
  act('trade')
  assert.equal(p.item, 'Ancre')
  act('trade', q)
  assert.equal(p.item, 'Pelle')
  assert.equal(q.item, 'Ancre')
})
test('D02 à D05, départ vérifié et jugement de gestes réels', () => {
  for (const id of ['D02', 'D03', 'D04', 'D05']) {
    const { r, p, q, s, act } = game(id, 2)
    act('join')
    act('join', q)
    assert.equal(act('0'), false)
    r.time = s.go + 100
    if (id === 'D02') {
      act('0', q)
      r.time = s.green + 130
      act('0')
    } else if (id === 'D03') {
      act('0')
      act('0', q)
      r.time += 150
      act('1')
    } else if (id === 'D04') {
      act('1')
      act('0', q)
    } else {
      r.time = s.go + 3000
      for (const k of s.shells) {
        r.time += 200
        act('' + k)
      }
    }
    r.time = s.stop
    tickScenes(r)
    assert.equal(p.gold, 28, id)
  }
})
test('Déclenchement des trois gestes et des trois séries', () => {
  for (const id of ['R03', 'R15', 'R29', 'R18', 'R21', 'R08', 'R25']) {
    const { r, p, s, act } = game(id)
    act('play')
    if (['R03', 'R15', 'R29'].includes(id)) {
      r.time += 2400
      for (const key of s.pattern) act('symbol' + key)
    } else {
      r.time += 820
      for (let i = 0; i < (id === 'R25' ? 3 : 1); i++) {
        act('tap')
        r.time += 1550
      }
    }
    assert.ok(s.done, id)
    assert.ok(p.item || p.gold > 24, id)
  }
})

import { plans, casino } from '../games/adventure-port.js'
test('Huit bâtiments · réservation, paiement lors du règlement et revenu ultérieur', () => {
  for (const b of plans) {
    const { r, p, act } = game(b.id)
    act(b.id)
    act('confirm')
    assert.equal(p.gold, 24)
    finishScenes(r)
    finishScenes(r)
    assert.equal(p.gold, 24 - b.price)
    assert.equal(r.world.buildings[0].id, b.id)
  }
})
test('Concurrence et abandon du chantier', () => {
  const { r, p, q, act } = game('WORK')
  startScenes(
    r,
    [p, q].map((user) => ({ id: 'C01', players: [user.id], place: 'plage' })),
  )
  for (const user of [q, p]) {
    act('C01', user)
    act('confirm', user)
  }
  tickScenes(r)
  finishScenes(r)
  assert.equal(r.world.buildings.length, 1)
  assert.equal(p.gold + q.gold, 43)
  assert.equal(r.world.buildings[0].owner, p.id)
})
test('Casino · six sorties, silence, confirmation et plafond du sac', () => {
  for (const k of casino) {
    const { r, p, act, s } = game(k.id)
    const z = game(k.id)
    finishScenes(z.r)
    if (k.id === 'K04') {
      assert.equal(z.p.gold, 26)
      assert.ok(act('try'))
      assert.equal(p.gold, 24)
      continue
    }
    assert.equal(z.p.gold, 24)
    p.bank = 22
    assert.ok(!act('bet3'))
    assert.ok(act('bet2'))
    if (k.id === 'K02') {
      assert.ok(!act('0'))
      r.time += 3700
    }
    if (k.keys.length) assert.ok(act('0'))
    assert.equal(p.gold, 24)
    assert.ok(act('confirm'))
    assert.ok(!act('confirm'))
    const balance = p.gold
    assert.ok([22, 26, 28].includes(balance))
    finishScenes(r)
    assert.equal(p.gold, balance)
    assert.ok(s.done)
  }
})
test('Bonneteau · la perle suit le bon gobelet, aucun secret projeté', () => {
  const { r, p, act, s, view } = game('K02')
  act('bet2')
  const origin = view().cups.visible
  r.time += 3300
  const v = view()
  assert.equal(v.cups.visible, null)
  assert.equal(v.cups.state[origin], s.pearl)
  assert.ok(!JSON.stringify(v).includes('pearl'))
  r.time += 300
  act(String(s.pearl))
  act('confirm')
  finishScenes(r)
  assert.equal(p.gold, 26)
})
