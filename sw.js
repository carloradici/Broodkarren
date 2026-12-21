// Brood Opzet: werkt ook zonder internet. Verhoog VERSIE bij elke nieuwe versie.
const VERSIE='broodopzet-11.80';
const OCR_CACHE = 'broodopzet-ocr-1'; // leesprogramma voor pakbon scannen (blijft bewaard tussen versies)
const SUPA_JS = 'lib/supabase.js';
const APP = ['style.css', 'app-basis.js', 'app-logo.js', 'app-basis2.js', 'app-facturen.js', 'app-bestelboek.js', 'app-winkels.js', 'app-planning.js', 'app-opslag.js', 'app-scherm.js', 'app-pakbon.js', 'app-meldingen.js', 'app-uren.js', 'app-betalen.js', 'app-vaste.js', 'app-rooster.js', 'app-rvm.js', 'app-chat.js', 'app-overdracht-print.js', 'app-schermen.js', 'app-events.js', 'app-delen.js', 'app-retour.js', 'app-vuretour.js', 'app-vucijfer.js', 'app-start.js'].map(f => f + '?b=' + VERSIE.split('-')[1]);
const BA_APP = ['laden.js', 'style.css', 'qrcode.min.js', 'rekenkern.js', 'app-basis.js', 'app-sync.js', 'app-login.js', 'app-home.js', 'app-deadlines.js', 'app-beheer.js', 'app-uploaden.js', 'app-pdf-print.js', 'app-extra.js', 'app-advies.js', 'app-acties.js', 'app-plekken.js', 'app-voorkoop.js', 'app-overig.js', 'app-brood.js', 'app-route.js', 'app-kantoor.js', 'app-tht.js', 'app-start.js'].map(f => 'bestellen/' + f + '?b=' + VERSIE.split('-')[1]); // 11.50: Bestellen meteen uit de kopie
const BESTANDEN = ['./', 'index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', SUPA_JS, 'lib/cijfers.bin', 'laden.js?b=' + VERSIE.split('-')[1], ...APP, ...BA_APP];
self.addEventListener('install', e => {
  // 10.57: bestanden die nooit veranderen (icoontjes, manifest, Supabase-bibliotheek) overnemen uit de vorige versie
  e.waitUntil(caches.open(VERSIE).then(c => Promise.all(BESTANDEN.map(async u => { if (/lib\//.test(u)) { const r = await caches.match(u, { ignoreSearch: true }); if (r) return c.put(u, r); } return c.add(u); }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 10.65: alleen eigen caches opruimen (zelfde adres als Coop Besteladvies: nooit die van een andere app, zoals 'cba-')
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('broodopzet-') && k !== VERSIE && k !== OCR_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Alleen de app zelf en de Supabase-bibliotheek bewaren; verkeer naar de database gaat altijd rechtstreeks.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) return;
  if (url.origin === location.origin && url.pathname.includes('/ocr/')) {
    e.respondWith(caches.open(OCR_CACHE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
    return;
  }
  // versiecontrole van de app: altijd vers van de server, niet bewaren
  if (url.searchParams.has('v')) { e.respondWith(fetch(e.request, { cache: 'no-store' })); return; }
  // de app zelf altijd eerst bij de server navragen (geen oude kopie uit de browsercache)
  // 11.50: bestanden met versienummer (?b=) en bibliotheken veranderen nooit binnen een versie: eerst uit de kopie
  if ((url.searchParams.has('b') || /\/lib\//.test(url.pathname)) && e.request.mode !== 'navigate') { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok && n.type !== 'opaque') { const k = n.clone(); caches.open(VERSIE).then(c => c.put(e.request, k)); } return n; }))); return; }
  const vers = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html') || url.pathname.endsWith('sw.js');
  e.respondWith(
    (vers ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request)).then(r => { if (r.ok && r.type !== 'opaque') { const k = r.clone(); caches.open(VERSIE).then(c => c.put(e.request, k)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
// Pushmeldingen (bijv. materiaal bijna op)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { tekst: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titel || 'Brood Opzet', {
    body: d.tekst || '', icon: 'icon-192.png', badge: 'badge-96.png', tag: d.tag || 'brood-opzet', data: { url: d.url || './#materiaal' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const upd = /[?&]update=1/.test(url);
    for (const c of l) { if ('focus' in c) { if (upd) return c.focus().then(f => { setTimeout(() => (f || c).postMessage({ update: 1 }), 300); }); return c.focus().then(f => (f || c).postMessage({ ga: url })); } }
    return clients.openWindow(url);
  }));
});
