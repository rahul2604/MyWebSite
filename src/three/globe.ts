import * as THREE from 'three';
import { createAirliner, studioEnvironment } from './airliner';

/**
 * The signature Earth: day/night shading with city lights on the dark side, specular oceans,
 * drifting clouds, an atmosphere, glowing great-circle routes and small airliners flying them.
 * Scroll progress (0 → 1) turns the globe through three chapters, then dives the camera onto an
 * aircraft that has just left Delhi.
 */

export interface Airport {
  code: string;
  name: string;
  lat: number;
  lng: number;
}

export interface Route {
  from: string;
  to: string;
  /** Which scroll chapter (0, 1, 2) draws this route. */
  chapter: number;
}

export interface GlobeScene {
  setProgress: (p: number) => void;
  start: () => void;
  stop: () => void;
  resize: () => void;
  dispose: () => void;
}

const RAD = Math.PI / 180;

export function latLngToVec3(lat: number, lng: number, r = 1) {
  const phi = (90 - lat) * RAD;
  const theta = (lng + 180) * RAD;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

const earthVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const earthFragment = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uNight;
  uniform sampler2D uWater;
  uniform vec3 uSun;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vPosW);
    float l = dot(N, uSun);
    float dayMix = smoothstep(-0.18, 0.28, l);
    vec3 day = texture2D(uDay, vUv).rgb;
    day = pow(day, vec3(1.08)) * (0.18 + 1.05 * max(l, 0.0));
    vec3 night = texture2D(uNight, vUv).rgb;
    night = pow(night, vec3(1.6)) * vec3(1.9, 1.35, 0.75); // warm sodium-light cities
    vec3 col = mix(night, day, dayMix);
    float water = texture2D(uWater, vUv).r;
    vec3 R = reflect(-uSun, N);
    float spec = pow(max(dot(R, V), 0.0), 28.0) * water * dayMix;
    col += vec3(1.0, 0.92, 0.8) * spec * 0.55;
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    col += vec3(0.32, 0.56, 1.0) * fres * (0.1 + 0.6 * dayMix);
    // Thin warm band along the terminator.
    col += vec3(0.9, 0.35, 0.15) * smoothstep(0.18, 0.0, abs(l + 0.02)) * 0.05 * (1.0 - fres);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const cloudFragment = /* glsl */ `
  uniform sampler2D uClouds;
  uniform vec3 uSun;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  void main() {
    vec3 N = normalize(vNormalW);
    float l = dot(N, uSun);
    float a = texture2D(uClouds, vUv).r;
    float lit = smoothstep(-0.2, 0.4, l);
    gl_FragColor = vec4(vec3(1.0) * (0.12 + 0.95 * lit), a * (0.08 + 0.75 * lit));
  }
`;

const atmoVertex = /* glsl */ `
  varying vec3 vNView;
  varying vec3 vNW;
  void main() {
    vNView = normalize(normalMatrix * normal);
    vNW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// Classic back-face halo: brightest at the limb, fading smoothly into space.
const atmoFragment = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vNView;
  varying vec3 vNW;
  void main() {
    float intensity = pow(max(0.0, 0.62 - dot(vNView, vec3(0.0, 0.0, 1.0))), 3.2);
    float lit = 0.25 + 0.75 * smoothstep(-0.5, 0.7, dot(vNW, uSun));
    gl_FragColor = vec4(vec3(0.38, 0.64, 1.0) * lit * 1.6, intensity * 1.1);
  }
`;

const arcVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const arcFragment = /* glsl */ `
  uniform float uDraw;
  uniform float uTime;
  uniform float uOffset;
  uniform float uFade;
  varying vec2 vUv;
  void main() {
    float t = vUv.x;
    if (t > uDraw) discard;
    float head = smoothstep(uDraw - 0.12, uDraw, t) * step(uDraw, 0.999);
    float pulse = smoothstep(0.07, 0.0, abs(fract(uTime * 0.16 + uOffset) - t));
    vec3 gold = vec3(0.95, 0.78, 0.45);
    vec3 red = vec3(0.92, 0.2, 0.28);
    vec3 col = mix(gold, red, t) * (0.55 + 1.4 * pulse + 1.2 * head);
    float ends = smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.96, t);
    gl_FragColor = vec4(col, (0.5 + 0.5 * pulse + head) * ends * uFade);
  }
`;

interface ArcRecord {
  curve: THREE.CatmullRomCurve3;
  mat: THREE.ShaderMaterial;
  chapter: number;
  draw: number;
}

export function createGlobe(
  canvas: HTMLCanvasElement,
  opts: {
    mobile: boolean;
    airports: Airport[];
    routes: Route[];
    labels: Map<string, HTMLElement>;
    textureBase: string;
  },
): GlobeScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const env = studioEnvironment(renderer, '#9fb7d8', '#1a1d24');
  scene.environment = env.texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 200);
  const sunDir = new THREE.Vector3(-0.55, 0.35, 0.75).normalize();
  const sunLight = new THREE.DirectionalLight('#ffffff', 2.2);
  sunLight.position.copy(sunDir).multiplyScalar(10);
  scene.add(sunLight, new THREE.AmbientLight('#8899bb', 0.25));

  const loader = new THREE.TextureLoader();
  // Re-draw when a texture arrives, so a paused (reduced-motion) globe still shows its final look.
  let renderLater: () => void = () => {};
  const tex = (name: string, srgb = true) => {
    const t = loader.load(`${opts.textureBase}/${name}`, () => renderLater());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const dayTex = tex('earth-day.webp');
  const nightTex = tex('earth-night.webp');
  const waterTex = tex('earth-water.webp', false);
  const cloudTex = tex('earth-clouds.webp', false);

  const world = new THREE.Group(); // rotates with the Earth
  scene.add(world);

  const segs = opts.mobile ? 96 : 160;
  const earthMat = new THREE.ShaderMaterial({
    vertexShader: earthVertex,
    fragmentShader: earthFragment,
    uniforms: { uDay: { value: dayTex }, uNight: { value: nightTex }, uWater: { value: waterTex }, uSun: { value: sunDir } },
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, segs, segs / 2), earthMat);
  world.add(earth);

  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1.012, segs, segs / 2),
    new THREE.ShaderMaterial({
      vertexShader: earthVertex,
      fragmentShader: cloudFragment,
      uniforms: { uClouds: { value: cloudTex }, uSun: { value: sunDir } },
      transparent: true,
      depthWrite: false,
    }),
  );
  world.add(clouds);

  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 64, 32),
    new THREE.ShaderMaterial({
      vertexShader: atmoVertex,
      fragmentShader: atmoFragment,
      uniforms: { uSun: { value: sunDir } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(atmo);

  // Stars
  const starCount = opts.mobile ? 900 : 1800;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 20);
    starPos.set([v.x, v.y, v.z], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: '#cfd8ea', size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.75, depthWrite: false }),
  );
  scene.add(stars);

  // Airports
  const airportByCode = new Map(opts.airports.map((a) => [a.code, a]));
  const dotGeo = new THREE.SphereGeometry(0.0085, 12, 12);
  const dotMat = new THREE.MeshBasicMaterial({ color: '#f2d28f' });
  const haloTex = radialTexture();
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, color: '#ffcf7a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const airportPos = new Map<string, THREE.Vector3>();
  for (const a of opts.airports) {
    const p = latLngToVec3(a.lat, a.lng, 1.002);
    airportPos.set(a.code, p);
    const dot = new THREE.Mesh(dotGeo, dotMat);
    dot.position.copy(p);
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(p);
    halo.scale.setScalar(a.code === 'DEL' || a.code === 'BOM' ? 0.09 : 0.06);
    world.add(dot, halo);
  }

  // Routes
  const arcs: ArcRecord[] = [];
  opts.routes.forEach((r, i) => {
    const a = airportByCode.get(r.from);
    const b = airportByCode.get(r.to);
    if (!a || !b) return;
    const va = latLngToVec3(a.lat, a.lng).normalize();
    const vb = latLngToVec3(b.lat, b.lng).normalize();
    const angle = va.angleTo(vb);
    const lift = 0.06 + 0.2 * (angle / Math.PI);
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 64; k++) {
      const t = k / 64;
      const v = slerp(va, vb, t).multiplyScalar(1.003 + lift * Math.sin(Math.PI * t));
      pts.push(v);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const mat = new THREE.ShaderMaterial({
      vertexShader: arcVertex,
      fragmentShader: arcFragment,
      uniforms: { uDraw: { value: 0 }, uTime: { value: 0 }, uOffset: { value: i * 0.37 }, uFade: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, opts.mobile ? 0.0042 : 0.0034, 6, false), mat);
    world.add(tube);
    arcs.push({ curve, mat, chapter: r.chapter, draw: 0 });
  });

  // Aircraft on the routes (one model, cloned: geometry and materials are shared).
  const master = createAirliner();
  const PLANE_SCALE = 0.0105;
  const planes = arcs.slice(0, opts.mobile ? 4 : 7).map((arc, i) => {
    const g = master.group.clone();
    g.scale.setScalar(PLANE_SCALE);
    world.add(g);
    return { g, arc, speed: 0.045 + (i % 3) * 0.012, offset: i * 0.29 };
  });
  // The aircraft the camera dives onto at the end (DEL → LHR, just after departure).
  const heroArc = arcs[0];
  const heroPlane = master.group.clone();
  heroPlane.scale.setScalar(PLANE_SCALE);
  world.add(heroPlane);

  let progress = 0;
  let running = false;
  let raf = 0;
  let time = 0;
  let last = performance.now();
  let baseDist = 3.6;
  let globeX = 0;
  let globeY = 0;

  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const up = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const back = new THREE.Vector3();
  /** Sets an aircraft (a child of `world`) on a route, nose along the direction of travel, wings level with the ground. */
  const placeOnArc = (obj: THREE.Object3D, curve: THREE.CatmullRomCurve3, t: number) => {
    curve.getPointAt(t, tmp);
    curve.getTangentAt(t, tmp2);
    obj.position.copy(tmp);
    up.copy(tmp).normalize();
    back.copy(tmp).sub(tmp2);
    // Matrix4.lookAt(a, b, up) points +Z from b towards a; the model's nose is −Z, so +Z must face backwards.
    basis.lookAt(back, tmp, up);
    obj.quaternion.setFromRotationMatrix(basis);
  };

  // Longitudes brought to face the camera in each chapter.
  const KEY_LNG = [77, 28, 96, 77];
  const lngToRotY = (lng: number) => -((lng + 90) * RAD); // rotation that faces a longitude to +Z
  const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  const camTarget = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const heroWorld = new THREE.Vector3();
  const heroTan = new THREE.Vector3();
  const label = new THREE.Vector3();

  const update = () => {
    const p = progress;
    world.position.set(globeX, globeY, 0);
    atmo.position.set(globeX, globeY, 0);
    // Rotation through the chapters (+ a slow idle drift).
    const seg = Math.min(2.999, p / 0.27);
    const i = Math.floor(seg);
    const f = smooth(0, 1, seg - i);
    const lng = KEY_LNG[i] + (KEY_LNG[Math.min(i + 1, 3)] - KEY_LNG[i]) * f;
    world.rotation.y = lngToRotY(lng) + Math.sin(time * 0.05) * 0.04;
    world.rotation.x = 0.32; // tilt north towards the viewer (India sits higher)
    clouds.rotation.y = time * 0.006;

    // Draw each chapter's routes as its section is reached; earlier ones stay.
    for (const arc of arcs) {
      const start = arc.chapter * 0.27;
      arc.draw = smooth(start, start + 0.16, p);
      arc.mat.uniforms.uDraw.value = arc.draw;
      arc.mat.uniforms.uTime.value = time;
      arc.mat.uniforms.uFade.value = 1 - smooth(0.9, 1, p) * 0.6;
    }
    for (const pl of planes) {
      const t = (time * pl.speed + pl.offset) % 1;
      pl.g.visible = pl.arc.draw > t + 0.02 && p < 0.86;
      if (pl.g.visible) placeOnArc(pl.g, pl.arc.curve, Math.min(0.999, Math.max(0.001, t)));
    }

    // The dive: from the overview to just behind and above the departing aircraft.
    const dive = smooth(0.8, 1, p);
    const heroT = 0.16;
    heroPlane.visible = p > 0.72;
    if (heroArc) placeOnArc(heroPlane, heroArc.curve, heroT);
    world.updateMatrixWorld();
    heroPlane.getWorldPosition(heroWorld);
    if (heroArc) heroArc.curve.getTangentAt(heroT, heroTan).transformDirection(world.matrixWorld);

    const overviewTarget = tmp.set(0, 0, 0);
    const overviewPos = tmp2.set(0, 0, baseDist);
    const normal = up.copy(heroWorld).sub(world.position).normalize();
    const chasePos = camPos.copy(heroWorld).addScaledVector(normal, 0.13).addScaledVector(heroTan, -0.3);
    const k = dive * dive * (3 - 2 * dive);
    chasePos.lerpVectors(overviewPos, chasePos, k);
    camTarget.lerpVectors(overviewTarget, heroWorld.clone().addScaledVector(heroTan, 0.12), Math.min(1, dive * 1.4));
    camera.position.copy(chasePos);
    camera.up.set(0, 1, 0).lerp(normal, k).normalize();
    camera.lookAt(camTarget);

    // City labels: project to the screen and hide them on the far side.
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    for (const [code, el] of opts.labels) {
      const local = airportPos.get(code);
      if (!local) continue;
      label.copy(local).applyMatrix4(world.matrixWorld);
      const facing = tmp.copy(label).sub(world.position).normalize().dot(tmp2.copy(camera.position).sub(label).normalize());
      label.project(camera);
      const visible = facing > 0.15 && dive < 0.4;
      el.style.opacity = visible ? String(Math.min(1, (facing - 0.15) * 4)) : '0';
      el.style.transform = `translate3d(${((label.x + 1) / 2) * w}px, ${((1 - label.y) / 2) * h}px, 0)`;
    }
  };

  const render = () => {
    update();
    renderer.render(scene, camera);
  };

  const loop = (now: number) => {
    if (!running) return;
    time += Math.min(0.05, (now - last) / 1000);
    last = now;
    render();
    raf = requestAnimationFrame(loop);
  };

  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w / h > 1.1;
    // Desktop: globe sits right of the copy. Narrow: centred in the upper part of the stage.
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const fitH = (wide ? 1.5 : 1.25) / Math.tan(fov / 2);
    const fitW = 1.18 / (Math.tan(fov / 2) * camera.aspect);
    baseDist = Math.max(fitH, wide ? 0 : fitW);
    const halfH = baseDist * Math.tan(fov / 2);
    globeX = wide ? halfH * camera.aspect * 0.4 : 0;
    globeY = wide ? -0.02 : halfH * 0.3;
    camera.updateProjectionMatrix();
    if (!running) render();
  };
  resize();
  renderLater = () => {
    if (!running) render();
  };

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
    dispose() {
      running = false;
      renderLater = () => {};
      cancelAnimationFrame(raf);
      master.dispose();
      [dayTex, nightTex, waterTex, cloudTex, haloTex].forEach((t) => t.dispose());
      env.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh || (o as THREE.Points).isPoints) {
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => mat?.dispose());
        }
      });
      haloMat.dispose();
      renderer.dispose();
    },
  };
}

function slerp(a: THREE.Vector3, b: THREE.Vector3, t: number) {
  const omega = a.angleTo(b);
  if (omega < 1e-5) return a.clone();
  const s = Math.sin(omega);
  return a
    .clone()
    .multiplyScalar(Math.sin((1 - t) * omega) / s)
    .add(b.clone().multiplyScalar(Math.sin(t * omega) / s));
}

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
