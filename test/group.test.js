import test from 'node:test'
import assert from 'node:assert/strict'
import { games } from '../games/group.js'
import { setup } from '../scripts/crew-balance.js'

function hand(code, n = 4, duration = 40) {
  const game = games[code],
    c = setup(code, n, 2026, duration)
  c.bots = []
  return {
    c,
    game,
    v: c.state.pub,
    to(end) {
      while (c.t < end - 0.001) {
        c.t = Math.round((c.t + 0.05) * 20) / 20
        game.tick(c)
      }
    },
    do(i, k, n, x = 0.5, y = 0.5) {
      game.input(c, 'p' + i, { k, n, x, y })
    },
    view(id = null) {
      return game.view(c, id)
    },
  }
}
for (const [code, game] of Object.entries(games)) {
  for (const n of [game.min, 8]) {
    test(code + ' • ' + n + ' joueurs, relève par bot, retour, expiration et nettoyage', () => {
      function simulate() {
        const { c, to, view } = hand(code, n, n === 8 ? 50 : 40)
        c.bots = c.players.map((p) => p.id)
        to(2)
        c.bots.shift()
        for (const a of [
          null,
          {},
          { x: Infinity },
          { k: 'drag', x: -100, y: 0 },
          { k: 'zone', n: '__proto__' },
        ])
          game.input(c, 'p0', a)
        to(5)
        assert.ok(view('p0').hint)
        c.bots.push('p0')
        to(c.duration)
        const scores = { ...c.scores }
        assert.ok(Object.values(scores).every(Number.isFinite))
        for (const team of c.teams) assert.equal(new Set(team.map((i) => scores[i])).size, 1)
        if (code.startsWith('B'))
          for (const id of c.bots.filter((i) => i !== 'p0')) assert.equal(scores[id], 1 - scores.p0)
        if (code.startsWith('C')) assert.equal(new Set(Object.values(scores)).size, 1)
        if (code === 'F02') assert.ok(Object.values(scores).every((n) => n === 2 || n === 5))
        game.tick(c)
        game.input(c, 'p0', { k: 'row' })
        assert.deepEqual(scores, c.scores)
        game.cleanup(c)
        assert.deepEqual(c.state, {})
        return scores
      }
      assert.deepEqual(simulate(), simulate())
    })
  }
}
test('E01 • coup synchronisé et cadence plafonnée', () => {
  const h = hand('E01')
  h.do(0, 'row')
  h.do(1, 'row')
  h.do(1, 'row')
  h.to(0.3)
  assert.equal(h.c.scores.p0, 2)
  assert.equal(h.c.scores.p1, 2)
  assert.equal(h.c.scores.p3, 0)
})
for (const code of ['E02', 'E03']) {
  test(code + ' • indices aux seuls partenaires concernés, une étape par geste', () => {
    const h = hand(code, 7),
      r = h.v.groups[0],
      guide = code === 'E02' ? 0 : 1,
      actor = 1 - guide
    assert.ok(h.view('p' + guide).send)
    assert.equal(h.view('p' + actor).pick, null)
    h.do(guide, 'tell')
    assert.equal(h.view('p' + actor).pick, h.c.state.codes[0][0])
    for (const id of [null, 'p4', 'p5', 'p6']) {
      const v = h.view(id)
      assert.ok(!('codes' in v) && v.pick == null)
    }
    h.do(actor, 'put', h.c.state.codes[0][0])
    h.to(0.15)
    h.do(actor, 'put', h.c.state.codes[0][1])
    assert.equal(r.step, 1)
    h.to(14)
    assert.notEqual(r.lead, 'p0')
  })
}
test('E04 • rôle de visée puis correction et rotation', () => {
  const h = hand('E04')
  h.do(0, 'drag', 0, 0.23)
  h.do(1, 'drag', 0, 0.66)
  assert.equal(h.v.groups[0].aim, 0.23)
  h.to(2)
  h.do(1, 'drag', 0, 0.91)
  assert.ok(h.v.groups[0].offset > 0)
  h.to(5.1)
  assert.equal(h.view('p1').launch, true)
})
test('E05 • descente, dépôt et changement de rôle', () => {
  const h = hand('E05')
  h.do(1, 'drop')
  assert.equal(h.v.groups[0].points, 0)
  h.to(0.05)
  h.do(1, 'drag', 0, 0.5, 0.9)
  h.to(0.15)
  h.do(1, 'drop')
  h.to(0.2)
  assert.equal(h.c.scores.p0, 1)
  h.to(21)
  assert.equal(h.view('p1').horizontal, true)
})
test('B01 • la charge est annoncée puis menée en ligne droite', () => {
  const h = hand('B01')
  h.do(0, 'charge')
  h.to(0.6)
  assert.equal(h.v.pos.p0.x, 0.5)
  h.to(0.95)
  assert.ok(h.v.pos.p0.x > 0.5)
})
test('B02 • deux cibles au maximum et esquive avant la frappe', () => {
  const h = hand('B02')
  for (let i = 0; i < 3; i++) {
    h.do(0, 'zone', i)
    h.to(h.c.t + 0.1)
  }
  assert.deepEqual(h.v.zones, [0, 1])
  h.do(1, 'zone', 5)
  h.to(3.4)
  assert.equal(h.v.hits, 1)
})
test('B03 • une coulée courte et télégraphiée', () => {
  const h = hand('B03')
  h.do(0, 'drag', 0, 0.15, 0.4)
  h.to(0.1)
  h.do(0, 'drag', 0, 0.95, 0.5)
  assert.equal(h.v.effect.cells.length, 1)
  assert.ok(h.v.effect.at > h.c.t)
})
test('B04 • aspiration consomme la réserve et le relâchement la régénère', () => {
  const h = hand('B04')
  h.do(0, 'beam')
  h.to(1)
  const low = h.v.energy
  assert.ok(low < 1)
  h.do(0, 'up')
  h.to(1.5)
  assert.ok(h.v.energy > low)
})
test('C01 • colmatage, seau et défaite par inaction', () => {
  const h = hand('C01')
  h.do(0, 'patch', 1)
  h.do(1, 'bucket')
  assert.deepEqual(h.v.leaks, [4])
  assert.ok(h.v.water < 35)
  h.to(40)
  assert.equal(h.c.scores.p0, 0)
})
test('C02 • équilibre puis inclinaison', () => {
  const h = hand('C02')
  h.to(1)
  const before = h.v.progress
  assert.ok(before > 0)
  h.do(0, 'step', 0)
  h.to(2)
  assert.equal(before, h.v.progress)
})
test('C03 • seule la commande transmise est éclairée', () => {
  const h = hand('C03')
  assert.equal(h.view('p1').msg, null)
  h.do(0, 'send')
  assert.equal(h.view('p1').msg, h.view('p0').order)
  assert.equal(h.view().msg, undefined)
  h.do(1, 'key', h.view('p1').msg)
  assert.equal(h.v.progress, 1)
})
test('F01 • double partage, double vol, vol seul, secret et rotation', () => {
  const h = hand('F01')
  h.do(0, 'pick', 1)
  h.do(1, 'pick', 1)
  h.do(2, 'pick', 0)
  h.do(3, 'pick', 0)
  assert.equal(h.view().pick, undefined)
  assert.equal(h.view().reveal, null)
  h.to(17)
  assert.deepEqual(h.c.scores, { p0: 0, p1: 0, p2: 2, p3: 2 })
  h.to(21)
  assert.deepEqual(h.v.pairs, [
    ['p1', 'p2'],
    ['p3', 'p0'],
  ])
  h.do(0, 'pick', 1)
  h.to(40)
  assert.deepEqual(h.c.scores, { p0: 4, p1: 2, p2: 4, p3: 2 })
})
test('F02 • rôles secrets, auto-vote interdit et second vote à égalité', () => {
  const h = hand('F02')
  assert.ok(!('place' in h.view()) && !('pirate' in h.view()))
  h.to(19)
  h.do(0, 'vote', 'p0')
  assert.equal(h.v.count, 0)
  h.to(27)
  assert.equal(h.v.stage, 'duel')
  h.to(33)
  assert.equal(h.v.stage, 'guess')
  assert.equal(h.view().options, undefined)
  assert.ok(h.view(h.c.state.pirate).options.includes(h.c.state.place))
  h.to(40)
  assert.equal(h.c.scores[h.c.state.pirate], 5)
})
test('F02 • identification puis dernière chance pour le pirate', () => {
  for (const correct of [false, true]) {
    const h = hand('F02')
    h.to(19)
    const s = h.c.state
    for (let i = 0; i < 4; i++) h.do(i, 'vote', s.pirate)
    h.to(28)
    h.do(
      Number(s.pirate.slice(1)),
      'guess',
      correct ? s.place : s.options.find((x) => x !== s.place),
    )
    h.to(40)
    assert.equal(h.c.scores[s.pirate], correct ? 5 : 2)
  }
})
test('E03 • trois bombes progressives et relance immédiate en cas de réussite', () => {
  const h = hand('E03')
  for (const count of [4, 6, 8, 4]) {
    const r = h.v.groups[0]
    assert.equal(r.length, count)
    for (const n of h.c.state.codes[0]) {
      h.do(Number(r.lead.slice(1)), 'put', n)
      h.to(h.c.t + 0.5)
    }
    h.to(h.c.t + 0.4)
  }
  assert.equal(h.v.groups[0].round, 4)
  assert.equal(h.c.scores.p0, 34)
})
test('B04 • glissement maintenu, capture et ouverture de la cage par un équipier', () => {
  const h = hand('B04')
  h.to(1.3)
  h.game.input(h.c, 'p0', { k: 'drag', x: 0.08, y: 0.25, beam: true })
  h.to(3.2)
  assert.ok(h.v.pos.p1.cage)
  h.do(0, 'up')
  h.do(2, 'drag', 0, 0.08, 0.25)
  h.to(4)
  h.do(2, 'drag', 0, 0.08, 0.25)
  assert.equal(h.v.pos.p1.cage, 0)
  assert.ok(h.v.pos.p1.inv > 4)
})
test('B03 • la relique doit faire le retour jusqu’au temple pour compter', () => {
  const h = hand('B03')
  h.do(1, 'drag', 0, 0.86, 0.16)
  h.to(3.2)
  assert.equal(h.v.pos.p1.home, true)
  assert.equal(h.v.total, 0)
  h.do(1, 'drag', 0, 0.1, 0.5)
  h.to(6.6)
  assert.equal(h.v.total, 1)
  assert.equal(h.v.pos.p1.home, false)
})
test('C03 • un bouton répété pendant la pénalité ne peut pas faire avancer la fusée', () => {
  const h = hand('C03')
  const n = h.view('p0').order
  h.do(1, 'key', (n + 1) % 4)
  h.to(0.1)
  h.do(1, 'key', n)
  assert.equal(h.v.progress, 0)
  h.to(1.2)
  h.do(1, 'key', n)
  assert.equal(h.v.progress, 1)
})

test('C03 • les pupitres diffèrent et le symbole annoncé existe chez le destinataire', () => {
  const h = hand('C03', 8)
  const layouts = new Set()
  for (let i = 0; i < 8; i++) {
    const sender = h.view('p' + i)
    const target = h.view('p' + ((i + 1) % 8))
    layouts.add(sender.keys.join(''))
    assert.equal(target.keys[sender.order], sender.symbol)
  }
  assert.equal(layouts.size, 8)
})

test('F02 • carte confidentielle pendant les indices, verdict partagé', () => {
  const h = hand('F02', 8)
  const { pirate, place } = h.c.state
  assert.ok(h.view().reading)
  assert.equal(h.view().card, undefined)
  for (const { id } of h.c.players) {
    const v = h.view(id)
    assert.equal(v.card.includes(place), id !== pirate)
    assert.equal(v.card.includes('Pirate'), id === pirate)
    assert.ok(!v.hint.includes(place))
    assert.ok(!v.hint.includes('Pirate'))
  }
  h.to(20)
  for (const { id } of h.c.players) assert.equal(h.view(id).card, undefined)
  h.to(40)
  for (const id of [null, ...h.c.players.map((p) => p.id)]) {
    assert.equal(h.view(id).pirate, pirate)
    assert.equal(h.view(id).place, place)
    assert.ok(h.view(id).hint.includes(place))
  }
})
test('E02 • recette du chef et assiette partagée uniquement dans la brigade', () => {
  const h = hand('E02', 8)
  const first = h.c.state.codes[0][0]
  h.do(1, 'put', first)
  assert.deepEqual(h.view('p0').plate, [h.view('p0').manual[0]])
  for (const id of ['p1', 'p2', 'p3']) {
    assert.deepEqual(h.view(id).plate, h.view('p0').plate)
    assert.ok(!h.view(id).manual?.some((s) => s !== '·'))
  }
  assert.equal(h.view().manual, undefined)
  assert.equal(h.view().plate, undefined)
  assert.deepEqual(h.view('p4').plate, [])
})
test('E03 • le manuel est réparti entre les guides, jamais envoyé à la TV', () => {
  const h = hand('E03', 8)
  const guides = ['p1', 'p2', 'p3'].map((id) => h.view(id).manual)
  for (let i = 0; i < 4; i++) assert.equal(guides.filter((m) => m[i] !== '·').length, 1)
  assert.equal(h.view('p0').manual, undefined)
  assert.equal(h.view().manual, undefined)
})
test('E04 • la tension modifie le temps de vol commun au duo', () => {
  const h = hand('E04')
  h.do(0, 'drag', 0, 0.5, 1)
  h.do(2, 'drag', 0, 0.5, 0.1)
  h.to(2.3)
  assert.ok(h.v.groups[0].f > h.v.groups[1].f)
  assert.deepEqual(h.view('p0').groups, h.view('p1').groups)
})
test('B04 • dissimulation dans un buisson, retour après expiration', () => {
  const h = hand('B04')
  h.do(1, 'drag', 0, 0.2, 0.2)
  h.to(0.65)
  assert.ok(h.view('p1').pos.p1.hide)
  assert.ok(h.view('p2').pos.p1.hide)
  assert.equal(h.view().pos.p1, undefined)
  assert.equal(h.view('p0').pos.p1, undefined)
  h.to(2.1)
  assert.ok(h.view('p0').pos.p1)
  assert.ok(h.view().pos.p1)
})
