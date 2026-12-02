// Cache hors ligne : le site et la 3D (mise en cache à la première ouverture de Maps) restent disponibles sans réseau.
const C = 'slalom-v5';
const FILES = ['./', 'index.html', 'app.js', 'logo.svg', 'hero.jpg', 'plan.jpg', 'img/slalom-living-culture.webp', 'img/s-line.png', 'img/s-fill.png', 'img/video-poster.jpg', 'fonts/adventor-bold.woff2', 'fonts/adventor-regular.woff2', 'cartes/rond-1.webp', 'cartes/rond-2.webp', 'cartes/rond-3.webp', 'cartes/central-1.webp', 'cartes/central-2.webp', 'cartes/central-3.webp', 'cartes/central-4.webp', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== C).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.headers.has('range') || /\.mp4$/.test(e.request.url)) return; // la vidéo se lit directement
  // réseau d'abord (toujours la dernière version du plan), cache si hors ligne
  e.respondWith(fetch(e.request).then((res) => { if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(C).then((c) => c.put(e.request, copy)).catch(() => {}); } return res; }).catch(() => caches.match(e.request)));
});
