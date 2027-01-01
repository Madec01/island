import test from 'node:test'
import assert from 'node:assert/strict'
import { room, add, begin, tick, input, project } from '../engine.js'
import { configure } from '../games/program.js'
function match(code) {
  const r = room('LAGON', 2)
  add(r, { name: 'Malo' })
  add(r, { name: 'Léna', bot: true })
  configure(r, { quick: code })
  begin(r, 50000, { seed: 7 })
  assert.equal(r.game, code)
  tick(r, r.deadline)
  tick(r, r.deadline)
  assert.equal(r.phase, 'play')
  const p = r.players[0],
    id = p.id
  return {
    r,
    id,
    at: (t) => tick(r, r.start + 1000 * t),
    tap: (k) => input(r, p, { type: 'act', a: { k } }, r.time),
  }
}
test('Slalom · voie invalide, étoile, mine, plafond à zéro et podium', () => {
  const { r, id, at, tap } = match('I11')
  const { gates, p } = r.ctx.state
  tap(7)
  assert.equal(p[id].lane, 1)
  for (const score of [2, 1, 0, 0]) {
    const g = gates[0]
    tap(score === 2 ? g.star : g.mine)
    at(g.at + 0.1)
    assert.equal(r.ctx.scores[id], score)
  }
  tick(r, r.deadline)
  assert.equal(r.phase, 'result')
  tick(r, r.deadline)
  assert.equal(r.phase, 'podium')
})
test('Port · chute unique, pose centrée, chute ratée et reprise', () => {
  const { r, id, at, tap } = match('I12')
  at(0.75)
  tap(0)
  at(0.95)
  tap(0)
  at(1.2)
  assert.equal(r.ctx.scores[id], 3)
  at(1.55)
  tap(0)
  at(2.1)
  assert.equal(r.ctx.scores[id], 3)
  const state = project(r, id, r.time).view.p[id]
  assert.equal(state.height, 1)
  assert.equal(state.gain, 0)
})
