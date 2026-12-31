// 離線用：App 打開過一次就存一份；有網路時先拿新版（3 秒拿不到就用存的），沒網路就用存的。版本：v340d
const CACHE = 'fm-v340d-202612312202';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-night-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
const mine = k => caches.open(CACHE).then(c => c.match(k)).then(m => m || caches.match(k)); // 先看自己這一版的，沒有才看別的
const tidy = () => caches.keys().then(ks => Promise.all(ks.filter(k => k.slice(-12) < CACHE.slice(-12)).map(k => caches.delete(k)))); // 只清比自己舊的（名字最後是產生時間），等著接手的新版不能清
self.addEventListener('activate', e => { e.waitUntil(tidy().then(() => self.clients.claim())); });
let quick = 0; // 練習模式換邊：App 剛剛才打開過，這一次直接用存好的，不等網路
self.addEventListener('message', e => { if (e.data === 'fm-switch') { quick = Date.now(); if (e.ports[0]) e.ports[0].postMessage(1); } });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    if (Date.now() - quick < 5000) { quick = 0; e.respondWith(mine('index.html').then(async m => m ? new Response(await m.arrayBuffer(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : fetch(r))); return; }
    const net = fetch(r);
    e.waitUntil(net.then(n => { if (n.ok) { const k = n.clone(); return caches.open(CACHE).then(c => c.put('index.html', k)).then(tidy); } }).catch(() => {})); // 超過 3 秒才到的也存起來，下次才不會又是舊的
    e.respondWith(new Promise(res => {
      let done = false; const fall = () => { if (!done) { done = true; mine('index.html').then(m => res(m || net)); } };
      const t = setTimeout(fall, 3000);
      net.then(n => { if (done) return; done = true; clearTimeout(t); res(n); }).catch(() => { clearTimeout(t); fall(); });
    }));
    return;
  }
  e.respondWith(mine(r).then(m => m || fetch(r)));
});
