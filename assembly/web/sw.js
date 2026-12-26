// Keeps one complete version of the game in the browser, so that it works
// without a connection. build.py fills in the version and the files.
const VERSION = "%VERSION%";
const FILES = /* %FILES% */ {};
// The origin also hosts the card website. Leave other caches alone.
const PREFIX = "almosthalfearth-play-";
const NAME = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  // The checksums reject the version if any file is from another one, for
  // example while a new version is being published. The browser tries again.
  const requests = Object.entries(FILES).map(
    ([name, integrity]) => new Request(name, { cache: "reload", integrity }),
  );
  event.waitUntil(
    caches
      .open(NAME)
      .then((cache) => cache.addAll(requests))
      .catch(async (e) => {
        await caches.delete(NAME);
        throw e;
      }),
  );
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && name !== NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      // Protect the first visit too, without waiting for a reload.
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("message", ({ data }) => {
  if (data === "activate") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const { method, url } = event.request;
  const { origin, pathname } = new URL(url);
  const root = new URL(self.registration.scope);
  if (method !== "GET" || origin !== root.origin) return;
  const name = pathname.slice(root.pathname.length) || "index.html";
  if (!Object.hasOwn(FILES, name)) return;
  event.respondWith(
    caches
      .open(NAME)
      .then((cache) => cache.match(new URL(name, root)))
      .then((kept) => kept ?? fetch(event.request)),
  );
});
