/**
 * Die App richtet sich bewusst NICHT nach "Bewegung reduzieren".
 *
 * Grund: auf dem iPhone meldet Safari diese Einstellung auch im
 * Stromsparmodus. Ein halbleerer Akku liess damit die Katze einfrieren und
 * nahm der App ihren Charakter, ohne dass jemand eine Bedienungshilfe
 * angefasst haette. Diese Tests halten die Entscheidung fest, damit sie nicht
 * versehentlich zurueckkommt.
 */
const { ladeBild, malen, abdruck } = require("./bild-laden.js");
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const lies = (p) => fs.readFileSync(path.join(PUBLIC, p), "utf8");

test("Kein Code fragt nach prefers-reduced-motion", () => {
  const app = lies("app.js");
  const treffer = app.split("\n")
    .map((z, i) => [i + 1, z])
    .filter(([, z]) => /prefers-reduced-motion|\bcalm\s*\(/.test(z) && !/^\s*(\/\/|\*|\/\*)/.test(z));
  assert.deepStrictEqual(treffer.map(([n, z]) => n + ": " + z.trim()), []);
});

test("Kein Stylesheet schaltet bei reduzierter Bewegung ab", () => {
  for (const datei of ["style.css", "fonts.css"]) {
    const css = lies(datei);
    assert.ok(!/prefers-reduced-motion/.test(css), datei + " fragt noch danach");
  }
});

test("Die Katze bewegt sich weiterhin von selbst", () => {
  // Schwanz und Augen liegen nicht mehr im CSS, sondern im gezeichneten
  // Bild: der Schwanz waechst als Kurve, die Augen blinzeln im Takt.
  const bild = lies("cat-pixel.js");
  assert.match(bild, /function schwanzMaske/, "Schwanz waechst als Kurve");
  assert.match(bild, /augen = "zu"/, "Augen blinzeln");

  // Das Laufen wippte frueher per CSS (@keyframes catwalk an #cat.is-walk).
  // Die Klasse wurde nie gesetzt — pose("walk") gibt es nicht —, die Regel lief
  // also nie. Die Bewegung steckt heute im Bild: die Beine haengen an theta,
  // das die Welt Bild fuer Bild hochzaehlt.
  const welt0 = lies("cat-welt.js");
  assert.match(welt0, /Z\.theta \+=/, "die Welt zaehlt den Beintakt hoch");
  assert.match(lies("app.js"), /theta:.*weltPose/s, "app.js reicht ihn ans Bild weiter");

  const B = ladeBild();
  const beine = new Set([0, 1, 2, 3].map((th) =>
    abdruck(malen(B, { pose: "walk", theta: th }))));
  assert.strictEqual(beine.size, 4, "vier Beinstellungen, vier Bilder");

  // Und sie sucht sich ihren Weg selbst, statt an Zufallsstellen zu springen.
  const welt = lies("cat-welt.js");
  assert.match(welt, /function streunen/, "sie hat ein Eigenleben");
  const app = lies("app.js");
  assert.match(app, /KatzeWelt\.streunen\(\)/, "die Szene laesst sie streunen");
});
