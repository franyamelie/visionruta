// VisiónRuta – service worker
const CACHE = 'visionruta-build-20261212-5';
const MODELOS = 'visionruta-modelos';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const EXTERNOS = ['cdn.jsdelivr.net', 'storage.googleapis.com', 'tfhub.dev', 'www.kaggle.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MODELOS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // La página: primero internet, si no hay, la guardada
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request.url, {cache:'no-store'}).then(r => {
      const copia = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copia)); return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // La lista de radares de la DGT cambia cada día: siempre de internet (la app guarda su propia copia para ir sin cobertura)
  if (/radares_dgt\.json$/.test(u.pathname)) { e.respondWith(fetch(e.request, {cache:'no-store'})); return; }
  // Detector y librerías: se guardan la primera vez para ir sin cobertura
  const externo = EXTERNOS.includes(u.hostname);
  if (externo || u.origin === location.origin) {
    // el detector (yolo11n.onnx), la red de la carretera (yolop320.onnx.1 y .2) y las librerías se guardan aparte, para no volver a bajarlos en cada versión
    const nombre = (externo || /\.onnx(\.\d)?$/.test(u.pathname)) ? MODELOS : CACHE;
    e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(nombre).then(c => c.put(e.request, copia)); }
      return r;
    })));
  }
});
