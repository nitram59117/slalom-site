// File d'attente et entrée — reproduction du « Plan de la file d'attente » du 01/12/2026.
// Le plan est posé sur la maquette : son couloir (3,4 m) recouvre exactement le couloir d'entrée du club.
// u, v = coordonnées du plan (u vers la droite, v vers le bas) ; 1 unité = 2,52 cm.
import * as THREE from 'three';

const K = 0.0252;
const X = (u) => 76.3 - (u - 940) * K;          // le plan est tourné d'un demi-tour par rapport à la maquette
const Z = (v) => -1.25 + (300 - v) * K;

function canvasTex(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function groundText(txt, color, w, h) {
  const tex = canvasTex((x, W, H) => {
    x.fillStyle = color; x.font = '700 72px "itc-avant-garde-gothic-pro", "Slalom Display", sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, W / 2, H / 2 + 4);
  }, 1024, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; return m;
}
function sign(lines, bg) {
  const tex = canvasTex((x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 70px "itc-avant-garde-gothic-pro", "Slalom Display", sans-serif'; x.fillText(lines[0], W / 2, H * 0.4);
    x.font = '700 36px indivisible, Lato, sans-serif'; x.fillText(lines[1], W / 2, H * 0.76);
  }, 512, 256);
  return new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false }));
}

export function buildQueue(floorAt) {
  const g = new THREE.Group(); g.name = 'FILE';
  const corr = floorAt(74.6, -3.2), y = floorAt(74.6, -1.6); // file au niveau du seuil de la porte
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.85, roughness: 0.35 });
  const white = new THREE.Color(0xffffff);

  // files colorées (deux teintes discrètes, comme sur le plan)
  const area = (pts, color, opacity) => {
    const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(X(u), -Z(v))));
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }));
    m.position.y = y + 0.012; g.add(m);
  };
  area([[250, 208], [365, 208], [448, 255], [840, 255], [840, 300], [250, 300]], 0x2bd181, 0.022); // Préventes Shotgun (opacité linéaire : reste discret à l'écran)
  area([[365, 208], [840, 208], [840, 255], [448, 255]], 0xffffff, 0.007);                       // Fastline
  const t1 = groundText('PRÉVENTES SHOTGUN', '#7be8b4', 5, 0.62); t1.position.set(X(600), y + 0.02, Z(278)); g.add(t1);
  const t2 = groundText('FASTLINE', '#ffffff', 2.6, 0.62); t2.position.set(X(690), y + 0.02, Z(231)); g.add(t2);

  // barrières Vauban (segments du plan)
  const fence = (u0, v0, u1, v1) => {
    const xa = X(u0), za = Z(v0), xb = X(u1), zb = Z(v1);
    const len = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(len / 2.2)), ang = Math.atan2(zb - za, xb - xa);
    for (let i = 0; i < n; i++) {
      const p = new THREE.Group(); const w = len / n - 0.08;
      p.position.set(xa + (xb - xa) * (i + 0.5) / n, y, za + (zb - za) * (i + 0.5) / n); p.rotation.y = -ang;
      for (const hh of [1.05, 0.18]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.035), steel); r.position.y = hh; p.add(r); }
      for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.87, 0.014), steel); b.position.set(-w / 2 + 0.05 + (w - 0.1) * k / 8, 0.615, 0); p.add(b); }
      g.add(p);
    }
  };
  fence(170, 208, 363, 208); fence(547, 208, 840, 208); fence(845, 208, 935, 208); fence(940, 208, 1035, 208);
  fence(1075, 205, 1075, 300); // fermeture côté sortie (S2)
  fence(365, 208, 448, 255); fence(448, 255, 840, 255);
  fence(250, 300, 840, 300); fence(845, 300, 935, 300);
  // séparation au milieu du couloir d'entrée
  const corrBar = (u0, v0, u1, v1) => {
    const xa = X(u0), za = Z(v0), xb = X(u1), zb = Z(v1), len = Math.hypot(xb - xa, zb - za);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, len), steel); r.position.set((xa + xb) / 2, corr + 1.0, (za + zb) / 2); g.add(r);
    for (let i = 0; i <= 3; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0), steel); p.position.set(xa, corr + 0.5, za + (zb - za) * i / 3); g.add(p); }
  };
  // séparation entrée / sortie dans le couloir (barrières Vauban au niveau du couloir)
  const corrFence = new THREE.Group(); corrFence.position.y = corr - y; g.add(corrFence);
  { const before = g.children.length; fence(1008, 305, 1008, 450); const added = g.children.splice(before); added.forEach((c) => corrFence.add(c)); }

  // potelets rouges en tête de file
  const red = new THREE.MeshBasicMaterial({ color: 0xff3b3b, toneMapped: false });
  const strap = (u0, v0, u1, v1) => {
    const xa = X(u0), za = Z(v0), xb = X(u1), zb = Z(v1), len = Math.hypot(xb - xa, zb - za);
    const s = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.01), red); s.position.set((xa + xb) / 2, y + 0.95, (za + zb) / 2); s.rotation.y = -Math.atan2(zb - za, xb - xa); g.add(s);
    for (const [px, pz] of [[xa, za], [xb, zb]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.0, 12), steel); p.position.set(px, y + 0.5, pz); g.add(p); }
  };
  strap(803, 211, 803, 252); strap(790, 299, 820, 284);

  // flèches au sol, aux emplacements du plan
  const arrowGeo = new THREE.ShapeGeometry(new THREE.Shape([[-0.32, 0.07], [0.08, 0.07], [0.08, 0.17], [0.3, 0], [0.08, -0.17], [0.08, -0.07], [-0.32, -0.07]].map(([a, b]) => new THREE.Vector2(a, b))));
  arrowGeo.rotateX(-Math.PI / 2);
  const arrows = [];
  const arrow = (u, v, dir, yy, color = white, op = 0.75) => { // dir : direction sur le plan (0 = droite, 90 = bas, -90 = haut)
    const m = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, toneMapped: false }));
    const du = Math.cos(dir * Math.PI / 180), dv = Math.sin(dir * Math.PI / 180);
    m.rotation.y = Math.atan2(dv * K, -du * K) * 1; // -du : u croît vers -x ; dv : v croît vers -z
    m.rotation.y = Math.atan2(dv, -du);
    m.position.set(X(u), yy + 0.03, Z(v)); g.add(m); arrows.push({ m, op, u }); return m;
  };
  arrow(340, 240, 0, y); arrow(340, 276, 0, y); arrow(690, 281, 0, y); arrow(745, 281, 0, y); arrow(775, 231, 0, y);
  arrow(930, 231, 0, y); arrow(935, 280, 0, y);
  arrow(973, 358, 90, corr); arrow(1033, 358, 90, corr); arrow(1058, 358, -90, corr);
  arrow(1045, 448, -90, corr, new THREE.Color(0xffc531), 0.95).scale.setScalar(1.6);
  arrow(1055, 190, -90, y);

  function update(t) { // les flèches s'allument l'une après l'autre en direction de la porte
    for (const a of arrows) { const w = (Math.sin(t * 2.2 + a.u * 0.012) + 1) / 2; a.m.material.opacity = a.op * (0.45 + w * 0.55); }
  }
  return { group: g, update };
}
