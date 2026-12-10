/* 11.55: Bestellen heeft geen eigen service worker meer. Deze ruimt een oude registratie op (oude Besteladvies) en verdwijnt dan. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^cba-\d/.test(n)).map(n=>caches.delete(n)))).then(()=>self.registration.unregister())));
