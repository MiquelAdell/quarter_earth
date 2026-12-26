// Keeps one complete version of the game in the browser, so that it works
// without a connection. build.py fills in the version and the files.
const VERSION = "bbd515dc269c";
const FILES = {
 "LICENSE": "sha256-hIahDEOTzuHCU5J2nd07LWwkLW7Hko4UFO//ffsvB+8=",
 "app.js": "sha256-lwKiXZrpIhpt0A1qn8HhSkS9Hb47ulG5O9hQkC9VP6o=",
 "backend.js": "sha256-X78uX7a9J7TviT29JTvMoA6v5yICYPCiXEk9gHGg/i8=",
 "browser.js": "sha256-XeE1ZkTPCVwzGY+GZAWsNSNxNQDbhVoOw7jI8eIlazk=",
 "cards.json": "sha256-p8bLu6knOwqsLVIhcmvA+nWYdK1ijKdXAN62/eXSBKs=",
 "config.json": "sha256-g7CsohuUzLLvjTPYxMGlY1vTGgLSvakpphSPmInA8Cg=",
 "dialog.css": "sha256-TmNDHCQw5oeKLs1Cs/sbSiOA6nyTWDNNH/f42581VzE=",
 "dialog.js": "sha256-xuAR4dvu/c097fdr9i1WwAq1nPtW2UHl0hch8YRbiWY=",
 "engine.wasm": "sha256-IqlCdkIOGsUNkT29QFEMzZxdf8uqMg3vi9BIhGV063o=",
 "guide-ca.html": "sha256-4+yV7Y1k/6tPyywUOkiYttBDPleptLQj0FsnpGq4rG8=",
 "guide-en.html": "sha256-NMwJEQ41a2BG8N9P05CBoRAujy09E3zdd4thrDKomNo=",
 "guide-es.html": "sha256-5qKbFvakDZulIXux68pg9xwmg3Bt0pgOBDlUsKLZ+7s=",
 "hector.wasm": "sha256-wwFTKYV5OcTsj9kMz/Ff1en3snCm54AbgzqK3rbdfN0=",
 "index.html": "sha256-j5tHp0uzKDaAc2RS4ULmmwzAkx10qtPcX6hcnK+W3cE=",
 "intro.css": "sha256-x9NCGynEl8Up1HUFjQ5ipAyx2QDGqZiJrelwmGh0A2g=",
 "intro.js": "sha256-poInEFN1VWRdrYkvPlzy10FmQd0OFxr+po4FHEPmNI0=",
 "mandates.json": "sha256-ygstydEOrL5SpjB86j3ik9GEK2gqq/fBh9Y9nXTxvmQ=",
 "photos/1.jpg": "sha256-doZluhU5SIWMgfhVQJIqaIJ1KZsVfxhJQpVc7cdvQzE=",
 "photos/10.jpg": "sha256-MkCZH/LmaKYhViiqu0NZlSDmdKXHU17qQvOJ04HwxtM=",
 "photos/11.jpg": "sha256-nml2DA8IAcEZHTZ56ZBWLXb2gwhlObo2y4aOksUTlSQ=",
 "photos/12.jpg": "sha256-jIhoY298JF5ksOGhKor/zTYKlJUdJje906a99DsuyA4=",
 "photos/13.jpg": "sha256-4fO4/iuQPSpbxnigaZ64N4s0wgutb8LSvI7+G/nt1lA=",
 "photos/14.jpg": "sha256-FzOQavO3FkedqkPizr18JJI1vWH+14W3gOSy6U4/44s=",
 "photos/15.jpg": "sha256-3z43epcaHyjpKj16FDaGty9vYjlcAMHujRqp941g1gs=",
 "photos/16.jpg": "sha256-5YZQLrPYJ3J0WzxwPuqatPS5oQZ36CuyZGaSOPVZFkY=",
 "photos/17.jpg": "sha256-l8eFoNPM9lFX4Zda/eXvhf527QxLTkVXBCMItlV9bbE=",
 "photos/18.jpg": "sha256-wvcTiPVhIKqnE8UIG3M8eW2QrCwCZpcsdYLfLSAjVkw=",
 "photos/19.jpg": "sha256-+CfEjBPlfrDeIypRJPP2IAUlCDmsNUJBZAQ7WJrOpyo=",
 "photos/2.jpg": "sha256-quJcdx57+4ZvSPtqq+VZmq+Pz5VFlET7CggmoK+RDuo=",
 "photos/20.jpg": "sha256-n/n/HSxSLyfVQk2XyWS8FBD/RrkYatl4RtUjBzsz62g=",
 "photos/21.jpg": "sha256-knhdtJbvTmKYMUZAb8oDtQb8CIEX90LnZE5STlY+cFo=",
 "photos/22.jpg": "sha256-CAbEYo+6uCzoFAZSUhKiP8MEcxVH4KrmCZmLXrP6Ghs=",
 "photos/23.jpg": "sha256-Ji+mgqNkrx28hrkalNObeEdVdZcu8L974ta9xRDKwEU=",
 "photos/24.jpg": "sha256-QsyHtJ+JHnOxLMQmBbktNbOpstSa1tdsY15ywDIS7Dk=",
 "photos/25.jpg": "sha256-CXAh0NlB7CRbYklOd07yGD0pRSBa75Y9SXO6/Ct0Xtc=",
 "photos/26.jpg": "sha256-FKyUJT/4XEfwOCOUtY8tYa42iKApX6pHKp7RUmPGT1Y=",
 "photos/27.jpg": "sha256-banSbxxSPpiqtJo15FdlRa+kTjZY41IIqoD/67ToVlw=",
 "photos/28.jpg": "sha256-h6A1/nN02oUYeAoOyICnzBXQpZssc0lG8kJb/lLrDGU=",
 "photos/29.jpg": "sha256-+jBCh+DOhzbkn9AJtYH2r+bYZoeL2+HP7OR9e4qFjI0=",
 "photos/3.jpg": "sha256-hmD93EajS+gJiArGCROFT70ToZf2AVFNegKRRaJ3lvw=",
 "photos/30.jpg": "sha256-8+pkdyszxkdnYrVsk4LIWOhhPC4uhnwTiLyyKchO6Kw=",
 "photos/31.jpg": "sha256-Cs0sS9IlFLBojNFNCwhB0bIVfgLEuOY2sxcP4hdGnXo=",
 "photos/32.jpg": "sha256-P1Lku29PJtNgBZsysL558acFYwquKEO4Vm2LgfFmIis=",
 "photos/33.jpg": "sha256-bpVDgL1NZsCAYBFFGC1gT/rUpGFxUUyB1+czf8PhR+s=",
 "photos/34.jpg": "sha256-aHpwNUCcIg6CisYCFYNaqL9fUruPhs0gAzRoEGWS82I=",
 "photos/35.jpg": "sha256-xNaYEa0/4g/Nek+sfxlsh/fJQWWNe/Lh0rifA+Ph9+I=",
 "photos/36.jpg": "sha256-FF5zgbIC5b8MzA7oykCXeAf5Oes+S1XNWj3+Xtskdl0=",
 "photos/37.jpg": "sha256-wJqxsnysmazGQUQvxsX3d4+R6Vcnh3xe8BX5qlS4OXM=",
 "photos/38.jpg": "sha256-/Swwv3fxfuK2avoI67TTkvVBjOuFPkJpymUenS/gugg=",
 "photos/39.jpg": "sha256-WHe2PFuW5dVyL1FnL6wzkChA0ogcK+UlVvIos5eRZVk=",
 "photos/4.jpg": "sha256-BQfNFtZU4TMNCMukfZ81YXBudtO9yVGAu1Fy2pX5QEY=",
 "photos/40.jpg": "sha256-NMPJbHPNs+K1cER0g7GdGV27m4dZIbFd92K4f6HGh4I=",
 "photos/41.jpg": "sha256-1lItkTYgtQSnWieWMrd8hnL43xqBJB4hB5yk3uNTAPA=",
 "photos/42.jpg": "sha256-LuttuNraDmrwEr/K/gjOJ6T6NcLHYbvvVGDg0tYBCEI=",
 "photos/43.jpg": "sha256-bg0JmesUGdr9G90UdeuFw1thkHQ6QXC5fZ1TXxUBY44=",
 "photos/44.jpg": "sha256-t+PzZCHwsBZQvd9vjctu1RoqSF7giemS3Tlx+QJ3BXI=",
 "photos/45.jpg": "sha256-SSc01iB4Yq0DKZ13nxh2Ppm5kkIFAZBVl8WK2vjfGB4=",
 "photos/46.jpg": "sha256-MZQiW4MsNwbPPQwvp0GDR5HRJVf6syu+jZSQhtyaLlI=",
 "photos/47.jpg": "sha256-JLdDVJx3gs06/xu2HW0LX+++jJ7ChtGZ+RvubHagKsg=",
 "photos/48.jpg": "sha256-4+btFALn/d9aojz88h0QXGIzaYbRjGCFKE3ny9tTMO0=",
 "photos/49.jpg": "sha256-T+OOddt4HjVjJEg/Rxsx7otXvPeFpGQdLvsflx/VxXo=",
 "photos/5.jpg": "sha256-vIo5qVkdmYqscnvlVw1eeDac6HW9pqCJaLKKYGdpIIo=",
 "photos/50.jpg": "sha256-Bt/VUNQpv0WySEcED58l7mqUhtLwwQc9UwB7pvdUaD4=",
 "photos/6.jpg": "sha256-fg+3IWgb+8jIH/0zzNKe6MIdgpNqv4WeGlS62hVvF0c=",
 "photos/7.jpg": "sha256-9uhW9nZ8iwsiGXi26ot8trATnJ7r8g7Wr9rAsA+Je6Q=",
 "photos/8.jpg": "sha256-fuDGrunzRLI9p8L5acyF4hYmRrCjdg2dFlYkRoUNr6I=",
 "photos/9.jpg": "sha256-KTJ74uZ5aCAMkzEHosnz8zcbTug70OPjZKvDNWQSDDg=",
 "photos/credits.html": "sha256-DNaSu2XGpSit0/O7xwJs//hFhJX7vKg54jGpQ33pY60=",
 "poster.css": "sha256-PlPCWN3Td20ow/pVuxAHy/M3GmCexKacc5lLNaNyc2g=",
 "print/kit-ca-bw.html": "sha256-+n3GRrenSrImTyAHAcxhAEB5ksW2UqHDxi6Sr9n5o50=",
 "print/kit-ca-press.html": "sha256-FSQ867uzOInuS5E8VmWi8uNAVFHZFMZEb3eQMCiB0Z8=",
 "print/kit-ca.html": "sha256-AH1B2uS5tDdA1QbYo7ApPbkBGgUKmdrNoR2fz3mzasU=",
 "print/kit-en-bw.html": "sha256-1RxhCJXXimJHetUe6JYuXAnEQOJI5P/lS6hbEmow6+8=",
 "print/kit-en-press.html": "sha256-gXSu2/gdhrOMz9/2rgbZjiT4b0EbGfkFxdSCQpIbPbk=",
 "print/kit-en.html": "sha256-rNqOcxwo+01amF12/3AEu7O4tTvF1lcVIoN7mSaaEqQ=",
 "print/kit-es-bw.html": "sha256-d55uE8lsgwEpLbMc4fwLxMvyJBCwsvEFfBiCDCMWHIc=",
 "print/kit-es-press.html": "sha256-42sZoczFAwmINmQTeZUyv231oWDNC7GJjWBMbVYQB34=",
 "print/kit-es.html": "sha256-IG/IcN0xYGT6Hi21RNk0SYcCL2XB/HWxGFhfoYSqwSk=",
 "print/printing-ca.html": "sha256-59TbUXySNkKTGnXk7Ia+OkDrnm3AL9qA9KlTYbfW028=",
 "print/printing-en.html": "sha256-Vv8/tubIqHA2wDLbphp4stxpgGhrBTnb3dqubpukbS0=",
 "print/printing-es.html": "sha256-Q/wJL4QlauJYmgPiz6WovokT4rkBLA5gIjPLk5qm2ms=",
 "qr.svg": "sha256-wxeLh1Xe9+qWAICJj/VZbxieOsVvixkX6Z6wwon3BBA=",
 "results.css": "sha256-RSer8ah60wzooXaqCG6PuKfqOlj32ZO+A2J562XGdKw=",
 "results.js": "sha256-2IiSP3CY66+LUnWSdCCipAGK3xu7re1UyeH8HyNlqho=",
 "style.css": "sha256-kMMbKXjBXnTWgBAuh2jFUTsKoOHlMNh8ALgHoxdqVsY=",
 "worker.js": "sha256-JSV2K3xn4daU63NclsPsp3RuxVyvl3KjkkHBgMqbJdw=",
 "year.css": "sha256-ASeJEgFg9Nzo3ybSNMqqjeojS7fjHL7LsBwbAJ1BW9s=",
 "year.js": "sha256-Vi5E2pAfJ4rjAGWWgfG0mThafVjXgKQ7edQpOssC4NU="
};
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
