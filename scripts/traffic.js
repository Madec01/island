import { room, add, begin, tick, project, input } from '../engine.js'
import { socialAction } from './social-actions.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
// Projections sérialisées à 4/10 Hz, sans en-têtes, invitations ni messages entrants.
const results = []
for (const n of [2, 4, 8]) {
  const r = room('MESURE', 2)
  for (let i = 0; i < n; i++) add(r, { name: 'Joueur ' + i })
  begin(r, 100000, { seed: 78, ref: n === 4 })
  let max = 0,
    all = 0,
    tv = 0,
    next = 0
  const sizes = {}
  for (let frame = 1; frame < 40000 && r.phase !== 'podium'; frame++) {
    const now = 100000 + frame * 50
    const before = r.serial
    tick(r, now)
    if (r.phase === 'choice' && now - r.start === 4250) {
      for (const [i, p] of r.players.entries()) {
        const x = r.places[i % r.places.length]
        input(r, p, { type: 'pick', place: x.id, scene: x.offers?.[0]?.id, ready: true }, now)
      }
    }
    if (r.phase === 'explore' && frame % 6 === 0) {
      for (const p of r.players) {
        const v = project(r, p.id, now).scene
        if (!v || v.done) continue
        const action =
          v.actions.find((a) => !a.disabled && a.key === 'bank') ||
          v.actions.find((a) => !a.disabled)
        if (action)
          input(r, p, { type: 'scene', a: { scene: v.scene, seq: v.seq, key: action.key } }, now)
      }
    }
    if (r.phase === 'play' && frame % 10 === 0 && r.game.startsWith('S')) {
      for (const p of r.players) {
        const a = socialAction(r.ctx, p.id)
        if (a) input(r, p, { type: 'act', a }, now)
      }
    }
    if (before !== r.serial || frame % (r.ctx || r.phase === 'explore' ? 2 : 5) === 0) {
      r.seq++
      for (const p of [...r.players, null]) {
        const bytes = Buffer.byteLength(JSON.stringify(project(r, p?.id, now)))
        if (p) all += bytes
        else tv += bytes
        max = Math.max(max, bytes)
        sizes[r.phase] = Math.max(sizes[r.phase] || 0, bytes)
      }
    }
    next = now
  }
  assert.equal(r.phase, 'podium')
  results.push({
    players: n,
    durationSim: (next - 100000) / 1000,
    totalPlayers: all,
    meanPlayer: Math.round(all / n),
    tv,
    max,
    sizes,
  })
}
console.log(
  results.map(({ players, durationSim, meanPlayer, tv, max }) => ({
    players,
    durationSim,
    meanPlayer,
    tv,
    max,
  })),
)
writeFileSync('proofs/v2/traffic.json', JSON.stringify(results, null, 2))
