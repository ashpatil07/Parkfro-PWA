
"use strict";

/* =========================================
   PARKFRO PWA SERVICE WORKER
   Cache Version: v4
   ========================================= */

const CACHE_PREFIX = "parkfro-pwa-";
const CACHE_VERSION = "v4";

const STATIC_CACHE =
    CACHE_PREFIX + "static-" + CACHE_VERSION;

const RUNTIME_CACHE =
    CACHE_PREFIX + "runtime-" + CACHE_VERSION;

const ACTIVE_CACHES = [
    STATIC_CACHE,
    RUNTIME_CACHE
];

const APP_SCOPE = self.registration.scope;


/* =========================================
   CORE APPLICATION ASSETS
   ========================================= */

const CORE_ASSETS = [

    // Application pages

    "./index.html",
    "./otp.html",
    "./location.html",
    "./home.html",
    "./find-parking.html",
    "./parking-details.html",
    "./profile.html",

    // Manifest

    "./manifest.json",

    // Stylesheet

    "./assets/css/style.css",

    // JavaScript files

    "./assets/js/app.js",
    "./assets/js/pwa.js",
    "./assets/js/otp.js",
    "./assets/js/location.js",
    "./assets/js/parking-data.js",
    "./assets/js/home.js",
    "./assets/js/find-parking.js",
    "./assets/js/parking-details.js",
    "./assets/js/navigation.js",
    "./assets/js/profile.js",

    // Branding

    "./assets/images/logo.jpg",

    // Application icons

    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",
    "./assets/icons/icon-maskable-512.png",
    "./assets/icons/apple-touch-icon.png",
    "./assets/icons/favicon-32.png"

];


/* =========================================
   OPTIONAL ASSETS
   ========================================= */

const OPTIONAL_ASSETS = [
    "./offline.html"
];


/* =========================================
   URL HELPERS
   ========================================= */

function getAbsoluteUrl(path) {

    return new URL(path, APP_SCOPE).href;

}

const CORE_URLS = new Set(
    CORE_ASSETS.map(getAbsoluteUrl)
);

const OPTIONAL_URLS = new Set(
    OPTIONAL_ASSETS.map(getAbsoluteUrl)
);


/* =========================================
   INSTALL SERVICE WORKER
   ========================================= */

self.addEventListener("install", function (event) {

    console.log(
        "[Parkfro SW] Installing:",
        CACHE_VERSION
    );

    event.waitUntil(

        (async function () {

            const cache = await caches.open(
                STATIC_CACHE
            );

            const requests = CORE_ASSETS.map(
                function (asset) {

                    return new Request(
                        getAbsoluteUrl(asset),
                        {
                            cache: "reload"
                        }
                    );

                }
            );

            await cache.addAll(requests);

            for (const asset of OPTIONAL_ASSETS) {

                try {

                    await cache.add(
                        new Request(
                            getAbsoluteUrl(asset),
                            {
                                cache: "reload"
                            }
                        )
                    );

                } catch (error) {

                    console.warn(
                        "[Parkfro SW] Optional asset unavailable:",
                        asset,
                        error
                    );

                }

            }

            console.log(
                "[Parkfro SW] Installation completed:",
                CACHE_VERSION
            );

        })()

    );

});


/* =========================================
   ACTIVATE SERVICE WORKER
   ========================================= */

self.addEventListener("activate", function (event) {

    event.waitUntil(

        (async function () {

            const cacheNames = await caches.keys();

            await Promise.all(

                cacheNames.map(function (cacheName) {

                    if (
                        cacheName.startsWith(CACHE_PREFIX) &&
                        !ACTIVE_CACHES.includes(cacheName)
                    ) {

                        console.log(
                            "[Parkfro SW] Removing old cache:",
                            cacheName
                        );

                        return caches.delete(cacheName);

                    }

                    return Promise.resolve(false);

                })

            );

            await self.clients.claim();

            console.log(
                "[Parkfro SW] Activated:",
                CACHE_VERSION
            );

        })()

    );

});


/* =========================================
   CACHE SAFETY
   ========================================= */

function isCacheableResponse(response) {

    if (!response) {

        return false;

    }

    if (
        response.status !== 200 ||
        response.type !== "basic" ||
        response.redirected
    ) {

        return false;

    }

    const cacheControl =
        response.headers.get("Cache-Control") || "";

    if (/no-store|private/i.test(cacheControl)) {

        return false;

    }

    return true;

}


/* =========================================
   CACHE LOOKUP
   ========================================= */

async function findCachedResource(request) {

    const runtimeCache = await caches.open(
        RUNTIME_CACHE
    );

    const runtimeResponse =
        await runtimeCache.match(request);

    if (runtimeResponse) {

        return runtimeResponse;

    }

    const staticCache = await caches.open(
        STATIC_CACHE
    );

    return staticCache.match(request);

}


/* =========================================
   STORE APPROVED RESOURCE
   ========================================= */

async function storeResource(request, response) {

    if (!isCacheableResponse(response)) {

        return;

    }

    const url = new URL(request.url);

    // Only explicitly approved resources
    // may be stored in the runtime cache.

    if (
        !CORE_URLS.has(url.href) &&
        !OPTIONAL_URLS.has(url.href)
    ) {

        return;

    }

    try {

        const cache = await caches.open(
            RUNTIME_CACHE
        );

        await cache.put(
            request,
            response.clone()
        );

    } catch (error) {

        console.warn(
            "[Parkfro SW] Cache write failed:",
            error
        );

    }

}


/* =========================================
   NETWORK FIRST STRATEGY
   ========================================= */

async function networkFirst(request) {

    try {

        const response = await fetch(
            request,
            {
                cache: "no-cache"
            }
        );

        await storeResource(
            request,
            response
        );

        return response;

    } catch (error) {

        const cachedResponse =
            await findCachedResource(request);

        if (cachedResponse) {

            return cachedResponse;

        }

        return new Response(
            "Resource unavailable.",
            {
                status: 503,
                headers: {
                    "Content-Type":
                        "text/plain; charset=utf-8",
                    "Cache-Control": "no-store"
                }
            }
        );

    }

}


/* =========================================
   CACHE FIRST STRATEGY
   ========================================= */

async function cacheFirst(request) {

    const cachedResponse =
        await findCachedResource(request);

    if (cachedResponse) {

        return cachedResponse;

    }

    try {

        const response = await fetch(request);

        await storeResource(
            request,
            response
        );

        return response;

    } catch (error) {

        return new Response(
            "Resource unavailable.",
            {
                status: 503,
                headers: {
                    "Content-Type":
                        "text/plain; charset=utf-8",
                    "Cache-Control": "no-store"
                }
            }
        );

    }

}


/* =========================================
   OFFLINE FALLBACK
   ========================================= */

async function getOfflineResponse() {

    const offlineUrl =
        getAbsoluteUrl("./offline.html");

    const cachedOfflinePage =
        await findCachedResource(offlineUrl);

    if (cachedOfflinePage) {

        return cachedOfflinePage;

    }

    const offlineHTML = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta
                name="viewport"
                content="width=device-width, initial-scale=1"
            >
            <title>Parkfro - Connection unavailable</title>

            <style>
                body {
                    margin: 0;
                    padding: 24px;
                    font-family: Arial, sans-serif;
                    background: #ffffff;
                    color: #111111;
                    min-height: 100vh;
                    box-sizing: border-box;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                }

                main {
                    max-width: 400px;
                }

                p {
                    color: #666666;
                    line-height: 1.6;
                }

                button {
                    width: 100%;
                    padding: 15px 24px;
                    background: #111111;
                    color: #ffffff;
                    border: none;
                    border-radius: 30px;
                    font-size: 16px;
                    cursor: pointer;
                }
            </style>
        </head>

        <body>
            <main>
                <h1>Parkfro</h1>

                <h2>Connection unavailable</h2>

                <p>
                    Please check your internet connection
                    and try again.
                </p>

                <button onclick="window.location.reload()">
                    Try again
                </button>
            </main>
        </body>
        </html>
    `;

    return new Response(
        offlineHTML,
        {
            status: 503,
            headers: {
                "Content-Type":
                    "text/html; charset=utf-8",
                "Cache-Control": "no-store"
            }
        }
    );

}


/* =========================================
   PAGE NAVIGATION
   ========================================= */

async function handleNavigation(request) {

    try {

        const response = await fetch(
            request,
            {
                cache: "no-cache"
            }
        );

        await storeResource(
            request,
            response
        );

        return response;

    } catch (error) {

        // Do not restore cached authenticated
        // pages when the network is unavailable.

        return getOfflineResponse();

    }

}


/* =========================================
   FETCH REQUEST HANDLER
   ========================================= */

self.addEventListener("fetch", function (event) {

    const request = event.request;

    // Never cache POST, PATCH, PUT or DELETE.

    if (request.method !== "GET") {

        return;

    }

    const url = new URL(request.url);

    // Ignore external services.

    if (url.origin !== self.location.origin) {

        return;

    }

    // Ignore resources outside the PWA scope.

    if (!url.href.startsWith(APP_SCOPE)) {

        return;

    }

    const scopePath =
        new URL(APP_SCOPE).pathname;

    const relativePath =
        url.pathname.slice(scopePath.length);

    // Never intercept API requests.

    if (/(^|\/)api(\/|$)/i.test(relativePath)) {

        return;

    }

    // Never intercept dynamic server endpoints.

    if (/\.(php|aspx|jsp)$/i.test(relativePath)) {

        return;

    }

    // Never cache authorization-based requests.

    if (request.headers.has("Authorization")) {

        return;

    }

    const cleanUrl =
        url.origin + url.pathname;

    // HTML navigation: network first.

    if (request.mode === "navigate") {

        if (
            relativePath === "" ||
            CORE_URLS.has(cleanUrl) ||
            OPTIONAL_URLS.has(cleanUrl)
        ) {

            event.respondWith(
                handleNavigation(request)
            );

        }

        return;

    }

    // Only approved static resources.

    if (
        CORE_URLS.has(url.href) ||
        OPTIONAL_URLS.has(url.href)
    ) {

        if (
            /\.(html|json)$/i.test(url.pathname)
        ) {

            event.respondWith(
                networkFirst(request)
            );

        } else {

            event.respondWith(
                cacheFirst(request)
            );

        }

    }

});


/* =========================================
   PWA UPDATE MESSAGES
   ========================================= */

self.addEventListener("message", function (event) {

    if (!event.data) {

        return;

    }

    // Activate waiting service worker
    // after user confirms the update.

    if (event.data.type === "SKIP_WAITING") {

        event.waitUntil(
            self.skipWaiting()
        );

        return;

    }

    // Return active cache version.

    if (event.data.type === "GET_VERSION") {

        if (event.ports && event.ports[0]) {

            event.ports[0].postMessage({

                version: CACHE_VERSION,

                staticCache: STATIC_CACHE,

                runtimeCache: RUNTIME_CACHE

            });

        }

    }

});
