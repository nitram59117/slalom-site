// Espace VIP — canapés et agencement repris du plan de tables ClubMetrics (Slalom).
// Les volumes sont ceux de ClubMetrics : contours au sol extrudés (assise 0,42 m, dossier + accoudoirs 0,72 m).
// Coordonnées ClubMetrics : x le long du mur aux hublots, z depuis ce mur vers le dancefloor ; rot en degrés.
import * as THREE from 'three';

const P = (str) => str.trim().split(/\s+/).map((t) => t.split(',').map(Number));
const MODELS = {
  // L long retour à gauche — Serenity (V2)
  L: { seat: P('-1.82,0 -1.85,-0.03 -1.85,-2.39 -1.74,-2.5 1.74,-2.5 1.85,-2.39 1.85,-1.73 1.82,-1.7 1.08,-1.7 -0.97,-1.7 -1.05,-1.62 -1.05,-0.03 -1.08,0'),
    back: P('-1.95,0 -1.97,-0.02 -1.97,-2.57 -1.87,-2.67 1.45,-2.67 1.47,-2.65 1.47,-2.35 1.45,-2.33 -1.61,-2.33 -1.63,-2.31 -1.63,-0.02 -1.65,0'), cs: 1.25, cb: 1.3 },
  // L long retour à droite — Horizon (V3)
  R: { seat: P('-1.82,-1.7 -1.85,-1.73 -1.85,-2.39 -1.74,-2.5 1.74,-2.5 1.85,-2.39 1.85,-0.03 1.82,0 1.08,0 1.05,-0.03 1.05,-1.62 0.97,-1.7 -0.97,-1.7'),
    back: P('-1.47,-2.65 -1.45,-2.67 1.87,-2.67 1.97,-2.57 1.97,-0.02 1.95,0 1.65,0 1.63,-0.02 1.63,-2.31 1.61,-2.33 -1.45,-2.33 -1.47,-2.35'), cs: 1.25, cb: 1.3 },
  // canapé droit à accoudoirs — Perle Noire (V1), Bella Vita, Rêverie
  S: { seat: P('-1.52,0 -1.55,-0.03 -1.55,-0.76 -1.44,-0.87 1.44,-0.87 1.55,-0.76 1.55,-0.03 1.52,0'),
    back: P('-1.32,-0.02 -1.34,0 -1.55,0 -1.65,-0.1 -1.65,-0.92 -1.55,-1.02 1.55,-1.02 1.65,-0.92 1.65,-0.1 1.55,0 1.34,0 1.32,-0.21 1.4,-0.23 1.42,-0.77 -1.4,-0.79 -1.42,-0.25 -1.34,-0.23'), cs: 0.44, cb: 0.48 },
};
export const VIP_ITEMS = [
  { grp: 'Serenity', model: 'L', x: 11.6, z: 5.4, rot: 180 },
  { grp: 'Horizon', model: 'R', x: 15.6, z: 5.4, rot: 180 },
  { grp: 'Rêverie', model: 'S', x: 12, z: 0.6, rot: 180 },
  { grp: 'Bella Vita', model: 'S', x: 15.4, z: 0.6, rot: 180 },
  { grp: 'Perle Noire', model: 'S', x: 19.6, z: 3.3, rot: 90 },
];
export const VIP_TABLES = [[11.55, 5.9], [16, 6], [18.35, 3.1], [15.35, 2.05], [12, 2]];

// ClubMetrics → maquette : le groupe de canapés (x 9,6 → 20,1) occupe l'espace entre le bar VIP et le mur est
export function toClub(x, z) {
  const X = 54.0 + (x - 9.6) * 1.048;
  const wall = -40.6 - (X - 44) * (1.3 / 21);
  return { x: X, z: wall + z * ((-35.0 - wall) / 7.3) };
}

function extrude(pts, depth, bevel, c) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);            // (x, y, profondeur) → (x, hauteur, -y)
  geo.translate(0, bevel, -c);          // posé au sol, centré comme dans ClubMetrics
  return geo;
}

export function buildVip(floorY, mats) {
  const g = new THREE.Group(); g.name = 'VIP';
  const geos = {};
  for (const [k, m] of Object.entries(MODELS)) geos[k] = { seat: extrude(m.seat, 0.32, 0.05, m.cs), back: extrude(m.back, 0.66, 0.03, m.cb) };
  const labels = [];
  for (const it of VIP_ITEMS) {
    const p = toClub(it.x, it.z);
    const o = new THREE.Group(); o.position.set(p.x, floorY, p.z); o.rotation.y = THREE.MathUtils.degToRad(it.rot);
    for (const part of ['seat', 'back']) { const m = new THREE.Mesh(geos[it.model][part], mats.velvet); m.userData.vip = true; o.add(m); }
    g.add(o);
    labels.push({ name: it.grp, x: p.x, z: p.z, y: floorY + 1.15 });
  }
  // tables basses cage (ClubMetrics)
  for (const [tx, tz] of VIP_TABLES) {
    const p = toClub(tx, tz);
    const o = new THREE.Group(); o.position.set(p.x, floorY, p.z);
    const H = 0.38, S = 0.5, b = 0.022;
    const bar = (w, h, d, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.metal); m.position.set(px, py, pz); m.userData.vip = true; o.add(m); };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(b, H, b, sx * (S / 2 - b / 2), H / 2, sz * (S / 2 - b / 2));
    for (const y of [b / 2, H - b / 2]) for (const s of [-1, 1]) { bar(S, b, b, 0, y, s * (S / 2 - b / 2)); bar(b, b, S, s * (S / 2 - b / 2), y, 0); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(S - 0.01, 0.012, S - 0.01), mats.glass); top.position.y = H + 0.006; top.userData.vip = true; o.add(top);
    g.add(o);
  }
  return { group: g, labels };
}
