import test from 'node:test'
import assert from 'node:assert/strict'
import { games, duration, pay, winners } from '../games/social.js'
export function start(code = 'S01', n = 4, opts = {}) {
  const players = ['Martin', 'Séverine', 'Thomas', 'Gabriel', 'A', 'B', 'C', 'D']
    .slice(0, n)
    .map((name, i) => ({ id: 'p' + i, name, animal: i }))
  const g = games[code],
    c = {
      players,
      random: () => 0.36,
      state: {},
      duration: duration(code, 40, n),
      scores: {},
      dt: 0.05,
      t: 0,
      ref: true,
      ...opts,
    }
  g.init(c)
  function step(t = c.state.pub.until) {
    while (c.t < t && !c.done && !c.cancelled) {
      c.t = Math.min(t, +(c.t + 0.05).toFixed(5))
      g.tick(c)
    }
  }
  function to(stage) {
    for (let i = 0; i < 40 && c.state.pub.stage !== stage; i++) step()
    assert.equal(c.state.pub.stage, stage)
  }
  function view(i) {
    return g.view(c, i == null ? null : 'p' + i)
  }
  function act(i, k, n) {
    g.input(c, 'p' + i, { k, n })
  }
  function votes(...a) {
    a.forEach((x, i) => act(i, 'vote', 'p' + x))
  }
  return { g, c, step, to, view, act, votes }
}
test('S01 • référence à quatre, reconnexion, défense, suffrages privés et consolation', () => {
  const { c, view, to, votes, act, step } = start()
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => view(i).word),
    ['piscine', 'piscine', 'plage', 'piscine'],
  )
  assert.deepEqual({ ...view(2), word: '' }, { ...view(0), word: '' })
  act(0, 'read')
  assert.ok(view(0).read)
  for (const phase of ['read', 'clue', 'debate', 'vote']) {
    to(phase)
    assert.doesNotMatch(JSON.stringify(view()), /piscine|plage|odd/)
    if (phase === 'debate') {
      c.players[2].away = true
      step(c.t + 1)
      c.players[2].away = false
      assert.equal(view(2).word, 'plage')
    }
  }
  const snap = view()
  votes(0, 2, 3, 2)
  assert.ok(!view(0).locked)
  assert.deepEqual(view(), snap)
  to('bluff')
  assert.ok(!view(0).choices)
  assert.ok(!view().choices)
  act(2, 'guess', view(2).choices.indexOf('piscine'))
  step()
  assert.deepEqual(pay(c), { p0: 5, p1: 5, p2: 4, p3: 5 })
  assert.deepEqual(winners(c), ['p0', 'p1', 'p3'])
  assert.equal(view().minor, 'plage')
  step()
  assert.ok(c.done)
})
test('S01 • vote nul, abstention, départage décisif, double égalité', () => {
  const a = start()
  a.to('verdict')
  assert.deepEqual(Object.values(pay(a.c)), [2, 2, 2, 2])
  assert.deepEqual(winners(a.c), [])
  for (const decisive of [true, false]) {
    const b = start()
    b.to('vote')
    b.votes(2, 3)
    b.step()
    assert.deepEqual(b.view().candidates, ['p2', 'p3'])
    b.votes(2, decisive ? 2 : 3)
    b.to('verdict')
    assert.equal(pay(b.c).p2, decisive ? 2 : 6)
  }
})
test('S01 • absence durable et rotation', () => {
  const a = start()
  a.c.players[1].away = true
  a.step()
  assert.ok(a.c.cancelled)
  assert.equal(a.view(1).word, undefined)
  const history = {},
    roles = [],
    first = []
  for (let i = 0; i < 4; i++) {
    const b = start('S01', 4, { history, ref: false })
    roles.push(b.c.state.odd)
    first.push(b.view().order[0])
  }
  assert.equal(new Set(roles).size, 4)
  assert.equal(new Set(first).size, 4)
})

import { pairs } from '../games/data/pairs.js'
import { questions, alibis } from '../games/data/deduction.js'
import { themes, messages, dilemmas } from '../games/data/choices.js'
import { objects, mimes, sounds, taboo } from '../games/data/perform.js'
import { eligible } from '../games/social.js'
import { rng } from '../rules.js'
import { socialAction } from '../scripts/social-actions.js'

test('Banques éditables • quotas, termes distincts, thèmes, références et leurres réversibles', () => {
  for (const [bank, count, len] of [
    [pairs, 120, 6],
    [questions, 40, 2],
    [alibis, 20, 6],
    [themes, 30, 5],
    [messages, 40, 3],
    [dilemmas, 50, 3],
    [objects, 8, 4],
    [mimes, 15, 4],
    [sounds, 10, 4],
    [taboo, 80, 4],
  ]) {
    assert.ok(bank.length >= count)
    assert.equal(new Set(bank.map((row) => row.join('|'))).size, bank.length)
    for (const row of bank) {
      assert.equal(row.length, len)
      assert.ok(row.every((val) => val.trim()))
      assert.equal(new Set(row.slice(bank === pairs ? 2 : 0)).size, bank === pairs ? 4 : len)
    }
  }
  for (const [bank, count] of [
    [objects, 30],
    [mimes, 60],
    [sounds, 40],
  ])
    assert.ok(new Set(bank.flat()).size >= count)
  assert.deepEqual(pairs[0].slice(2, 4), ['piscine', 'plage'])
  const history = {},
    seen = new Set()
  for (let i = 0; i < pairs.length; i++) {
    const { c } = start('S01', 4, { ref: false, history })
    seen.add([c.state.major, c.state.minor].sort().join('|'))
  }
  assert.equal(seen.size, pairs.length)
})
test('Décompte sans secret, démonstration indépendante, vraie revanche et filtre des absents', () => {
  const history = {}
  const demo = start('S01', 4, { demo: true, history })
  assert.deepEqual(history, {})
  assert.doesNotMatch(demo.view(2).word, /piscine|plage/)
  const a = start('S01', 4, { history })
  assert.equal(a.view(2).word, 'plage')
  const b = start('S01', 4, { history })
  assert.notEqual(b.view(2).word, 'plage')
  for (const code of Object.keys(games)) {
    const { view, c } = start(code, 4, { countdown: true })
    assert.deepEqual(view(1), view())
    assert.equal(view(1).stage, 'countdown')
    c.countdown = false
    c.players[0].bot = true
    games[code].init(c)
    assert.ok(c.cancelled)
  }
})
test('S02 • nombres privés verrouillés, question commune puis vote sans bluff', () => {
  const { c, step, to, act, view } = start('S02')
  act(0, 'number', -1)
  assert.equal(view(0).locked, false)
  act(0, 'number', 0)
  act(0, 'number', 200)
  act(2, 'number', 18)
  assert.ok(!view().numbers && !view().question)
  step()
  assert.equal(view().numbers.p0, 0)
  assert.equal(view().question, c.state.major)
  assert.ok(!view().minor)
  to('vote')
  for (let i = 0; i < 4; i++) act(i, 'vote', c.state.odd)
  step()
  assert.equal(view().stage, 'verdict')
  assert.equal(winners(c).length, 3)
})
test('S03 • détails privés, alternance et vrai seuil de majorité absolue', () => {
  for (const n of [1, 2]) {
    const { c, act, to, view } = start('S03')
    const s = c.state,
      [a, b] = s.pub.partners
    assert.equal(s.stories[a].filter((x, i) => x !== s.stories[b][i]).length, 1)
    assert.ok(!view().stories)
    to('detail')
    for (const i of s.inspectors.slice(0, n)) act(+i[1], 'pick', s.field)
    to('verdict')
    assert.deepEqual(winners(c), n === 1 ? s.pub.partners : s.inspectors)
  }
})
test('S04, S05, S12 • acteur tournant, aucune option pendant la performance, seuil exact', () => {
  for (const code of ['S04', 'S05', 'S12']) {
    const { c, act, step, view } = start(code, code === 'S04' ? 5 : 2)
    const roles = []
    while (view().stage !== 'verdict') {
      if (view().stage === 'perform') {
        assert.ok(!view().choices && !view().word)
        const id = view().performer
        roles.push(id)
        const word = view(+id[1]).word
        step()
        for (const [i, p] of c.players.entries())
          if (id !== p.id) act(i, 'pick', view().choices.indexOf(word))
      }
      step()
    }
    assert.notEqual(roles[0], roles[1])
    assert.equal(winners(c).length, c.players.length)
    assert.equal(pay(c).p0, code === 'S04' ? 6 : 4)
  }
})
test('S06 • alternance à trois, arbitre et un seul proposant par camp impair', () => {
  const { c, step, act, view } = start('S06', 3)
  for (let i = 0; i < 3; i++) {
    step(c.t + 0.5)
    const { speaker, guesser } = view()
    assert.notEqual(speaker, guesser)
    assert.ok(!view(+guesser[1]).card)
    act(+speaker[1], 'ok')
  }
  assert.equal(pay(c).p0, 4)
  const a = start('S06', 5)
  assert.deepEqual(
    a.view().camps.map((g) => g.length),
    [3, 2],
  )
  assert.equal(a.view(+a.view().referee[1]).card.length, 3)
  a.step()
  assert.equal(a.view().camp, 1)
  a.step()
  assert.equal(pay(a.c).p2, 3)
})
test('S07, S15 • deux manches aller-retour, témoin de mémoire, seuil et égalités partagées', () => {
  for (const code of ['S07', 'S15'])
    for (const n of [2, 4, 6, 8]) {
      const { c, view, step, act } = start(code, n)
      for (let round = 0; round < 2; round++) {
        const answers = view().duos.map((pair) => view(+pair[round][1]).design)
        if (code === 'S15') {
          step()
          assert.equal(view(+view().duos[0][round][1]).design, null)
        }
        for (const [i, pair] of view().duos.entries())
          for (let slot = 0; slot < (i === 0 && n > 2 ? 1 : 3); slot++)
            games[code].input(c, pair[1 - round], { k: 'place', slot, n: answers[i][slot] })
        step()
        assert.equal(view().comparison.at(-1).score, 3)
        if (!round) step()
      }
      assert.equal(winners(c).length, n === 2 ? 2 : n - 2)
      assert.equal(pay(c)[view().duos.at(-1)[0]], n === 2 ? 4 : 5)
    }
})
test('S08 • groupes après signal, verrouillage et accords', () => {
  const { c, act, step, view } = start('S08', 3)
  for (let i = 0; i < 3; i++) {
    act(0, 'pick', 0)
    act(1, 'pick', 0)
    act(1, 'pick', 1)
    act(2, 'pick', 2)
    step()
    assert.equal(view().stage, 'say')
    assert.equal(view().groups, undefined)
    step()
    assert.deepEqual(view().groups[0], ['p0', 'p1'])
    if (i < 2) step()
  }
  assert.deepEqual(pay(c), { p0: 6, p1: 6, p2: 3 })
})
test('S09 • rang erroné puis permutation correcte de huit valeurs', () => {
  const { c, step, act, view } = start('S09', 8)
  const order = c.players
    .map((_, i) => i)
    .sort((a, b) => Number(view(a).word) - Number(view(b).word))
  for (const i of order) act(i, 'rank', 0)
  step()
  assert.equal(view().attempt, 2)
  order.forEach((i, n) => act(i, 'rank', n))
  step()
  assert.equal(winners(c).length, 8)
})
test('S10 • chef invisible aux spectateurs, un essai à cinq et deux à six', () => {
  for (const n of [5, 6]) {
    const { c, to, act, view } = start('S10', n)
    to('observe')
    const { detective } = view()
    assert.ok(!view().leader && !view(+detective[1]).word)
    act(
      +detective[1],
      'suspect',
      c.players.find((p) => p.id !== detective && p.id !== c.state.leader).id,
    )
    act(+detective[1], 'suspect', c.state.leader)
    assert.equal(pay(c)[detective], n === 5 ? 2 : 6)
  }
})
test('S11 • transaction atomique, confidentialité et solution constructive à tous les effectifs', () => {
  for (let n = 3; n <= 8; n++) {
    const { c, step, act, view } = start('S11', n)
    const copy = c.players.map((_, i) => view(i).orderItems)
    let a = 0
    for (let j = 0; j < n - 1; j++) {
      const b = copy.findIndex(([x]) => x === copy[a][1])
      const slot = view(a).bag.indexOf(copy[0][0])
      act(a, 'offer', 'p' + b)
      games.S11.input(c, 'p' + a, { k: 'offer', n: 'p' + b, slot })
      assert.equal(view().incoming, undefined)
      const accept = { k: 'accept', n: 'p' + a, slot: 0, serial: view(b).incoming[0].serial }
      games.S11.input(c, 'p' + b, accept)
      games.S11.input(c, 'p' + b, accept)
      assert.ok(view().ready.includes('p' + a))
      a = b
    }
    step(0.15)
    assert.equal(pay(c).p0, 7)
  }
})
test('S13 • options réservées au dernier, seuil de deux segments', () => {
  const { c, step, view, act, to } = start('S13')
  while (view().stage === 'whisper') {
    assert.equal(view(3).options, undefined)
    step()
  }
  assert.ok(!view(2).options && !view().options)
  for (let i = 0; i < 2; i++) act(3, 'part', view(3).options.indexOf(c.state.message[i]))
  to('verdict')
  assert.equal(pay(c).p3, 4)
})
test('S14 • fenêtre 350 ms compensée, double contact, participation, reprise au palier', () => {
  const { c, act, step, view } = start('S14', 3)
  act(0, 'tap')
  act(0, 'tap')
  step(0.45)
  c.latency = 0.1
  act(1, 'tap')
  assert.equal(view().hearts, 2)
  step(2)
  c.latency = 0
  for (let i = 0; i < 3; i++) {
    act(i, 'tap')
    step(c.t + 0.6)
  }
  act(0, 'tap')
  act(2, 'tap')
  assert.equal(view().count, 3)
  step(c.t + 2)
  for (let i = 0; i < 3; i++) {
    act(i, 'tap')
    step(c.t + 0.6)
  }
  assert.equal(pay(c).p0, 4)
})
test('S16 • verrouillage avant prédictions, un point si partage', () => {
  const { c, view, act, step } = start('S16', 3)
  const i = +view().performer[1]
  act(i, 'pick', 0)
  act(i, 'pick', 1)
  assert.ok(!view().correct)
  step()
  act((i + 1) % 3, 'pick', 0)
  act((i + 2) % 3, 'pick', 1)
  step()
  assert.equal(view().correct, 0)
  assert.equal(c.scores['p' + i], 1)
})
test('Chaque jeu compatible se clôture seul et accepte les entrées tactiles simulées', () => {
  for (const [code, g] of Object.entries(games))
    for (let n = 2; n <= 8; n++) {
      if (!eligible(code, n)) continue
      for (const interactive of [true, false]) {
        const { c, step, view } = start(code, n, { random: rng(1357), ref: false })
        for (let i = 0; i < 1000 && !c.done; i++) {
          if (interactive)
            for (const p of c.players) {
              const a = socialAction(c, p.id)
              if (a) g.input(c, p.id, a)
            }
          step(Math.min(c.duration, c.t + 0.25))
        }
        assert.equal(view().stage, 'verdict', code + n)
        assert.ok(c.done, code + n)
        assert.ok(Object.values(pay(c)).every(Number.isInteger))
      }
    }
})

import { fresh, topic } from '../games/social-tools.js'
test('Un filtre sans sujet termine immédiatement et annule sans divulgation', () => {
  const { c, view } = start()
  const saved = structuredClone(c.history)
  assert.equal(fresh(c, [], 'topic'), undefined)
  assert.deepEqual(c.history, saved)
  assert.equal(view().stage, 'cancel')
  const b = start()
  assert.deepEqual(
    topic(b.c, pairs, 'topic', () => false),
    [],
  )
  assert.ok(b.c.cancelled)
  assert.equal(b.view(1).word, undefined)
})
test('Une déconnexion en clôture du vote suspend toute révélation', () => {
  const { c, to, view, step, votes } = start()
  to('vote')
  votes(2, 2, 3, 2)
  step(view().until - 0.1)
  c.players[2].away = true
  step(c.t + 1)
  assert.equal(view().stage, 'vote')
  c.players[2].away = false
  step(c.t + 0.25)
  assert.equal(view().stage, 'bluff')
  c.players[2].away = true
  step(c.t + 4.2)
  assert.equal(view().stage, 'cancel')
  assert.equal(view().odd, undefined)
})
test('Filtres de présence et de capacité, variante de bruitage muet', () => {
  assert.equal(eligible('S13', 4, { seated: false }), false)
  assert.equal(eligible('S13', 4, { seated: true }), true)
  assert.equal(eligible('S10', 4, { remote: true }), false)
  assert.equal(eligible('S06', 3, { reading: false }), false)
  assert.equal(eligible('S05', 2, { mime: false }), false)
  assert.equal(eligible('S12', 2, { sound: false, mime: false }), false)
  assert.equal(start('S12', 2, { options: { silent: true } }).view().gesture, true)
  assert.equal(eligible('S01', 3, { silent: true }), false)
  assert.equal(eligible('unknown', 4), false)
})
