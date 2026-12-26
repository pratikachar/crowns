/* Crowns & Cards service worker — full offline app shell + asset cache. */
const CACHE_PREFIX = 'crowns-cards-';
const CACHE_VERSION = 'v1';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const APP_SHELL = './index.html';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './dist/bundle.js',
  './assets/icons/favicon-32.png',
  './assets/icons/favicon-48.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',

  './assets/fonts/MedievalSharp.ttf',
  './assets/fonts/Spectral-Bold.ttf',
  './assets/fonts/Spectral-Regular.ttf',

  './assets/menu_bg.png',
  './assets/europe_map.png',
  './assets/map_parchment_tex.png',
  './assets/faction_flags_sheet.png',

  './assets/audio/medieval_theme.mp3',
  './assets/audio/medieval_battle.mp3',
  './assets/audio/crusade_choir.mp3',
  './assets/audio/jihad_chant.mp3',

  './assets/flags/almoravid.png',
  './assets/flags/byzantium.png',
  './assets/flags/castille.png',
  './assets/flags/denmark.png',
  './assets/flags/egypt.png',
  './assets/flags/england.png',
  './assets/flags/france.png',
  './assets/flags/hre.png',
  './assets/flags/hungary.png',
  './assets/flags/italians.png',
  './assets/flags/kievan_rus.png',
  './assets/flags/papacy.png',
  './assets/flags/poland.png',
  './assets/flags/portugal.png',
  './assets/flags/scotland.png',
  './assets/flags/seljuk.png',
  './assets/flags/sicily.png',

  './assets/ships/almoravid.png',
  './assets/ships/byzantium.png',
  './assets/ships/castille.png',
  './assets/ships/denmark.png',
  './assets/ships/egypt.png',
  './assets/ships/england.png',
  './assets/ships/france.png',
  './assets/ships/hre.png',
  './assets/ships/hungary.png',
  './assets/ships/italians.png',
  './assets/ships/kievan_rus.png',
  './assets/ships/poland.png',
  './assets/ships/portugal.png',
  './assets/ships/scotland.png',
  './assets/ships/seljuk.png',
  './assets/ships/sicily.png',

  './assets/cities/africa.png',
  './assets/cities/balkans.png',
  './assets/cities/british_isles.png',
  './assets/cities/central_europe.png',
  './assets/cities/eastern_europe.png',
  './assets/cities/iberia.png',
  './assets/cities/italian_peninsula.png',
  './assets/cities/levant.png',
  './assets/cities/middle_east.png',
  './assets/cities/scandinavia.png',
  './assets/cities/western_europe.png',

  './assets/terrain/battle_grass.png',
  './assets/terrain/forest.png',
  './assets/terrain/high_ground.png',
  './assets/terrain/marsh.png',

  './assets/units/archer.png',
  './assets/units/cavalry.png',
  './assets/units/general.png',
  './assets/units/horse_archer.png',
  './assets/units/siege.png',
  './assets/units/spearman.png',
  './assets/units/swordsman.png',

  './assets/units/eastern/archer.png',
  './assets/units/eastern/cavalry.png',
  './assets/units/eastern/general.png',
  './assets/units/eastern/horse_archer.png',
  './assets/units/eastern/spearman.png',
  './assets/units/eastern/swordsman.png',

  './assets/units/islamic/archer.png',
  './assets/units/islamic/cavalry.png',
  './assets/units/islamic/general.png',
  './assets/units/islamic/horse_archer.png',
  './assets/units/islamic/spearman.png',
  './assets/units/islamic/swordsman.png',

  './assets/units/northern/archer.png',
  './assets/units/northern/cavalry.png',
  './assets/units/northern/general.png',
  './assets/units/northern/horse_archer.png',
  './assets/units/northern/spearman.png',
  './assets/units/northern/swordsman.png',
];

// Full precache on install so every image, audio track, and font works offline.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const requests = PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }));
      await cache.addAll(requests);
      await self.skipWaiting();
    })()
  );
});

// Remove previous game caches and take control of open pages.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  // App shell navigations are always served from the precached shell so the
  // game launches instantly and works fully offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const shell = await cache.match(APP_SHELL);
        if (shell) return shell;
        try {
          return await fetch(request);
        } catch {
          return new Response('Offline — open the app once online to finish installation.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // Cache-first for all game assets; runtime-cache anything else same-origin.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response && response.status === 200 && response.type === 'basic') {
          cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      } catch (err) {
        throw err;
      }
    })()
  );
});
