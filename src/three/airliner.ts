import * as THREE from 'three';

/**
 * A procedurally built twin-engine wide-body airliner, in an original red / white / gold livery
 * (inspired by Indian flag-carrier colours; no airline logo, wordmark or registration).
 *
 * Model space: nose points to -Z, right wing to +X, up is +Y. Overall length is 10 units.
 * Everything is generated in code, so there is no model file to license or download.
 */

const LENGTH = 10;
const R = 0.43; // fuselage radius

export const LIVERY = {
  white: '#f5f3ee',
  black: '#0b0c10',
  red: '#b3122e',
  redDeep: '#7d0c1f',
  gold: '#c9a35b',
  goldLight: '#e8cf94',
  metal: '#c9ced4',
  window: '#14171c',
};

/* ---------------------------------------------------------------- textures */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

/**
 * Fuselage texture. x = position along the body (0 = tail, 1 = nose);
 * y = angle around it (0 and 1 = belly, 0.25 = right side, 0.5 = crown, 0.75 = left side).
 */
function fuselageTexture(midnight = false) {
  const W = 2048;
  const H = 1024;
  const [c, g] = canvas(W, H);
  const base = midnight ? LIVERY.black : LIVERY.white;
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);

  // Subtle panel shading so the white is not flat.
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0.05)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.05)');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);

  // Belly in red: the band widens towards the tail, sweeping up like a ribbon.
  const belly = (t: number) => 0.155 + 0.2 * Math.pow(1 - t, 2.2); // fraction of the circumference, each side
  const band = (fromBottom: boolean, inset: number, colour: string) => {
    g.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const y = (belly(t) - inset) * H;
      const px = t * W;
      const py = fromBottom ? H - y : y;
      if (i === 0) g.moveTo(px, fromBottom ? H : 0);
      g.lineTo(px, py);
    }
    g.lineTo(W, fromBottom ? H : 0);
    g.closePath();
    g.fillStyle = colour;
    g.fill();
  };
  for (const bottom of [true, false]) {
    band(bottom, -0.012, LIVERY.gold); // gold pinstripe just above the red
    band(bottom, -0.004, base);
    band(bottom, 0, midnight ? LIVERY.redDeep : LIVERY.red);
  }
  // A red ribbon rises over the crown at the rear and flows into the tail fin.
  const ribbon = (inset: number, colour: string) => {
    g.beginPath();
    g.moveTo(0, H * 0.5);
    for (let i = 0; i <= 100; i++) {
      const t = (i / 100) * 0.24;
      const half = (0.26 * Math.pow(1 - t / 0.24, 1.7) - inset) * H;
      g.lineTo(t * W, H * 0.5 - Math.max(half, 0));
    }
    for (let i = 100; i >= 0; i--) {
      const t = (i / 100) * 0.24;
      const half = (0.26 * Math.pow(1 - t / 0.24, 1.7) - inset) * H;
      g.lineTo(t * W, H * 0.5 + Math.max(half, 0));
    }
    g.closePath();
    g.fillStyle = colour;
    g.fill();
  };
  ribbon(-0.012, LIVERY.gold);
  ribbon(-0.004, base);
  ribbon(0, midnight ? LIVERY.redDeep : LIVERY.red);
  if (midnight) {
    // A fine gold line along the crown, from the flight deck back to the ribbon (seen from above).
    g.fillStyle = LIVERY.goldLight;
    g.fillRect(W * 0.2, H * 0.5 - 2, W * 0.72, 4);
    // Gold surround around the flight deck, the jet's "face" from above.
    const deck = g.createLinearGradient(W * 0.9, 0, W, 0);
    deck.addColorStop(0, 'rgba(201,163,91,0)');
    deck.addColorStop(0.4, 'rgba(201,163,91,0.9)');
    deck.addColorStop(1, 'rgba(232,207,148,0.95)');
    g.fillStyle = deck;
    g.fillRect(W * 0.9, H * 0.3, W * 0.07, H * 0.4);
  }

  // Fade the red off the nose cone.
  const noseFade = g.createLinearGradient(W * 0.9, 0, W, 0);
  noseFade.addColorStop(0, midnight ? 'rgba(11,12,16,0)' : 'rgba(245,243,238,0)');
  noseFade.addColorStop(1, midnight ? 'rgba(11,12,16,0.92)' : 'rgba(245,243,238,0.92)');
  g.fillStyle = noseFade;
  g.fillRect(W * 0.9, 0, W * 0.1, H * 0.2);
  g.fillRect(W * 0.9, H * 0.8, W * 0.1, H * 0.2);

  // Passenger windows on both sides (x from rear to front), with door gaps.
  g.fillStyle = midnight ? '#3a3d44' : LIVERY.window;
  const doors = [0.215, 0.43, 0.66, 0.86];
  for (const side of [0.25 + 0.04, 0.75 - 0.04]) {
    const cy = (1 - side) * H; // canvas y; three flips V
    for (let t = 0.2; t < 0.875; t += 0.0094) {
      if (doors.some((d) => Math.abs(t - d) < 0.012)) continue;
      roundRect(g, t * W - 4, cy - 9, 8, 18, 4);
    }
    // Doors: thin outline.
    g.strokeStyle = midnight ? 'rgba(201,163,91,0.35)' : 'rgba(20,23,28,0.35)';
    g.lineWidth = 2;
    for (const d of doors) g.strokeRect(d * W - 9, cy - 28, 18, 52);
  }
  // Flight-deck windows.
  g.fillStyle = midnight ? '#05060a' : LIVERY.window;
  for (const side of [0.25 + 0.075, 0.75 - 0.075]) {
    const cy = (1 - side) * H;
    g.beginPath();
    g.moveTo(0.925 * W, cy - 13);
    g.lineTo(0.952 * W, cy - 17);
    g.lineTo(0.958 * W, cy + 8);
    g.lineTo(0.927 * W, cy + 12);
    g.closePath();
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Tail fin: deep red with an original fan of gold lines rising from the trailing root. */
function finTexture() {
  const S = 1024;
  const [c, g] = canvas(S, S);
  const grad = g.createLinearGradient(0, S, S, 0);
  grad.addColorStop(0, LIVERY.redDeep);
  grad.addColorStop(0.55, LIVERY.red);
  grad.addColorStop(1, '#c8193a');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  g.strokeStyle = LIVERY.gold;
  for (let i = 0; i < 9; i++) {
    g.globalAlpha = 0.35 + i * 0.07;
    g.lineWidth = 3 + i * 0.6;
    g.beginPath();
    const r = 260 + i * 70;
    g.arc(S * 1.02, S * 1.04, r, Math.PI * 1.02, Math.PI * 1.5);
    g.stroke();
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  g.fill();
}

/* ---------------------------------------------------------------- geometry */

function fuselage() {
  const pts: THREE.Vector2[] = [];
  const tailStart = -2.4; // y where the tail cone begins (tail is at -5)
  const noseStart = 3.75;
  for (let i = 0; i <= 120; i++) {
    const y = -LENGTH / 2 + (LENGTH * i) / 120;
    let r = R;
    if (y < tailStart) {
      const t = (tailStart - y) / (tailStart + LENGTH / 2); // 0 → 1 towards the tail
      r = R * (1 - Math.pow(t, 1.35) * 0.86);
    } else if (y > noseStart) {
      const t = (y - noseStart) / (LENGTH / 2 - noseStart);
      r = R * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.2)));
    }
    pts.push(new THREE.Vector2(Math.max(r, 0.001), y));
  }
  const geo = new THREE.LatheGeometry(pts, 96, Math.PI, Math.PI * 2);
  // Remap UVs: u = along the body, v = around it (seam under the belly).
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getY(i) + LENGTH / 2) / LENGTH, uv.getX(i));
  }
  geo.rotateX(-Math.PI / 2); // +Y (nose) → -Z
  // Upswept tail cone and a slightly drooped nose.
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    let y = pos.getY(i);
    if (z > -tailStart) {
      const t = (z + tailStart) / (LENGTH / 2 + tailStart);
      y += t * t * 0.3;
      if (y < 0) y *= 1 - t * 0.35; // flatter belly under the tail
    } else if (z < -noseStart) {
      const t = (-z - noseStart) / (LENGTH / 2 - noseStart);
      y -= t * t * 0.08;
    }
    pos.setY(i, y);
  }
  geo.computeVertexNormals();
  return geo;
}

/** A tapered, swept lifting surface built from a planform; x is span, z is chord (rearward). */
function surface(planform: [number, number][], thickness: number, taper = 0.55) {
  const shape = new THREE.Shape(planform.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.45,
    bevelSize: thickness * 0.45,
    bevelSegments: 3,
    curveSegments: 4,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.rotateX(Math.PI / 2); // shape y → world z, extrusion → vertical
  const span = Math.max(...planform.map(([x]) => Math.abs(x)));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = Math.abs(pos.getX(i)) / span;
    pos.setY(i, pos.getY(i) * (1 - s * taper));
  }
  geo.computeVertexNormals();
  return geo;
}

const mirror = (pts: [number, number][]) => pts.map(([x, z]) => [-x, z] as [number, number]).reverse();

function nacelle() {
  const pts: THREE.Vector2[] = [];
  // y from rear (-) to front (+); radius profile with an intake lip and a tapering exhaust.
  const prof: [number, number][] = [
    [0.02, -0.82], [0.09, -0.8], [0.12, -0.62], [0.17, -0.42], [0.22, -0.12], [0.245, 0.15],
    [0.25, 0.32], [0.245, 0.43], [0.232, 0.48], [0.205, 0.47], [0.19, 0.4],
  ];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/* ---------------------------------------------------------------- assembly */

export interface Airliner {
  group: THREE.Group;
  dispose: () => void;
}

export interface AirlinerOptions {
  /** 'classic' = white body with red belly; 'midnight' = gloss black body, gold trim and a red tail. */
  livery?: 'classic' | 'midnight';
}

export function createAirliner({ livery = 'classic' }: AirlinerOptions = {}): Airliner {
  const midnight = livery === 'midnight';
  const group = new THREE.Group();
  group.name = 'airliner';
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const bodyMat = track(
    new THREE.MeshPhysicalMaterial({
      map: track(fuselageTexture(midnight)),
      roughness: midnight ? 0.22 : 0.32,
      metalness: midnight ? 0.35 : 0.05,
      clearcoat: 1,
      clearcoatRoughness: midnight ? 0.06 : 0.18,
    }),
  );
  const wingMat = track(
    new THREE.MeshPhysicalMaterial(
      midnight
        ? { color: '#17191e', roughness: 0.3, metalness: 0.6, clearcoat: 0.9, clearcoatRoughness: 0.12 }
        : { color: LIVERY.metal, roughness: 0.42, metalness: 0.45, clearcoat: 0.3 },
    ),
  );
  const finMat = track(
    new THREE.MeshPhysicalMaterial({ map: track(finTexture()), roughness: 0.35, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  );
  const nacelleMat = track(
    new THREE.MeshPhysicalMaterial({ color: midnight ? LIVERY.black : LIVERY.red, roughness: 0.22, metalness: midnight ? 0.4 : 0.15, clearcoat: 1, clearcoatRoughness: 0.08 }),
  );
  const lipMat = track(new THREE.MeshStandardMaterial({ color: midnight ? LIVERY.goldLight : '#e6e8eb', roughness: 0.18, metalness: 1 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: '#0c0d10', roughness: 0.6, metalness: 0.3 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: LIVERY.gold, roughness: 0.3, metalness: 0.9 }));

  const body = new THREE.Mesh(track(fuselage()), bodyMat);
  group.add(body);
  // Wing-to-body fairing under the centre section.
  const fairing = new THREE.Mesh(track(new THREE.SphereGeometry(1, 32, 16)), nacelleMat);
  fairing.scale.set(0.47, 0.26, 2.1);
  fairing.position.set(0, -0.2, 0.15);
  group.add(fairing);

  // Main wings: swept 32°, with a trailing-edge kink and raked tips.
  const wingRight: [number, number][] = [
    [0.25, -0.95], [1.6, -0.02], [4.55, 1.95], [4.72, 2.28], [4.5, 2.36], [1.65, 1.3], [0.25, 1.1],
  ];
  const wingGeo = track(surface(wingRight, 0.1));
  const wingGeoL = track(surface(mirror(wingRight), 0.1));
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  const wingL = new THREE.Mesh(wingGeoL, wingMat);
  wingR.position.set(0, -0.24, -0.15);
  wingL.position.copy(wingR.position);
  wingR.rotation.z = THREE.MathUtils.degToRad(6);
  wingL.rotation.z = -THREE.MathUtils.degToRad(6);
  group.add(wingR, wingL);

  // Gold leading-edge accent strip near the root (subtle metallic detail).
  // Horizontal stabilisers.
  const stab: [number, number][] = [[0.1, 3.55], [1.85, 4.55], [1.95, 4.82], [1.7, 4.86], [0.1, 4.55]];
  const stabR = new THREE.Mesh(track(surface(stab, 0.06, 0.5)), wingMat);
  const stabL = new THREE.Mesh(track(surface(mirror(stab), 0.06, 0.5)), wingMat);
  stabR.position.set(0, 0.16, 0);
  stabL.position.copy(stabR.position);
  stabR.rotation.z = THREE.MathUtils.degToRad(7);
  stabL.rotation.z = -THREE.MathUtils.degToRad(7);
  group.add(stabR, stabL);

  // Vertical fin, built as a planform in (height, chord) and turned upright.
  const finPts: [number, number][] = [[0, 3.05], [1.75, 4.25], [1.8, 4.62], [1.6, 4.72], [0, 4.85]];
  const finGeo = track(surface(finPts, 0.075, 0.45));
  finGeo.rotateZ(Math.PI / 2); // span (x) → up (y)
  // Planar UVs for the fin artwork (side view).
  {
    const p = finGeo.attributes.position;
    const uv = finGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 1 - (p.getZ(i) - 3.05) / 1.8, p.getY(i) / 1.8);
  }
  const fin = new THREE.Mesh(finGeo, finMat);
  fin.position.set(0, 0.3, 0);
  group.add(fin);

  // Engines under the wings, on pylons.
  const nacGeo = track(nacelle());
  const lipGeo = track(new THREE.TorusGeometry(0.218, 0.022, 12, 48));
  const fanGeo = track(new THREE.CircleGeometry(0.2, 40));
  const spinnerGeo = track(new THREE.ConeGeometry(0.06, 0.13, 24));
  const pylonGeo = track(new THREE.BoxGeometry(0.06, 0.22, 0.9));
  for (const side of [1, -1]) {
    const eng = new THREE.Group();
    const shell = new THREE.Mesh(nacGeo, nacelleMat);
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.z = -0.47;
    const fan = new THREE.Mesh(fanGeo, darkMat);
    fan.position.z = -0.4;
    fan.rotation.y = Math.PI;
    const spinner = new THREE.Mesh(spinnerGeo, lipMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.45;
    const pylon = new THREE.Mesh(pylonGeo, wingMat);
    pylon.position.set(0, 0.22, 0.05);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.247, 0.008, 8, 48)), goldMat);
    ring.position.z = 0.05;
    eng.add(shell, lip, fan, spinner, pylon, ring);
    eng.position.set(side * 1.62, -0.5, -0.55);
    group.add(eng);
  }

  // Navigation lights: red (left), green (right) and white strobes at the tail.
  const lightGeo = track(new THREE.SphereGeometry(0.035, 12, 12));
  const navL = new THREE.Mesh(lightGeo, track(new THREE.MeshBasicMaterial({ color: '#ff3b3b' })));
  const navR = new THREE.Mesh(lightGeo, track(new THREE.MeshBasicMaterial({ color: '#3bff8a' })));
  navR.position.set(4.62 * 1, -0.24 + Math.sin(THREE.MathUtils.degToRad(6)) * 4.6, 2.2);
  navL.position.set(-navR.position.x, navR.position.y, navR.position.z);
  group.add(navL, navR);

  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    group,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

/** Image-based lighting that gives the paint believable reflections without an HDR download. */
export function studioEnvironment(renderer: THREE.WebGLRenderer, sky = '#9cc6ee', ground = '#2a2f38') {
  const scene = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { sky: { value: new THREE.Color(sky) }, ground: { value: new THREE.Color(ground) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 sky; uniform vec3 ground; varying vec3 vP;
      void main(){ float h = normalize(vP).y; vec3 c = mix(ground, sky, smoothstep(-0.25, 0.35, h));
      float sun = pow(max(dot(normalize(vP), normalize(vec3(0.4,0.8,-0.3))), 0.), 64.) * 6.;
      float strip = smoothstep(0.96,1.,1.-abs(h-0.55)) * 1.2;
      gl_FragColor = vec4(c + sun + strip, 1.); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.02);
  geo.dispose();
  mat.dispose();
  pmrem.dispose();
  return rt;
}
