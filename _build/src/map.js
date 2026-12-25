// The 3D constituency map.
//
// One hidden WebGL canvas draws every map on the page and copies the picture
// into each map that is on screen. A phone therefore sets up the 3D only once,
// however many maps the page has.
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color,
  CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight,
  IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, Object3D, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points,
  QuadraticBezierCurve3, Raycaster, Scene, ShaderMaterial, Shape, SphereGeometry, Spherical, Sprite, SpriteMaterial,
  SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const at = (x, y) => [(x - 200) / 36, (y - 150) / 36];
const SPOTS = [[110, 85], [290, 75], [320, 160], [270, 235], [140, 235], [85, 165]].map((p) => { const [x, z] = at(...p); return new Vector3(x, 0, z); });
const BAR = 2.3; // height of a full column
const COMET = 10; // points in one comet tail

const PALETTE = {
  brand: '#2a4bd7', rim: '#a9bcff', ring: '#9fb2ff', gold: '#f2a93b', idle: '#3a4b7a', back: '#8fa6ff', sky: '#b9c6ff', earth: '#0b1430',
  calm: ['#22357f', '#283d8a', '#121e4c'], crisis: ['#3f1d30', '#4a2236', '#230f1e'], good: ['#1a5c4a', '#1f6a55', '#0c3229'],
};
const ANGLE = { hero: [0.9, 0.62], map: [0.68, 0.42], final: [0.92, -0.55], low: [1.08, 0.3] };

const clamp = (v) => Math.min(1, Math.max(0, v));
const out = (v) => 1 - Math.pow(1 - v, 4);
const pop = (v) => 1 + 2.5 * Math.pow(v - 1, 3) + 1.5 * Math.pow(v - 1, 2);
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

function outline() {
  const s = new Shape();
  s.moveTo(...at(60, 120));
  s.bezierCurveTo(...at(50, 60), ...at(120, 30), ...at(200, 35));
  s.bezierCurveTo(...at(290, 30), ...at(360, 60), ...at(365, 130));
  s.bezierCurveTo(...at(372, 200), ...at(330, 270), ...at(240, 272));
  s.bezierCurveTo(...at(150, 278), ...at(70, 250), ...at(55, 190));
  s.closePath();
  return s;
}
function glowTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
function ribbon(curve, width, n) {
  const pos = [], idx = [], up = new Vector3(0, 1, 0), side = new Vector3();
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n);
    side.crossVectors(up, curve.getTangent(i / n)).normalize().multiplyScalar(width / 2);
    pos.push(p.x + side.x, p.y, p.z + side.z, p.x - side.x, p.y, p.z - side.z);
    if (i < n) { const m = i * 2; idx.push(m, m + 1, m + 2, m + 1, m + 3, m + 2); }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Paint a shape one colour and bake its position, so many parts can become a single object.
const O = new Object3D();
function part(geo, color, x = 0, y = 0, z = 0, ry = 0, scale = 1, flat = false) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); g.clearGroups();
  if (flat) g.computeVertexNormals();
  O.position.set(x, y, z); O.rotation.set(0, ry, 0); O.scale.setScalar(scale); O.updateMatrix(); g.applyMatrix4(O.matrix);
  const c = new Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new BufferAttribute(a, 3)); return g;
}

function buildWorld() {
  const P = PALETTE, scene = new Scene(), world = new Group(); scene.add(world);
  const std = (color, o = {}) => new MeshStandardMaterial({ color, ...o });
  const lit = (color, k = 1, o = {}) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k), toneMapped: false, ...o });
  const add = (geo, mat, cast, receive) => { const m = new Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = !!receive; world.add(m); return m; };

  scene.add(new HemisphereLight(P.sky, P.earth, 0.45));
  const key = new DirectionalLight('#fff1dc', 1.8); key.position.set(5, 9, 6); key.castShadow = true;
  key.shadow.mapSize.setScalar(matchMedia('(max-width:640px)').matches ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 30 }); key.shadow.bias = -4e-4; key.shadow.normalBias = 0.02;
  const rim = new DirectionalLight(P.back, 1.2); rim.position.set(-6, 4, -7); scene.add(key, rim);

  // the land
  const shape = outline(), pts = shape.getPoints(240);
  const land = new ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 8, curveSegments: 90 });
  land.rotateX(Math.PI / 2); land.translate(0, -0.1, 0);
  const top = std(P.calm[0], { roughness: 0.92 }), side = std(P.calm[2], { roughness: 0.55, metalness: 0.1 });
  const slab = add(land, [top, side], false, true);
  add(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(p.x, 0.004, p.y)), true), 420, 0.014, 6, true), lit(P.rim, 1.1));
  const shade = add(new PlaneGeometry(10.6, 8.6), new MeshBasicMaterial({ map: glowTexture([[0, 'rgba(0,0,0,.45)'], [0.5, 'rgba(0,0,0,.2)'], [0.85, 'rgba(0,0,0,.04)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; shade.position.set(0.4, -0.64, 0.25);

  // six-sided tiles
  const inside = (x, z) => { let b = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], c = pts[j]; if (a.y > z !== c.y > z && x < ((c.x - a.x) * (z - a.y)) / (c.y - a.y) + a.x) b = !b; } return b; };
  const toEdge = (x, z) => { let d = 9; for (let i = 0; i < pts.length - 1; i += 2) d = Math.min(d, Math.hypot(pts[i].x - x, pts[i].y - z)); return d; };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const S = 0.2, W = S * Math.sqrt(3), cells = [];
  for (let r = -30; r < 30; r++) for (let q = -30; q < 30; q++) {
    const x = q * W + (r & 1 ? W / 2 : 0), z = r * S * 1.5;
    if (!inside(x, z) || toEdge(x, z) < 0.24 || SPOTS.some((v) => Math.hypot(v.x - x, v.z - z) < 0.84) || Math.hypot(x, z) < 1 || rnd() < 0.18) continue;
    cells.push([x, z, rnd()]);
  }
  const hex = new CylinderGeometry(S * 0.9, S * 0.9, 0.035, 6); hex.translate(0, 0.0175, 0);
  const tile = std('#fff', { roughness: 0.95 }), tiles = new InstancedMesh(hex, tile, cells.length), M = new Matrix4(), C = new Color();
  cells.forEach(([x, z, k], i) => { M.makeScale(1, 0.6 + k * 0.8, 1); M.setPosition(x, 0, z); tiles.setMatrixAt(i, M); tiles.setColorAt(i, C.setScalar(1 + (k - 0.5) * 0.2)); });
  tiles.receiveShadow = true; world.add(tiles);

  // roads on the ground and paths through the air, from every village to the office
  const road = std('#5a72d6', { roughness: 0.6 }), beam = lit(P.gold, 1, { transparent: true, opacity: 0, depthWrite: false });
  const roads = SPOTS.map((v, i) => {
    const dir = v.clone().normalize(), bend = new Vector3(-dir.z, 0, dir.x).multiplyScalar(i % 2 ? 0.45 : -0.45);
    const g = ribbon(new CatmullRomCurve3([v.clone().addScaledVector(dir, -0.68).setY(0.045), v.clone().multiplyScalar(0.55).add(bend).setY(0.045), dir.clone().multiplyScalar(0.85).setY(0.045)]), 0.07, 64);
    const path = new QuadraticBezierCurve3(v.clone().setY(0.45), v.clone().multiplyScalar(0.5).setY(2.1), new Vector3(0, 1, 0)), t = new TubeGeometry(path, 60, 0.008, 5, false);
    add(g, road, false, true); add(t, beam);
    return { g, n: g.index.count, t, tn: t.index.count, path };
  });

  // villages, each baked into one object
  const gable = new Shape(); gable.moveTo(-0.13, 0); gable.lineTo(0.13, 0); gable.lineTo(0, 0.1); gable.closePath();
  const roof = new ExtrudeGeometry(gable, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }); roof.translate(0, 0, -0.1);
  const hut = new RoundedBoxGeometry(0.2, 0.15, 0.17, 3, 0.018), flat = new RoundedBoxGeometry(0.2, 0.2, 0.2, 3, 0.018), lid = new RoundedBoxGeometry(0.22, 0.025, 0.22, 2, 0.008);
  const tank = new CylinderGeometry(0.035, 0.035, 0.06, 16), door = new PlaneGeometry(0.05, 0.08), leaf = new IcosahedronGeometry(0.11, 1), trunk = new CylinderGeometry(0.012, 0.016, 0.1, 6);
  const clay = ['#d9734a', '#c9623f', '#e08a5a'], paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }), pad = std('#3a52a8', { roughness: 0.85 });
  const padG = new CylinderGeometry(0.66, 0.7, 0.05, 72), ringG = new TorusGeometry(0.69, 0.006, 6, 96), pick = [];
  const villages = SPOTS.map((v, i) => {
    const g = new Group(), bits = []; g.position.copy(v);
    [[-0.26, -0.12, 0.3], [0.12, -0.26, -0.4], [0.24, 0.12, 0.1], [-0.1, 0.24, -0.2]].forEach(([x, z, r], h) => {
      const a = r + i, c = Math.cos(a), s = Math.sin(a), put = (geo, col, dx, y, dz) => bits.push(part(geo, col, x + dx * c + dz * s, 0.05 + y, z - dx * s + dz * c, a));
      if (h === 3) { put(flat, '#f4efe6', 0, 0.1, 0); put(lid, '#f4efe6', 0, 0.205, 0); put(tank, '#2b2f3a', 0.04, 0.245, -0.03); }
      else { put(hut, '#f4efe6', 0, 0.075, 0); put(roof, clay[(i + h) % 3], 0, 0.15, 0); put(door, '#7a4b33', 0, 0.045, 0.0865); }
    });
    [[0.42, -0.2], [-0.42, 0.18], [0.36, 0.34]].forEach(([x, z], t) => { const k = 0.8 + ((i * 3 + t) % 4) * 0.12; bits.push(part(trunk, '#6b4a32', x, 0.05 + 0.05 * k, z, 0, k), part(leaf, '#3f9e72', x, 0.05 + 0.18 * k, z, 0, k, true)); });
    const base = new Mesh(padG, pad), body = new Mesh(mergeGeometries(bits), paint), ringM = lit(P.ring, 1, { transparent: true, opacity: 0.5 }), ring = new Mesh(ringG, ringM);
    base.position.y = 0.025; base.receiveShadow = body.receiveShadow = body.castShadow = true; base.userData.village = i; pick.push(base);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.052; g.add(base, body, ring); world.add(g);
    return { g, ringM, delay: 0.55 + i * 0.09 };
  });

  // the office
  const office = new Group(); world.add(office);
  const box = (w, h, d, s, r) => new RoundedBoxGeometry(w, h, d, s, r), white = '#f3f5fb', walls = [part(box(1.36, 0.06, 1.12, 3, 0.02), white, 0, 0.03), part(box(1.22, 0.06, 0.98, 3, 0.02), white, 0, 0.09)];
  const col = new CylinderGeometry(0.03, 0.034, 0.46, 18); for (let i = 0; i < 6; i++) walls.push(part(col, white, -0.4 + i * 0.16, 0.35, 0.4));
  walls.push(part(box(1.02, 0.07, 0.2, 3, 0.02), white, 0, 0.615, 0.4), part(box(1.1, 0.07, 0.96, 3, 0.025), white, 0, 0.665, 0.02), part(new CylinderGeometry(0.012, 0.014, 0.9, 10), white, 0.38, 1.12, -0.2), part(new SphereGeometry(0.022, 14, 10), white, 0.38, 1.58, -0.2));
  const inOffice = (geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; office.add(m); return m; };
  inOffice(mergeGeometries(walls), new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  inOffice(box(1, 0.5, 0.72, 4, 0.03), new MeshPhysicalMaterial({ color: P.brand, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3 }), 0, 0.37, -0.04);
  for (let i = 0; i < 3; i++) inOffice(new PlaneGeometry(0.12, 0.17), lit('#ffd58a', 1.4), -0.28 + i * 0.28, 0.36, 0.3225).castShadow = false;
  const flagG = new PlaneGeometry(0.42, 0.26, 20, 6); flagG.translate(0.21, 0, 0); const flagBase = flagG.attributes.position.array.slice();
  inOffice(flagG, std(P.gold, { roughness: 0.7, side: DoubleSide, emissive: P.gold, emissiveIntensity: 0.15 }), 0.39, 1.43, -0.2);

  // columns that show how much is pending
  const tube = new CylinderGeometry(0.12, 0.12, 1, 40, 1, true); tube.translate(0, 0.5, 0);
  const dome = new SphereGeometry(0.12, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), halo = glowTexture([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]), pool = glowTexture([[0, 'rgba(255,255,255,.9)'], [0.4, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]), poolG = new PlaneGeometry(1.1, 1.1);
  const bars = SPOTS.map((v, i) => {
    const g = new Group(); g.position.set(v.x + 0.5, 0.05, v.z - 0.38);
    const mat = new MeshPhysicalMaterial({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, emissiveIntensity: 0.35 }), body = new Mesh(tube, mat), cap = new Mesh(dome, mat);
    body.castShadow = cap.castShadow = true; body.userData.village = cap.userData.village = i; pick.push(body, cap);
    const haloM = new SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }), hs = new Sprite(haloM); hs.scale.setScalar(0.7);
    const poolM = new MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false }), pm = new Mesh(poolG, poolM); pm.rotation.x = -Math.PI / 2; pm.position.y = 0.006;
    g.add(body, cap, hs, pm); world.add(g); return { g, mat, body, cap, hs, haloM, poolM };
  });

  // moving lights: complaints coming in, or the team going out
  const cg = new BufferGeometry(), cn = SPOTS.length * COMET; cg.setAttribute('position', new BufferAttribute(new Float32Array(cn * 3), 3)); cg.setAttribute('look', new BufferAttribute(new Float32Array(cn * 2), 2));
  const cometM = new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { tint: { value: new Color(P.gold) }, px: { value: 300 } },
    vertexShader: 'attribute vec2 look;varying float a;uniform float px;void main(){a=look.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=look.x*projectionMatrix[1][1]*px/gl_Position.w;}',
    fragmentShader: 'varying float a;uniform vec3 tint;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=r<.2?mix(1.,.8,r/.2):.8*(1.-(r-.2)/.8);gl_FragColor=vec4(tint*mix(vec3(1.5),vec3(1.),min(1.,r*3.)),k*a);\n#include <colorspace_fragment>\n}' });
  const comets = new Points(cg, cometM); comets.frustumCulled = false; world.add(comets);
  const waveG = new TorusGeometry(0.7, 0.012, 6, 80), waves = SPOTS.map((v) => { const m = lit('#7ee2b0', 1.3, { transparent: true, opacity: 0, depthWrite: false }), w = add(waveG, m); w.rotation.x = -Math.PI / 2; w.position.set(v.x, 0.075, v.z); return { w, m }; });
  const chosen = add(new TorusGeometry(0.77, 0.022, 10, 110), lit(P.gold, 1.4, { transparent: true, opacity: 0 })); chosen.rotation.x = -Math.PI / 2;

  return { scene, world, top, side, tile, pad, road, beam, roads, villages, office, bars, comets, cometM, waves, chosen, flagG, flagBase, pick, pts, slab };
}

export function createMaps() {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, gl = document.createElement('canvas');
  const R = new WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setClearColor(0, 0); R.toneMapping = ACESFilmicToneMapping; R.toneMappingExposure = 0.95; R.shadowMap.enabled = true; R.shadowMap.type = PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.setScissorTest(true);
  const W = buildWorld(), room = () => { const p = new PMREMGenerator(R), e = new RoomEnvironment(); W.scene.environment = p.fromScene(e, 0.04).texture; W.scene.environmentIntensity = 0.22; p.dispose(); }; room();
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || matchMedia('(max-width:640px)').matches;
  let dpr = Math.min(devicePixelRatio || 1, weak ? 1.5 : 2), drawn = null, raf = 0, last = 0, slow = 0, frames = 0;
  const views = new Set(), tone = Object.fromEntries(['calm', 'crisis', 'good'].map((k) => [k, PALETTE[k].map((c) => new Color(c))])), v3 = new Vector3(), centre = new Vector3(0.25, 0.1, 0.25), sph = new Spherical(), tmp = new Color(), ray = new Raycaster();
  const edge = []; outline().getPoints(48).forEach((p) => edge.push(new Vector3(p.x * 1.03, 0, p.y * 1.03 + 0.15), new Vector3(p.x, -0.55, p.y))); edge.push(new Vector3(0, 1.7, 0));

  class View {
    constructor(host, o) {
      this.host = host; this.o = { heights: Array(6).fill(0), colors: Array(6).fill('#22a06b'), view: 'hero', intro: 'none', orbit: false, flow: null, rings: null, dim: 0, good: false, selected: null, onSelect: null, ...o };
      this.canvas = document.createElement('canvas'); this.canvas.className = 'map-canvas'; this.canvas.setAttribute('aria-hidden', 'true'); this.ctx = this.canvas.getContext('2d'); host.append(this.canvas);
      this.cam = new PerspectiveCamera(30, 1, 0.1, 100); this.time = 0; this.start = -1; this.changed = 0; this.gap = 0.07; this.ptr = new Vector2(); this.ptrE = new Vector2(); this.spin = this.spinE = 0; this.pull = 9; this.hover = null; this.mid = new Vector3().copy(centre); if (this.o.focus) this.mid.copy(this.o.focus.i === 6 ? new Vector3(0, 0.35, 0) : SPOTS[this.o.focus.i]).y += this.o.focus.y || 0;
      this.bars = Array.from({ length: 6 }, (_, i) => ({ h: 0, v: 0, c: new Color(this.o.colors[i]) })); this.lift = Array(6).fill(0); this.ringA = Array(6).fill(0.45); this.beam = 0; this.flowK = 0; this.waveK = Array(6).fill(0); this.pickK = 0;
      this.tone = PALETTE.calm.map((c) => new Color(c)); this.toneTo = PALETTE.calm.map((c) => new Color(c)); this.target(true); this.fits = []; this.visible = false; this.labels = [];
      this.events(); new ResizeObserver(() => this.size()).observe(host); this.size();
      new IntersectionObserver((e) => { this.visible = e[e.length - 1].isIntersecting; if (this.visible) { if (calm) this.still(); else wake(); } }, { rootMargin: '80px' }).observe(host);
    }
    set(o) {
      const was = this.o.heights; Object.assign(this.o, o);
      if (o.heights && o.heights !== was) { this.gap = o.heights.some((h, i) => Math.abs(h - was[i]) > 0.15) ? 0.07 : 0; this.changed = this.time; }
      this.target(); if (calm) this.still();
    }
    target(now) { const { dim, good } = this.o; this.toneTo.forEach((c, i) => { good ? c.copy(tone.good[i]) : c.copy(tone.calm[i]).lerp(tone.crisis[i], clamp(dim)); if (now) this.tone[i].copy(c); }); }
    size() {
      const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      const phi = this.look()[0], near = this.o.focus; this.fits = near ? Array(16).fill(near.r * Math.max(1, 1.2 / this.cam.aspect)) : Array.from({ length: 16 }, (_, k) => { let r = 14; for (let i = 0; i < 6; i++) { this.place(r, phi, (k / 16) * Math.PI * 2); let m = 0; for (const p of edge) { v3.copy(p).project(this.cam); m = Math.max(m, Math.abs(v3.x) / 0.97, Math.abs(v3.y) / 0.9); } r *= 0.35 + 0.65 * m; } return r; });
      let W0 = 1, H0 = 1; views.forEach((v) => { W0 = Math.max(W0, v.canvas.width); H0 = Math.max(H0, v.canvas.height); }); W0 = Math.max(W0, this.canvas.width); H0 = Math.max(H0, this.canvas.height);
      if (gl.width !== W0 || gl.height !== H0) R.setSize(W0, H0, false);
      if (this.shown || calm) this.still(!calm);
    }
    look() { return this.o.focus?.look || ANGLE[this.o.view]; }
    fit(theta) { const t = (((theta / (Math.PI * 2)) % 1) + 1) % 1 * 16, i = Math.floor(t), f = t - i; return this.fits[i % 16] * (1 - f) + this.fits[(i + 1) % 16] * f; }
    place(r, phi, theta) { sph.set(r, phi, theta); this.cam.position.setFromSpherical(sph).add(this.mid); this.cam.lookAt(this.mid); this.cam.updateMatrixWorld(); }
    turn() { if (calm) return; this.spin -= Math.PI * 2; this.pull = 1.7; }
    still(keep) { if (this.w) { draw(this, 0, !keep); this.ready(); } }
    ready() { if (!this.shown) { this.shown = true; this.host.classList.add('on'); } }
    events() {
      const c = this.canvas, spot = (e) => { const r = this.host.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; }; let down = null;
      addEventListener('pointermove', (e) => { if (!this.visible || e.pointerType !== 'mouse') return; const [x, y] = spot(e); this.ptr.set(MathUtils.clamp(x, -1, 1), MathUtils.clamp(-y, -1, 1)); if (this.o.onSelect && !down && Math.abs(x) < 1 && Math.abs(y) < 1) { this.hover = this.pick(x, y); c.style.cursor = this.hover === null ? '' : 'pointer'; } }, { passive: true });
      c.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, s: this.spin, far: 0 }; this.pull = 9; });
      c.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; down.far = Math.max(down.far, Math.hypot(dx, e.clientY - down.y)); if (down.far > 6) { if (!down.held) { down.held = true; try { c.setPointerCapture(e.pointerId); } catch {} } this.spin = down.s - dx * 0.008; if (calm) this.still(); } });
      c.addEventListener('pointerup', (e) => { if (down && down.far < 8 && this.o.onSelect) { const i = this.pick(...spot(e)); if (i !== null) this.o.onSelect(i); } down = null; });
      c.addEventListener('pointercancel', () => { down = null; }); c.addEventListener('pointerleave', () => { this.hover = null; });
    }
    pick(x, y) { apply(this); W.world.updateMatrixWorld(); ray.setFromCamera(new Vector2(x, y), this.cam); const h = ray.intersectObjects(W.pick.filter((m) => m.parent.visible), false)[0]; return h ? h.object.userData.village : null; }
  }

  // Move one map's own numbers forward in time.
  function advance(v, dt, snap) {
    const o = v.o; v.time += dt; if (v.start < 0 && dt > 0) v.start = v.time;
    const s = (v.age = snap || calm ? 100 : v.start < 0 ? 0 : v.time - v.start), t = v.time, [phi, theta] = v.look(), a = o.intro === 'none' ? 1 : out(clamp(s / 2.8));
    v.ptrE.x = ease(v.ptrE.x, calm ? 0 : v.ptr.x, 2.5, dt); v.ptrE.y = ease(v.ptrE.y, calm ? 0 : v.ptr.y, 2.5, dt); v.spinE = snap ? v.spin : ease(v.spinE, v.spin, v.pull, dt);
    const sway = o.orbit && !calm ? Math.sin(t * 0.11) * 0.16 * a : 0, to = theta + sway + v.ptrE.x * 0.07 * a + v.spinE, r = v.fit(theta + v.spinE);
    v.theta = MathUtils.lerp(theta - (o.intro === 'fly' ? 1.6 : 0.5), to, a);
    v.place(MathUtils.lerp(r * (o.intro === 'fly' ? 1.35 : 1.2), r, a), MathUtils.lerp(o.intro === 'fly' ? 0.2 : 0.16, phi + v.ptrE.y * 0.04, a), v.theta);
    const m = snap ? 1 : 1 - Math.exp(-2.5 * dt); let busy = s < 3; v.tone.forEach((c, i) => c.lerp(v.toneTo[i], m));
    const since = t - v.changed, k = 70, d = 2 * Math.sqrt(k) * 0.72, n = Math.max(1, Math.ceil(dt * 60));
    v.bars.forEach((b, i) => { const goal = o.heights[i] * BAR; if (snap) { b.h = goal; b.v = 0; } else if (since > i * v.gap && s > 1.2) for (let j = 0; j < n; j++) { b.v += (k * (goal - b.h) - d * b.v) * (dt / n); b.h += b.v * (dt / n); } if (Math.abs(b.v) > 0.002) busy = true; b.c.lerp(tmp.set(o.colors[i]), m); });
    for (let i = 0; i < 6; i++) { const on = v.hover === i || o.selected === i, was = v.lift[i]; v.lift[i] = snap ? (on ? 0.04 : 0) : ease(was, on ? 0.04 : 0, 10, dt); if (Math.abs(was - v.lift[i]) > 1e-4) busy = true; v.ringA[i] = snap ? (on ? 0.95 : 0.45) : ease(v.ringA[i], on ? 0.95 : 0.45, 8, dt); const w = o.rings && (!o.rings.on || o.rings.on[i]) ? 1 : 0; v.waveK[i] = snap ? w : ease(v.waveK[i], w, 4, dt); }
    v.beam = snap ? (o.flow ? 0.16 : 0) : ease(v.beam, o.flow ? 0.16 : 0, 3, dt); v.flowK = snap ? (o.flow ? 1 : 0) : ease(v.flowK, o.flow ? 1 : 0, 4, dt); v.pickK = snap ? (o.selected === null ? 0 : 1) : ease(v.pickK, o.selected === null ? 0 : 1, 8, dt); v.busy = busy;
  }
  // Give the shared world this map's numbers.
  function apply(v) {
    const o = v.o, s = v.age ?? 0, t = v.time, p = out(clamp(s / 1.2)); W.world.scale.setScalar(0.94 + 0.06 * p); W.world.position.y = -0.25 * (1 - p); W.office.scale.setScalar(Math.max(1e-4, pop(clamp((s - 0.3) / 0.7))));
    W.villages.forEach((g, i) => { g.g.scale.setScalar(Math.max(1e-4, pop(clamp((s - g.delay) / 0.6)))); g.g.position.y = v.lift[i]; g.ringM.opacity = v.ringA[i]; });
    W.roads.forEach((r, i) => { r.g.setDrawRange(0, Math.floor((r.n * out(clamp((s - 1 - i * 0.06) / 0.9))) / 6) * 6); r.t.setDrawRange(0, Math.floor((r.tn * out(clamp((s - 1.5 - i * 0.06) / 1))) / 6) * 6); });
    W.top.color.copy(v.tone[0]); W.tile.color.copy(v.tone[1]); W.side.color.copy(v.tone[2]); W.pad.color.copy(v.tone[1]).offsetHSL(0, 0.02, 0.04); W.road.color.copy(v.tone[1]).offsetHSL(0, 0.12, 0.2); W.road.emissive.copy(W.road.color).multiplyScalar(0.45);
    W.bars.forEach((b, i) => { const q = v.bars[i], h = Math.max(0.001, q.h), z = clamp(q.h / 0.12); b.g.visible = z > 0.01; b.g.scale.set(0.4 + 0.6 * z, 1, 0.4 + 0.6 * z); b.body.scale.y = h; b.cap.position.y = h; b.hs.position.y = h + 0.05; b.mat.color.copy(q.c); b.mat.emissive.copy(q.c); b.haloM.color.copy(q.c); b.haloM.opacity = z * (calm ? 0.8 : 0.65 + 0.35 * Math.sin(t * 2.2 + i)); b.poolM.color.copy(q.c); b.poolM.opacity = z * (0.2 + 0.25 * clamp(q.h / 2)); });
    const f = o.flow || v.lastFlow; v.lastFlow = f; const x = clamp((s - 2.3) / 0.6) * v.flowK, pos = W.comets.geometry.attributes.position, look = W.comets.geometry.attributes.look; W.beam.opacity = v.beam; W.comets.visible = !!f && x > 0.01;
    if (W.comets.visible) { W.cometM.uniforms.tint.value.set(f.color || PALETTE.gold); W.cometM.uniforms.px.value = v.canvas.height / 2; W.beam.color.set(f.color || PALETTE.gold);
      W.roads.forEach((r, i) => { const go = calm ? 0.45 + i * 0.07 : (t * 0.22 + i / 6) % 1; for (let k = 0; k < COMET; k++) { const n = i * COMET + k, D = go - k * 0.012; let a = D > 0 && (!f.on || f.on[i]) ? (1 - k / COMET) * Math.sin(D * Math.PI) * x : 0; if (f.lost) a *= 1 - clamp((D - 0.28) / 0.24); if (a > 0) { r.path.getPoint(f.out ? 1 - D : D, v3); pos.setXYZ(n, v3.x, v3.y, v3.z); } look.setXY(n, k ? 0.2 * (1 - k / (COMET + 2)) : 0.34, a); } }); pos.needsUpdate = look.needsUpdate = true; }
    W.waves.forEach((w, i) => { const u = calm ? 0.3 : (t * 0.4 + i / 6) % 1; w.w.visible = v.waveK[i] > 0.01; w.w.scale.setScalar(0.85 + u * 0.9); w.m.opacity = 0.85 * (1 - u) * (1 - u) * v.waveK[i]; const c = o.rings && o.rings.colors; w.m.color.set(c ? c[i] : '#7ee2b0').multiplyScalar(1.3); });
    W.chosen.material.opacity = v.pickK; W.chosen.visible = v.pickK > 0.01; if (o.selected !== null) { const q = SPOTS[o.selected]; W.chosen.position.set(q.x, 0.085 + v.lift[o.selected], q.z); v.at = o.selected; } else if (v.at !== undefined) W.chosen.position.set(SPOTS[v.at].x, 0.085, SPOTS[v.at].z); W.chosen.scale.setScalar(1 + (calm ? 0 : Math.sin(t * 3) * 0.02));
    const a = W.flagG.attributes.position, b = calm ? 0.6 : t; for (let n = 0; n < a.count; n++) { const u = W.flagBase[n * 3]; a.setZ(n, Math.sin(u * 14 - b * 5.5 + W.flagBase[n * 3 + 1] * 3) * (u / 0.42) * 0.045); } a.needsUpdate = true; W.flagG.computeVertexNormals();
  }
  function draw(v, dt, snap) {
    advance(v, dt, snap); apply(v); const w = v.canvas.width, h = v.canvas.height; R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h);
    if (v.busy || drawn !== v) R.shadowMap.needsUpdate = true; drawn = v; R.render(W.scene, v.cam); v.ctx.clearRect(0, 0, w, h); v.ctx.drawImage(gl, 0, gl.height - h, w, h, 0, 0, w, h);
    if (v.labels.length) { const sx = Math.sin(v.theta) * 0.84, cx = Math.cos(v.theta) * 0.84; v.labels.forEach((el, i) => { if (!el) return; i < 6 ? v3.set(SPOTS[i].x + sx, 0.05 + v.lift[i], SPOTS[i].z + cx) : v3.set(sx * 1.1, 0.12, cx * 1.1); v3.applyMatrix4(W.world.matrixWorld).project(v.cam); el.style.transform = `translate(-50%,0) translate(${((v3.x * 0.5 + 0.5) * v.w).toFixed(1)}px,${((-v3.y * 0.5 + 0.5) * v.h).toFixed(1)}px)`; el.dataset.show = v.age > (i === 6 ? 0.9 : W.villages[i].delay + 0.4) ? 1 : 0; }); }
  }
  function tick(now) {
    raf = 0; const gap = now - last, dt = Math.max(0, Math.min(gap / 1000, 0.1)); last = now; let any = false;
    for (const v of views) if (v.visible && v.w) { draw(v, dt); v.ready(); any = true; }
    if (gap > 38) slow++; if (++frames === 50) { if (slow > 30 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.75); views.forEach((v) => v.size()); } slow = frames = 0; }
    if (any && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && !calm && !document.hidden) { last = performance.now(); slow = frames = 0; raf = requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', wake); gl.addEventListener('webglcontextrestored', () => { room(); wake(); });
  return { add(host, o) { const v = new View(host, o); views.add(v); return v; }, info: R.info };
}
