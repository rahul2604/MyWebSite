import * as THREE from 'three';
import { createAirliner, studioEnvironment } from './airliner';

/**
 * The v2 hero flyby: the midnight-livery airliner seen from above and slightly behind, nose up the
 * screen, climbing through the sky as the visitor scrolls. `setFlight(p)` maps scroll progress
 * (0 = below the screen, 0.5 = centred, 1 = gone off the top) to position, bank and pitch.
 */
export interface JetScene {
  setFlight: (p: number) => void;
  resize: (w: number, h: number) => void;
  render: (timeMs: number) => void;
  dispose: () => void;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createJetScene(canvas: HTMLCanvasElement, { dpr = 2 } = {}): JetScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dpr));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer, '#bcdaf7', '#3d4a5c');
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight('#fff6e8', 2.6);
  sun.position.set(-5, 12, -4);
  scene.add(sun, new THREE.HemisphereLight('#dcecff', '#4a5566', 0.7));

  const { group, dispose: disposePlane } = createAirliner({ livery: 'midnight' });
  const rig = new THREE.Group(); // position + bank
  rig.add(group);
  scene.add(rig);

  // A soft shadow far below on the cloud deck, offset away from the sun: cheap depth.
  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const g = sc.getContext('2d')!;
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(10,25,50,0.55)');
  grad.addColorStop(1, 'rgba(10,25,50,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(sc);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(1.6, -6, 1.4);
  shadow.scale.set(1, 1.15, 1);
  rig.add(shadow);

  // Camera above and a little behind, looking down: the jet reads top-down with real perspective.
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  camera.position.set(0, 23, 4.5);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);

  let aspect = 1;
  let flight = 0;

  return {
    setFlight(p) {
      flight = p;
    },
    resize(w, h) {
      renderer.setSize(w, h, false);
      aspect = w / h;
      camera.aspect = aspect;
      // Portrait screens: pull back so the full wingspan fits.
      camera.position.y = aspect < 0.8 ? 40 : aspect < 1.2 ? 31 : 25.5;
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    },
    render(time) {
      const p = flight;
      // Visible half-height of the view at the plane's depth, in world units.
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.y;
      // In from below (0 → 0.4), hold and drift (0.4 → 0.7), climb out of the top (0.7 → 1).
      let z: number;
      if (p < 0.4) z = THREE.MathUtils.lerp(halfH + 7, 1.2, ease(p / 0.4));
      else if (p < 0.7) z = THREE.MathUtils.lerp(1.2, -0.6, (p - 0.4) / 0.3);
      else z = THREE.MathUtils.lerp(-0.6, -halfH - 9, Math.pow((p - 0.7) / 0.3, 1.6));
      const idle = Math.sin(time * 0.0009);
      rig.position.set(Math.sin(time * 0.0004) * 0.12, idle * 0.08, z);
      // A gentle bank in, levelling at the hold, and a climb (nose up = towards camera) on the way out.
      const bankIn = p < 0.4 ? (1 - ease(p / 0.4)) * 0.35 : 0;
      rig.rotation.z = -bankIn + idle * 0.02;
      group.rotation.x = p > 0.7 ? -((p - 0.7) / 0.3) * 0.25 : 0;
      // Slightly larger as it climbs towards the camera.
      const s = p > 0.7 ? 1 + ((p - 0.7) / 0.3) * 0.25 : 1;
      rig.scale.setScalar(s);
      renderer.render(scene, camera);
    },
    dispose() {
      disposePlane();
      shadowTex.dispose();
      shadow.geometry.dispose();
      (shadow.material as THREE.Material).dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
