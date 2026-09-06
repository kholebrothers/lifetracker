/**
 * cat-welt.js in einer Attrappen-Umgebung.
 *
 * Die Datei ist eine IIFE, die sich an `window` haengt und sonst nichts
 * exportiert — wie app.js. Statt sie nachzubauen, wird sie hier mit einem
 * eigenen `window`, `document` und einem Fenster fester Groesse ausgefuehrt
 * und das Ergebnis zurueckgegeben.
 *
 * Ohne Karten bleibt der Fensterboden als Weg; den legt messen() immer an.
 */
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");

/** Eine Karte oder Zeile an fester Stelle, so wie sie die Welt vermisst. */
function block(left, top, width, height) {
  return {
    getBoundingClientRect: () => ({
      left, top, width, height, right: left + width, bottom: top + height,
    }),
    closest: () => null,
  };
}

function ladeWelt(opt) {
  opt = opt || {};
  const window = { scrollY: 0 };
  const document = { querySelectorAll: () => opt.kanten || [] };
  const fn = new Function(
    "window", "document", "innerWidth", "innerHeight", "scrollY",
    fs.readFileSync(path.join(PUBLIC, "cat-welt.js"), "utf8") +
      "\n;return window.KatzeWelt;"
  );
  const W = fn(window, document, opt.breite || 1000, opt.hoehe || 800, 0);
  /* Scrollen ist Teil der Welt, also muss ein Test es koennen. Die Kanten
     wandern dabei mit — genauso, wie es im Browser passiert. */
  W.scrollen = function(dy) {
    window.scrollY += dy;
    (opt.kanten || []).forEach((k) => k.schieben && k.schieben(-dy));
  };
  W.scrollStand = function(){ return window.scrollY; };
  return W;
}

/** `n` Bilder rechnen und alles sammeln, was die Welt dabei zurueckgibt. */
function laufen(W, n) {
  const bilder = [];
  for (let i = 0; i < (n || 900); i++) {
    const b = W.tick(1 / 60);
    if (b) bilder.push(b);
  }
  return bilder;
}

/** Der groesste Versatz zwischen zwei aufeinanderfolgenden Bildern. */
function groessterVersatz(bilder) {
  let vor = bilder[0], max = 0, wo = null;
  for (const b of bilder) {
    const d = Math.hypot(b.fx - vor.fx, b.fy - vor.fy);
    if (d > max) {
      max = d;
      wo = Math.round(vor.fx) + "/" + Math.round(vor.fy) +
           " auf " + Math.round(b.fx) + "/" + Math.round(b.fy);
    }
    vor = b;
  }
  return { max, wo };
}

/** Math.random fest auf `wert`, waehrend `fn` laeuft. */
function mitZufall(wert, fn) {
  const echt = Math.random;
  Math.random = () => wert;
  try { return fn(); } finally { Math.random = echt; }
}

module.exports = { ladeWelt, block, laufen, groessterVersatz, mitZufall };
