import * as THREE from 'three';
import { createAirliner, studioEnvironment } from './airliner';

/**
 * The hero's outside world: the airliner seen from above, flying over a sunlit cloud deck.
 * Scroll progress (0 → 1) moves the aircraft in, holds it, and lets it climb away while dusk falls.
 * The scene renders only while `start()`ed and on screen.
 */
export interface HeroScene {
  setProgress: (p: number) => void;
  start: () => void;
  stop: () => void;
  resize: () => void;
  renderOnce: () => void;
  dispose: () => void;
}

const cloudVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

// Layered fBm clouds lit from one side, tinted from day to dusk.
const cloudFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uDusk;
  uniform float uOpacity;
  uniform float uScale;
  uniform vec2 uFlow;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.03 + 3.1; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 p = vUv * uScale + uFlow * uTime;
    float d = fbm(p + 0.6 * fbm(p * 0.7 - uTime * 0.01));
    float dl = fbm(p + vec2(0.035, 0.035) + 0.6 * fbm((p + 0.035) * 0.7 - uTime * 0.01));
    float density = smoothstep(0.38, 0.78, d);
    float light = clamp((d - dl) * 7.0 + 0.55, 0.0, 1.0); // brighter on the sun-facing side
    vec3 deepDay = vec3(0.23, 0.42, 0.63);
    vec3 deepDusk = vec3(0.05, 0.05, 0.09);
    vec3 topDay = mix(vec3(0.80, 0.86, 0.94), vec3(1.0, 0.98, 0.94), light);
    vec3 topDusk = mix(vec3(0.22, 0.10, 0.12), vec3(0.93, 0.62, 0.42), light);
    vec3 deep = mix(deepDay, deepDusk, uDusk);
    vec3 top = mix(topDay, topDusk, uDusk);
    vec3 col = mix(deep, top, density);
    // Vignette towards the frame edges for depth.
    float vig = smoothstep(1.15, 0.25, length(vUv - 0.5) * 1.6);
    col *= mix(0.72, 1.0, vig);
    col = mix(col, vec3(0.027, 0.03, 0.043), smoothstep(0.75, 1.0, uDusk));
    gl_FragColor = vec4(col, uOpacity * mix(1.0, density, step(0.5, 1.0 - uOpacity)));
  }
`;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createHeroScene(canvas: HTMLCanvasElement, opts: { mobile: boolean }): HeroScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !opts.mobile, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer, '#bcd6f2', '#3b4352');
  scene.environment = env.texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 200);
  camera.position.set(0, 30, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);

  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-6, 14, -4);
  scene.add(sun, new THREE.HemisphereLight('#d8e9ff', '#3a3f4a', 0.55));

  // Cloud deck far below and a thin, faster layer just under the aircraft for parallax.
  const deckUniforms = {
    uTime: { value: 0 },
    uDusk: { value: 0 },
    uOpacity: { value: 1 },
    uScale: { value: 7 },
    uFlow: { value: new THREE.Vector2(0, 0.045) },
  };
  const deck = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.ShaderMaterial({ vertexShader: cloudVertex, fragmentShader: cloudFragment, uniforms: deckUniforms }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = -14;
  scene.add(deck);

  const veilUniforms = {
    uTime: { value: 0 },
    uDusk: { value: 0 },
    uOpacity: { value: 0.35 },
    uScale: { value: 3.2 },
    uFlow: { value: new THREE.Vector2(0.004, 0.09) },
  };
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.ShaderMaterial({ vertexShader: cloudVertex, fragmentShader: cloudFragment, uniforms: veilUniforms, transparent: true, depthWrite: false }),
  );
  veil.rotation.x = -Math.PI / 2;
  veil.position.y = 6; // above the aircraft: wisps pass over it
  veil.renderOrder = 2;
  scene.add(veil);

  // Aircraft, plus a soft shadow cast on the deck.
  const airliner = createAirliner();
  const plane = airliner.group;
  scene.add(plane);

  const shadowTex = makeShadowTexture();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 13),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.32, color: '#0b1522' }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -13.9;
  scene.add(shadow);

  let progress = 0;
  let running = false;
  let raf = 0;
  let last = performance.now();
  let time = 0;
  let halfHeight = 9;

  const place = () => {
    const p = progress;
    // Enter from below the frame (+z), settle a little below centre, then climb away (−z).
    const enter = smooth(0.5, 0.74, p);
    const leave = smooth(0.86, 1, p);
    const enterZ = THREE.MathUtils.lerp(halfHeight * 2.4, halfHeight * 0.08, enter);
    plane.position.z = enterZ - leave * halfHeight * 3.2;
    plane.position.y = leave * 4;
    const bank = (1 - enter) * 0.42 + Math.sin(time * 0.6) * 0.035 * enter;
    plane.rotation.set(Math.sin(time * 0.45) * 0.015, (1 - enter) * -0.12 + Math.sin(time * 0.3) * 0.02, bank);
    plane.visible = p > 0.47;
    shadow.visible = plane.visible;
    shadow.position.set(plane.position.x + 3.2, -13.9, plane.position.z + 2.4);
    shadow.rotation.z = -plane.rotation.y;
    const dusk = smooth(0.55, 1, p);
    deckUniforms.uDusk.value = dusk;
    veilUniforms.uDusk.value = dusk;
    veilUniforms.uOpacity.value = 0.35 * (1 - smooth(0.9, 1, p));
    (shadow.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - dusk * 0.8);
    sun.intensity = 2.4 * (1 - dusk * 0.55);
    sun.color.setRGB(1, 0.94 - dusk * 0.2, 0.86 - dusk * 0.35);
  };

  const render = () => {
    place();
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    deckUniforms.uTime.value = time;
    veilUniforms.uTime.value = time;
    render();
    raf = requestAnimationFrame(loop);
  };

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the wingspan (9.4) inside ~80% of the width on narrow screens, and the length comfortable on wide ones.
    const fovV = THREE.MathUtils.degToRad(camera.fov);
    const needHalfH = Math.max(7.2, 9.4 / 0.8 / 2 / camera.aspect);
    const dist = needHalfH / Math.tan(fovV / 2);
    camera.position.set(0, dist, 0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    halfHeight = needHalfH;
    if (!running) render();
  };

  resize();

  return {
    setProgress(p) {
      progress = p;
      if (!running) render();
    },
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    resize,
    renderOnce: render,
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      airliner.dispose();
      shadowTex.dispose();
      env.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => mat.dispose());
        }
      });
      renderer.dispose();
    },
  };
}

/** A soft airliner-shaped shadow drawn once on a canvas (top view, nose up). */
function makeShadowTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.filter = 'blur(10px)';
  g.fillStyle = '#000';
  const u = S / 13; // 13 world units across the texture
  const cx = S / 2;
  const cy = S / 2;
  g.beginPath(); // fuselage
  g.ellipse(cx, cy, 0.43 * u, 5 * u, 0, 0, Math.PI * 2);
  g.fill();
  const wing = (dir: number) => {
    g.beginPath();
    g.moveTo(cx + dir * 0.3 * u, cy - 0.95 * u);
    g.lineTo(cx + dir * 4.6 * u, cy + 1.95 * u);
    g.lineTo(cx + dir * 4.6 * u, cy + 2.35 * u);
    g.lineTo(cx + dir * 0.3 * u, cy + 1.1 * u);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(cx + dir * 0.2 * u, cy + 3.55 * u);
    g.lineTo(cx + dir * 1.9 * u, cy + 4.6 * u);
    g.lineTo(cx + dir * 1.9 * u, cy + 4.85 * u);
    g.lineTo(cx + dir * 0.2 * u, cy + 4.6 * u);
    g.closePath();
    g.fill();
  };
  wing(1);
  wing(-1);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}
