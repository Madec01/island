import { writeFile } from 'node:fs/promises'
import { room, add, begin } from '../engine.js'
import { board, land, settle } from '../games/voyage.js'
import { buddies } from '../games/catalog.js'
import assert from 'node:assert/strict'
const totals = []
// Pair two copies of the same turn, with and without the companion, when
// there is actually an opportunity to intervene. No synthetic loss injection.
for (let i = 0; i < buddies.length; i++) {
  const buddy = buddies[i]
  let gain = 0,
    changed = 0,
    hints = 0
  const trials = 128
  for (let j = 0; j < trials; j++) {
    const r = room('PET', 2)
    add(r, { name: 'Marin' })
    add(r, { name: 'Autre' })
    r.intro = false
    begin(r, 1000, { seed: 89211 + j, quest: 0 })
    r.cal[1].active = ['plage', 'volcan', 'grotte', 'camp', 'jungle']
    if (i === 2) r.cal[1].global = 'G08'
    if (i === 8) r.cal[1].global = 'G15'
    if (i === 4) r.cal[1].global = 'G07'
    if (i === 5) r.world.buildings.push({ owner: 'p2', place: 'plage', id: 'C07', round: 1 })
    r.round = 2
    const [p, q] = r.players
    p.gold = [0, 3, 35, 100][j % 4]
    if (i === 7) q.item = 'Boomerang'
    const base = JSON.stringify(r)
    function visit(active) {
      const d = JSON.parse(base)
      // Repeatable fixed rolls for identical weather and props in both arms.
      d.random = () => 0.8
      d.islandRandom = () => 0.8
      const [x, y] = d.players
      if (active) {
        x.buddy = buddy
        x.buddyUntil = 4
      }
      board(d)
      x.choice = { place: i === 8 ? 'volcan' : 'plage' }
      if (i === 4 && d.places.find((a) => a.id === 'plage').offers.some((o) => o.id === 'FROG'))
        x.choice.scene = 'FROG'
      y.choice = { place: i === 0 ? 'plage' : 'camp', use: i === 7, target: x.id }
      land(d)
      settle(d)
      return { gold: x.gold, tip: x.tip }
    }
    const a = visit(false),
      b = visit(true)
    const delta = b.gold - a.gold
    assert.ok(delta >= 0)
    gain += delta
    if (delta > 0) changed++
    if ((i === 1 || i === 6) && b.tip.includes(' · ') && b.tip.split(' · ').length > 2) hints++
  }
  totals.push({ buddy, trials, gain, changed, hints })
}
await writeFile('proofs/v2/adventure/companions.json', JSON.stringify(totals, null, 2))
console.table(totals)
