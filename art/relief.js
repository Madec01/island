// Orthographic cameras share the original Blender anchors. Terrain, sails,
// leaves and harbour wildlife are lit meshes, independent of the fallback art.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export async function makeRelief(canvas, context) {
  const { scene } = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'art/archipel.glb')
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  const camera = new T.OrthographicCamera(-13, 13, 7.3125, -7.3125, 0.1, 80)
  const time = { value: 0 }
  const shared = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const tree = scene.getObjectByName('Palmiers')
  const cloth = scene.getObjectByName('Tissu')
  const boat = scene.getObjectByName('Barque')
  const rapids = scene.getObjectByName('Cascade')
  const bird = scene.getObjectByName('Goeland')
  const wing = scene.getObjectByName('Aile')
  for (const obj of scene.children) {
    obj.material.dispose()
    obj.material = shared
    obj.castShadow = obj.receiveShadow = true
    if (obj === tree || obj === cloth) {
      obj.material = shared.clone()
      obj.material.onBeforeCompile = (shader) => {
        shader.uniforms.seconds = time
        shader.vertexShader =
          'uniform float seconds;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        float sway=seconds*2.7+position.z+position.x*1.3;
        transformed.x+=.048*sin(sway+position.y*1.9);
        transformed.y+=.021*cos(sway*1.3+position.y*2.);
       `,
          )
      }
    }
  }
  bird.add(wing)
  const other = wing.clone()
  other.scale.x = -1
  bird.add(other)
  const flock = [bird, bird.clone(), bird.clone()]
  scene.add(...flock.slice(1))
  const hemi = new T.HemisphereLight(0xfffaff, 0xaccbed, 1.94)
  const sun = new T.DirectionalLight(0xffebc7, 2.2)
  sun.position.set(-9, 18, 8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, near: 1, far: 48 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00036
  sun.shadow.normalBias = 0.027
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  // Static shadow map only, so moving objects leave no ghost shadows.
  for (const obj of [boat, rapids, ...flock]) obj.traverse((m) => (m.castShadow = false))
  scene.add(hemi, sun)
  const cache = document.createElement('canvas'),
    ctx = cache.getContext('2d')
  let previous,
    portrait,
    lighting,
    last = 0,
    interval = 50,
    sampled = 0,
    slow = 0
  function resize(mobile) {
    portrait = mobile
    const w = mobile ? 11.8 : 13,
      h = mobile ? 11.8 : 7.3125
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h })
    camera.updateProjectionMatrix()
    const width = mobile ? 768 : 1152
    cache.width = width
    cache.height = mobile ? width : 648
    // Resizing resets the 2D context. Copy transparent pixels too or the
    // boat and gulls leave silhouettes at every previous position.
    ctx.globalCompositeOperation = 'copy'
    renderer.setSize(width, cache.height, false)
  }
  return {
    draw(t, mobile, stage) {
      if (context.isContextLost() || slow > 16) return null
      const now = performance.now()
      if (mobile === portrait && lighting === stage && (t === previous || now - last < interval))
        return cache
      if (last && now - last < 850) {
        sampled = now - last > interval + 75 ? sampled + 1 : Math.max(0, sampled - 1)
        if (sampled >= 4) {
          interval = Math.min(280, interval * 2)
          sampled = 0
        }
      }
      if (mobile !== portrait) resize(mobile)
      if (stage !== lighting) {
        sun.color.set([0xffebc7, 0xfde0cf, 0xffbb87][stage])
        hemi.color.set([0xfffaff, 0xd7e6ff, 0xffd5e0][stage])
        lighting = stage
      }
      time.value = t
      const a = Math.acos(mobile ? 0.89 : 0.62) + 0.009 * Math.sin(t * 0.38)
      camera.position.set(0.56 * Math.sin(t * 0.24), 0.65 + 40 * Math.cos(a), 40 * Math.sin(a))
      camera.lookAt(0, 0.65, 0)
      rapids.position.y = 0.036 * Math.sin(t * 7)
      const theta = t * 0.085
      boat.position.set(
        10.24 * Math.sin(theta),
        0.025 + 0.055 * Math.sin(t * 2.4),
        9.42 + 0.57 * Math.cos(theta),
      )
      boat.rotation.set(
        0.07 * Math.sin(t * 2),
        Math.atan2(-10.24 * Math.cos(theta), 0.57 * Math.sin(theta)),
        0.09 * Math.sin(t * 1.8),
      )
      for (const [i, gull] of flock.entries()) {
        const a = t * 0.22 + i * 0.094
        gull.position.set(
          9.68 * Math.cos(a),
          3.12 + i * 0.25 + 0.25 * Math.sin(a * 4),
          5.08 * Math.sin(a) + 0.5 * i,
        )
        gull.rotation.y = Math.atan2(9.68 * Math.sin(a), -5.08 * Math.cos(a))
        gull.scale.setScalar(0.54)
        for (const [j, w] of gull.children.entries())
          w.rotation.z = (j ? -1 : 1) * 0.52 * Math.sin(6 * t + i)
      }
      renderer.render(scene, camera)
      ctx.drawImage(canvas, 0, 0, cache.width, cache.height)
      if (last) slow = performance.now() - now > 70 ? slow + 1 : Math.max(0, slow - 1)
      last = now
      previous = t
      return cache
    },
    dispose() {
      scene.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose()
          m.material.dispose()
        }
      })
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
