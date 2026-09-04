/**
 * Niemand versetzt die Katze.
 *
 * Sie darf gehen, rennen, springen, klettern — aber sie darf nie in einem
 * einzigen Bild woanders stehen. Zwei Wege dorthin waren noch offen:
 *
 *   1. Eine Ruhepose raeumt beim Uebernehmen den Heimweg weg. pose() ruft
 *      erst manuell(false) — die Welt plant den Weg zurueck — und dann
 *      anhalten(), das genau diesen Plan wieder wegnimmt. Uebrig blieb das
 *      harte `Z.fy = Z.kante.y` im naechsten Bild: von draussen mitten ins
 *      Bild, in einem Sprung ohne Sprung.
 *   2. Die Kante unter ihr wechselt. messen() bindet die Kanten neu; findet
 *      sich die alte nicht wieder, bekommt sie die naechstgelegene — und
 *      wurde bisher im selben Bild dorthin gezogen.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeWelt, block, laufen, groessterVersatz } = require("./welt-laden.js");

/* Gemessen wird ab der Stelle, an der sie vorher stand — der Ruck steckt
   genau zwischen dem letzten gemalten Bild und dem ersten der Welt. */
const abHier = (W, n) => [W.position()].concat(laufen(W, n));

/** Ein Block, der sich verschieben laesst — so wie eine Karte beim Scrollen. */
function beweglich(left, top, width, height) {
  const r = { left, top, width, height };
  return {
    schieben(dy) { r.top += dy; },
    getBoundingClientRect: () => ({
      left: r.left, top: r.top, width: r.width, height: r.height,
      right: r.left + r.width, bottom: r.top + r.height,
    }),
    closest: () => null,
  };
}

test("Nach einer Ruhepose geht sie herein, statt hereingesetzt zu werden", () => {
  const W = ladeWelt({ kanten: [block(100, 300, 600, 60)] });
  W.messen();
  W.manuell(true);
  W.setzen(-10, 400);          // gerade links hinausgelaufen
  W.manuell(false);            // pose("loaf"): erst uebernimmt die Welt ...
  W.anhalten();                // ... und dann raeumt die Ruhepose den Plan

  const { max, wo } = groessterVersatz(abHier(W, 900));
  assert.ok(max < 20, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
  assert.ok(W.position().fx > 0, "sie kommt trotzdem an (x=" + Math.round(W.position().fx) + ")");
});

test("Wechselt die Kante unter ihr, geht oder springt sie hin", () => {
  const karte = beweglich(100, 200, 400, 60);
  const W = ladeWelt({ kanten: [karte] });
  W.messen();
  W.manuell(true);
  W.setzen(300, 200);          // sie steht auf der Karte
  W.manuell(false);
  laufen(W, 30);

  // Die Karte rutscht aus dem messbaren Bereich — ihre Kante gibt es nicht
  // mehr, uebrig bleibt der Fensterboden bei y = 724.
  karte.schieben(900);
  W.messen();

  const { max, wo } = groessterVersatz(abHier(W, 900));
  assert.ok(max < 20, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
  assert.ok(Math.abs(W.position().fy - 724) < 2,
    "sie kommt auf dem Fensterboden an (y=" + Math.round(W.position().fy) + ")");
});

test("Beim Scrollen folgt sie ihrer Kante, ohne zu springen", () => {
  // Kleine Verschiebungen sind kein Kantenwechsel, sondern die Seite unter
  // ihr. Da geht sie nicht neu los, da bleibt sie einfach stehen.
  const karte = beweglich(100, 200, 400, 60);
  const W = ladeWelt({ kanten: [karte] });
  W.messen();
  W.manuell(true);
  W.setzen(300, 200);
  W.manuell(false);

  const bilder = [W.position()];
  for (let i = 0; i < 240; i++) {
    if (i % 6 === 0) { karte.schieben(4); W.messen(); }
    const b = W.tick(1 / 60);
    if (b) bilder.push(b);
  }
  const { max, wo } = groessterVersatz(bilder);
  assert.ok(max < 20, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
  assert.ok(Math.abs(W.position().fy - karte.getBoundingClientRect().top) < 26,
    "sie bleibt auf der Karte (y=" + Math.round(W.position().fy) + ")");
});
