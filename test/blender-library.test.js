import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

for (const [file, count] of Object.entries({
  sports: 15,
  team: 28,
  salon: 16,
  archipel: 7,
  arcade: 8,
})) {
  test('Blender · ' + file + ' · modèles distincts, complets et colorés', () => {
    const b = readFileSync(new URL('../public/art/' + file + '.glb', import.meta.url))
    assert.equal(b.toString('ascii', 0, 4), 'glTF')
    assert.equal(b.readUInt32LE(8), b.length)
    const data = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)))
    const names = new Set(data.nodes.map((n) => n.name))
    assert.equal(names.size, count)
    assert.equal(new Set(data.nodes.map((n) => n.mesh)).size, count)
    if (file === 'archipel')
      for (const key of ['Ile', 'Palmiers', 'Barque', 'Goeland', 'Aile', 'Tissu', 'Cascade'])
        assert(names.has(key))
    if (file === 'salon')
      for (let i = 1; i <= 16; i++) assert(names.has('model_salonS' + String(i).padStart(2, '0')))
    for (const n of data.nodes) {
      const prim = data.meshes[n.mesh].primitives
      assert.equal(prim.length, 1)
      const { POSITION, NORMAL, COLOR_0 } = prim[0].attributes
      const points = data.accessors[POSITION]
      assert.equal(points.count, data.accessors[COLOR_0].count)
      assert.equal(points.count, data.accessors[NORMAL].count)
      assert(data.accessors[prim[0].indices].count >= 3)
      if (file !== 'archipel')
        assert(
          [...points.min, ...points.max].every((x) => Math.abs(x) < 2.08),
          n.name,
        )
    }
  })
}
