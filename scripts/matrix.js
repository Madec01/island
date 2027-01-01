import { socialAction } from './social-actions.js'
import { add, room, begin, games, input, tick, project } from '../engine.js'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
// On enregistre les commandes de quatre joueurs. Le second moteur reçoit
// exactement leur journal, même lorsque son écran commun demande une vue.
const seed = 841
function action(r, i, j) {
  const x = (Math.cos(j * 0.3 + i) + 1) / 2,
    y = (Math.sin(j * 0.3 + i) + 1) / 2,
    n = j + i
  const s = r.ctx.state
  if (r.game.startsWith('S')) return socialAction(r.ctx, r.players[i].id)
  switch (r.game) {
    case 'I11':
      return { k: n % 3 }
    case 'I12':
      return { k: 0 }
    case 'I01':
    case 'I04':
    case 'I09':
    case 'I10':
    case 'HELI':
      return { x, y, k: r.game === 'I10' && j % 7 === 0 ? 0 : 1 }
    case 'I02':
      return { k: n % 2 }
    case 'I05':
      return { k: n % 4 }
    case 'I08':
      return { k: Number(n % 8 === 0) }
    case 'E01':
      return { k: 'row' }
    case 'E02':
    case 'E03':
      return { k: j % 2 ? 'put' : 'tell', n: n % 6 }
    case 'E04':
    case 'E05':
      return { k: r.game === 'E05' && j % 5 === 1 ? 'drop' : 'drag', x, y }
    case 'B01':
      return { k: n % 5 ? 'drag' : 'charge', x, y }
    case 'B02':
      return { k: 'zone', n: n % 6 }
    case 'B03':
      return { k: 'drag', x, y }
    case 'B04':
      return { k: n % 4 === 0 ? 'up' : 'drag', x, y, beam: true }
    case 'C01':
      return { k: n % 4 ? 'patch' : 'bucket', n: s.pub.leaks[0] ?? 0 }
    case 'C02':
      return { k: 'step', n: n % 3 }
    case 'C03':
      return { k: n % 6 ? 'key' : 'send', n: n % 4 }
    case 'F01':
      return { k: 'pick', n: n % 2 }
    case 'F02':
      return s.pub.stage === 'guess' ? { k: 'guess', n: s.options[0] } : { k: 'vote', n: s.pirate }
    default:
      return { k: 0 }
  }
}
function replay(code, log) {
  const r = room('TESTAB', 2),
    frames = [],
    commands = []
  for (const name of ['Martin', 'Léa', 'Noé', 'Lou']) add(r, { name })
  r.options.seated = true
  begin(r, 100000, { seed, force: code })
  if (code === 'HELI') r.round = r.rounds
  while (r.phase !== 'play') tick(r, r.deadline)
  assert.equal(r.game, code)
  const start = r.start,
    steps = r.ctx.duration * 20
  for (let k = 0; k < steps; k++) {
    const now = start + k * 50
    tick(r, now)
    if (r.phase === 'result') break
    if (k % 10 === 5)
      for (const [i, p] of r.players.entries()) {
        const cmd = log
          ? log[commands.length]
          : { at: now, id: p.id, a: action(r, i, Math.floor(k / 10)) }
        assert.equal(cmd.at, now)
        assert.equal(cmd.id, p.id)
        commands.push(cmd)
        if (!cmd.a) continue
        input(r, p, { type: 'act', ...cmd }, now)
      }
    for (const p of r.players) {
      const v = project(r, p.id, now)
      assert.equal(v.me.id, p.id)
      assert(v.view.hint)
    }
    if (log) assert.equal(project(r, null, now).me, null)
    frames.push(JSON.stringify([r.ctx.state, r.ctx.scores]))
  }
  if (r.phase === 'play') tick(r, r.deadline)
  assert.equal(r.phase, 'result')
  if (log) project(r, null, r.start)
  const result = r.players.map((p) => project(r, p.id, r.start))
  assert(result.every((v) => v.players.every((p) => Number.isFinite(p.award.gain))))
  return { frames, commands, result }
}
const matrix = []
for (const code of Object.keys(games).sort()) {
  const a = replay(code),
    b = replay(code, structuredClone(a.commands))
  for (const [i, frame] of a.frames.entries())
    assert.equal(b.frames[i], frame, code + ' / pas ' + i)
  assert.deepEqual(b.result, a.result)
  console.log(code, a.frames.length, a.commands.length, 'OK')
  matrix.push({
    code,
    seed,
    mobile: true,
    screen: true,
    roles: a.result.map((v) => v.me.id),
    steps: a.frames.length,
    actions: a.commands.filter((a) => a.a).length,
    identical: true,
    gains: a.result[0].players.map((p) => p.award.gain),
  })
}
assert.equal(matrix.length, 43)
writeFileSync('proofs/v2/matrix.json', JSON.stringify(matrix, null, 2))
