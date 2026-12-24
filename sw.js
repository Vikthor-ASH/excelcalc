// ExcelCalc 1.14.0-26bedf: merge offline. Fiecare versiune are cache-ul ei.
const CACHE = 'excelcalc-1.14.0-26bedf';
const FISIERE = ["./", "index.html", "manifest.webmanifest", "ExcelCalc-offline.zip", "Tutorial%20ExcelCalc.pdf", "ExcelCalc%20Tutorial%20EN.pdf", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/qr.png", "Exemple/factura-exemplu.xlsx", "Exemple/jurnal-decembrie.xlsx", "Exemple/jurnal-noiembrie.xlsx", "Exemple/reguli-exemplu.xlsx", "Examples/invoice-example.xlsx", "Examples/journal-december.xlsx", "Examples/journal-november.xlsx", "Examples/rules-example.xlsx"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FISIERE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // AI si fonturi: direct la retea
  if (e.request.mode === 'navigate') { // pagina: intai reteaua, ca sa vina versiunea noua; fara internet, din cache
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put('./', c)); return r; })
      .catch(() => caches.match('./').then(r => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { const c = n.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return n; })));
});
