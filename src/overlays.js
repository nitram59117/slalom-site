// Zones cliquables (invisibles : aucune surface colorée au sol) et balises des points d'aide.
import * as THREE from 'three';

export function buildOverlays(zones, help, helpY) {
  const g = new THREE.Group(); g.name = 'ZONES';
  const pick = [], areas = new Map(), beacons = [];
  const hidden = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  for (const z of zones) {
    if (z.noArea || (!z.area && !z.circle)) continue;
    const pts = z.circle
      ? Array.from({ length: 40 }, (_, i) => [z.circle[0] + Math.cos(i / 40 * Math.PI * 2) * z.circle[2], z.circle[1] + Math.sin(i / 40 * Math.PI * 2) * z.circle[2]])
      : z.area;
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, zz]) => new THREE.Vector2(x, -zz)))); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, hidden); m.position.y = z.areaY + 0.05; m.userData.zoneId = z.id; g.add(m); pick.push(m);
    let a = 0; for (let i = 0; i < pts.length; i++) { const [p, q] = pts[i], [r, s] = pts[(i + 1) % pts.length]; a += p * s - r * q; }
    areas.set(z.id, Math.abs(a / 2));
  }
  // balises des points d'aide : ondes au sol et fil vers l'étiquette « + »
  const ringGeo = new THREE.RingGeometry(0.28, 0.36, 48); ringGeo.rotateX(-Math.PI / 2);
  const poleMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.6, toneMapped: false });
  const poleGeo = new THREE.CylinderGeometry(0.012, 0.012, 2.3, 6);
  for (const h of help) {
    const b = new THREE.Group(); b.position.set(h.x, helpY(h), h.z);
    const rings = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3b5c).multiplyScalar(1.5), transparent: true, depthWrite: false, toneMapped: false }));
      m.position.y = 0.06; b.add(m); return m;
    });
    const pole = new THREE.Mesh(poleGeo, poleMat); pole.position.y = 1.15; b.add(pole);
    g.add(b); beacons.push({ rings, ph: Math.random() * 3, h });
  }
  function update(t, strong, hiddenAll) {
    for (const b of beacons) {
      b.rings.forEach((r, k) => { const u = (t * 0.6 + b.ph + k / 3) % 1; r.scale.setScalar(1 + u * 1.5); r.material.opacity = hiddenAll ? 0.06 * (1 - u) : (1 - u) * (strong ? 0.9 : 0.4); });
    }
    poleMat.opacity = hiddenAll ? 0.1 : 0.6;
  }
  // zone la plus petite sous le pointeur (le bar VIP passe devant l'espace VIP, etc.)
  function pickZone(raycaster) {
    const hits = raycaster.intersectObjects(pick, false);
    if (!hits.length) return null;
    hits.sort((a, b) => areas.get(a.object.userData.zoneId) - areas.get(b.object.userData.zoneId));
    return hits[0].object.userData.zoneId;
  }
  return { group: g, update, pickZone };
}
