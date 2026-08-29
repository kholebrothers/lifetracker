/**
 * Die App soll sich auf den Homescreen legen lassen und offline wenigstens
 * noch aufgehen. Wichtig dabei: der Service Worker darf niemals Antworten von
 * /api/ aufheben — das sind fremde Tagebuecher, keine Statik.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const lies = (p) => fs.readFileSync(path.join(PUBLIC, p), "utf8");

test("Das Manifest ist gueltig und zeigt auf Dateien, die es gibt", () => {
  const m = JSON.parse(lies("manifest.webmanifest"));
  assert.strictEqual(m.start_url, "/");
  assert.strictEqual(m.display, "standalone");
  assert.strictEqual(m.lang, "de");
  assert.ok(m.name && m.short_name, "Name und Kurzname");
  assert.ok(m.short_name.length <= 12, "Kurzname passt unter ein Symbol");

  const groessen = m.icons.map((i) => i.sizes);
  assert.ok(groessen.includes("192x192") && groessen.includes("512x512"));
  assert.ok(m.icons.some((i) => (i.purpose || "").includes("maskable")),
    "eines fuer Android, das beschnitten werden darf");

  for (const i of m.icons) {
    const datei = path.join(PUBLIC, i.src);
    assert.ok(fs.existsSync(datei), "fehlt: " + i.src);
    assert.ok(fs.statSync(datei).size > 500, "verdaechtig klein: " + i.src);
  }
});

test("Der Service Worker fasst /api/ nicht an", () => {
  const sw = lies("sw.js");
  assert.match(sw, /\/api\//, "er kennt den Fall ueberhaupt");

  // Nichts aus dem Vorrat darf unter /api/ liegen.
  const vorrat = /const SCHALE = \[([\s\S]*?)\];/.exec(sw);
  assert.ok(vorrat, "SCHALE steht im Worker");
  assert.ok(!/\/api\//.test(vorrat[1]), "keine API-Adresse im Vorrat");

  // Jede Datei aus dem Vorrat muss es geben, sonst scheitert die Installation
  // und der Worker kommt nie hoch.
  const pfade = [...vorrat[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(pfade.length >= 5, "der Vorrat ist nicht leer");
  for (const p of pfade) {
    if (p === "/") continue;
    assert.ok(fs.existsSync(path.join(PUBLIC, p)), "fehlt im Vorrat: " + p);
  }
});

test("index.html meldet Manifest und Symbol an", () => {
  const html = lies("index.html");
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
});

test("Der Service Worker wird angemeldet, aber nur wenn es ihn gibt", () => {
  const app = lies("app.js");
  assert.match(app, /serviceWorker/);
  assert.match(app, /navigator\.serviceWorker/, "erst fragen, dann anmelden");
});
