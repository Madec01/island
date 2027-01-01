// Controlled transactions. Profiles choose to purchase only if the offer is affordable.
import { writeFile } from 'node:fs/promises'
import { rng } from '../rules.js'
import { tools, merchants } from '../games/catalog.js'
import { startScenes, sceneView, actScene, finishScenes } from '../games/adventure.js'
import assert from 'node:assert/strict'
const rows = []
for (const [i, title] of merchants.entries()) {
  for (const initial of [0, 3, 35, 100]) {
    const t = { title, initial, visits: 0, orders: 0, paid: 0, total: 0 }
    for (let j = 0; j < 250; j++) {
      const p = {
        name: 'Lou',
        id: 'p1',
        item: j % 2 ? tools[j % 20].name : null,
        mission: j % 20,
        flags: {},
        receipt: [],
        gold: 100 + initial,
        bank: 100,
      }
      const r = {
        players: [p],
        round: 2 + (j % 9),
        rounds: 12,
        time: 5000,
        deadline: 17000,
        world: { fog: [{ place: 'grotte', id: 'L06' }], nextDanger: 'Tsunami', volcanoVisits: 2 },
        islandRandom: rng(j * 3891 + i),
      }
      startScenes(r, [{ id: 'M0' + (i + 1), place: 'plage', players: [p.id] }])
      t.visits++
      const v = sceneView(r, p)
      const options = v.actions.filter((a) => !a.disabled && !['sell', 'pass'].includes(a.key))
      if (options.length) {
        const action = options[j % options.length]
        assert.ok(actScene(r, p, { ...v, key: action.key }))
        const pending = sceneView(r, p)
        assert.ok(actScene(r, p, { ...pending, key: 'confirm' }))
        assert.ok(!actScene(r, p, { ...pending, key: 'confirm' }))
        t.orders++
        const debit = -p.receipt.filter((x) => x.delta < 0).reduce((s, x) => s + x.delta, 0)
        if (debit) {
          t.paid++
          t.total += debit
        }
      }
      finishScenes(r)
      assert.ok(p.bank === 100 && p.gold >= p.bank)
    }
    rows.push(t)
  }
}
console.log(
  rows.reduce((a, b) => a + b.paid, 0),
  'achats payants sur 5000 visites ciblées',
)
await writeFile('proofs/v2/adventure/shops.json', JSON.stringify(rows, null, 2))
