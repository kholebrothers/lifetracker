/**
 * Klettern und Zoomies — die beiden Bewegungen, bei denen die Katze zuletzt
 * doch wieder gesprungen ist, obwohl cat-welt.js das gerade abschaffen sollte.
 *
 * Beide Befunde stammen aus dem Durchgang vom 03.09.2026 und sind hier mit
 * den gemessenen Zahlen festgehalten, damit sie nicht zurueckkommen.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeWelt, block, laufen, groessterVersatz, mitZufall } =
  require("./welt-laden.js");

/** Eine Welt, in der die Katze oben auf der hohen Karte steht. */
function amRand(kanten) {
  const W = ladeWelt({ kanten });
  W.messen();
  W.manuell(true);
  W.setzen(500, 120);          // oben auf der hohen Karte
  W.manuell(false);
  mitZufall(0.01, () => W.streunen());   // < 0.16 waehlt den Kletterzweig
  return W;
}

// Hohe Karte: x 300..700, y 120..420. Ihre Waende reichen von 120 bis 420.
const HOCH = () => block(300, 120, 400, 300);

test("Sie klettert herunter, wenn unten eine Kante liegt", () => {
  const W = amRand([HOCH(), block(180, 424, 400, 40)]);
  const bilder = laufen(W, 1400);

  assert.ok(bilder.some((b) => b.pose === "kante"), "sie klettert ueberhaupt");
  const ende = W.position();
  assert.ok(Math.abs(ende.fy - 424) < 2,
    "sie kommt unten auf der Zeile an (steht bei y=" + Math.round(ende.fy) + ")");
});

test("Ohne Boden unter der Wand klettert sie gar nicht erst herunter", () => {
  // Dieselbe Karte, aber unter ihr ist nichts.
  const W = amRand([HOCH()]);
  const bilder = laufen(W, 1400);

  assert.ok(!bilder.some((b) => b.pose === "kante"),
    "sie steigt ins Leere hinab");
  assert.ok(Math.abs(W.position().fy - 120) < 2,
    "sie bleibt oben (steht bei y=" + Math.round(W.position().fy) + ")");
});

test("Kein Bild reisst sie an der Wand nach oben zurueck", () => {
  // Der eigentliche Fehler: nach dem Abstieg bekam sie die OBERkante der Karte
  // zugewiesen und wurde im naechsten Bild hinaufgezogen — gemessen y=420 auf
  // y=120, 300 Pixel in einem einzigen Bild.
  for (const kanten of [[HOCH(), block(180, 424, 400, 40)], [HOCH()]]) {
    const W = amRand(kanten);
    const { max, wo } = groessterVersatz(laufen(W, 1400));
    assert.ok(max < 12, "sie wird versetzt: " + max.toFixed(1) + " px, " + wo);
  }
});

test("Sie laeuft nicht neben ihrer Kante her, um an eine Wand zu kommen", () => {
  // Schmale Zeile links (x 80..200), hohe Karte weit rechts (x 400..800).
  // Vorher lief sie auf y=200 bis x=400 — 200 Pixel durch die Luft.
  const zeile = block(80, 200, 120, 40);
  const W = ladeWelt({ kanten: [zeile, block(400, 150, 400, 300)] });
  W.messen();
  W.manuell(true);
  W.setzen(140, 200);
  W.manuell(false);
  mitZufall(0.01, () => W.streunen());

  const gehen = laufen(W, 900).filter((b) => b.pose === "walk" && b.fy === 200);
  const weiteste = Math.max(...gehen.map((b) => b.fx));
  assert.ok(weiteste <= 200,
    "sie laeuft bis x=" + Math.round(weiteste) + ", ihre Kante endet bei 200");
});

test("Zoomies sind Rennen, keine Saetze ueber die halbe Seite", () => {
  const W = ladeWelt({ kanten: [
    block(100, 300, 300, 60), block(500, 340, 300, 60), block(200, 460, 400, 60),
  ] });
  W.messen();
  W.manuell(true);
  W.setzen(250, 300);
  W.manuell(false);
  laufen(W, 120);
  W.zoomies();
  const bilder = laufen(W, 900);

  const rennen = bilder.filter((b) => b.pose === "chase");
  assert.ok(rennen.length > 20, "sie rennt (Rennbilder: " + rennen.length + ")");
  assert.notStrictEqual(rennen[0].theta, rennen[rennen.length - 1].theta,
    "die Beine laufen mit");

  const { max, wo } = groessterVersatz(bilder);
  assert.ok(max < 20, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
});
