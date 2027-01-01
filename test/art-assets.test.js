import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buddies, secrets, merchants, buildings } from '../games/catalog.js'
import { encounters, duels } from '../games/adventure-data.js'

const read = (p) => readFileSync(new URL('../' + p, import.meta.url))
const parse = (p) => JSON.parse(read(p))
const props = parse('art/props.json')

test('Blender • chaque figurine dispose d’une géométrie colorée unique et d’une case de secours', () => {
  const glb = read('public/art/exploration.glb')
  assert.equal(glb.toString('ascii', 0, 4), 'glTF')
  assert.equal(glb.readUInt32LE(4), 2)
  assert.equal(glb.readUInt32LE(8), glb.length)
  const scene = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)))
  assert.equal(new Set(props).size, 56)
  assert.equal(scene.nodes.length, props.length)
  assert.equal(new Set(scene.nodes.map((n) => n.mesh)).size, props.length)
  for (const id of props) {
    const node = scene.nodes.find((n) => n.name === 'model_' + id)
    assert.ok(node, id)
    const [mesh] = scene.meshes[node.mesh].primitives
    const size = (a) => scene.accessors[mesh.attributes[a]].count
    assert.ok(size('POSITION') >= 12, id)
    assert.equal(size('NORMAL'), size('POSITION'))
    assert.equal(size('COLOR_0'), size('POSITION'))
    assert.ok(mesh.indices != null)
  }
  const atlas = read('public/art/props.webp')
  assert.equal(atlas.toString('ascii', 8, 16), 'WEBPVP8X')
  assert.equal(atlas.readUIntLE(24, 3) + 1, 1024)
  assert.equal(atlas.readUIntLE(27, 3) + 1, 896)
  assert.ok(read('art/exploration.blend').length > 1e6)
})

test('Références des compagnons, boutiques, chantiers, secrets et boss dans le décor commun', () => {
  const anchors = parse('art/world-anchors.json')
  for (const [prefix, list] of [
    ['A', buddies],
    ['C', buildings],
    ['M', merchants],
    ['L', secrets],
    ['B', [1, 2, 3, 4]],
  ]) {
    for (const [i, e] of list.entries()) {
      const key = e.id || prefix + String(i + 1).padStart(2, '0')
      assert.ok(props.includes(key), key)
      if (prefix === 'L') assert.equal(anchors[key].length, 4)
    }
  }
  assert.equal(encounters.length, 35)
  assert.equal(duels.length, 5)
  for (const encounter of [...encounters, ...duels]) {
    assert.ok(encounter.icon && encounter.title)
    if (encounter.place) assert.ok(anchors[encounter.place])
  }
  for (const [name, phases] of Object.entries(anchors)) {
    assert.equal(phases.length, 4)
    assert.ok(
      phases.every((v, i) => v > 0 && v < [1280, 720, 512, 512][i]),
      name,
    )
  }
})
