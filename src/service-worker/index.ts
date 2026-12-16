/**
 * Service worker for offline support and faster repeat visits.
 *
 * On install it precaches the hashed build assets and the static files every
 * page needs. At runtime it serves those cache-first, and everything else
 * network-first with a cache fallback, so the site keeps working offline.
 */
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { asset, resolve } from '$app/paths';
import type { AssetPath } from '$app/types';
import { offlineFallbacks, shellFiles } from '#lib/precache.ts';

const sw = self as unknown as ServiceWorkerGlobalScope;

const CACHE = `nexenne-cache-${version}`;
const base = resolve('/[[lang=lang]]', {}).slice(0, -1);

// immutable holds the hashed app assets; assets holds everything in static. Both
// list paths relative to the base path.
const PRECACHE = [
	...immutable.map((file) => asset(file.path as AssetPath)),
	...shellFiles(
		assets.map((file) => asset(file.path)),
		base
	)
];

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== CACHE) await caches.delete(key);
			}
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== location.origin) return;

	// Versioned build assets never change, so serve them straight from cache.
	if (PRECACHE.includes(url.pathname)) {
		event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
		return;
	}

	// Pages & everything else: network-first, falling back to cache when offline.
	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			try {
				const response = await fetch(request);
				if (response.ok && response.type === 'basic') {
					cache.put(request, response.clone());
				}
				return response;
			} catch {
				const cached = await cache.match(request);
				if (cached) return cached;
				// Last resort for navigations: a cached home page, the visitor's language first.
				if (request.mode === 'navigate') {
					for (const path of offlineFallbacks(url.pathname, base)) {
						const fallback = await cache.match(path);
						if (fallback) return fallback;
					}
				}
				throw new Error('offline and not cached');
			}
		})()
	);
});
