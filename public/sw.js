/**
 * Service Worker — damit die App vom Homescreen aufgeht, auch ohne Netz.
 *
 * Zwei Regeln, mehr nicht:
 *
 *   /api/  gehoert nie hierher. Das sind Tagebuecher, keine Statik, und der
 *          Worker schickt sie ausdruecklich mit no-store. Anfragen dorthin
 *          laufen unberuehrt durch — was offline verlorenginge, faengt die
 *          Warteschlange in app.js ab, nicht dieser Cache.
 *
 *   Statik wird aus dem Vorrat bedient und im Hintergrund erneuert. Eine
 *          Aenderung ist damit beim uebernaechsten Aufruf da. Fuer die Seite
 *          selbst ist das zu langsam, darum geht die zuerst ans Netz und
 *          faellt nur zurueck, wenn keins da ist.
 *
 * VORRAT hochzaehlen, wenn sich die Liste aendert — dann wird alles Alte
 * beim naechsten Start weggeraeumt.
 */
const VORRAT = "kur-1";

const SCHALE = [
  "/",
  "/index.html",
  "/style.css",
  "/fonts.css",
  "/app.js",
  "/manifest.webmanifest",
  "/fonts/fraunces-latin.woff2",
  "/fonts/fraunces-latin-ext.woff2",
  "/fonts/karla-latin.woff2",
  "/fonts/karla-latin-ext.woff2",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(
    caches.open(VORRAT)
      // addAll bricht ab, sobald eine Datei fehlt — dann kaeme der Worker nie
      // hoch. Lieber einzeln und das Fehlende auslassen.
      .then((c) => Promise.all(SCHALE.map((p) => c.add(p).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== VORRAT).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (ev) => {
  const anfrage = ev.request;
  if (anfrage.method !== "GET") return;

  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;   // niemals aufheben

  // Die Seite selbst: erst das Netz, damit eine neue Fassung sofort ankommt.
  if (anfrage.mode === "navigate") {
    ev.respondWith(
      fetch(anfrage)
        .then((r) => {
          const kopie = r.clone();
          caches.open(VORRAT).then((c) => c.put("/index.html", kopie)).catch(() => {});
          return r;
        })
        .catch(() => caches.match("/index.html").then((r) => r || caches.match("/")))
    );
    return;
  }

  ev.respondWith(
    caches.match(anfrage).then((treffer) => {
      const frisch = fetch(anfrage)
        .then((r) => {
          if (r && r.ok) {
            const kopie = r.clone();
            caches.open(VORRAT).then((c) => c.put(anfrage, kopie)).catch(() => {});
          }
          return r;
        })
        .catch(() => treffer);
      return treffer || frisch;
    })
  );
});
