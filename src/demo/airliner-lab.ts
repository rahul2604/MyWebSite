/* Development-only page (dev/lab.html): renders the procedural airliner from fixed angles.
   Used to bake the small loader/fallback images in src/assets/aircraft/. Not part of the build. */
import * as THREE from 'three';
import { createAirliner, studioEnvironment } from '../three/airliner';

const params = new URLSearchParams(location.search);
const view = params.get('view') ?? 'three-quarter';
const w = Number(params.get('w') ?? 1200);
const h = Number(params.get('h') ?? 800);
const bg = params.get('bg');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !bg, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(w, h);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
if (bg) scene.background = new THREE.Color(bg);
scene.environment = studioEnvironment(renderer).texture;
const sun = new THREE.DirectionalLight('#fff4e5', 2.2);
sun.position.set(4, 10, -3);
scene.add(sun, new THREE.HemisphereLight('#cfe4ff', '#30343c', 0.6));

const livery = params.get('livery') === 'midnight' ? 'midnight' : 'classic';
const { group } = createAirliner({ livery });
scene.add(group);

const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 100);
if (view === 'top') {
  // Seen from above, nose pointing right (the runway loader's direction of travel).
  cam.position.set(0, 26, 0);
  cam.up.set(1, 0, 0);
  cam.lookAt(0, 0, 0);
  group.rotation.y = Math.PI / 2;
  cam.up.set(0, 0, -1);
  cam.lookAt(0, 0, 0);
} else if (view === 'top-up') {
  // Seen from above, nose pointing up the screen.
  cam.position.set(0, 26, 0);
  cam.up.set(0, 0, -1);
  cam.lookAt(0, 0, 0);
} else if (view === 'side') {
  cam.position.set(24, 0.6, 0);
  cam.lookAt(0, 0.3, 0);
} else {
  cam.position.set(9, 3.5, -11);
  cam.lookAt(0, 0, 0);
}
renderer.render(scene, cam);
(window as unknown as { __done: boolean }).__done = true;
