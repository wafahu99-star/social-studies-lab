/* يحفظ الملفات بعد أول زيارة لتعمل الصفحة دون إنترنت. عند تعديل أي ملف غيّري رقم الإصدار. */
const V = 'tectonics-1.0', F = ['./', 'index.html', 'css/style.css', 'lib/three.min.js', 'js/core/kit.js', 'js/core/stage.js', 'js/parts/convergent.js', 'js/parts/divergent.js', 'js/parts/transform.js', 'js/app.js', ...['arabic', 'latin'].flatMap(s => [400, 600, 700].map(w => `fonts/plex-${s}-${w}.woff2`))];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(F)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tectonics-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
