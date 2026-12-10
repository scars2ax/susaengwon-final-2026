'use strict';

const CACHE_NAME = 'susaengwon-final-pwa-v4';
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./quick30.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./assets/fig_w10_brayton_eff.png",
  "./assets/fig_w10_ihx_h2.png",
  "./assets/fig_w11_1_fc_target.png",
  "./assets/fig_w11_five_barriers.png",
  "./assets/fig_w11_plofc_dlofc.png",
  "./assets/fig_w11_rccs_types.png",
  "./assets/fig_w12_is_cycle.png",
  "./assets/fig_w12_soec_sofc.png",
  "./assets/fig_w6_temp_margin.png",
  "./assets/fig_w6_triso_structure.png",
  "./assets/fig_w7_fbcvd.png",
  "./assets/fig_w7_pebble_compact.png",
  "./assets/fig_w7_solgel_process.png",
  "./assets/fig_w8_core_types.png",
  "./assets/fig_w8_passive_path.png",
  "./assets/fig_w9_pebble_flow.png",
  "./assets/fig_w9_primary_loop.png"
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'PRECACHE_ALL') {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then(cache => cache.addAll(PRECACHE_URLS))
        .then(() => {
          if (event.source) event.source.postMessage({ type: 'PRECACHE_DONE', count: PRECACHE_URLS.length });
        })
        .catch(err => {
          if (event.source) event.source.postMessage({ type: 'PRECACHE_ERROR', error: String(err) });
        })
    );
  }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: serve cached index.html cleanly offline, network-first when online to pick up fresh updates
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // Static assets (17 lecture figures, icons, manifest): cache-first, fallback to network + cache
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
