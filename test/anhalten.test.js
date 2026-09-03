/**
 * Ruheposen halten die Welt an — aber nicht mitten im Sprung.
 *
 * Vorher gewann beim Zeichnen immer die Welt (`weltPose || aktPose`). Wer
 * eine laufende Katze streichelte, sah kein Schnurren: sie lief weiter und
 * pulsierte dabei nur. Im Mitschnitt zeigten von 93 Bildern mit is-purr
 * ganze 21 wirklich die Schnurrpose.
 *
 * Die Loesung ist anhalten(), nicht warten — Streicheln muss sofort
 * beantwortet werden. Dabei darf der Plan aber nicht einfach weg: mitten im
 * Sprung stuende sie in der Luft und wuerde im naechsten Bild auf die Kante
 * gerissen, also genau der Ruck, den cat-welt.js abschaffen soll.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { ladeWelt, block, laufen, groessterVersatz, mitZufall } = require("./welt-laden.js");

const lies = (p) => fs.readFileSync(path.join(__dirname, "..", "public", p), "utf8");

test("Ruheposen halten die Welt an, sit nicht", () => {
  const app = lies("app.js");
  const m = /var HALTEN = \{([^}]*)\}/.exec(app);
  assert.ok(m, "HALTEN fehlt");
  for (const p of ["roll", "purr", "knead", "belly", "loaf", "sleep"]) {
    assert.match(m[1], new RegExp("\\b" + p + ":"), p + " haelt die Welt nicht an");
  }
  assert.ok(!/\bsit:/.test(m[1]),
    "sit darf nicht anhalten — genau damit uebergibt die App an die Welt");
  assert.match(app, /if\(HALTEN\[name\]\) window\.KatzeWelt\.anhalten\(\)/,
    "pose() ruft anhalten() nicht");
});

test("Anhalten mitten im Sprung setzt sie nicht ab", () => {
  const hier = block(100, 300, 300, 60), drueben = block(600, 340, 300, 60);
  const W = ladeWelt({ kanten: [hier, drueben] });
  W.messen();
  W.manuell(true);
  W.setzen(250, 300);
  W.manuell(false);
  // gehZu() statt zoomies(): der Sprung muss kommen, nicht ausgewuerfelt werden.
  assert.ok(W.gehZu(drueben), "der Sprung ist geplant");

  const bilder = [];
  let luft = 0, gestoppt = false;
  for (let i = 0; i < 700; i++) {
    const b = W.tick(1 / 60);
    if (!b) continue;
    bilder.push(b);
    // Mitten im Flug dazwischenfunken, wie es das Streicheln tut — nicht im
    // ersten Luftbild: da ist sie noch fast auf Abflughoehe, und ein Plan,
    // der sie dorthin zurueckholt, faellt gar nicht auf.
    if (b.pose === "luft") luft++;
    if (!gestoppt && luft === 20) { gestoppt = true; W.anhalten(); }
  }
  assert.ok(gestoppt, "sie war lange genug in der Luft (" + luft + " Bilder)");
  assert.ok(Math.abs(W.position().fy - 340) < 2,
    "sie landet auf der Zielkante (y=" + Math.round(W.position().fy) + ")");

  const { max, wo } = groessterVersatz(bilder);
  assert.ok(max < 20, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
});

test("Anhalten an der Wand laesst sie erst ankommen", () => {
  // Beim Klettern haengt hinter dem Kletterschritt ein "ziel"-Schritt, der ihr
  // die Kante zuweist, auf der sie landet. Faellt der weg, steht sie unten und
  // die Welt haelt sie oben fuer richtig — 300 Pixel Ruck im naechsten Bild.
  const W = ladeWelt({ kanten: [block(300, 120, 400, 300), block(180, 424, 400, 40)] });
  W.messen();
  W.manuell(true);
  W.setzen(500, 120);
  W.manuell(false);
  mitZufall(0.01, () => W.streunen());

  const bilder = [];
  let gestoppt = false;
  for (let i = 0; i < 1400; i++) {
    const b = W.tick(1 / 60);
    if (!b) continue;
    bilder.push(b);
    if (!gestoppt && b.pose === "kante") { gestoppt = true; W.anhalten(); }
  }
  assert.ok(gestoppt, "sie hat ueberhaupt geklettert");

  const { max, wo } = groessterVersatz(bilder);
  assert.ok(max < 12, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
  assert.ok(Math.abs(W.position().fy - 424) < 2,
    "sie kommt unten an, statt oben zu bleiben (y=" + Math.round(W.position().fy) + ")");
});

test("Sonst raeumt Anhalten den Plan sofort", () => {
  const W = ladeWelt({ kanten: [block(100, 300, 600, 60)] });
  W.messen();
  W.manuell(true);
  W.setzen(200, 300);
  W.manuell(false);
  W.streunen();
  W.tick(1 / 60);
  assert.ok(W.beschaeftigt(), "sie hat einen Plan");
  W.anhalten();
  assert.ok(!W.beschaeftigt(), "beim Gehen faellt der Plan sofort");
  const vor = W.position();
  laufen(W, 60);
  assert.ok(Math.abs(W.position().fx - vor.fx) < 1, "und sie bleibt stehen");
});
