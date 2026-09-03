/**
 * Die Katze waechst mit der Kur und lebt mit dem Tag.
 *
 * Zwei Regler, die nichts miteinander zu tun haben:
 *
 *   Stufe   0..3, haengt am Kurtag (1, 4, 10, 18) — sie wird groesser und
 *           bekommt Schmuck dazu, der vorher nicht da war.
 *   Schwung 0..1, haengt daran, wie viele Kleinigkeiten heute schon stehen —
 *           sie wedelt schneller, blinzelt oefter, atmet tiefer.
 *
 * Gemessen wird am gemalten Bild, nicht am Quelltext.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { ladeBild, malen, farbzahl, lebendigkeit } = require("./bild-laden.js");

const lies = (p) => fs.readFileSync(path.join(__dirname, "..", "public", p), "utf8");

test("Der Schmuck kommt Stufe fuer Stufe dazu", () => {
  const B = ladeBild();
  const band = (stufe) => farbzahl(malen(B, { spiel: stufe }), "--cat-c");

  // Sieben Pixel, nicht neun: die Halszeile ist x7..15, ihre beiden Randpixel
  // sind Kontur. Wer die ueberpinselt, schneidet die Silhouette durch — das
  // Band sah dann aus wie ein Strich quer durch die Katze.
  assert.strictEqual(band(0), 0, "Stufe 0 traegt nichts");
  assert.strictEqual(band(1), 7, "ab Stufe 1 das Halsband");
  assert.strictEqual(band(2), 7, "Stufe 2 bringt die Wangen, nicht mehr Halsband");
  assert.strictEqual(band(3), 8, "ab Stufe 3 haengt ein Anhaenger daran");

  // Und nichts davon verschwindet wieder.
  for (let s = 1; s <= 3; s++) assert.ok(band(s) >= band(s - 1), "Stufe " + s);
});

test("Schmuck sitzt am Kopf, also nur bei den Sitzposen", () => {
  const B = ladeBild();
  for (const pose of ["walk", "luft", "kante", "duck"]) {
    assert.strictEqual(farbzahl(malen(B, { pose, spiel: 3 }), "--cat-c"), 0,
      pose + " traegt ein Halsband, obwohl der Kopf woanders sitzt");
  }
});

test("Sie waechst, aber die Fuesse bleiben stehen", () => {
  // Gerechnet wird weiter in 72x56 — gewachsen wird per scale() am #cat.
  // Damit die Fuesse dabei auf der Kante bleiben, muss der Bezugspunkt
  // unten in der Mitte liegen.
  const css = lies("style.css");
  const regel = /#cat\{[^}]*\}/.exec(css);
  assert.ok(regel, "#cat gefunden");
  assert.match(regel[0], /transform-origin:\s*50% 100%/,
    "ohne diesen Bezugspunkt haengt eine groessere Katze in der Luft");

  const app = lies("app.js");
  assert.match(app, /scale\(/, "app.js skaliert sie");
  assert.match(app, /1 \+ kennzahl\.stufe \* 0\.08/, "acht Prozent je Stufe");

  // Die Welt darf davon nichts wissen, sonst laufen die Wege auseinander.
  assert.match(lies("cat-welt.js"), /BREIT = 72, HOCH = 56/,
    "die Welt rechnet weiter in der alten Groesse");
});

test("Ein voller Tag macht sie lebendiger", () => {
  const B = ladeBild();
  for (const pose of ["sit", "roll", "purr", "loaf"]) {
    const ruhig = lebendigkeit(B, { pose, spiel: 0, schwung: 0 }, 12);
    const voll = lebendigkeit(B, { pose, spiel: 0, schwung: 1 }, 12);
    assert.ok(voll.wechsel > ruhig.wechsel * 1.3,
      pose + ": " + ruhig.wechsel.toFixed(1) + "/s bei leerem Tag, nur " +
      voll.wechsel.toFixed(1) + "/s bei vollem");
  }
});

test("Und die Stufe auch", () => {
  const B = ladeBild();
  for (const pose of ["sit", "roll", "purr"]) {
    const jung = lebendigkeit(B, { pose, spiel: 0, schwung: 0 }, 12);
    const alt = lebendigkeit(B, { pose, spiel: 3, schwung: 0 }, 12);
    assert.ok(alt.wechsel > jung.wechsel * 1.3,
      pose + ": Stufe 0 " + jung.wechsel.toFixed(1) + "/s, Stufe 3 " + alt.wechsel.toFixed(1) + "/s");
  }
});

test("Die flachste Pose ist nicht mehr eingefroren", () => {
  // loaf hatte drei verschiedene Einzelbilder in zwoelf Sekunden — als
  // einzige Ruhepose ohne jede Bewegung, weil "gelegt" den Schwanz abschaltet
  // und "schlitz" das Blinzeln. Jetzt zuckt die Schwanzspitze.
  const B = ladeBild();
  const l = lebendigkeit(B, { pose: "loaf", spiel: 3, schwung: 1 }, 12);
  assert.ok(l.bilder >= 8, "nur " + l.bilder + " verschiedene Bilder");
  assert.ok(l.wechsel >= 2, "nur " + l.wechsel.toFixed(1) + " Wechsel je Sekunde");
});

test("Klettern hat sechs verschiedene Griffe", () => {
  // Die alte Reihe war [[9,17],[10,16],[11,15],[10,16]] — vier Phasen, aber
  // die zweite und vierte gleich. Drei Bilder fuer die laengste Bewegung.
  const B = ladeBild();
  const griffe = new Set([0, 1, 2, 3, 4, 5].map((k) =>
    malen(B, { pose: "kante", kante: k }, 0).map((s) => s.x + "," + s.y).join(";")));
  assert.strictEqual(griffe.size, 6, "nur " + griffe.size + " verschiedene Griffe");
});
