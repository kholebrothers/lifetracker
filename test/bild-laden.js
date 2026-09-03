/**
 * cat-pixel.js in einer Attrappen-Umgebung.
 *
 * Die Datei malt mit fillRect auf eine Leinwand. Statt das nachzubauen,
 * schreibt die Attrappe jeden Aufruf mit — damit laesst sich pruefen, welche
 * Farbe an welcher Stelle landet, ohne einen Browser zu starten.
 *
 * Die Farben kommen ueber getComputedStyle aus den CSS-Variablen. Hier gibt
 * jede Variable ihren eigenen Namen zurueck, so dass im Mitschnitt direkt
 * ablesbar ist, ob ein Pixel Fell (--cat-f) oder Halsband (--cat-c) ist.
 */
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");

function ladeBild() {
  const document = { documentElement: {} };
  const getComputedStyle = () => ({ getPropertyValue: (n) => n });
  const window = { devicePixelRatio: 1 };
  const fn = new Function(
    "window", "document", "getComputedStyle",
    fs.readFileSync(path.join(PUBLIC, "cat-pixel.js"), "utf8") +
      "\n;return window.KatzeBild;"
  );
  return fn(window, document, getComputedStyle);
}

/** Eine Leinwand, die jeden fillRect mitschreibt. */
function leinwand() {
  const striche = [];
  const ctx = {
    fillStyle: "",
    setTransform() {},
    clearRect() { striche.length = 0; },
    fillRect(x, y, w, h) { striche.push({ x, y, w, h, farbe: ctx.fillStyle }); },
  };
  return { width: 0, height: 0, style: {}, getContext: () => ctx, striche };
}

/** Ein Bild zeichnen und den Mitschnitt zurueckgeben. */
function malen(B, zustand, t) {
  const c = leinwand();
  B.zeichne(c, Object.assign({ pose: "sit", spiel: 0, pixel: 1 }, zustand), t || 0);
  return c.striche;
}

/** Wie viele Pixel dieser CSS-Farbe wurden gemalt? */
function farbzahl(striche, farbe) {
  return striche.filter((s) => s.farbe === farbe).length;
}

/** Ein Fingerabdruck des Bildes, um verschiedene Einzelbilder zu zaehlen. */
function abdruck(striche) {
  return striche.map((s) => s.x + "," + s.y + "," + s.farbe).join(";");
}

/**
 * Zwei Masse fuer Lebendigkeit, beide mit 60 Bildern je Sekunde abgetastet.
 *
 * `bilder` ist das Repertoire: wie viele verschiedene Einzelbilder ueberhaupt
 * vorkommen. `wechsel` ist das Tempo: wie oft je Sekunde sich das Bild
 * aendert. Die beiden gehen auseinander — wedelt der Schwanz schneller,
 * steigt das Tempo, das Repertoire aber nicht. Wer nur das Repertoire misst
 * und dabei zu grob abtastet, sieht sogar einen Rueckgang, wo in Wahrheit
 * mehr los ist. */
function lebendigkeit(B, zustand, sek) {
  const n = Math.round((sek || 12) * 60);
  let vor = null, wechsel = 0;
  const gesehen = new Set();
  for (let i = 0; i < n; i++) {
    const a = abdruck(malen(B, zustand, (i * (sek || 12)) / n));
    gesehen.add(a);
    if (vor !== null && a !== vor) wechsel++;
    vor = a;
  }
  return { bilder: gesehen.size, wechsel: wechsel / (sek || 12) };
}

module.exports = { ladeBild, leinwand, malen, farbzahl, abdruck, lebendigkeit };
