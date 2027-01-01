// Service worker: versioned precache of the whole app shell + offline navigation fallback.
// Bump CACHE_VERSION whenever any file below changes.
const CACHE_VERSION = 'zk2027-v1';
const ASSETS = [
  './', './index.html', './manifest.json',
  './assets/icons/icon.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png', './assets/icons/apple-touch-icon.png',
  './css/tokens.css', './css/base.css', './css/layout.css', './css/components.css',
  './css/animations/keyframes.css', './css/animations/ring-effects.css', './css/animations/ui-transitions.css',
  './js/main.js', './js/config.js',
  './js/i18n/az.js', './js/i18n/en.js', './js/i18n/index.js',
  './js/state/store.js', './js/services/storage.js',
  './js/animations/motionConfig.js', './js/animations/ringAnimations.js', './js/animations/sunEffects.js', './js/animations/uiAnimations.js',
  './js/utils/geometry.js', './js/utils/dateUtils.js', './js/utils/validators.js', './js/utils/dom.js', './js/utils/chainModel.js',
  './js/components/ui/Modal.js', './js/components/ui/Button.js', './js/components/ui/LanguageSwitch.js', './js/components/ui/Toast.js',
  './js/components/ProgressHeader.js', './js/components/ChainTabs.js', './js/components/InfinityBoard.js',
  './js/components/WeekModal.js', './js/components/ChainFormModal.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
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
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => (request.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    }),
  );
});
