// Service worker: versioned precache + network-first for same-origin files, so a redeploy is never
// served from a stale cache (mixing old and new ES modules breaks imports).
// Bump CACHE_VERSION on every deploy that changes the file list.
const CACHE_VERSION = 'zk2027-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/icon.svg',
  './css/base.css',
  './css/components.css',
  './css/layout.css',
  './css/tokens.css',
  './css/animations/keyframes.css',
  './css/animations/ring-effects.css',
  './css/animations/ui-transitions.css',
  './js/main.js',
  './js/animations/motionConfig.js',
  './js/animations/ringAnimations.js',
  './js/animations/sunEffects.js',
  './js/animations/uiAnimations.js',
  './js/components/ChainFormModal.js',
  './js/components/ChainTabs.js',
  './js/components/InfinityBoard.js',
  './js/components/ProgressHeader.js',
  './js/components/WeekModal.js',
  './js/components/ui/Button.js',
  './js/components/ui/LanguageSwitch.js',
  './js/components/ui/Modal.js',
  './js/components/ui/Toast.js',
  './js/config/appConfig.js',
  './js/i18n/az.js',
  './js/i18n/en.js',
  './js/i18n/index.js',
  './js/services/storage.js',
  './js/state/store.js',
  './js/utils/chainModel.js',
  './js/utils/dateUtils.js',
  './js/utils/dom.js',
  './js/utils/geometry.js',
  './js/utils/validators.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })
        .then((cached) => cached || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))),
  );
});
