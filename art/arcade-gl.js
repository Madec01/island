import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export async function makeStage(url) {
  const file = await new GLTFLoader().loadAsync(url)
  const surface = document.createElement('canvas')
  const renderer = new T.WebGLRenderer({ canvas: surface, alpha: true, antialias: true })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, 960, 540, 0, 0.1, 3000)
  camera.position.z = 1500
  const sun = new T.DirectionalLight(0xffefd9, 2.25)
  sun.position.set(-4, 7, 5)
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xadc9ef, 2.07))
  const models = new Map(file.scene.children.map((o) => [o.name.slice(6), o.geometry]))
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const pool = []
  return (g, items) => {
    if (renderer.getContext().isContextLost()) return false
    const { width: w, height: h } = g.canvas
    if (surface.width !== w || surface.height !== h) {
      renderer.setSize(w, h, false)
      camera.right = w
      camera.top = h
      camera.updateProjectionMatrix()
    }
    items.forEach(([key, x, y, size, tilt, yaw, roll], i) => {
      if (!pool[i]) {
        pool[i] = new T.Mesh(models.get(key), material)
        scene.add(pool[i])
      }
      const m = pool[i]
      m.geometry = models.get(key)
      m.position.set(x, h - y, y)
      m.rotation.set(tilt, yaw, roll, 'XYZ')
      m.scale.setScalar(size)
    })
    pool.forEach((m, i) => (m.visible = i < items.length))
    renderer.render(scene, camera)
    g.drawImage(surface, 0, 0)
    return true
  }
}
