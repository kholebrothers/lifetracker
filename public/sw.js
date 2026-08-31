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
 *   Statik kommt zuerst aus dem Netz und faellt nur auf den Vorrat zurueck,
 *          wenn keins da ist. Andersherum — Vorrat zuerst, Erneuerung im
 *          Hintergrund — war es vorher, und dann kam eine neue Fassung erst
 *          beim uebernaechsten Oeffnen an. Fuer eine App, an der man etwas
 *          aendert und gleich nachsehen will, ist das die falsche Reihenfolge.
 *
 *          Ausgenommen sind Schriften und Symbole: die aendern sich praktisch
 *          nie, die kommen weiter direkt aus dem Vorrat.
 *
 * VORRAT hochzaehlen, wenn sich die Liste aendert — dann wird alles Alte
 * beim naechsten Start weggeraeumt.
 */
const VORRAT = "kur-2";

const SCHALE = [
  "/",
  "/index.html",
  "/style.css",
  "/fonts.css",
  "/app.js",
  "/cat-pixel.js",
  "/cat-welt.js",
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

/** Holt aus dem Netz und legt die Antwort in den Vorrat. */
function netzUndMerken(anfrage) {
  return fetch(anfrage).then((r) => {
    if (r && r.ok) {
      const kopie = r.clone();
      caches.open(VORRAT).then((c) => c.put(anfrage, kopie)).catch(() => {});
    }
    return r;
  });
}

self.addEventListener("fetch", (ev) => {
  const anfrage = ev.request;
  if (anfrage.method !== "GET") return;

  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;   // niemals aufheben

  // Schriften und Symbole: unveraenderlich, also aus dem Vorrat.
  if (/^\/(fonts|icons)\//.test(url.pathname)) {
    ev.respondWith(
      caches.match(anfrage).then((treffer) => treffer || netzUndMerken(anfrage))
    );
    return;
  }

  // Alles andere: erst das Netz. Der Vorrat ist das Sicherheitsnetz fuer
  // unterwegs, nicht die erste Adresse.
  ev.respondWith(
    netzUndMerken(anfrage).catch(() =>
      caches.match(anfrage)
        .then((treffer) => treffer || caches.match("/index.html"))
        .then((treffer) => treffer || caches.match("/"))
    )
  );
});
