// Orthographic projection of the Blender bake onto the reduced geometry.
// The UV remains attached to the original vertex while the wind moves it.
import {
  WebGLRenderer,
  ShaderMaterial,
  Texture,
  OrthographicCamera,
  DoubleSide,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
export async function makeRelief(canvas, context, bake) {
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: false,
  });
  const camera = new OrthographicCamera(-13, 13, 7.3125, -7.3125, 0.1, 80);
  const angle = Math.acos(0.62);
  camera.position.set(0, 0.65 + 40 * Math.cos(angle), 40 * Math.sin(angle));
  camera.lookAt(0, 0.65, 0);
  const map = new Texture(bake);
  map.needsUpdate = true;
  const { scene } = await new GLTFLoader().loadAsync(
    import.meta.env.BASE_URL + "art/relief.glb",
  );
  const time = { value: 0 };
  scene.traverse((m) => {
    if (!m.isMesh) return;
    m.material.dispose();
    m.material = new ShaderMaterial({
      side: DoubleSide,
      uniforms: {
        map: { value: map },
        time,
        wind: {
          value: m.name.includes("Tissu")
            ? 0.068
            : m.name.includes("Feuilles")
              ? 0.047
              : 0,
        },
      },
      vertexShader: `
    varying vec2 uv0;uniform float time,wind;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      uv0=(projectionMatrix*p).xy*.5+.5;
      p.x+=wind*sin(time*2.7+p.y*2.+p.x);
      p.y+=wind*.5*cos(time*2.+p.x*2.);
      gl_Position=projectionMatrix*p;
    }`,
      fragmentShader: `
    varying vec2 uv0;uniform sampler2D map;
    void main(){
      gl_FragColor=texture2D(map,uv0);
      if(gl_FragColor.a<.5)discard;
    }`,
    });
  });
  renderer.setSize(1280, 720, false);
  let prev = performance.now(),
    slow = 0;
  return {
    draw(t) {
      time.value = t;
      const now = performance.now();
      if (now - prev > 42 && now - prev < 1500) slow++;
      else slow = Math.max(0, slow - 1);
      if (slow === 18) renderer.setSize(960, 540, false);
      prev = now;
      if (slow > 45 || context.isContextLost()) return false;
      renderer.render(scene, camera);
      return true;
    },
    dispose() {
      scene.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      map.dispose();
      renderer.dispose();
    },
  };
}
