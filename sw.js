// 離線用：App 打開過一次就存一份；有網路時先拿新版（3 秒拿不到就用存的），沒網路就用存的。版本：v327
const CACHE = 'fm-v327-202612261957';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-night-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
let quick = 0; // 練習模式換邊：App 剛剛才打開過，這一次直接用存好的，不等網路
self.addEventListener('message', e => { if (e.data === 'fm-switch') { quick = Date.now(); if (e.ports[0]) e.ports[0].postMessage(1); } });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    if (Date.now() - quick < 5000) { quick = 0; e.respondWith(caches.match('index.html').then(async m => m ? new Response(await m.arrayBuffer(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : fetch(r))); return; }
    e.respondWith(new Promise(res => {
      let done = false; const fall = () => { if (!done) { done = true; caches.match('index.html').then(m => res(m || fetch(r))); } };
      const t = setTimeout(fall, 3000);
      fetch(r).then(n => { if (done) return; done = true; clearTimeout(t); if (n.ok) { const k = n.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('index.html', k))); } res(n); }).catch(() => { clearTimeout(t); fall(); });
    }));
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
