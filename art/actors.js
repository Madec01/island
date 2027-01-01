// One draw call per visible model. Reuse each rendered model wherever that
// animal occurs in this frame, e.g. in an arena, its ranking and a portrait.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { puppet } from './puppets.js'
import crewURL from './source/equipage.glb?url'
export async function studio(surface, gl) {
  const loader = new GLTFLoader()
  const [crew, extras] = await Promise.all([
    loader.loadAsync(crewURL),
    loader.loadAsync(import.meta.env.BASE_URL + 'art/exploration.glb'),
  ])
  const meshes = new Map()
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  crew.scene.children.forEach((item, i) => meshes.set('p' + i, puppet(item, material)))
  for (const item of extras.scene.children)
    meshes.set(item.name.replace('model_', ''), new T.Mesh(item.geometry, material))
  const packs = new Set(),
    poses = new Map()
  let disposed = false
  function request(key) {
    const name = key.startsWith('sport')
      ? 'sports'
      : key.startsWith('team')
        ? 'team'
        : key.startsWith('salon')
          ? 'salon'
          : null
    if (!name || packs.has(name)) return
    packs.add(name)
    loader
      .loadAsync(import.meta.env.BASE_URL + 'art/' + name + '.glb')
      .then(({ scene }) => {
        for (const node of scene.children) {
          if (disposed) node.geometry.dispose()
          else meshes.set(node.name.replace('model_', ''), new T.Mesh(node.geometry, material))
        }
      })
      .catch(() => {})
  }
  const render = new T.WebGLRenderer({ canvas: surface, context: gl, alpha: true, antialias: true })
  const side = 5,
    cell = 136,
    unit = 4.16
  render.setSize(cell * side, cell * side, false)
  const scene = new T.Scene()
  const cam = new T.OrthographicCamera(0, unit * side, unit * side, 0, 0.1, 60)
  cam.position.z = 25
  scene.add(new T.HemisphereLight(0xfffdf0, 0xafc5ec, 2.05))
  const sun = new T.DirectionalLight(0xffe7c1, 2.45)
  sun.position.set(-2, 5, 4)
  scene.add(sun)
  const rim = new T.DirectionalLight(0xffe2a8, 2.1)
  rim.position.set(2, 2, -3)
  scene.add(rim)
  const map = document.createElement('canvas')
  map.width = map.height = surface.width
  const ctx = map.getContext('2d')
  ctx.globalCompositeOperation = 'copy'
  const ask = new Set(),
    index = new Map()
  let last = 0,
    lastTime,
    slow = 0
  return {
    dispose() {
      disposed = true
      for (const model of meshes.values()) model.geometry.dispose()
      material.dispose()
      render.dispose()
    },
    update(t) {
      if (gl.isContextLost() || slow > 12) return false
      const now = performance.now()
      if (now - last < 49 || !ask.size) return true
      // Static poses in reduced motion need no repeated GPU work.
      if (lastTime === t && [...ask].every((key) => index.has(key))) {
        ask.clear()
        return true
      }
      lastTime = t
      for (const key of index.keys()) scene.remove(meshes.get(key))
      index.clear()
      for (const key of ask) {
        if (index.size >= side * side) break
        const i = index.size,
          node = meshes.get(key)
        if (!node) continue
        const beat = Math.sin(t * 3.2 + i * 1.67),
          pawn = /^p[0-7]$/.test(key)
        const yaw = ['coin', 'coco', 'bomb'].includes(key) ? t * 2.9 : beat * 0.42
        node.rotation.set(0.16 + 0.06 * Math.cos(t * 2.2 + i), yaw, beat * 0.073, 'XYZ')
        const fixed = /^(heli|teamPlank|sport(Bamboo|GoldBamboo|Ice|Tiki|Volcano))$/.test(key)
        if (fixed) node.rotation.set(0.09, 0, 0)
        if (pawn) node.userData.pose(t, poses.get(key) || 'idle')
        const scale = pawn ? 1.09 : key === 'gem' ? 3.8 : 1
        node.scale.set(scale, fixed ? scale : scale + 0.03 * beat, scale)
        node.position.set(((i % side) + 0.5) * unit, (side - 0.5 - Math.floor(i / side)) * unit, 0)
        index.set(key, i)
        scene.add(node)
      }
      ask.clear()
      render.render(scene, cam)
      ctx.drawImage(surface, 0, 0)
      const cost = performance.now() - now
      // Discard the initial shader compilation when estimating frame cost.
      if (last) slow = cost > 34 ? slow + (cost > 120 ? 4 : 1) : Math.max(0, slow - 1)
      last = now
      return true
    },
    paint(c, key, x, y, size, mode) {
      if (!meshes.has(key)) {
        request(key)
        return false
      }
      if (mode) poses.set(key, mode)
      ask.add(key)
      const i = index.get(key)
      if (i === undefined) return false
      c.drawImage(
        map,
        (i % side) * cell,
        Math.floor(i / side) * cell,
        cell,
        cell,
        x - size * 0.5,
        y - size * 0.5,
        size,
        size,
      )
      return true
    },
  }
}
