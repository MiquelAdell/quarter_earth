// Keeps one complete version of the game in the browser, so that it works
// without a connection. build.py fills in the version and the files.
const VERSION = "322978b88e89";
const FILES = {
 "LICENSE": "sha256-hIahDEOTzuHCU5J2nd07LWwkLW7Hko4UFO//ffsvB+8=",
 "app.js": "sha256-h3n3S7Xoga8vxykIr9+WXfqFt2wN4pW8iB4C5VzvUqc=",
 "backend.js": "sha256-0otBWXxlL1hVPCL/+n2mqadGEDK26X2aUn+I8t0fsJ4=",
 "browser.js": "sha256-H3t8SKS1e9b2Xl8C/qlIGSOkVGu5H34RfdGCLGAkZek=",
 "cards.json": "sha256-qG3RQlX430k670EjGtPCFfGG8e3e7EGWBG1JooY/bJI=",
 "config.json": "sha256-r15UR8z/0KVkccHTVbiAn59nU5teeNxUU3JLlobh90Y=",
 "dialog.css": "sha256-TmNDHCQw5oeKLs1Cs/sbSiOA6nyTWDNNH/f42581VzE=",
 "dialog.js": "sha256-vuxKGY8E95I/lUf+WceqMrxCvCWAi/27Sm7bHgBKSBs=",
 "engine.wasm": "sha256-FWoC6TlhsJdxQAQSB/EaKULPySuT6PWJazUnmCT3M18=",
 "epilogue.css": "sha256-6NfrHH27D92aNRZRxHqBmxdC5E2rMuhELH2s+EvXuJk=",
 "epilogue.js": "sha256-1CvZt2oEXJfI/VG8wdqvTcw3RxPreIF5KohE7QqSqOc=",
 "guide-ca.html": "sha256-EVe5rvtxvgRFYU71fUvT80ifE7vOe/VndVepGB6XgeI=",
 "guide-en.html": "sha256-7LOoWItwc7G1SSNhKpHujeFYupEzseDGKR4+lQfL9qA=",
 "guide-es.html": "sha256-jK5lgRKCcMDSBIlRnW7Z60LT6iPCo5xLNXBZOjCqyoE=",
 "hector.wasm": "sha256-wwFTKYV5OcTsj9kMz/Ff1en3snCm54AbgzqK3rbdfN0=",
 "index.html": "sha256-BnFe+5+iA7xe5CkARFCOz/TC0YkBwMXztgrrl5XvUS4=",
 "intro.css": "sha256-x9NCGynEl8Up1HUFjQ5ipAyx2QDGqZiJrelwmGh0A2g=",
 "intro.js": "sha256-UWcW97VOAY1Mt5bt76sl9OlqA5gbP2mYz+lbBDkKjVM=",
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
 "photos/51.jpg": "sha256-WT02jfZtlcY4p3JA9Q07KJ86Jw05ji1r8sX/Uq/+t6o=",
 "photos/52.jpg": "sha256-vdFaEBn0QFPzsWFebuXNz8GJ1Bal9XV1JJMT1oEMRsk=",
 "photos/53.jpg": "sha256-PG1R6oBmw3cTw+Mljkv7XM0/hDxUg1IGwha/lHpRfYg=",
 "photos/54.jpg": "sha256-QHTgXPHfsApDyvpZ2v6PUPd1rOQoqp3i54YeGKbsFPE=",
 "photos/55.jpg": "sha256-D5DVOMW9Mucrbi6hZaVEYVNG6wBQSe8FOSxB1DyW3nM=",
 "photos/6.jpg": "sha256-fg+3IWgb+8jIH/0zzNKe6MIdgpNqv4WeGlS62hVvF0c=",
 "photos/7.jpg": "sha256-9uhW9nZ8iwsiGXi26ot8trATnJ7r8g7Wr9rAsA+Je6Q=",
 "photos/8.jpg": "sha256-fuDGrunzRLI9p8L5acyF4hYmRrCjdg2dFlYkRoUNr6I=",
 "photos/9.jpg": "sha256-KTJ74uZ5aCAMkzEHosnz8zcbTug70OPjZKvDNWQSDDg=",
 "photos/credits.html": "sha256-SI4F5pZSBcZTyeMZyRaKBRL9jx2xQ5OCv1OBjXd7s4o=",
 "poster.css": "sha256-03WUp+uqS6/x4ZwSGnt8Tfcq0bhH52O4YjvUSFSryBA=",
 "print/kit-ca-bw.html": "sha256-bFI1QDDx9J3ZuyjpMAJAs/nHa8u+yLWN3OvrMk5VxYc=",
 "print/kit-ca-press.html": "sha256-sH7Cc2uboyTcdh4PVM6I621oWZtxoKl9L4iNZ51bOKM=",
 "print/kit-ca.html": "sha256-nLy4xNLVq4E/D0H+3+YFQ8tG8cTl6v75EjeSJvdwZiE=",
 "print/kit-en-bw.html": "sha256-QV7W92ONKkM+7P11eGQm3H/r3P+2RwQswvoF1rraY8U=",
 "print/kit-en-press.html": "sha256-HSnZH1iUR7SdBnxTO+P7Yn/X++/eRqFvLeLmSOZO0Uc=",
 "print/kit-en.html": "sha256-IC7KHQNx3bChWdzsbfIoVGqoZH+lxO4qFw4aLD/3E9M=",
 "print/kit-es-bw.html": "sha256-LQtBTYS8nQ9ngV6Wv+o5horIS3jJgEaJVosD6gtzJAA=",
 "print/kit-es-press.html": "sha256-o2Kx0NVRxYXEZdV8zaubh+ehw/DyeO9elNrILslS8Do=",
 "print/kit-es.html": "sha256-gi4IthzleqZDB74Df7O9lvR+OakdxmFROxc+L9xc08w=",
 "print/printing-ca.html": "sha256-SJfQ7H2OAlsqKiZgsZmswrCsk7+TmWd8T36pJAcWa64=",
 "print/printing-en.html": "sha256-+Ir+nIBOBxKNmbja+my9oHMfpL7yYzeKQj8v3t2sMOA=",
 "print/printing-es.html": "sha256-HwGVy2nSn8GmzEZnLVTRZOZ2i/fcBaB2vMxA9fWxRgE=",
 "qr.js": "sha256-bF1xE87VpSqNIGk0mWKZFLlSbqdTWy84gSoYY4R/sSQ=",
 "qr.svg": "sha256-wxeLh1Xe9+qWAICJj/VZbxieOsVvixkX6Z6wwon3BBA=",
 "recap.css": "sha256-xgDaFyp29yj07SYScF0b3zHd1KrD+sVzqCqA24OzuJs=",
 "recap.js": "sha256-WYs5eK3VESgOCuaKn35UHoEIbV2z0kEkqzT1qZf8ysw=",
 "results.css": "sha256-RSer8ah60wzooXaqCG6PuKfqOlj32ZO+A2J562XGdKw=",
 "results.js": "sha256-PsRfaPUZbZME7sUeoA9pzvj9i6k7PUTnN1eOP9LGR8Y=",
 "send.js": "sha256-00eq5lcpK9t8Lmm18KbzEjpFpkR24ms69zhjLlAdj5U=",
 "share.css": "sha256-yjVd0HF8RTnqfcTgxTzhwCaN+CdPIj6aAT6hPd/YzUA=",
 "share.js": "sha256-gkCAUoGdtkIVValYK04nMl0sJNFDn4V4dVwOd1WfpgE=",
 "style.css": "sha256-Afgs77uMaGBKeG4S6aU5X7xSYoqiH/bwdtqPGxYCLh8=",
 "worker.js": "sha256-JSV2K3xn4daU63NclsPsp3RuxVyvl3KjkkHBgMqbJdw=",
 "year.css": "sha256-/4Q+p/wtL7WaspXVPjevWryG2PqeiBGwQbi7o8vflhk=",
 "year.js": "sha256-AUBYIgXn9+2OMOQS5A41oK6dGJygNxU4ndF1gIKdGsE="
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
