// Exhaustive server-only actions on synthetic rooms. No real session tokens.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { startScenes, actScene, finishScenes, sceneView, tickScenes } from '../games/adventure.js'
import { encounters, duels } from '../games/adventure-data.js'
import { plans, casino } from '../games/adventure-port.js'
import { pets } from '../games/adventure-sites.js'
import { secrets, merchants, tools } from '../games/catalog.js'
const codes = [...encounters, ...duels, ...plans, ...casino, ...pets, ...secrets]
  .map((x) => x.id)
  .concat(
    merchants.map((_, i) => 'M0' + (i + 1)),
    ['P01', 'P03', 'P04', 'P05', 'P06', 'WORK'],
  )
assert.equal(new Set(codes).size, codes.length)
const expected = { R: 35, L: 10, M: 5, A: 9, C: 8, K: 6, D: 5, P: 5 }
for (const [k, n] of Object.entries(expected))
  assert.equal(codes.filter((code) => code.startsWith(k)).length, n)
for (const row of [...encounters, ...duels, ...plans, ...casino, ...pets])
  assert.ok(row.id && row.icon && row.title)
for (const item of tools) assert.ok(item.name && Number.isSafeInteger(item.price) && item.price > 0)
const styles = ['prudence', 'audace', 'exploration', 'commerce', 'occasion']
function run(id, n, seed, style, initial, screen) {
  let local = seed,
    world = seed
  const pick = (arr) =>
    arr[
      Math.floor(
        arr.length * ((local = (Math.imul(local, 1664525) + 1013904223) >>> 0) / 4294967296),
      )
    ]
  const players = Array.from({ length: n }, (_, i) => ({
    id: 'p' + i,
    name: 'Marin' + i,
    bank: 71,
    gold: initial + 71,
    flags: { curse: 3 },
    receipt: [],
    item: pick(tools).name,
    mission: 15,
  }))
  const r = {
    players,
    match: 1,
    serial: 5,
    start: 4500,
    time: 4500,
    deadline: 16500,
    round: 3,
    rounds: 12,
    world: {
      quest: { name: 'Carte', progress: 1, goal: 3 },
      nextDanger: 'Orage',
      nextMerchant: 5,
      mineGuaranteed: true,
      volcanoVisits: 3,
      buildings: [],
      fog: [{ id: 'L01', place: 'plage' }],
    },
    results: Object.fromEntries(
      players.map((p) => [p.id, { gain: id === 'R16' ? 0 : Math.min(2, initial), place: 'plage' }]),
    ),
    islandRandom: () => (world = (Math.imul(world, 1664525) + 1013904223) >>> 0) / 4294967296,
  }
  const many = ['P03', 'P04'].includes(id),
    duo = /^[PD]/.test(id)
  const requests = many
    ? [{ id, place: 'plage', players: players.map((p) => p.id) }]
    : duo
      ? [{ id, place: 'plage', players: ['p0', 'p1'] }]
      : players.map((p) => ({ id, place: 'plage', players: [p.id] }))
  startScenes(r, requests)
  let actions = 0
  for (; r.time < r.deadline; r.time += 300) {
    tickScenes(r)
    if (r.scenes.every((s) => s.done)) break
    if (screen) {
      assert.equal(sceneView(r, null), null)
      for (const v of r.world.scenes)
        assert.deepEqual(Object.keys(v).sort(), ['done', 'id', 'level', 'place', 'players'])
    }
    for (const p of players) {
      const v = sceneView(r, p)
      if (!v || v.done) continue
      const valid = v.actions.filter((a) => !a.disabled)
      if (!valid.length) continue
      const prefs = [
        ['bank', 'pass', 'keep'],
        ['try', 'risk', 'join', 'steal', 'confirm'],
        ['stairs', 'play', 'try', 'hint', 'open', 'join'],
        ['confirm', 'offer', 'sell', 'trade', 'adopt', 'join'],
        ['keep', 'tool', 'friend', 'join'],
      ][style]
      const a = prefs.map((k) => valid.find((a) => a.key === k)).find(Boolean) || pick(valid)
      const msg = { scene: v.scene, seq: v.seq, key: a.key }
      assert.ok(actScene(r, p, msg), id)
      assert.ok(!actScene(r, p, msg), id + ' duplicate')
      actions++
    }
  }
  finishScenes(r)
  const expected = JSON.stringify(players)
  finishScenes(r)
  assert.equal(JSON.stringify(players), expected)
  for (const p of players) {
    assert.equal(p.bank, 71)
    assert.ok(Number.isSafeInteger(p.gold) && p.gold >= 71, id + ' coffre')
    assert.equal(p.gold, 71 + initial + p.receipt.reduce((s, x) => s + x.delta, 0), id + ' journal')
  }
  return { actions, scores: players.map((p) => p.gold), receipts: players.map((p) => p.receipt) }
}
const totals = {}
for (const code of codes) {
  let attempts = 0,
    actions = 0
  for (const n of [2, 4, 8])
    for (const initial of [0, 3, 35, 100])
      for (let style = 0; style < styles.length; style++) {
        const args = [code, n, 3125 + n * 100 + style, style, initial]
        const result = run(...args, false)
        assert.deepEqual(run(...args, true), result)
        attempts++
        actions += result.actions
      }
  assert.ok(actions > 0, code)
  totals[code] = { attempts, actions }
}
const report = { profiles: styles, initial: [0, 3, 35, 100], players: [2, 4, 8], codes: totals }
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(report, null, 2))
console.log(
  codes.length +
    ' entrées, ' +
    codes.length * 60 +
    ' paires de scènes. Débits, coffre, journal, rejeu et projections vérifiés.',
)
