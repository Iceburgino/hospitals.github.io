/* Offline copy for hospitals.html. Only needed when the page is hosted on an
   https address; put this file in the same folder as the page.
   Network first, so an updated page replaces the stored one; the stored copy
   is served when there is no connection. */
var CACHE = 'hosp-v1';

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, {ignoreSearch: true});
    })
  );
});
