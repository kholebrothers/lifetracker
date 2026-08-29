/**
 * Nichts, was ausgeliefert wird, darf beim Aufruf einen Dritten kontaktieren.
 * Die Schriften kamen frueher direkt von Google — damit ging bei jedem Aufruf
 * die IP der Besucherin dorthin (LG Muenchen I, 3 O 17493/20).
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");

function dateien(ordner) {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(ordner, e.name);
    if (e.isDirectory()) return dateien(p);
    return /\.(html|css|js|json|webmanifest)$/.test(e.name) ? [p] : [];
  });
}

test("Keine Datei laedt etwas von fremden Servern", () => {
  const funde = [];
  for (const datei of dateien(PUBLIC)) {
    const inhalt = fs.readFileSync(datei, "utf8");
    for (const m of inhalt.matchAll(/https?:\/\/[^\s"')]+/g)) {
      // Namensraeume in SVG und Verweise in Kommentaren holen nichts.
      if (/w3\.org\/2000\/svg|w3\.org\/1999/.test(m[0])) continue;
      const zeile = inhalt.slice(0, m.index).split("\n").length;
      const kontext = inhalt.split("\n")[zeile - 1].trim();
      if (/^(\/\*|\*|\/\/|<!--)/.test(kontext)) continue;
      funde.push(path.relative(PUBLIC, datei) + ":" + zeile + " " + m[0]);
    }
  }
  assert.deepStrictEqual(funde, []);
});

test("Die Schriften liegen wirklich da", () => {
  const css = fs.readFileSync(path.join(PUBLIC, "fonts.css"), "utf8");
  const pfade = [...css.matchAll(/url\((\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(pfade.length >= 4, "vier Dateien erwartet, gefunden: " + pfade.length);
  for (const p of pfade) {
    const datei = path.join(PUBLIC, p);
    assert.ok(fs.existsSync(datei), "fehlt: " + p);
    assert.ok(fs.statSync(datei).size > 1000, "verdaechtig klein: " + p);
  }
});

test("index.html bindet die eigene Schrift-Datei ein", () => {
  const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  assert.match(html, /<link rel="stylesheet" href="\/fonts\.css">/);
  assert.match(html, /name="mobile-web-app-capable"/, "die nicht-deprecated Variante");
});
