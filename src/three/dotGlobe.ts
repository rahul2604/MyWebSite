import * as THREE from 'three';

/**
 * The v2 "network" Earth: a dark sphere with dotted continents (city lights brighten the dots),
 * a soft blue rim, thin orbit rings, and white flight trails sweeping along great circles with a
 * small airliner at the head of each trail. Rotation is driven from outside (scroll chapters).
 *
 * Coordinates: the globe is a unit sphere. lat/lng → +Y is north, lng 0 faces +Z.
 */

export interface GlobePlace {
  lat: number;
  lng: number;
}

export interface DotGlobeOptions {
  /** Approximate number of dot candidates on the sphere (land keeps ~30%). */
  dots: number;
  /** Device pixel ratio cap. */
  dpr: number;
  waterMaskUrl: string;
  nightUrl: string;
  planeUrl: string;
  /** Great-circle trails as [from, to] pairs. */
  trails: [GlobePlace, GlobePlace][];
}

export interface DotGlobe {
  /** Rotate so the given place faces the camera (call every frame with eased values). */
  setFocus: (lat: number, lng: number) => void;
  /** 0 = far (whole globe), 1 = close. */
  setZoom: (z: number) => void;
  resize: (w: number, h: number) => void;
  render: (timeMs: number) => void;
  ready: Promise<void>;
  dispose: () => void;
}

export function toVec(lat: number, lng: number, r = 1) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lng);
  return new THREE.Vector3(r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.cos(theta));
}

function loadImageData(url: string, w: number, h: number) {
  return new Promise<ImageData | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, w, h);
      resolve(g.getImageData(0, 0, w, h));
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

const DOT_VERT = /* glsl */ `
  attribute float aLight;
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  varying float vLight;
  varying float vFacing;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * position);
    vFacing = dot(n, normalize(-mv.xyz));
    float twinkle = 0.85 + 0.15 * sin(uTime * 0.0012 + aSeed * 40.0);
    vLight = aLight * twinkle;
    gl_PointSize = uSize * (0.75 + aLight * 0.9) * (3.2 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const DOT_FRAG = /* glsl */ `
  varying float vLight;
  varying float vFacing;
  void main() {
    if (vFacing < 0.0) discard;
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.3, d);
    vec3 base = vec3(0.42, 0.58, 0.80);
    vec3 lit = vec3(1.0, 0.86, 0.6);
    vec3 col = mix(base, lit, clamp(vLight, 0.0, 1.0));
    float edge = smoothstep(0.0, 0.35, vFacing);
    gl_FragColor = vec4(col, a * (0.5 + 0.5 * edge) * (0.8 + vLight * 0.6));
  }
`;

const RIM_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const SPHERE_FRAG = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = 1.0 - max(dot(vN, vV), 0.0);
    vec3 deep = vec3(0.012, 0.018, 0.035);
    vec3 rim = vec3(0.30, 0.48, 0.85);
    // Key light from the upper left, like the reference.
    float key = max(dot(vN, normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
    vec3 col = deep + vec3(0.02, 0.035, 0.07) * key + rim * pow(f, 3.0) * 0.8;
    gl_FragColor = vec4(col, 1.0);
  }
`;
const HALO_FRAG = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    float f = max(dot(vN, vV), 0.0);
    float a = pow(1.0 - f, 0.0) * pow(f, 2.2);
    gl_FragColor = vec4(vec3(0.35, 0.55, 1.0), a * 0.55);
  }
`;

const TRAIL_VERT = /* glsl */ `
  attribute float aT;
  varying float vT;
  varying float vFacing;
  void main() {
    vT = aT;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * position);
    vFacing = dot(n, normalize(-mv.xyz));
    gl_Position = projectionMatrix * mv;
  }
`;
const TRAIL_FRAG = /* glsl */ `
  uniform float uHead;
  uniform float uLen;
  uniform float uFade;
  varying float vT;
  varying float vFacing;
  void main() {
    float behind = uHead - vT;
    if (behind < 0.0 || behind > uLen) discard;
    float a = pow(1.0 - behind / uLen, 1.6);
    float vis = smoothstep(-0.35, 0.15, vFacing);
    gl_FragColor = vec4(vec3(0.95, 0.97, 1.0), a * vis * uFade);
  }
`;

export function createDotGlobe(canvas: HTMLCanvasElement, opts: DotGlobeOptions): DotGlobe {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.dpr));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 4.6);

  const earth = new THREE.Group();
  // A slight axial tilt, so the globe reads as a 3D object rather than a disc.
  const tilt = new THREE.Group();
  tilt.rotation.z = THREE.MathUtils.degToRad(-8);
  tilt.add(earth);
  scene.add(tilt);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  // Dark body + rim light.
  const sphereGeo = track(new THREE.SphereGeometry(0.995, 96, 64));
  earth.add(new THREE.Mesh(sphereGeo, track(new THREE.ShaderMaterial({ vertexShader: RIM_VERT, fragmentShader: SPHERE_FRAG }))));
  // Outer halo (atmosphere glow).
  const halo = new THREE.Mesh(
    track(new THREE.SphereGeometry(1.16, 64, 48)),
    track(
      new THREE.ShaderMaterial({
        vertexShader: RIM_VERT,
        fragmentShader: HALO_FRAG,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  tilt.add(halo);

  // Orbit rings (Figma reference): two thin tilted ellipses around the globe.
  const ringMat = track(new THREE.LineBasicMaterial({ color: '#6f9cff', transparent: true, opacity: 0.38 }));
  const ringPts = Array.from({ length: 257 }, (_, i) => {
    const a = (i / 256) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55);
  });
  const ringGeo = track(new THREE.BufferGeometry().setFromPoints(ringPts));
  const ringA = new THREE.Line(ringGeo, ringMat);
  ringA.rotation.set(THREE.MathUtils.degToRad(72), THREE.MathUtils.degToRad(18), THREE.MathUtils.degToRad(-24));
  const ringB = new THREE.Line(ringGeo, ringMat);
  ringB.scale.setScalar(1.12);
  ringB.rotation.set(THREE.MathUtils.degToRad(64), THREE.MathUtils.degToRad(-30), THREE.MathUtils.degToRad(32));
  scene.add(ringA, ringB);

  // Dots: Fibonacci sphere, keep land (water mask is white over sea).
  const dotUniforms = { uTime: { value: 0 }, uSize: { value: 4.4 * renderer.getPixelRatio() } };
  const ready = Promise.all([loadImageData(opts.waterMaskUrl, 1024, 512), loadImageData(opts.nightUrl, 1024, 512)]).then(([water, night]) => {
    if (!water) return;
    const positions: number[] = [];
    const lights: number[] = [];
    const seeds: number[] = [];
    const n = opts.dots;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      const x = Math.cos(th) * r;
      const z = Math.sin(th) * r;
      const lat = THREE.MathUtils.radToDeg(Math.asin(y));
      const lng = THREE.MathUtils.radToDeg(Math.atan2(x, z));
      if (lat < -62) continue; // leave Antarctica out: it dominates a dotted globe
      const u = Math.floor(((lng + 180) / 360) * 1023);
      const v = Math.floor(((90 - lat) / 180) * 511);
      const idx = (v * 1024 + u) * 4;
      if (water.data[idx] > 110) continue;
      positions.push(x, y, z);
      const nl = night ? night.data[idx] / 255 : 0;
      lights.push(Math.min(1, Math.max(0, (nl - 0.16) * 2.4)));
      seeds.push(Math.random());
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('aLight', new THREE.Float32BufferAttribute(lights, 1));
    geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
    const mat = track(
      new THREE.ShaderMaterial({
        vertexShader: DOT_VERT,
        fragmentShader: DOT_FRAG,
        uniforms: dotUniforms,
        transparent: true,
        depthWrite: false,
      }),
    );
    earth.add(new THREE.Points(geo, mat));
  });

  // Flight trails along great circles, lifted into an arc.
  const SEG = 96;
  interface Trail {
    uniforms: { uHead: { value: number }; uLen: { value: number }; uFade: { value: number } };
    curve: THREE.Vector3[];
    speed: number;
    offset: number;
    plane: THREE.Mesh;
  }
  const trails: Trail[] = [];
  const planeTex = track(new THREE.TextureLoader().load(opts.planeUrl));
  planeTex.colorSpace = THREE.SRGBColorSpace;
  const planeGeo = track(new THREE.PlaneGeometry(0.075, 0.08));
  const planeMat = track(new THREE.MeshBasicMaterial({ map: planeTex, transparent: true, depthWrite: false }));
  opts.trails.forEach(([a, b], k) => {
    const va = toVec(a.lat, a.lng);
    const vb = toVec(b.lat, b.lng);
    const angle = va.angleTo(vb);
    const lift = 0.06 + angle * 0.12;
    const pts: THREE.Vector3[] = [];
    const ts: number[] = [];
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG;
      const p = new THREE.Vector3().copy(va).lerp(vb, t).normalize();
      // slerp-ish via normalized lerp is fine for < 180°
      p.multiplyScalar(1.005 + Math.sin(Math.PI * t) * lift);
      pts.push(p);
      ts.push(t);
    }
    const geo = track(new THREE.BufferGeometry().setFromPoints(pts));
    geo.setAttribute('aT', new THREE.Float32BufferAttribute(ts, 1));
    const uniforms = { uHead: { value: 0 }, uLen: { value: 0.32 }, uFade: { value: 1 } };
    const mat = track(
      new THREE.ShaderMaterial({ vertexShader: TRAIL_VERT, fragmentShader: TRAIL_FRAG, uniforms, transparent: true, depthWrite: false }),
    );
    earth.add(new THREE.Line(geo, mat));
    const plane = new THREE.Mesh(planeGeo, planeMat);
    earth.add(plane);
    trails.push({ uniforms, curve: pts, speed: 0.00006 + ((k * 37) % 10) * 0.000006, offset: (k * 0.137) % 1, plane });
  });

  const target = new THREE.Quaternion();
  let zoom = 0;
  let dist = 4.6;

  const tmp = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const up = new THREE.Vector3();
  const m = new THREE.Matrix4();

  return {
    ready: ready.then(() => undefined),
    setFocus(lat, lng) {
      // Rotate the earth so the point (lat, lng) sits in front of the camera, slightly below centre.
      // Turn about the polar axis only (so north stays up), then tip the globe towards the latitude.
      const yaw = -THREE.MathUtils.degToRad(lng);
      const pitch = THREE.MathUtils.degToRad(lat) - 0.3;
      target.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'XYZ'));
      earth.quaternion.copy(target);
    },
    setZoom(z) {
      zoom = z;
      camera.position.z = dist - z * 1.7;
      camera.position.y = -z * 0.35;
      camera.lookAt(0, -z * 0.2, 0);
    },
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Keep the globe a similar size on portrait screens.
      camera.fov = 32;
      dist = w / h < 0.8 ? 4.6 / Math.max(0.45, w / h / 0.8) * 0.82 : 4.6;
      camera.position.z = dist - zoom * 1.7;
      camera.updateProjectionMatrix();
    },
    render(time) {
      dotUniforms.uTime.value = time;
      for (const tr of trails) {
        // Head runs past 1 so the tail clears the destination before restarting.
        const head = ((time * tr.speed + tr.offset) % 1) * 1.45;
        tr.uniforms.uHead.value = head;
        tr.uniforms.uFade.value = 1 - zoom * 0.4;
        const t = Math.min(head, 1);
        const i = Math.min(SEG - 1, Math.floor(t * SEG));
        const p = tr.curve[i];
        const q = tr.curve[i + 1];
        tr.plane.visible = head < 1;
        tr.plane.position.copy(p);
        // Orient the sprite tangent to the path, lying on the sphere.
        tmp.copy(q).sub(p).normalize(); // forward
        up.copy(p).normalize(); // normal
        tmp2.crossVectors(tmp, up).normalize(); // right
        m.makeBasis(tmp2, tmp, up);
        tr.plane.quaternion.setFromRotationMatrix(m);
      }
      ringA.rotation.y += 0.0009;
      ringB.rotation.y -= 0.0006;
      renderer.render(scene, camera);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
