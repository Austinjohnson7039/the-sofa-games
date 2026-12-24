'use strict';
/* Lets the installed game open without internet. While there is a connection every file still comes fresh from the site,
   so both players always have the newest version. The saved copies are only used when the site cannot be reached. */
const SAVED = 'sofa-1', FONTS = 'sofa-fonts-1', HOME = new URL('./', self.location).href;
/* Always asks the site, which answers "unchanged" when it is. The site marks files as good for ten minutes, so take that off: otherwise a refresh could still show the old ones. */
const fresh = async u => { const r = await fetch(u, { cache: 'no-cache' }), h = new Headers(r.headers); h.set('cache-control', 'no-cache'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };

/* The page itself says which files it needs, so there is no second list to keep up to date. */
async function save() {
  const c = await caches.open(SAVED), page = await fresh(HOME); if (!page.ok) throw new Error('page'); const html = await page.clone().text(), all = [...html.matchAll(/(?:src|href)="([^":#]+)"/g)].map(m => new URL(m[1], HOME).href);
  const got = await Promise.all([...new Set(all)].map(async u => { const r = await fresh(u); if (!r.ok) throw new Error(u); return [u, r]; }));
  await c.put(HOME, page); for (const [u, r] of got) await c.put(u, r);
  const css = html.match(/href="(https:\/\/fonts\.googleapis\.com[^"]+)"/)?.[1].replace(/&amp;/g, '&'); if (css) await fonts(css).catch(() => { });
}
/* Only the Latin letters. The full set covers every script and is a hundred files. */
async function fonts(css) {
  const c = await caches.open(FONTS), r = await fetch(css, { mode: 'cors' }); if (!r.ok) return; const t = await r.clone().text();
  for (const u of new Set([...t.matchAll(/\/\* latin \*\/[^}]*url\((https:[^)]+)\)/g)].map(m => m[1]))) if (!await c.match(u)) await c.put(u, await fetch(u, { mode: 'cors' })); await c.put(css, r);
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(save()); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('sofa-') && k !== SAVED && k !== FONTS) await caches.delete(k); await self.clients.claim(); })()));

/* A page that had to open from the saved copy takes all its files from there, so versions never mix. */
const away = new Set();
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith((async () => await caches.match(q.url, { cacheName: FONTS }) || fetch(q))()); return; }
  if (!q.url.startsWith(HOME)) return;
  if (q.mode === 'navigate') { if (u.pathname !== new URL(HOME).pathname) return; e.respondWith(home(e)); return; }
  if (/\.(js|css|png|jpg|webmanifest)$/.test(u.pathname)) e.respondWith(file(e, u));
});
async function home(e) {
  const c = await caches.open(SAVED), old = await c.match(HOME);
  try {
    // A barely working connection should not keep you waiting at a blank screen.
    const r = await Promise.race([fresh(HOME), new Promise((_, no) => { if (old) setTimeout(() => no(new Error('slow')), 5000); })]); if (r.ok) { e.waitUntil(c.put(HOME, r.clone())); return r; } if (!old) return r;
  } catch (x) { if (!old) throw x; }
  away.add(e.resultingClientId); return old;
}
async function file(e, u) {
  const c = await caches.open(SAVED), key = u.origin + u.pathname; if (away.has(e.clientId)) { const old = await c.match(key); if (old) return old; }
  try { const r = await fresh(e.request.url); if (r.ok) { e.waitUntil(c.put(key, r.clone())); return r; } return await c.match(key) || r; } catch (x) { const old = await c.match(key); if (old) return old; throw x; }
}
