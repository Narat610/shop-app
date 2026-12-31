// Service worker: ឲ្យដំឡើងលើទូរស័ព្ទបាន និងបើកលឿនជាងមុន
const CACHE = 'shop-v3';
const SHELL = ['./', 'index.html', 'activate.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// កូដរបស់កម្មវិធី: យកថ្មីពីអ៊ីនធឺណិតជាមុន បើគ្មាន ទើបប្រើច្បាប់ចម្លង
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
