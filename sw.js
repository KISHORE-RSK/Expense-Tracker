/**
 * Service Worker for Expense Tracker PWA ("Spendly")
 * 
 * Shared Design Tokens & Configuration:
 * - App Name: Expense Tracker (Short Name: Spendly)
 * - Cache Name: expense-tracker-v1
 * - Primary: #2F5D8A, Accent Teal: #3AA6A0
 * - Income Green: #2E9E6B, Expense Coral: #D9534F, Warning Amber: #D9A441
 * - All paths are relative to ensure portability across subdirectories (e.g. GitHub Pages)
 */

// ============================================================================
// 1. CACHE CONFIGURATION & PRECACHE ASSETS
// ============================================================================

const CACHE_NAME = 'expense-tracker-v1';

/**
 * List of essential core assets to precache during service worker installation.
 * Relative paths are used so the PWA works seamlessly in sub-folders (e.g., GitHub Pages).
 */
const PRECACHE_ASSETS = [
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-maskable.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.4/chart.umd.min.js'
];

// ============================================================================
// 2. HELPER FUNCTIONS
// ============================================================================

/**
 * Broadcasts a message to all open window clients controlled by this service worker.
 * Used to notify the UI when a new service worker update is ready.
 * 
 * @param {Object} message - The payload to send to clients
 */
async function notifyClients(message) {
  const windowClients = await self.clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  });
  for (const client of windowClients) {
    client.postMessage(message);
  }
}

// ============================================================================
// 3. INSTALL EVENT
// ============================================================================

/**
 * Install event listener:
 * - Opens the versioned cache and precaches the defined assets.
 * - Broadcasts { type: 'SW_UPDATE_AVAILABLE' } to active clients if an update is found.
 * - Calls self.skipWaiting() to allow the new service worker to activate immediately.
 */
self.addEventListener('install', (event) => {
  console.log(`[SW] Install event triggered for ${CACHE_NAME}`);

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        console.log('[SW] Precaching offline assets...');
        try {
          await cache.addAll(PRECACHE_ASSETS);
        } catch (error) {
          console.warn('[SW] Precache addAll encountered missing assets; falling back to individual caching:', error);
          // Fallback to caching available files individually to avoid failing installation
          await Promise.allSettled(
            PRECACHE_ASSETS.map((asset) =>
              cache.add(asset).catch((err) => console.warn(`[SW] Skipping uncached asset ${asset}:`, err))
            )
          );
        }
      })
      .then(async () => {
        // If there is already an active service worker controlling clients, notify them of an update
        if (self.registration && self.registration.active) {
          console.log('[SW] New version waiting/installing. Notifying clients...');
          await notifyClients({ type: 'SW_UPDATE_AVAILABLE' });
        }
      })
      .then(() => {
        // Force the waiting service worker to become the active service worker
        console.log('[SW] Calling self.skipWaiting()');
        return self.skipWaiting();
      })
  );
});

// ============================================================================
// 4. ACTIVATE EVENT
// ============================================================================

/**
 * Activate event listener:
 * - Purges stale caches from older versions.
 * - Claims all open clients so the new service worker takes immediate effect.
 */
self.addEventListener('activate', (event) => {
  console.log(`[SW] Activate event triggered for ${CACHE_NAME}`);

  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log(`[SW] Deleting old cache: ${cacheName}`);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW] Claiming clients for immediate control');
        return self.clients.claim();
      })
  );
});

// ============================================================================
// 5. FETCH EVENT STRATEGY
// ============================================================================

/**
 * Fetch event listener:
 * - Cache-First for same-origin app files and CDN resources (Chart.js):
 *   Check cache -> Return cached response if hit -> Fallback to network -> Cache fresh response clone.
 * - Network-First for external/other requests:
 *   Fetch from network -> If network fails, fallback to cache.
 * - Handles offline navigation fallback for Single Page Application routing.
 */
self.addEventListener('fetch', (event) => {
  // Only handle standard GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  const url = new URL(event.request.url);

  // Identify same-origin and CDN requests
  const isSameOrigin = url.origin === self.location.origin;
  const isCDN = url.hostname === 'cdnjs.cloudflare.com';

  if (isSameOrigin || isCDN) {
    // ------------------------------------------------------------------------
    // STRATEGY: Cache-First (with Network Fallback and Dynamic Caching)
    // ------------------------------------------------------------------------
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }

        // For navigation requests where exact URL was not cached (e.g., directory root / or sub-path),
        // attempt matching index.html before hitting network
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html').then((indexResponse) => {
            if (indexResponse) {
              return indexResponse;
            }
            return fetchAndCache(event.request);
          });
        }

        return fetchAndCache(event.request);
      }).catch((error) => {
        // Offline fallback for navigation requests
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        throw error;
      })
    );
  } else {
    // ------------------------------------------------------------------------
    // STRATEGY: Network-First (with Cache Fallback)
    // ------------------------------------------------------------------------
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          // Cache successful response dynamically
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            (networkResponse.type === 'basic' || networkResponse.type === 'cors')
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // If network is offline, return matching cached resource if available
          return caches.match(event.request);
        })
    );
  }
});

/**
 * Fetches request from network and caches a clone in the versioned cache upon success.
 * 
 * @param {Request} request 
 * @returns {Promise<Response>}
 */
function fetchAndCache(request) {
  return fetch(request).then((networkResponse) => {
    // Validate response before caching
    if (
      !networkResponse ||
      networkResponse.status !== 200 ||
      (networkResponse.type !== 'basic' && networkResponse.type !== 'cors')
    ) {
      return networkResponse;
    }

    const responseClone = networkResponse.clone();
    caches.open(CACHE_NAME).then((cache) => {
      cache.put(request, responseClone);
    });

    return networkResponse;
  });
}

// ============================================================================
// 6. MESSAGE EVENT (CLIENT COMMUNICATION)
// ============================================================================

/**
 * Message event listener:
 * - Listens for 'SKIP_WAITING' messages from client pages to trigger activation.
 */
self.addEventListener('message', (event) => {
  if (
    event.data === 'SKIP_WAITING' ||
    (event.data && event.data.type === 'SKIP_WAITING')
  ) {
    console.log('[SW] Received SKIP_WAITING signal. Activating immediately...');
    self.skipWaiting();
  }
});
