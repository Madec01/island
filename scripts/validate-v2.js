import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { add, room, begin, games, tick, project, input } from '../engine.js'
import { base } from '../rules.js'
import { weather, tools, buddies, merchants, secrets, quests, buildings } from '../games/catalog.js'
import { encounters, duels } from '../games/adventure-data.js'
import { casino, plans } from '../games/adventure-port.js'
import { pairs } from '../games/data/pairs.js'
import { questions, alibis } from '../games/data/deduction.js'
import { themes, dilemmas, messages } from '../games/data/choices.js'
import { objects, mimes, sounds, taboo } from '../games/data/perform.js'
import { socialAction } from './social-actions.js'
import { eligible } from '../games/social-client.js'
const counts = {}
function unique(k, rows, min, exact = false) {
  const ids = rows.map((x) => (typeof x === 'string' ? x : x.id || JSON.stringify(x)))
  assert(ids.every((x) => x && x.trim()))
  assert.equal(new Set(ids).size, rows.length, k)
  assert(exact ? rows.length === min : rows.length >= min, k)
  counts[k] = rows.length
}
for (const [k, rows, n] of [
  ['repères', Object.keys(base), 7],
  ['secrets', secrets, 10],
  ['rencontres', encounters, 35],
  ['événements', weather, 15],
  ['marchands', merchants, 5],
  ['outils', tools.filter((t) => /^O/.test(t.id)), 20],
  ['gadgets', tools.filter((t) => /^X/.test(t.id)), 5],
  ['compagnons', buddies, 9],
  ['quêtes et variantes', quests, 8],
  ['duels', duels, 5],
  ['bâtiments', buildings, 8],
  ['plans', plans, 8],
  ['casino', casino, 6],
  ['boss', Object.keys(games).filter((k) => k[0] === 'B'), 4],
  ['salon', Object.keys(games).filter((k) => k[0] === 'S'), 16],
  ['défis et finale', Object.keys(games), 43],
])
  unique(k, rows, n, true)
for (const [k, rows, n] of [
  [
    'paires',
    pairs.map((x) =>
      x
        .slice(2, 4)
        .map((s) => s.trim().toLowerCase())
        .sort()
        .join('|'),
    ),
    120,
  ],
  ['questions', questions.map((x) => x.slice().sort().join('|')), 40],
  ['alibis', alibis, 20],
  ['objets', objects.flat(), 30],
  ['mimes', mimes.flat(), 60],
  ['mots interdits', taboo.map((a) => a[0]), 80],
  ['thèmes', themes, 30],
  ['sons', sounds.flat(), 40],
  ['messages', messages, 40],
  ['dilemmes', dilemmas.map((x) => x.slice(1).sort().join('|')), 50],
])
  unique(k, rows, n)
for (const x of [...encounters, ...secrets]) assert(x.place in base, x.id)
for (const x of pairs) assert.equal(new Set(x.slice(2)).size, 4)
for (const card of taboo) assert.equal(new Set(card).size, 4)
for (const name of [
  'relief.glb',
  'exploration.glb',
  'props.webp',
  'poses.webp',
  'lagon.webp',
  ...Array.from({ length: 8 }, (_, i) => i + '.png'),
])
  assert(existsSync('public/art/' + name), name)
unique('modèles', JSON.parse(readFileSync('art/props.json')), 56, true)
const report = []
for (const [code, g] of Object.entries(games)) {
  assert(g.rule && g.title, code)
  for (const fn of ['init', 'input', 'tick', 'view', 'controls', 'render'])
    assert.equal(typeof g[fn], 'function', code + ' ' + fn)
  const sizes = []
  for (let n = 2; n <= 8; n++) {
    if (
      code[0] === 'S'
        ? !eligible(code, n, { seated: true })
        : n < (g.min || 2) || n > (g.max || 8) || (g.even && n % 2)
    )
      continue
    sizes.push(n)
    const r = room('TEST', 2)
    r.options.seated = true
    for (let i = 0; i < n; i++) add(r, { name: 'J' + i })
    begin(r, 50000, { seed: 846, force: code })
    if (code === 'HELI') r.round = r.rounds
    for (let i = 0; i < 20 && r.phase !== 'play'; i++) tick(r, r.deadline)
    assert.equal(r.game, code, code + ' ' + n)
    const start = r.start
    for (let j = 0; j < 125 && r.phase === 'play'; j++) {
      const now = start + j * 500
      tick(r, now)
      if (r.phase !== 'play') break
      for (const p of r.players) {
        const v = project(r, p.id, now)
        assert.equal(v.me.id, p.id)
        if (code[0] === 'S') {
          const a = socialAction(r.ctx, p.id)
          if (a) input(r, p, { type: 'act', a }, now)
        }
      }
      assert(!project(r, null, now).me)
    }
    assert.equal(r.phase, 'result', code + ' ' + n)
    assert(
      r.players.every(
        (p) => Number.isSafeInteger(p.gold) && p.gold >= p.bank && Number.isFinite(p.award.gain),
      ),
    )
    tick(r, r.deadline)
    assert(!r.ctx)
  }
  report.push({ code, title: g.title, sizes })
}
const missions = new Set()
for (let n = 2; n <= 8; n++)
  for (const rounds of [10, 12, 14])
    for (let i = 0; i < 100; i++) {
      const r = room('TEST', 2)
      r.rounds = rounds
      for (let j = 0; j < n; j++) add(r, { name: 'P' + j })
      begin(r, 50000, { seed: i })
      for (const p of r.players) {
        const m = project(r, p.id, 50000).me.mission
        assert(m.label && m.target > 0)
        missions.add(p.mission)
        if ([10, 11].includes(p.mission))
          assert(r.program.some((x) => x.game[0] === (p.mission === 10 ? 'E' : 'C')))
        if (p.mission === 16) assert(r.cal.some((c) => c.active.includes('camp')))
        if (p.mission === 17)
          assert(new Set(r.cal.map((c) => c.shop?.id).filter(Boolean)).size >= 2)
        if (p.mission === 18) assert(r.paths.some((x) => ['L01', 'L06', 'L09'].includes(x.id)))
      }
    }
assert.equal(missions.size, 20)
counts.missions = missions.size
console.log(
  counts,
  report.reduce((s, x) => s + x.sizes.length, 0),
  'parcours',
)
writeFileSync('proofs/v2/inventaire.json', JSON.stringify({ counts, report }, null, 2))
