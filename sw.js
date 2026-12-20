// Keeps the scanner page on the phone: it opens from the saved copy at once, without waiting for the network.
// A newer version is fetched in the background and shows at the next opening.
// Only this folder's own page and zxing are touched; orders to the bridge (script.google.com) never pass through here.
const C = 'tarayici-v1';
const PAGE = new URL('./', self.location).href;
const LIB = new URL('zxing.min.js', self.location).href;

async function refresh(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (r.ok && !r.redirected) await (await caches.open(C)).put(url, r.clone());
  return r;
}

self.addEventListener('install', e => e.waitUntil(Promise.all([refresh(PAGE), refresh(LIB)]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tarayici-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), bare = u.origin + u.pathname;
  const key = bare === PAGE || bare === PAGE + 'index.html' ? PAGE : bare === LIB ? LIB : null;
  if (!key) return;
  const fresh = refresh(key);
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.open(C).then(c => c.match(key)).then(hit => hit || fresh));
});
