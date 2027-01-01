import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, prepare, socialList, route } from '../games/program.js'
import { rng } from '../rules.js'
function salon(h, rounds, seed, opts = {}, bots = false) {
  const players = Array.from({ length: h }, (_, i) => ({ id: 'p' + i, bot: bots && i === h - 1 }))
  return { players, rounds, options: { ...defaults, ...opts }, random: rng(seed) }
}
test('Programme • référence à quatre, sélection directe, Série et filtres', () => {
  const r = salon(4, 12, 382)
  assert.deepEqual(
    prepare(r, { ref: true }).map((x) => x.game),
    route,
  )
  r.quick = true
  for (const code of socialList(r)) {
    r.options.quick = code
    assert.deepEqual(
      prepare(r).map((x) => x.game),
      [code],
    )
  }
  r.options.quick = 'series'
  assert.equal(prepare(r).length, 5)
  assert.ok(!socialList(r).includes('S13'))
  r.options.seated = true
  assert.ok(socialList(r).includes('S13'))
  r.options.silent = true
  r.options.mime = false
  assert.deepEqual(socialList(r), ['S08', 'F01'])
  assert.equal(prepare(r).length, 2)
  r.options.remote = true
  assert.deepEqual(socialList(r), ['F01'])
})
test('Programme • 1 000 tirages par format, de 2 à 8, puis avec bot, silence et Entre potes', () => {
  for (let h = 2; h <= 8; h++)
    for (const n of [10, 12, 14])
      for (const mode of ['mix', 'party', 'bots', 'silent']) {
        const r = salon(h, n, n * 71 + h, { mode, silent: mode === 'silent' }, mode === 'bots')
        const options = socialList(r)
        for (let j = 0; j < 1000; j++) {
          const program = prepare(r)
          assert.equal(program.length, n)
          const games = program.map((x) => x.game)
          assert.equal(new Set(games).size, n)
          assert.match(games[0], /^I0[126]$/)
          const category = (k) => games.filter((x) => x[0] === k).length
          const social = games.filter((x) => 'SF'.includes(x[0]))
          const bosses = program.filter((x) => x.game.startsWith('B')).map((x) => x.boss)
          if (h >= 3) assert.ok(bosses.length)
          assert.ok(!bosses.includes(null))
          assert.equal(new Set(bosses.slice(0, h)).size, Math.min(h, bosses.length))
          if (mode === 'mix' && h === 4)
            assert.deepEqual(
              [category('I'), category('E'), category('B'), category('C'), social.length],
              [n === 14 ? 4 : 3, 2, n === 10 ? 1 : 2, 1, n / 2 - 2],
            )
          if (mode === 'party') assert.equal(social.length, n / 2)
          if (h >= 3 && ['mix', 'party'].includes(mode))
            assert.ok([1, 2, 3].includes(games.indexOf('S01')))
          for (const k of social)
            assert.ok(
              options.includes(k) || (mode === 'bots' && h === 2 && n === 14 && k === 'F01'),
            )
          assert.ok(!games.includes('S01') || !games.includes('F02'))
          assert.ok(!/[SF]{2}/.test(games.map((x) => x[0]).join('')))
          for (const { game, teams } of program)
            if (game.startsWith('E')) {
              assert.ok(h >= 4)
              if (h % 2) assert.ok(['E02', 'E03'].includes(game))
              assert.equal(new Set(teams.flat()).size, h)
              assert.ok(teams.every((t) => t.length >= 2))
            }
        }
      }
})
test('Une fois S01 découvert, F02 peut revenir sans cumuler les deux intrus', () => {
  const r = salon(4, 12, 309)
  r.history = { S01topic: [0] }
  const seen = new Set()
  for (let j = 0; j < 100; j++) {
    const list = prepare(r).map((x) => x.game)
    assert.ok(!(list.includes('S01') && list.includes('F02')))
    for (const code of list) seen.add(code)
  }
  assert.ok(seen.has('F02'))
})
