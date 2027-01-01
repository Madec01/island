// The Blender props are rigid toys. Each original part follows one joint,
// keeping even the tiny glints and teeth attached to their parent features.
// All parts share a single vertex-coloured mesh and a single draw call.
import { Bone, BufferAttribute, Skeleton, SkinnedMesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, abs, max } = Math
const origin = 1.57
const animals = ['Pingouin', 'Grenouille', 'Raton', 'Singe', 'Panda', 'Cochon', 'Canard', 'Requin']

export function puppet(root, material) {
  const frog = root.name === 'Grenouille'
  const seed = animals.indexOf(root.name) * 1.31
  const pointed = root.name === 'Raton'
  const fin = root.name === 'Requin'
  const bones = []
  function joint(name, parent, x, y, z) {
    const b = new Bone()
    b.name = name
    b.position.set(x, y, z)
    bones.push(b)
    parent?.add(b)
    return b
  }
  const spine = joint('body', null, 0, 0, 0)
  // Pivot through the middle of the head, to keep the tall ears in the cell.
  const neck = joint('head', spine, 0, 0.44, 0)
  const eyes = joint('gaze', neck, 0, frog ? 0.68 : 0.16, frog ? 0.88 : 1)
  const jaw = joint('jaw', neck, 0, -0.23, 0.97)
  const knot = joint('scarf', spine, -0.57, -0.35, 0.55)
  const limbs = [-1, 1].map((d) => ({
    d,
    arm: joint('arm' + d, spine, d * 0.81, -0.68, 0),
    foot: joint('foot' + d, spine, d * 0.4, -1.11, 0.08),
    ear: joint('ear' + d, neck, d * 0.81, 0.53, 0),
  }))
  const crest = joint('crest', neck, 0, 0.71, 0)

  function parentFor(node) {
    const { x, y } = node.position
    const side = limbs[x < 0 ? 0 : 1]
    // GLTFLoader removes dots and sanitizes spaces in Blender's suffixes.
    const name = node.name.replace(/[.\d]+$/, '')
    switch (name) {
      case 'Ventre':
      case 'Plastron':
      case 'Foulard':
        return spine
      case 'Noeud':
        return knot
      case 'Bras':
        return side.arm
      case 'Pied':
        return side.foot
      case 'Houppe':
      case 'Aileron':
        return crest
      case 'Oreille':
      case 'Oreille_pointue':
      case 'Pavillon':
        return side.ear
      case 'Pupille':
      case 'Étincelle':
        return eyes
      case 'Bec':
        return y < 1.87 ? jaw : neck
      case 'Groin':
      case 'Narine':
      case 'Sourire':
      case 'Langue':
        return jaw
      default:
        return neck
    }
  }

  root.position.set(0, -origin, 0)
  root.updateMatrixWorld(true)
  const pieces = []
  root.traverse((node) => {
    if (!node.isMesh) return
    const g = node.geometry.clone().applyMatrix4(node.matrixWorld)
    const n = g.attributes.position.count
    const colors = new Float32Array(3 * n)
    const ids = new Uint16Array(4 * n)
    const weights = new Float32Array(4 * n)
    const index = bones.indexOf(parentFor(node))
    for (let i = 0; i < n; i++) {
      node.material.color.toArray(colors, i * 3)
      ids[i * 4] = index
      weights[i * 4] = 1
    }
    g.setAttribute('color', new BufferAttribute(colors, 3))
    g.setAttribute('skinIndex', new BufferAttribute(ids, 4))
    g.setAttribute('skinWeight', new BufferAttribute(weights, 4))
    pieces.push(g)
  })
  const geometry = mergeGeometries(pieces)
  for (const part of pieces) part.dispose()
  const mesh = new SkinnedMesh(geometry, material)
  mesh.name = root.name
  mesh.add(spine)
  mesh.updateMatrixWorld(true)
  const skeleton = new Skeleton(bones)
  mesh.bind(skeleton)
  // The atlas contains only visible characters. Avoid CPU skinning for bounds.
  mesh.frustumCulled = false
  geometry.addEventListener('dispose', () => skeleton.dispose())

  mesh.userData.pose = (time, mode = 'idle') => {
    const run = mode === 'run',
      talk = mode === 'talk',
      win = mode === 'win',
      lose = mode === 'lose'
    const swim = mode === 'swim',
      fall = mode === 'fall'
    const t = time + seed * 0.21
    const breath = sin(3.3 * t)
    const stride = t * (run ? 13 : swim ? 8 : fall ? 16 : win ? 9 : 4)
    const swing = sin(stride),
      hop = abs(cos(stride))
    const speaking = talk ? abs(sin(13 * t) * 0.68 + sin(8 * t) * 0.32) : 0
    const droop = lose ? 0.94 + 0.06 * breath : 0

    // Local motion stays independent from the atlas offset, turns and zoom.
    spine.position.y = run
      ? 0.095 * hop
      : win
        ? 0.108 * hop
        : lose
          ? -0.073 * droop
          : swim
            ? 0.062 * swing
            : 0.022 * breath
    spine.rotation.set(
      swim ? 0.52 : run ? 0.095 : fall ? -0.17 : 0,
      run ? 0.125 * swing : swim ? 0.16 * swing : 0,
      fall ? 0.23 * swing : win ? 0.072 * swing : 0,
    )
    neck.rotation.set(
      0.235 * droop +
        (talk ? -0.1 * speaking : win ? -0.12 : fall ? -0.15 : swim ? -0.34 : 0.04 * breath),
      run ? -0.12 * swing : swim ? -0.23 * swing : 0.13 * sin(1.8 * t),
      lose ? -0.115 : talk ? 0.085 * sin(5 * t) : 0.045 * sin(t * 3.2),
    )
    neck.position.y = 0.44 + (talk ? 0.041 * speaking : lose ? -0.046 : 0)
    // Group the pupils and specular dots so a blink never leaves a floating dot.
    const blink = max(0, 1 - abs(((t + 1.72) % 3.61) - 1.805) * 10)
    const opening = lose ? 0.34 : fall ? 1.19 : win ? 0.77 : 1
    eyes.scale.y = opening * (1 - 0.94 * blink)
    eyes.position.x = fall ? 0 : 0.048 * sin(1.73 * t + 0.54)
    eyes.position.y =
      (frog ? 0.68 : 0.16) + (win ? 0.042 : lose ? -0.048 : fall ? 0.06 : 0.014 * breath)
    jaw.position.y = -0.23 - (talk ? 0.115 * speaking : fall ? 0.073 : win ? 0.038 : 0)
    jaw.rotation.x = talk ? 0.34 * speaking : fall ? 0.22 : 0
    jaw.scale.set(
      win ? 1.17 : fall ? 0.8 : 1,
      lose ? 0.34 : fall ? 1.34 : talk ? 0.62 + speaking * 0.88 : 1,
      1,
    )
    knot.rotation.z = (run ? 0.47 : swim ? 0.39 : 0.12) * swing
    // Fold tall ear tips and the dorsal fin slightly during upward leaps.
    const clearance = max(0, spine.position.y) + abs(spine.rotation.z) * 0.5
    crest.position.y = 0.71 - (fin ? 0.062 + clearance * 0.65 : 0)
    crest.rotation.x = (run ? 0.25 : fall ? 0.3 : 0.09) * swing
    for (const side of limbs) {
      const { d, arm, foot, ear } = side
      const step = swing * d
      const lift = max(0, step)
      // Rotate from each shoulder in a vertical arc. The raised paws
      // travel forward on a cheer, clearing the cheeks and the scarf.
      const wave = talk && d > 0
      const angle = win
        ? 0.83 + 0.21 * swing
        : fall
          ? 1.1 + 0.54 * step
          : swim
            ? 1.38 + 0.51 * step
            : wave
              ? 0.81 + 0.49 * swing
              : lose
                ? 2.76
                : run
                  ? 2.28
                  : 0.57 + 0.1 * breath
      const pitch = run ? -1.16 * step : swim ? 0.78 * cos(stride) * d : wave ? 0.37 : 0
      const reach = win || fall || swim || wave ? 0.455 : 0.33
      const shoulder = win || fall || wave ? -0.465 : lose || run ? -0.48 : swim ? -0.49 : -0.95
      arm.position.set(
        d * (0.64 + reach * sin(angle) * cos(pitch)),
        shoulder + reach * cos(angle) * cos(pitch),
        (win || fall || wave ? 0.51 : swim ? 0.17 : 0) + 0.46 * sin(pitch),
      )
      arm.rotation.set(pitch, d * 0.3 * sin(pitch), d * (0.57 - angle), 'ZXY')
      foot.position.y = -1.11 + (run ? 0.23 * lift : swim ? 0.14 * lift : win ? 0.11 * lift : 0)
      foot.position.z = 0.08 + (run ? 0.24 * step : swim ? 0.18 * step : 0)
      foot.rotation.set(
        run ? -0.64 * step : swim ? 0.77 * step : fall ? -0.47 : 0,
        0,
        d * (fall ? 0.53 : win ? 0.26 : 0.055 * step),
      )
      ear.position.y = 0.53 - (pointed ? 0.05 + clearance * 0.7 : 0)
      ear.rotation.z = d * (lose ? -0.28 : win ? 0.12 * hop : run ? 0.16 * swing : 0.05 * breath)
    }
  }
  return mesh
}
