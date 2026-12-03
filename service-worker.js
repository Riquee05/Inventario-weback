const CACHE_NAME = "inventario-ti-v2";
const FILES = ["./index.html", "./style.css", "./app.js", "./inventory-core.mjs", "./manifest.json", "./icon.svg"];
const allowed = new Set(FILES.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
});

self.addEventListener("activate", event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(
        keys.filter(key => key.startsWith("inventario-ti-") && key !== CACHE_NAME).map(key => caches.delete(key))
    )));
});

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
    if (request.mode === "navigate") {
        event.respondWith(fetch(request).catch(async () =>
            (await caches.match(new URL("./index.html", self.registration.scope).href)) || Response.error()
        ));
    } else if (allowed.has(request.url)) {
        event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
    }
});
