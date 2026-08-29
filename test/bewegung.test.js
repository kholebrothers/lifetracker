/**
 * Die App richtet sich bewusst NICHT nach "Bewegung reduzieren".
 *
 * Grund: auf dem iPhone meldet Safari diese Einstellung auch im
 * Stromsparmodus. Ein halbleerer Akku liess damit die Katze einfrieren und
 * nahm der App ihren Charakter, ohne dass jemand eine Bedienungshilfe
 * angefasst haette. Diese Tests halten die Entscheidung fest, damit sie nicht
 * versehentlich zurueckkommt.
 */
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
  const css = lies("style.css");
  // Die beiden Dauerbewegungen, die sie lebendig aussehen lassen.
  assert.match(css, /\.cat-tail\{[^}]*animation:\s*tailwag/s, "Schwanz wedelt");
  assert.match(css, /\.cat-eyes ellipse\{[^}]*animation:\s*blink/, "Augen blinzeln");
  assert.match(css, /@keyframes tailwag/);
  assert.match(css, /@keyframes blink/);

  const app = lies("app.js");
  assert.match(app, /pose\("walk"\)/, "sie laeuft beim Start los");
});
