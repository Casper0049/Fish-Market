// 離線用：App 打開過一次就存一份；有網路時先拿新版（3 秒拿不到就用存的），沒網路就用存的。版本：v280k
const CACHE = 'fm-v280k-202612220827';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(new Promise(res => {
      let done = false; const fall = () => { if (!done) { done = true; caches.match('index.html').then(m => res(m || fetch(r))); } };
      const t = setTimeout(fall, 3000);
      fetch(r).then(n => { if (done) return; done = true; clearTimeout(t); if (n.ok) caches.open(CACHE).then(c => c.put('index.html', n.clone())); res(n); }).catch(() => { clearTimeout(t); fall(); });
    }));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
