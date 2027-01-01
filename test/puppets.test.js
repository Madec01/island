import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshLambertMaterial, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { puppet } from '../art/puppets.js'

const src = readFileSync(new URL('../art/source/equipage.glb', import.meta.url))
const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(src).buffer, '')
const modes = ['idle', 'run', 'win', 'lose', 'swim', 'talk', 'fall']

test('Les huit squelettes utilisent les pièces du fichier Blender et un maillage chacun', () => {
  assert.equal(scene.children.length, 8)
  const material = new MeshLambertMaterial({ vertexColors: true })
  for (const root of scene.children) {
    const model = puppet(root, material)
    assert.ok(model.isSkinnedMesh)
    assert.equal(model.material, material)
    assert.equal(model.geometry.groups.length, 0)
    const { skinWeight, skinIndex, position, color } = model.geometry.attributes
    assert.equal(
      position.count,
      root.children.reduce((sum, m) => sum + m.geometry.attributes.position.count, 0),
    )
    assert.equal(position.count, color.count)
    const used = new Set()
    for (let i = 0; i < position.count; i++) {
      const joint = model.skeleton.bones[skinIndex.getX(i)]
      used.add(joint.name)
      assert.equal(skinWeight.getX(i), 1)
    }
    for (const joint of [
      'arm1',
      'arm-1',
      'foot1',
      'foot-1',
      'body',
      'head',
      'gaze',
      'jaw',
      'scarf',
    ])
      assert.ok(used.has(joint), root.name + ' ' + joint)
    model.geometry.dispose()
  }
  material.dispose()
})

test('Les sept poses sont distinctes, animées et indépendantes de la position dans l’atlas', () => {
  const material = new MeshLambertMaterial({ vertexColors: true })
  const v = new Vector3()
  const snapshots = (model, mode, t) => {
    model.userData.pose(t, mode)
    model.updateMatrixWorld(true)
    return model.skeleton.bones.flatMap((b) => b.matrix.elements)
  }
  for (const root of scene.children) {
    const model = puppet(root, material)
    model.position.set(17, 5, 0)
    model.scale.setScalar(1.09)
    const signatures = new Set()
    for (const mode of modes) {
      const pose = snapshots(model, mode, 0.23)
      assert.notDeepEqual(snapshots(model, mode, 0.51), pose)
      assert.deepEqual(snapshots(model, mode, 0.23), pose)
      signatures.add(JSON.stringify(pose))
      for (const t of [0, 0.4, 1.44]) {
        model.rotation.set(0.16, 0.42 * Math.sin(3.2 * t), 0.073 * Math.sin(3.2 * t))
        snapshots(model, mode, t)
        for (let i = 0; i < model.geometry.attributes.position.count; i++) {
          model.getVertexPosition(i, v)
          v.applyMatrix4(model.matrixWorld).sub(model.position)
          assert.ok(Math.abs(v.x) < 2.08 && Math.abs(v.y) < 2.08, root.name + ' ' + mode + ' ' + i)
        }
      }
    }
    assert.equal(signatures.size, 7)
    model.geometry.dispose()
  }
  material.dispose()
})
