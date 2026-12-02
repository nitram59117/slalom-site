import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { ZONES, LINKS, HELP, HELP_ZONE, MENUS, LEGEND, BARS, TOUR, PRIORITY } from './zones.js';
import { buildOverlays } from './overlays.js';
import { buildVip } from './vip.js';
import { buildQueue } from './queue.js';
import { upcoming, ARTISTS, eventCard } from './events.js';
import SLOGO from './s-logo.json';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SMALL = Math.min(innerWidth, innerHeight) < 700;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const wide = () => innerWidth > 820;
const FOV = { plan: 50, '2d': 12 }; // vue 2D : caméra très haute et très serrée = plan quasi à plat

// ---------- rendu ----------
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.5 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07080d);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.12;
scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1a20, 0.35));
const key = new THREE.DirectionalLight(0xfff4e8, 0.4); key.position.set(45, 50, 40); scene.add(key);

const camera = new THREE.PerspectiveCamera(FOV.plan, 1, 0.1, 2500);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.screenSpacePanning = true; controls.zoomToCursor = true;
controls.addEventListener('change', () => { // reste au-dessus du club
  const t = controls.target, cx = THREE.MathUtils.clamp(t.x, 38, 94), cy = THREE.MathUtils.clamp(t.y, -6, 14), cz = THREE.MathUtils.clamp(t.z, -45, 3);
  if (cx !== t.x || cy !== t.y || cz !== t.z) { camera.position.x += cx - t.x; camera.position.y += cy - t.y; camera.position.z += cz - t.z; t.set(cx, cy, cz); }
});
// navigation comme dans SketchUp : clic gauche ou clic molette = tourner, Maj + clic ou clic droit = se déplacer, molette = zoomer vers le pointeur.
// Vue 2D : glisser = se déplacer, molette ou pincer = zoomer, pas de rotation.
function setControls(m) {
  const flat = m === '2d';
  controls.enableRotate = !flat;
  controls.minPolarAngle = 0; controls.maxPolarAngle = flat ? 0 : Math.PI * 0.46;
  controls.minDistance = flat ? 25 : 4; controls.maxDistance = flat ? 1200 : 160;
  controls.mouseButtons = flat ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN } : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN };
  controls.touches = flat ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN } : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
}
setControls('plan');
renderer.domElement.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }); // pas de défilement automatique au clic molette

// post-traitement : occlusion ambiante + halo des néons
const composer = new EffectComposer(renderer);
const ao = new N8AOPass(scene, camera, 1, 1);
ao.configuration.aoRadius = 1.6; ao.configuration.distanceFalloff = 0.6; ao.configuration.intensity = 2.4;
ao.configuration.halfRes = SMALL; ao.configuration.denoiseSamples = SMALL ? 4 : 8;
ao.configuration.gammaCorrection = false;
composer.addPass(ao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.45, 1.05));
composer.addPass(new OutputPass());
composer.addPass(new SMAAPass());

let SW = 1, SH = 1;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  SW = w; SH = h;
  renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

// ---------- chargement : le logo Slalom se remplit ----------
const meshes = [];
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const ldLogo = $('#ld-logo'), pct = $('#load-pct'), ldBox = $('#loader');
function progress(p) { ldLogo.style.setProperty('--p', p + '%'); pct.textContent = p + ' %'; ldBox.setAttribute('aria-valuenow', p); }

// volumes des enceintes posées devant le mur de scène (à ne pas rogner)
const SPEAKERS = [[55.85, 4.85, -23.6, 56.65, 5.75, -22.9], [58.4, 4.85, -23.6, 59.15, 5.75, -22.9],
  [54.55, 6.4, -24.1, 55.9, 7.45, -23.1], [59.35, 6.4, -24.1, 60.7, 7.45, -23.1],
  [54.75, 4.0, -24.25, 55.65, 5.85, -23.5], [59.5, 4.0, -24.25, 60.4, 5.85, -23.5]];
function trimFar(g, e) { // retire ce qui gêne la lecture du plan (extérieur, mur de fond de scène, plafonds du couloir)
  const pos = g.attributes.position, idx = g.index; if (!idx) return;
  const a = idx.array, keep = [];
  const wx = (k) => e[0] * pos.getX(k) + e[4] * pos.getY(k) + e[8] * pos.getZ(k) + e[12];
  const wz = (k) => e[2] * pos.getX(k) + e[6] * pos.getY(k) + e[10] * pos.getZ(k) + e[14];
  const wy = (k) => e[1] * pos.getX(k) + e[5] * pos.getY(k) + e[9] * pos.getZ(k) + e[13];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const normalY = (xs, ys, zs) => { A.set(xs[0], ys[0], zs[0]); B.set(xs[1], ys[1], zs[1]); C.set(xs[2], ys[2], zs[2]); return B.sub(A).cross(C.sub(A)).normalize().y; };
  for (let i = 0; i < a.length; i += 3) {
    const xs = [wx(a[i]), wx(a[i + 1]), wx(a[i + 2])], cx = (xs[0] + xs[1] + xs[2]) / 3;
    const ys = [wy(a[i]), wy(a[i + 1]), wy(a[i + 2])], cy = (ys[0] + ys[1] + ys[2]) / 3;
    const zs = [wz(a[i]), wz(a[i + 1]), wz(a[i + 2])], cz = (zs[0] + zs[1] + zs[2]) / 3;
    if (Math.max(...xs) > 85 || Math.min(...xs) < 38) continue;   // hors du bâtiment
    if (cx > 66 && cz < -33.5) continue;                        // cloison prolongée à l'extérieur (nord-est)
    if (cx > 43.6 && cx < 66.8 && cz > -23.35 && cz < -21.1) {  // mur derrière la scène, sauf les enceintes
      const inSpeaker = SPEAKERS.some(([x0, y0, z0, x1, y1, z1]) => cx > x0 && cx < x1 && cy > y0 && cy < y1 && cz > z0 && cz < z1);
      if (!inSpeaker && Math.abs(normalY(xs, ys, zs)) < 0.3) continue;
    }
    if (cx > 71.5 && cx < 77.2 && cz > -23.5 && cz < -6.5 && cy > 2.9 && cy < 4.7 && Math.abs(normalY(xs, ys, zs)) > 0.3) continue; // plafond en pente du couloir
    if (cx > 71 && cx < 82 && cz > -23.5 && cz < -1 && cy > 3.2 && cy < 4.8 && Math.max(...ys) - Math.min(...ys) < 0.05 && Math.abs(normalY(xs, ys, zs)) > 0.95) continue; // dalle du couloir et du vestiaire
    keep.push(a[i], a[i + 1], a[i + 2]);
  }
  if (keep.length !== a.length) g.setIndex(keep);
}

async function fetchProgress(url, total) {
  const res = await fetch(url); if (!res.ok) throw new Error(url);
  const size = +res.headers.get('content-length') || total, reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length;
    progress(Math.min(99, Math.round(got / size * 100)));
  }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
let prefetch = null; // la 3D se télécharge en arrière-plan dès que l'accueil est affiché
function prefetchModel() {
  if (prefetch || started || navigator.connection?.saveData) return;
  const b64 = (txt) => { const bin = atob(txt.trim()), u = new Uint8Array(bin.length); for (let q = 0; q < bin.length; q++) u[q] = bin.charCodeAt(q); return u.buffer; };
  prefetch = fetch('slalom.glb').then((r) => { if (!r.ok) throw new Error('glb'); return r.arrayBuffer(); })
    .catch(() => fetch('slalom.glb.txt').then((r) => { if (!r.ok) throw new Error('txt'); return r.text(); }).then(b64))
    .catch(() => null);
}
async function loadModel() {
  let buf = prefetch ? await prefetch : null;
  if (buf) progress(100);
  else try { buf = (await fetchProgress('slalom.glb', 6.3e6)).buffer; } catch (e) { // hébergement sans .glb : version encodée en texte
    const txt = new TextDecoder().decode(await fetchProgress('slalom.glb.txt', 8.4e6));
    const bin = atob(txt.trim()), u = new Uint8Array(bin.length); for (let q = 0; q < bin.length; q++) u[q] = bin.charCodeAt(q); buf = u.buffer;
  }
  progress(100); ldLogo.classList.add('ready');
  try { await Promise.all(['700 40px "Slalom Display"', '700 40px "itc-avant-garde-gothic-pro"'].map((f) => document.fonts.load(f))); } catch (e) { /* polices de secours */ }
  loader.parse(buf, '', onModel, loadFailed);
}
function loadFailed() {
  pct.textContent = 'Le plan ne se charge pas. Vérifie ta connexion puis réessaie.';
  $('#load-retry').hidden = false;
}
function onModel(gltf) {
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.orig = o.material;
    trimFar(o.geometry, o.matrixWorld.elements);
    o.geometry.computeBoundsTree();
    meshes.push(o);
  });
  scene.add(gltf.scene);
  scene.updateMatrixWorld(true);
  dressClub();
  placeZones();
  applyNeon();
  flyTo(HOME, 0);
  ldBox.classList.add('done');
  loaded = true;
  if (pendingZone) { openZone(pendingZone); pendingZone = null; explore = true; }
  else if (!explore) startCinema(0); // à l'ouverture du plan, la visite guidée démarre toute seule
  else intro = { t0: performance.now(), ms: 3200 }; // « explorer librement » : la caméra descend en tournant
  if (explore && wide()) openLegend(true);
}
let started = false, loaded = false, pendingZone = null, explore = false;
function startModel() { if (started) return; started = true; loadModel().catch(loadFailed); }
$('#load-retry').addEventListener('click', () => { $('#load-retry').hidden = true; progress(0); started = false; startModel(); });

// ---------- sol ----------
const UP = new THREE.Vector3(0, 1, 0);
function floorAt(x, z) { // plus bas plan avec au moins 2 m libres au-dessus
  const r = new THREE.Raycaster(new THREE.Vector3(x, -2, z), UP, 0, 30);
  const hits = r.intersectObjects(meshes, false).map((h) => h.point.y);
  for (let i = 0; i < hits.length; i++) {
    const next = hits.slice(i + 1).find((y) => y > hits[i] + 0.05);
    if (next === undefined || next - hits[i] > 2) return hits[i];
  }
  return hits.length ? hits[0] : 0;
}

// ---------- mobilier VIP, file d'attente, style néon ----------
let vipLabels = [];
const MATS = {
  velvet: new THREE.MeshStandardMaterial({ color: 0x1b2552 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x111114 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x1b1d22 }),
};
let queueFx = null, overlay = null;
function dressClub() {
  const vipY = floorAt(57, -38.2);
  const vip = buildVip(vipY, MATS); scene.add(vip.group); vipLabels = vip.labels;
  queueFx = buildQueue(floorAt); scene.add(queueFx.group);
  buildSafe(vipY);
  buildBrand(floorAt(56.5, -28.2));
}
// le S Slalom en néon au milieu du dancefloor, et une brume de particules au-dessus de la piste
let brand = null;
function buildBrand(y) {
  const H = 5.2, cx = 56.5, cz = -28.3, g = new THREE.Group(); g.name = 'MARQUE';
  const area = (p) => Math.abs(p.reduce((a, [x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]; return a + x * z2 - x2 * z; }, 0));
  const polys = SLOGO.slice().sort((a, b) => area(b) - area(a));
  const toV2 = (p) => p.map(([x, z]) => new THREE.Vector2(cx + x * H, -(cz + z * H)));
  const shape = new THREE.Shape(toV2(polys[0])); polys.slice(1).forEach((p) => shape.holes.push(new THREE.Path(toV2(p))));
  const fillGeo = new THREE.ShapeGeometry(shape); fillGeo.rotateX(-Math.PI / 2);
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x2bd181, transparent: true, opacity: 0.05, depthWrite: false, toneMapped: false });
  const fill = new THREE.Mesh(fillGeo, fillMat); fill.position.y = y + 0.03; g.add(fill);
  const lineM = new THREE.LineBasicMaterial({ color: new THREE.Color(0x2bd181).multiplyScalar(1.8), transparent: true, toneMapped: false });
  for (const p of polys) {
    const pts = p.map(([x, z]) => new THREE.Vector3(cx + x * H, y + 0.05, cz + z * H));
    g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineM));
  }
  const N = SMALL ? 260 : 520, pos = new Float32Array(N * 3), base = [];
  for (let i = 0; i < N; i++) { const b = [44 + Math.random() * 22, y + 0.6 + Math.random() * 4.2, -34 + Math.random() * 13, Math.random() * 6.28]; base.push(b); pos.set(b.slice(0, 3), i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9fc4ff, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  g.add(dust); scene.add(g);
  brand = { fillMat, lineM, dust, base, pos, pg };
}
function updateBrand(t) {
  if (!brand) return;
  const beat = Math.pow((Math.sin(t * Math.PI * 2 * 2.05) + 1) / 2, 6); // pulsation au tempo (environ 123 bpm)
  brand.lineM.opacity = 0.65 + beat * 0.35; brand.fillMat.opacity = 0.035 + beat * 0.035;
  brand.dust.visible = mode !== '2d';
  for (let i = 0; i < brand.base.length; i++) { const b = brand.base[i]; brand.pos[i * 3] = b[0] + Math.sin(t * 0.13 + b[3]) * 0.6; brand.pos[i * 3 + 1] = b[1] + Math.sin(t * 0.21 + b[3] * 2) * 0.35; }
  brand.pg.attributes.position.needsUpdate = true;
}
// Safe zone : le couloir derrière la porte à côté des carrés n'existe pas dans la maquette, on le construit (plan BP)
function buildSafe(y) {
  const P = ZONES.find((z) => z.id === 'safe').area; // sud-ouest, sud-est, nord-est, nord-ouest
  const parts = [];
  const floor = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)))); floor.rotateX(-Math.PI / 2); floor.translate(0, y, 0);
  parts.push(new THREE.Mesh(floor, ink));
  const wall = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.BoxGeometry(L, 2.7, 0.15), ink);
    m.position.set((a[0] + b[0]) / 2, y + 1.35, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); return m;
  };
  parts.push(wall(P[0], P[1]), wall(P[1], P[2]), wall(P[2], P[3]));
  for (const m of parts) { scene.add(m); m.updateMatrixWorld(true); m.userData.orig = ink; m.geometry.computeBoundsTree(); meshes.push(m); }
}
const ink = new THREE.MeshStandardMaterial({ color: 0x0c0d13, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const neonTime = { value: 0 };
function neonMat(color) { // arêtes néon : une vague verte Slalom les parcourt de l'entrée vers la grande salle
  return new THREE.ShaderMaterial({
    uniforms: { uTime: neonTime, uColor: { value: color } }, toneMapped: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec3 vW;
      void main(){
        float cyc = mod(uTime, 10.0), sx = 104.0 - cyc * 10.0;
        float band = exp(-pow((vW.x - vW.z * 0.3 - sx) / 2.6, 2.0)) * step(cyc, 7.5);
        gl_FragColor = vec4(uColor + vec3(0.25, 1.35, 0.7) * band, 1.0);
      }`,
  });
}
const lineMat = neonMat(new THREE.Color(0x3f6dff).multiplyScalar(1.6));
const vipLineMat = neonMat(new THREE.Color(0x9db8ff).multiplyScalar(1.3));
const vipNeon = new THREE.MeshStandardMaterial({ color: 0x1b2552, emissive: 0x111a48, emissiveIntensity: 0.9, roughness: 0.85 });
function applyNeon() { // maquette noire, arêtes néon bleues, canapés VIP en bleu nuit
  const edges = new THREE.Group(); edges.name = 'NEON';
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const inFumoir = (q) => q.x > 39.3 && q.x < 45.4 && q.z > -39.4 && q.z < -30.9;
  for (const m of meshes) {
    let geo = new THREE.EdgesGeometry(m.geometry, 55); // seulement les vraies arêtes : surfaces lisses
    const mat = m.userData.orig, glass = mat && (mat.transparent || mat.opacity < 0.99 || /glass|verre|vitre|translucent|mirror|^Matière(1|2|3|30)$/i.test(mat.name || ''));
    if (glass) { // pas de lignes sur les vitres du fumoir
      const p = geo.attributes.position, keep = [];
      for (let i = 0; i < p.count; i += 2) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); w.fromBufferAttribute(p, i + 1).applyMatrix4(m.matrixWorld);
        if (inFumoir(v) && inFumoir(w)) continue;
        keep.push(p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1));
      }
      geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
    }
    const e = new THREE.LineSegments(geo, lineMat);
    e.matrixAutoUpdate = false; e.matrix.copy(m.matrixWorld); edges.add(e);
    m.material = ink;
  }
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || !o.userData.vip) return;
    o.material = vipNeon;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), vipLineMat);
    e.matrixAutoUpdate = false; e.matrix.copy(o.matrixWorld); edges.add(e);
  });
  scene.add(edges);
}


// ---------- étiquettes : aucune par défaut, seulement ce qu'on choisit dans la légende ----------
const pins = $('#pins');
const HOME = { pos: new THREE.Vector3(74, 32, 8), target: new THREE.Vector3(59, 4, -22) };
const PLAN2D = { pos: new THREE.Vector3(62, 300, -18.9), target: new THREE.Vector3(62, 0, -19), fov: FOV['2d'] };
function makePin(label, cls, onClick) {
  const b = document.createElement('button'); b.className = 'pin ' + cls; b.type = 'button';
  b.innerHTML = `<span class="dot"></span><span class="lbl">${esc(label)}</span>`; b.setAttribute('aria-label', label);
  b.addEventListener('click', (ev) => { ev.stopPropagation(); onClick(); });
  pins.appendChild(b); return b;
}
const minis = [], helpPins = [];
let floorY = 0;
function placeZones() {
  const vipY = floorAt(57, -38.2);
  ZONES.forEach((z) => {
    if (z.groundAt) z.ground = floorAt(z.groundAt[0], z.groundAt[1]);
    z.y = z.ground ?? (z.level === 'vip' ? vipY : floorAt(z.x, z.z));
    z.areaY = z.ground ?? (z.level === 'vip' ? vipY : z.y);
    z.prio = PRIORITY.includes(z.id) ? PRIORITY.indexOf(z.id) : 20;
    z.el = makePin(z.short, z.mini ? 'mini sub' : '', () => openZone(z.id));
  });
  vipLabels.forEach((l) => minis.push({ ...l, el: makePin(l.name, 'mini', () => openZone('vip')) }));
  HELP.forEach((h) => { h.y = floorAt(h.x, h.z); h.el = makePin('+', 'aide', () => openHelp(h)); h.el.setAttribute('aria-label', "Point d'aide · " + h.name); helpPins.push(h); });
  overlay = buildOverlays(ZONES, HELP, (h) => h.y); scene.add(overlay.group);
  const df = ZONES.find((z) => z.id === 'dancefloor');
  HOME.pos.set(81, df.y + 34, 21); HOME.target.set(62, df.y - 1, -14);
  if (SMALL) { HOME.pos.set(84, df.y + 96, 36); HOME.target.set(64, df.y - 1, -16); }
  floorY = df.y;
}
const tmp = new THREE.Vector3();
function placePin(el, x, y, z) {
  tmp.set(x, y, z).project(camera);
  const vis = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1;
  const sx = (tmp.x * 0.5 + 0.5) * SW, sy = (-tmp.y * 0.5 + 0.5) * SH;
  el.style.transform = `translate(${sx}px, ${sy}px)`;
  return { x: sx, y: sy, vis };
}
function show(el, on) { el.style.opacity = on ? 1 : 0; el.style.pointerEvents = on ? 'auto' : 'none'; }
// quand deux étiquettes se chevauchent, la moins importante se réduit à son point
const sizes = new WeakMap();
document.fonts?.addEventListener?.('loadingdone', () => { pins.querySelectorAll('.pin').forEach((p) => sizes.delete(p)); });
function declutter(list, pre) {
  list.sort((a, b) => a.prio - b.prio);
  const taken = pre.slice(); // les « + » des points d'aide passent devant les noms
  for (const p of list) {
    let s = sizes.get(p.el);
    if (!s) { const l = p.el.querySelector('.lbl'); s = { w: l.offsetWidth, h: l.offsetHeight }; if (s.w) sizes.set(p.el, s); }
    const r = [p.x - s.w / 2 - 4, p.y - s.h - 20, p.x + s.w / 2 + 4, p.y + 2];
    const hit = taken.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    p.el.classList.toggle('compact', hit);
    if (!hit) taken.push(r);
  }
}
const isWc = (id) => id === 'toilettes' || (id || '').startsWith('wc-');
let focusCat = null, hover = null, current = null;
const helpOn = () => current === 'aide' || (current || '').startsWith('aide:') || !!(focusCat && focusCat.help);
function wanted(z) { // une étiquette n'apparaît que si on l'a demandée
  if (z.id === current || z.id === hover) return true;
  if (current === 'bars' && BARS.sub.includes(z.id)) return true;
  if (current === 'aide' && z.id === 'safe') return true;
  if (z.mini) return isWc(current) || focusCat?.key === 'toilettes';
  return !!(focusCat && (focusCat.ids || []).includes(z.id));
}
function updatePins() {
  if (tour) return; // pendant l'enchaînement de plans : aucun texte sur le plan
  const list = [], pre = [];
  helpPins.forEach((h) => {
    const p = placePin(h.el, h.x, h.y + 2.6, h.z), on = p.vis && helpOn();
    show(h.el, on); h.el.classList.toggle('on', current === 'aide:' + h.name);
    if (on) pre.push([p.x - 17, p.y - 30, p.x + 17, p.y + 4]);
  });
  ZONES.forEach((z) => {
    if (!z.el) return;
    const p = placePin(z.el, z.x, z.y + 1.4, z.z), on = p.vis && wanted(z);
    show(z.el, on);
    const hl = z.id === current || z.id === hover || (current === 'bars' && BARS.sub.includes(z.id));
    z.el.classList.toggle('on', hl);
    if (on) list.push({ el: z.el, x: p.x, y: p.y, prio: hl ? -1 : z.prio });
  });
  minis.forEach((m) => {
    const p = placePin(m.el, m.x, m.y, m.z), on = p.vis && current === 'vip'; show(m.el, on);
    if (on) list.push({ el: m.el, x: p.x, y: p.y, prio: 30 });
  });
  declutter(list, pre);
}

// ---------- caméra : chaque endroit est filmé depuis l'endroit d'où on le regarde vraiment ----------
// [direction horizontale vers la caméra (x, z), distance au sol, hauteur]
const VIEWS = {
  entree: [[0.12, 1], 15, 12],          // depuis la rue, face à la façade et aux files
  vestiaire: [[-1, 0.35], 9, 10.5],        // depuis le couloir d'entrée, face au comptoir
  'bar-cocktails': [[-0.75, 0.65], 9, 7.5], // depuis la salle, en arrivant
  dancefloor: [[0.6, -0.8], 13, 14],    // de haut, depuis le bar central, vers la scène
  scene: [[0, -1], 9, 5.5],             // depuis le dancefloor, face aux artistes
  regie: [[0.45, -0.9], 7, 5.5],        // depuis le dancefloor
  'bar-central': [[0.08, 1], 9, 6],     // côté clients, depuis le dancefloor
  'bar-vip': [[1, 0.35], 9, 9.5],         // depuis les carrés
  vip: [[0, 1], 11, 10],                // depuis la salle, vers les hublots
  safe: [[-0.2, 1], 14, 17],           // au-dessus du couloir
  fumoir: [[1, 0.2], 10, 11.5],             // depuis la salle, à travers les vitres
  toilettes: [[1, 0.1], 10, 12.5],          // depuis la salle, face aux trois zones
  'wc-h': [[1, 0], 5, 6], 'wc-ng': [[1, 0], 5, 6], 'wc-f': [[1, 0], 5, 6],
};
let fly = null, intro = null, sway = null;
function flyTo(view, ms = 1200) {
  sway = null; intro = null;
  const fov = view.fov ?? FOV[mode];
  if (!ms) { camera.position.copy(view.pos); controls.target.copy(view.target); camera.fov = fov; camera.updateProjectionMatrix(); controls.update(); return; }
  fly = { t0: performance.now(), ms, p0: camera.position.clone(), t0v: controls.target.clone(), f0: camera.fov, view, fov };
}
function zoneView(z) {
  const target = new THREE.Vector3(z.x, z.y + 0.8, z.z), k = SMALL ? 1.3 : 1;
  if (mode === '2d') return { target, pos: target.clone().add(up2d()).add(new THREE.Vector3(0, (z.mini ? 110 : 150) * k, 0)) };
  const [[dx, dz], d, h] = VIEWS[z.id] || [[0.42, 0.9], 13, 10], n = Math.hypot(dx, dz);
  return { target, pos: target.clone().add(new THREE.Vector3(dx / n * d * k, h * k, dz / n * d * k)) };
}
function frame(points) { // cadre un ensemble de points
  const c = new THREE.Vector3(); points.forEach((p) => c.add(p)); c.divideScalar(points.length);
  let r = 0; points.forEach((p) => { r = Math.max(r, Math.hypot(p.x - c.x, p.z - c.z)); });
  const d = Math.max(15, r * 2.4) * (SMALL ? 1.5 : 1);
  if (mode === '2d') { flyTo({ target: c, pos: c.clone().add(up2d()).add(new THREE.Vector3(0, d * 7, 0)) }); return; }
  flyTo({ target: c, pos: c.clone().add(new THREE.Vector3(5, 12, 11).normalize().multiplyScalar(d)) });
}
const V = (o) => new THREE.Vector3(o.x, o.y ?? 0, o.z);
function clubView() { // la grande salle, le lounge, le fumoir, les toilettes et la safe zone (sans la rue ni le couloir d'entrée)
  const target = new THREE.Vector3(60, floorY, -31.5), k = SMALL ? (portrait() ? 2.1 : 1.4) : 1;
  return { target, pos: target.clone().add(new THREE.Vector3(14, 30, 26).multiplyScalar(k)) };
}
// Vue 2D : le club (rue comprise) remplit l'écran ; sur un écran en hauteur, le plan pivote (entrée en bas, grande salle en haut)
const CLUB = { x0: 38.5, x1: 94, z0: -43.4, z1: 1.2 };
const portrait = () => SW / SH < 0.85;
let ori2d = null; // décalage minuscule de la caméra : fixe le haut de l'écran en vue 2D (le haut = le côté opposé)
const up2d = () => (ori2d ? ori2d.clone() : portrait() ? new THREE.Vector3(0.01, 0, 0) : new THREE.Vector3(0, 0, 0.01));
function fit2D() {
  ori2d = null;
  const w = CLUB.x1 - CLUB.x0, h = CLUB.z1 - CLUB.z0, [sw, sh] = portrait() ? [h, w] : [w, h];
  const k = 2 * Math.tan(THREE.MathUtils.degToRad(FOV['2d'] / 2)), d = Math.max(sh / k, sw / (k * SW / SH)) * 1.07;
  PLAN2D.target.set((CLUB.x0 + CLUB.x1) / 2, floorY, (CLUB.z0 + CLUB.z1) / 2);
  PLAN2D.pos.copy(PLAN2D.target).add(up2d()).add(new THREE.Vector3(0, d, 0));
}

// ---------- panneau d'info ----------
const sheet = $('#sheet');
function sheetOpen(html) {
  sheet.classList.remove('peek');
  sheet.innerHTML = `<button class="x" type="button" aria-label="Fermer">×</button>${html}`;
  sheet.classList.remove('open'); void sheet.offsetWidth; sheet.classList.add('open'); sheet.scrollTop = 0;
  document.body.classList.add('sheet-open');
}
sheet.addEventListener('click', (e) => {
  const t = e.target.closest('button, a'); if (!t) return;
  if (t.classList.contains('x')) closeZone();
  else if (t.dataset.go) openZone(t.dataset.go);
  else if (t.dataset.help) openHelp(HELP[+t.dataset.help]);
});
function openHelp(h) {
  stopCinema(); current = 'aide:' + h.name; idle = 0;
  sheetOpen(`<p class="tag">Point d'aide</p><h2>${esc(h.name)}</h2><p>${esc(HELP_ZONE.text)}</p>
    <button class="btn ghost" type="button" data-go="aide">Voir tous les points d'aide</button>`);
  const t = new THREE.Vector3(h.x, h.y + 0.8, h.z);
  flyTo(mode === '2d' ? { target: t, pos: t.clone().add(up2d()).add(new THREE.Vector3(0, 120, 0)) } : { target: t, pos: t.clone().add(new THREE.Vector3(4, 9, 8).multiplyScalar(SMALL ? 1.3 : 1)) });
}
function zoneSheet(z) {
  const facts = (z.facts || []).map(([k, v]) => `<div class="fact"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
  const lanes = z.lanes ? `<div class="lanes">${z.lanes.map(([n, tx, c]) => `<div class="lane" style="--c:${c}"><b>${esc(n)}</b><span>${esc(tx)}</span></div>`).join('')}</div>` : '';
  const steps = z.steps ? `<p class="sub-t">À la porte</p><ol class="steps">${z.steps.map(([k, n, tx]) => `<li><i>${esc(k)}</i><div><b>${esc(n)}</b><span>${esc(tx)}</span></div></li>`).join('')}</ol>` : '';
  const carres = z.carres ? `<div class="carres">${z.carres.map(([n, c, m]) => `<div class="carre"><b>${esc(n)}</b><span>${esc(c)}</span><em>${esc(m)}</em></div>`).join('')}</div>
    <a class="btn" href="${LINKS.privatisation}" target="_blank" rel="noopener">Réserver un carré ↗</a>` : '';
  const sub = z.sub ? `<div class="sublist">${z.sub.map((sid) => { const q = ZONES.find((x) => x.id === sid); return `<button type="button" data-go="${sid}"><i></i>${esc(q.name)}</button>`; }).join('')}</div>` : '';
  const back = z.parent ? `<button class="btn ghost" type="button" data-go="${z.parent}">← Toutes les toilettes</button>` : '';
  const ticket = z.id === 'entree' ? `<a class="btn" href="${LINKS.door}" target="_blank" rel="noopener">Acheter mon billet ↗</a>` : '';
  const menu = z.menu ? `<button class="btn menu-btn" type="button" data-menu="${z.menu}"><span class="mb-ico">▤</span>Voir la carte<small>${MENUS[z.menu].pages.length} pages</small></button>` : '';
  return `<p class="tag">${esc(z.tag)}</p><h2>${esc(z.name)}</h2><p>${esc(z.text)}</p>${ticket}${menu}${sub}${lanes}${steps}${facts}${carres}${back}`;
}
function focusZone(id) { // caméra sur la zone, sans ouvrir la fiche
  const z = ZONES.find((q) => q.id === id); if (!z || z.y === undefined) return null;
  current = id; idle = 0; flyTo(zoneView(z), tour ? 1300 : 1200);
  return z;
}
function openZone(id, fromLegend) {
  idle = 0;
  if (!fromLegend) { stopCinema(); if (focusCat && !(focusCat.ids || []).includes(id) && !(focusCat.help && id === 'aide')) clearFocus(); }
  if (id === 'aide') {
    current = 'aide';
    sheetOpen(`<p class="tag">${esc(HELP_ZONE.tag)}</p><h2>${esc(HELP_ZONE.name)}</h2><p>${esc(HELP_ZONE.text)}</p>
      <div class="sublist">${HELP.map((h, i) => `<button type="button" data-help="${i}"><i class="s-aide">+</i>${esc(h.name)}</button>`).join('')}</div>
      <button class="btn ghost" type="button" data-go="safe">La safe zone</button>`);
    frame(HELP.map(V));
    return;
  }
  if (id === 'bars') {
    current = 'bars';
    sheetOpen(`<p class="tag">${esc(BARS.tag)}</p><h2>${esc(BARS.name)}</h2><p>${esc(BARS.text)}</p>
      <div class="sublist">${BARS.sub.map((sid) => `<button type="button" data-go="${sid}"><i></i>${esc(ZONES.find((x) => x.id === sid).name)}</button>`).join('')}</div>
      <button class="btn menu-btn" type="button" data-menu="rond"><span class="mb-ico">▤</span>Carte · cocktails<small>${MENUS.rond.pages.length} pages</small></button>
      <button class="btn menu-btn" type="button" data-menu="central"><span class="mb-ico">▤</span>Carte · central et VIP<small>${MENUS.central.pages.length} pages</small></button>`);
    frame(BARS.sub.map((sid) => V(ZONES.find((x) => x.id === sid))));
    return;
  }
  const z = focusZone(id); if (!z) return;
  sheetOpen(zoneSheet(z));
}
function closeZone() { current = null; sheet.classList.remove('open'); document.body.classList.remove('sheet-open'); }

// ---------- vues : d'ensemble (3D) ou plan 2D ----------
let mode = 'plan';
function setMode(m, silent) {
  if (m === mode && !silent) return;
  mode = m; document.body.dataset.mode = m; document.body.classList.remove('used');
  document.querySelectorAll('.mode button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
  setControls(m); setHint();
  if (m === '2d') fit2D();
  if (!silent) flyTo(m === '2d' ? PLAN2D : HOME, 1400);
}
document.querySelectorAll('.mode button').forEach((b) => b.addEventListener('click', () => { stopCinema(); closeZone(); clearFocus(); setMode(b.dataset.mode); }));
const HINTS = {
  plan: TOUCH ? '1 doigt : tourner · 2 doigts : déplacer et zoomer' : 'Clic gauche pour tourner · Maj + clic ou clic droit pour te déplacer · molette pour zoomer · la légende affiche chaque endroit',
  '2d': TOUCH ? 'Glisse pour te déplacer · pince pour zoomer' : 'Glisse pour te déplacer · molette pour zoomer · la légende affiche chaque endroit',
};
function setHint() { $('#hint').textContent = HINTS[mode]; }

// ---------- cartes des bars ----------
const mv = $('#menu-viewer'), track = mv.querySelector('.mv-track'), dots = mv.querySelector('.mv-dots');
let mvPages = [], mvReturn = null;
function openMenu(k) {
  const m = MENUS[k]; if (!m) return;
  pauseTour(); mvReturn = document.activeElement;
  mvPages = m.pages;
  mv.querySelector('.mv-title').textContent = m.name;
  track.innerHTML = m.pages.map(([f, t]) => `<figure><img src="cartes/${f}.webp" alt="${esc(m.name)} — ${esc(t)}" loading="lazy" decoding="async"><figcaption>${esc(t)}</figcaption></figure>`).join('');
  dots.innerHTML = m.pages.map(([, t], i) => `<button type="button" aria-label="${esc(t)}" data-i="${i}"></button>`).join('');
  mv.hidden = false; track.scrollTo({ left: 0 }); markDot(0);
  requestAnimationFrame(() => { mv.classList.add('open'); mv.querySelector('.mv-close').focus(); });
}
function closeMenu() { mv.classList.remove('open'); setTimeout(() => { mv.hidden = true; mvReturn?.focus?.(); }, 250); }
function pageIdx() { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); }
function goPage(i) { i = Math.max(0, Math.min(mvPages.length - 1, i)); track.children[i]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); markDot(i); }
function markDot(i) {
  dots.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
  mv.querySelector('.mv-page').textContent = mvPages[i] ? `${mvPages[i][1]} · ${i + 1}/${mvPages.length}` : '';
  mv.querySelector('.mv-prev').disabled = i <= 0; mv.querySelector('.mv-next').disabled = i >= mvPages.length - 1;
}
track.addEventListener('scroll', () => markDot(pageIdx()), { passive: true });
mv.querySelector('.mv-prev').onclick = () => goPage(pageIdx() - 1);
mv.querySelector('.mv-next').onclick = () => goPage(pageIdx() + 1);
mv.querySelector('.mv-close').onclick = closeMenu;
dots.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) goPage(+b.dataset.i); });
mv.addEventListener('click', (e) => { if (e.target === mv) closeMenu(); });

// ---------- légende : on clique sur ce qu'on veut afficher ----------
const legend = $('#legend');
// pictogrammes au trait, même famille pour toute la légende
const ICONS = {
  help: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  entree: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M3 12h11"/><path d="M10 8l4 4-4 4"/>',
  vestiaire: '<path d="M10 6a2 2 0 1 1 2.6 1.9c-.4.1-.6.5-.6.9V10"/><path d="M12 10l8.4 6.3c.8.6.4 1.7-.6 1.7H4.2c-1 0-1.4-1.1-.6-1.7z"/>',
  bar: '<path d="M5 4h14l-7 8z"/><path d="M12 12v7"/><path d="M8 20h8"/><path d="M15 7.5h.01"/>',
  scene: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  fumoir: '<rect x="2.5" y="14" width="13.5" height="3.5" rx=".6"/><path d="M12.5 14v3.5"/><path d="M19 14v3.5"/><path d="M21.5 14v3.5"/><path d="M18.5 11.5c0-1.3 1.8-1.5 1.8-3s-1.8-1.7-1.8-3"/>',
  toilettes: '<circle cx="7" cy="4.5" r="1.5"/><path d="M5 8.5h4l.5 6H8.3V20H5.7v-5.5H4.5z"/><circle cx="17" cy="4.5" r="1.5"/><path d="M15.2 8.5h3.6l1.7 7h-2V20h-1.8v-4.5h-2z"/><path d="M12 3v18"/>',
};
const svg = (d, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
legend.querySelector('.lg-cats').innerHTML = LEGEND.map((l) => `<button type="button" data-cat="${l.key}">${svg(ICONS[l.key] || '')}<span>${esc(l.name)}</span>${svg('<path d="M9 6l6 6-6 6"/>', 'lg-go')}</button>`).join('');
function clearFocus() { clearHL(); focusCat = null; legend.querySelectorAll('[data-cat]').forEach((x) => x.classList.remove('on')); legend.classList.remove('filtering'); }
function openLegend(o) { legend.classList.toggle('open', o); legend.querySelector('.lg-toggle').setAttribute('aria-expanded', o); }
legend.querySelector('.lg-cats').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cat]'); if (!b) return;
  const l = LEGEND.find((x) => x.key === b.dataset.cat);
  stopCinema();
  if (!wide()) openLegend(false); // sur téléphone, la légende se replie pour laisser voir le plan
  if (focusCat === l) { clearFocus(); closeZone(); fit2D(); flyTo(PLAN2D, 1200); return; }
  focusCat = l;
  legend.querySelectorAll('[data-cat]').forEach((x) => x.classList.toggle('on', x.dataset.cat === l.key));
  legend.classList.add('filtering');
  if (mode !== '2d') setMode('2d', true);
  openZone(l.open, true);
  if (!wide()) sheet.classList.add('peek'); // sur téléphone, fiche compacte : le plan reste visible
  focus2D(l.key);
});

// ---------- légende → plan 2D : cadrage et mise en avant animée de chaque endroit ----------
// box = zone à cadrer [x min, x max, z min, z max] ; up = direction du haut de l'écran (sinon la plus adaptée à l'écran)
const FOCUS2D = {
  entree: { box: [70, 95, -9, 3], ids: ['entree'] },                                   // l'entrée et ses deux files
  vestiaire: { box: [70.5, 81.5, -15.5, -4.5], up: [1, 0], ids: ['vestiaire'] },       // de face : le comptoir vu depuis le couloir
  bar: { box: [46, 70.5, -39.5, -20.5], ids: ['bar-cocktails', 'bar-central', 'bar-vip'] },
  scene: { box: [49, 66.5, -33, -19.5], ids: ['scene'] },
  fumoir: { box: [36.5, 50.5, -41.5, -28.5], ids: ['fumoir'] },
  toilettes: { box: [37, 48, -33.5, -19.5], ids: ['wc-h', 'wc-ng', 'wc-f'] },
  help: { box: [CLUB.x0, CLUB.x1, CLUB.z0, CLUB.z1], ids: [] },
};
let hl = null;
const hlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2bd181).multiplyScalar(1.5), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
function outline(z) { // contour épais posé au sol, centré sur la zone
  const pts = z.circle ? Array.from({ length: 48 }, (_, i) => [z.circle[0] + Math.cos(i / 48 * Math.PI * 2) * z.circle[2], z.circle[1] + Math.sin(i / 48 * Math.PI * 2) * z.circle[2]]) : z.area;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const g = new THREE.Group(); g.position.set(cx, (z.areaY ?? z.y) + 0.12, cz);
  const W = 0.24;
  pts.forEach(([x, zz], i) => {
    const [x2, z2] = pts[(i + 1) % pts.length], L = Math.hypot(x2 - x, z2 - zz);
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(L + W, W), hlMat); seg.rotation.order = 'YXZ';
    seg.rotation.set(-Math.PI / 2, -Math.atan2(z2 - zz, x2 - x), 0); seg.position.set((x + x2) / 2 - cx, 0, (zz + z2) / 2 - cz); g.add(seg);
  });
  g.children.forEach((m) => { m.renderOrder = 20; });
  return g;
}
function clearHL() { if (hl) { scene.remove(hl.group); hl = null; } }
function focus2D(key) {
  clearHL();
  const f = FOCUS2D[key]; if (!f) return;
  const [x0, x1, z0, z1] = f.box, bw = x1 - x0, bh = z1 - z0;
  // place disponible à côté de la fiche (à droite sur ordinateur, en bas sur téléphone)
  const effW = wide() ? SW - 410 : SW - 24, effH = wide() ? SH - 130 : SH * 0.62 - 110, asp = effW / effH;
  let up = f.up;
  if (!up) up = (bw >= bh) === (asp >= 1) ? [0, -1] : [-1, 0];
  const vert = up[0] ? bw : bh, horiz = up[0] ? bh : bw;
  const k = 2 * Math.tan(THREE.MathUtils.degToRad(FOV['2d'] / 2)), d = Math.max(vert / k / (effH / SH), horiz / (k * asp) / (effH / SH)) * 1.12;
  ori2d = new THREE.Vector3(-up[0] * 0.01, 0, -up[1] * 0.01);
  const target = new THREE.Vector3((x0 + x1) / 2, floorY, (z0 + z1) / 2);
  flyTo({ target, pos: target.clone().add(ori2d).add(new THREE.Vector3(0, d, 0)), fov: FOV['2d'] }, 1500);
  // mise en avant : contour qui pulse et onde qui s'élargit
  const group = new THREE.Group(), items = [];
  for (const id of f.ids) {
    const z = ZONES.find((q) => q.id === id); if (!z || (!z.area && !z.circle)) continue;
    const main = outline(z), wave = outline(z);
    wave.children.forEach((m) => { m.material = hlMat.clone(); });
    group.add(main, wave); items.push({ main, wave });
  }
  scene.add(group); hl = { group, items, t0: performance.now() };
}
function updateHL(now) {
  if (!hl) return;
  const s = (now - hl.t0) / 1000, appear = Math.min(1, s / 0.6);
  hlMat.opacity = appear * (0.75 + Math.sin(s * 3.2) * 0.25);
  for (const it of hl.items) {
    it.main.scale.setScalar(0.6 + 0.4 * (1 - Math.pow(1 - appear, 3)));
    const u = (s * 0.7) % 1; it.wave.scale.setScalar(1 + u * 0.35); it.wave.children[0].material.opacity = appear * (1 - u) * 0.6;
    it.wave.children.forEach((m) => { m.material.opacity = appear * (1 - u) * 0.6; });
  }
}
legend.querySelector('.lg-toggle').addEventListener('click', () => {
  const o = !legend.classList.contains('open'); openLegend(o);
  if (o && !wide() && sheet.classList.contains('open')) closeZone(); // sur téléphone, la légende ne passe pas sous la fiche
});
if (wide()) openLegend(true);

// ---------- par défaut : enchaînement de plans sur chaque endroit, avec ses infos ----------
let tour = null;
const tourbar = $('#tourbar');
function tourGo(i) {
  if (!tour) return;
  tour.i = (i + TOUR.length) % TOUR.length; tour.t = 0; tour.shot = null;
  const s = TOUR[tour.i];
  tour.dur = s.end ? 7 : Math.min(7, Math.max(4.5, 2.5 + s.text.length / 40)); // plans courts : on enchaîne
  sheet.classList.remove('open'); document.body.classList.remove('sheet-open');
  tourbar.querySelector('.tb-step').textContent = `${tour.i + 1} / ${TOUR.length}`;
  tourbar.querySelector('.tb-name').textContent = s.title;
  tourbar.querySelector('.tb-text').textContent = s.text;
  tourbar.querySelector('.tb-end').hidden = !s.end;
  tourbar.querySelector('.tb-more').hidden = !!s.end;
  tourbar.classList.remove('swap'); void tourbar.offsetWidth; tourbar.classList.add('swap');
  if (s.id === 'aide') { current = 'aide'; frame(HELP.map(V)); }
  else if (s.end) { current = null; flyTo(clubView(), 1600); } // plan large sur le club, sans l'entrée
  else focusZone(s.id);
}
function startCinema(i = 0) {
  if (!loaded) return;
  if (mode !== 'plan') setMode('plan', true);
  clearFocus(); closeZone(); idle = 0;
  tour = { i: 0, t: 0, paused: false }; document.body.classList.add('touring'); tourbar.hidden = false;
  if (!wide()) openLegend(false);
  setPlay(false); tourGo(i);
}
function stopCinema() {
  if (!tour) return;
  tour = null; sway = null; document.body.classList.remove('touring'); tourbar.hidden = true;
  if (!sheet.classList.contains('open')) current = null; // l'endroit montré par la visite n'est pas une sélection
}
function setPlay(paused) { const b = tourbar.querySelector('.tb-play'); b.innerHTML = paused ? '▶' : '❚❚'; b.setAttribute('aria-label', paused ? 'Reprendre' : 'Pause'); }
function pauseTour() { if (tour && !tour.paused) { tour.paused = true; setPlay(true); } }
$('#tour-btn').addEventListener('click', () => startCinema(0));
tourbar.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !tour) return;
  if (b.classList.contains('tb-prev')) tourGo(tour.i - 1);
  else if (b.classList.contains('tb-next')) tourGo(tour.i + 1);
  else if (b.classList.contains('tb-stop') || b.classList.contains('tb-free')) { stopCinema(); closeZone(); document.body.classList.remove('used'); if (wide()) openLegend(true); }
  else if (b.classList.contains('tb-play')) { tour.paused = !tour.paused; setPlay(tour.paused); }
  else if (b.classList.contains('tb-more')) { pauseTour(); openZone(TOUR[tour.i].id, true); } // la fiche complète, la visite reste en pause
});
function tourTick(dt) {
  if (!tour) return;
  if (!tour.paused && !sheet.classList.contains('open')) tour.t += dt;
  tourbar.querySelector('.tb-bar i').style.width = Math.min(100, tour.t / tour.dur * 100) + '%';
  if (tour.t >= tour.dur) tourGo(tour.i + 1); // la dernière étape repart au début
}

// ---------- interactions sur le plan ----------
let downAt = null, idle = 0;
function interrupt() { idle = 0; sway = null; intro = null; stopCinema(); document.body.classList.add('used'); }
controls.addEventListener('start', interrupt);
stage.addEventListener('wheel', (e) => { if (e.target === renderer.domElement) { interrupt(); fly = null; } }, { capture: true, passive: true });
const picker = new THREE.Raycaster(), ndc = new THREE.Vector2();
function zoneAt(e) {
  if (!overlay) return null;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  picker.setFromCamera(ndc, camera); return overlay.pickZone(picker);
}
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; idle = 0; });
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons || tour) return;
  hover = zoneAt(e); renderer.domElement.style.cursor = hover ? 'pointer' : '';
});
renderer.domElement.addEventListener('pointerleave', () => { hover = null; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
  const id = zoneAt(e); if (id) openZone(id);
});
addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if (!mv.hidden) { if (e.key === 'Escape') closeMenu(); if (e.key === 'ArrowRight') goPage(pageIdx() + 1); if (e.key === 'ArrowLeft') goPage(pageIdx() - 1); return; }
  if ($('#maps').hidden || e.key !== 'Escape') return;
  if (sheet.classList.contains('open')) closeZone(); else stopCinema();
});

// ---------- le plan reste visible à côté de la fiche ou des infos ----------
const shift = { x: 0, y: 0 };
function viewShift() {
  let x = 0, y = 0;
  if (sheet.classList.contains('open')) { if (wide()) x = (sheet.offsetWidth + 14) / 2; else y = Math.min(sheet.offsetHeight, SH * 0.72) / 2; }
  else if (!tourbar.hidden) y = (tourbar.offsetHeight + 20) / 2 * (wide() ? 0.7 : 1);
  shift.x += (x - shift.x) * 0.12; shift.y += (y - shift.y) * 0.12;
  if (Math.abs(shift.x) > 0.5 || Math.abs(shift.y) > 0.5) camera.setViewOffset(SW, SH, shift.x, shift.y, SW, SH);
  else if (camera.view && camera.view.enabled) camera.clearViewOffset();
}

// ---------- boucle ----------
let last = performance.now(), last0 = last, t = 0;
renderer.setAnimationLoop(() => {
  if ($('#maps').hidden || !loaded) return;
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  queueFx.update(t);
  overlay.update(t, helpOn(), !!(focusCat && !focusCat.help));
  updateHL(now); updateBrand(t); neonTime.value = t;
  tourTick(Math.min(0.5, (now - last0) / 1000)); last0 = now;
  if (intro) {
    const k = Math.min(1, (now - intro.t0) / intro.ms), e = 1 - Math.pow(1 - k, 3);
    const R = HOME.pos.clone().sub(HOME.target).applyAxisAngle(UP, (1 - e) * 0.35).multiplyScalar(1 + (1 - e) * 1.1);
    camera.position.copy(HOME.target).add(R); controls.target.copy(HOME.target);
    if (k >= 1) intro = null;
  }
  idle += dt;
  if (!tour && !intro && !fly && mode === 'plan' && !current && !focusCat && mv.hidden && idle > 45) startCinema(0); // sans action, le plan repart tout seul
  if (fly) {
    const k = Math.min(1, (now - fly.t0) / fly.ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    camera.position.lerpVectors(fly.p0, fly.view.pos, e); controls.target.lerpVectors(fly.t0v, fly.view.target, e);
    if (fly.f0 !== fly.fov) { camera.fov = fly.f0 + (fly.fov - fly.f0) * e; camera.updateProjectionMatrix(); }
    if (k >= 1) fly = null;
  } else if (tour && !tour.paused && !intro) { // plan lent : léger travelling avant et petit balancement
    if (!tour.shot) tour.shot = { off: camera.position.clone().sub(controls.target), target: controls.target.clone(), t0: t };
    const k = t - tour.shot.t0, off = tour.shot.off.clone().multiplyScalar(1 - Math.min(0.14, k * 0.012)).applyAxisAngle(UP, Math.sin(k * 0.3) * 0.07);
    camera.position.copy(tour.shot.target).add(off); controls.target.copy(tour.shot.target);
  } else if (!tour && !intro && mode === 'plan' && !current && !focusCat && idle > 8) { // au repos : petit balancement gauche-droite
    if (!sway) sway = { off: camera.position.clone().sub(controls.target), t0: t, target: controls.target.clone() };
    camera.position.copy(sway.target).add(sway.off.clone().applyAxisAngle(UP, Math.sin((t - sway.t0) * 0.45) * 0.16)); controls.target.copy(sway.target);
  } else sway = null;
  controls.update();
  SW = stage.clientWidth; SH = stage.clientHeight;
  viewShift();
  updatePins();
  composer.render();
});

// ---------- billetterie : liste officielle Shotgun (widget), la liste du site sert de secours ----------
let sgLoaded = false;
function loadShotgun() {
  if (sgLoaded) return; sgLoaded = true;
  window.__shotgun = { 'events-listing': { organizerId: 174513, layout: 'shotgun', showEventTags: true, showEventState: true } };
  const host = $('#shotgun-events-listing'), wrap = $('#sg-wrap'), fallback = $('#ev-all');
  const shown = () => host.childElementCount > 0 || (host.shadowRoot && host.shadowRoot.childElementCount > 0);
  const sc = document.createElement('script'); sc.src = 'https://widgets.shotgun.live/events-listing.js'; sc.async = true;
  sc.onerror = () => { wrap.hidden = true; };
  document.head.appendChild(sc);
  let n = 0;
  const check = setInterval(() => {
    if (shown()) { wrap.hidden = false; wrap.classList.add('ready'); fallback.hidden = true; clearInterval(check); }
    else if (++n > 30) { wrap.hidden = true; clearInterval(check); } // rien après 15 s : on garde la liste du site
  }, 500);
}

// ---------- onglets ----------
const TABS = ['accueil', 'maps', 'billets', 'infos', 'contact'];
function showTab(id) {
  document.querySelectorAll('.tab').forEach((x) => { x.hidden = x.id !== id; });
  document.querySelectorAll('nav.tabs a').forEach((x) => x.setAttribute('aria-current', x.hash === '#' + id ? 'page' : 'false'));
  document.body.dataset.tab = id;
  if (id === 'billets') loadShotgun();
  if (id === 'maps') { startModel(); resize(); setHint(); if (loaded && !explore && !tour) startCinema(0); } // ouvrir le plan = la visite guidée démarre
  else { stopCinema(); explore = false; document.getElementById(id).querySelector('.page')?.scrollTo(0, 0); }
  document.title = id === 'accueil' ? 'Slalom — Living Culture' : `${{ maps: 'Maps', billets: 'Billets', infos: 'Infos pratiques', contact: 'Contact' }[id]} · Slalom`;
}
function route() {
  const h = location.hash.slice(1);
  if (h === 'visite') { history.replaceState(null, '', '#maps'); explore = false; showTab('maps'); if (loaded) startCinema(0); return; }
  showTab(TABS.includes(h) ? h : (h === 'club' ? 'maps' : 'accueil'));
}
addEventListener('hashchange', route);
$('#home').addEventListener('click', () => { if (location.hash !== '#accueil') location.hash = 'accueil'; else route(); });
function goMaps() { if (location.hash !== '#maps') location.hash = 'maps'; }
document.addEventListener('click', (e) => { // liens transverses : « voir en 3D », cartes, visite guidée, sommaire
  const z = e.target.closest('[data-zone]');
  if (z) { e.preventDefault(); explore = true; goMaps(); stopCinema(); if (loaded) { intro = null; openZone(z.dataset.zone); } else pendingZone = z.dataset.zone; return; }
  const m = e.target.closest('[data-menu]'); if (m) { e.preventDefault(); openMenu(m.dataset.menu); return; }
  const tr = e.target.closest('[data-tour]'); if (tr) { e.preventDefault(); explore = false; goMaps(); if (loaded) startCinema(0); return; }
  const ex = e.target.closest('[data-explore]'); if (ex) { e.preventDefault(); explore = true; goMaps(); stopCinema(); if (loaded && wide()) openLegend(true); return; }
  const sc = e.target.closest('[data-scroll]'); if (sc) { e.preventDefault(); document.querySelector(sc.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});

// ---------- accueil : vidéo Living Culture, prochaine soirée, agenda ----------
const hv = $('#hero-video');
if (hv) {
  const srcs = hv.querySelectorAll('source');
  const fallback = () => { if (hv.readyState >= 2) return; hv.hidden = true; $('.hero-alt').hidden = false; }; // vidéo indisponible : image du club à la place
  srcs[srcs.length - 1].addEventListener('error', fallback); hv.addEventListener('error', fallback);
  setTimeout(fallback, 6000); // rien après 6 s (réseau lent, lecture bloquée) : on n'attend pas plus
  hv.play?.().catch(() => {});
}
const next = upcoming();
$('#ev-all').innerHTML = next.length ? next.map(eventCard).join('') : '<p class="lead">Les prochaines dates arrivent bientôt sur Shotgun.</p>';
$('#ev-next').innerHTML = next.slice(0, 6).map(eventCard).join('');
if (next[0]) {
  const n = next[0], el = $('#next-ev');
  el.href = n.url; el.hidden = false;
  el.querySelector('b').textContent = n.title.split(' — ')[0];
  el.querySelector('.d').textContent = n.date;
}
const art = ARTISTS.map((a) => `<span>${esc(a)}</span>`).join('<i>✦</i>');
$('#artists').innerHTML = `<div class="track-a">${art}<i>✦</i>${art}<i>✦</i></div>`;

// ---------- contact : prépare le mail vers hello@slalomlille.com ----------
const form = $('#contact-form');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form));
  const subject = f.objet || 'Contact depuis le site';
  const body = `${f.message}\n\n—\n${f.prenom} ${f.nom}\n${f.email}${f.tel ? '\n' + f.tel : ''}`;
  const href = `mailto:hello@slalomlille.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const done = $('#contact-done');
  done.hidden = false;
  done.querySelector('a.btn').href = href;
  done.querySelector('pre').textContent = `À : hello@slalomlille.com\nObjet : ${subject}\n\n${body}`;
  done.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  try { window.location.href = href; } catch (err) { /* le bouton reste disponible */ }
});
$('#contact-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#contact-done pre').textContent); $('#contact-copy').textContent = 'Copié ✓'; } catch (err) { $('#contact-copy').textContent = 'Sélectionne le texte ci-dessus'; }
});

route();
// pendant qu'on regarde l'accueil, la 3D se télécharge : le plan s'ouvre ensuite presque instantanément
addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(prefetchModel), 2500));

// ---------- apparition des sections au défilement ----------
const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 }) : null;
document.querySelectorAll('.reveal').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));

// ---------- appli installable ----------
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
