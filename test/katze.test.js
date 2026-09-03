/**
 * Die Katze taut ueber die vier Wochen auf: erst hoeflich und sitzend, dann
 * entdeckt sie ihren Schwanz, faengt ihn, und zuletzt legt sie sich auf den
 * Ruecken. Diese Tests halten die Tage fest, an denen etwas dazukommt —
 * verschiebt man sie, ist das eine Entscheidung und kein Versehen.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { ladeApp } = require("./app-laden.js");
const { ladeBild, malen, farbzahl } = require("./bild-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }

/** App, deren Kur vor `tage` Tagen begonnen hat (Tag 1 = vor 0 Tagen). */
function amTag(tag) {
  const start = new Date();
  start.setDate(start.getDate() - (tag - 1));
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  return ladeApp(["cat", "dayNumber", "today", "render", "dom"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people, log: {},
      settings: { p1: { start: { wert: iso(start), ab: iso(start) } } },
    })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Die Stufen wechseln an Tag 4, 10 und 18", async () => {
  for (const [tag, erwartet] of [
    [1, 0], [2, 0], [3, 0],
    [4, 1], [5, 1], [9, 1],
    [10, 2], [17, 2],
    [18, 3], [28, 3], [90, 3],
  ]) {
    const a = amTag(tag);
    await ruhe();
    assert.strictEqual(a.dayNumber(a.today()), tag, "Kurtag stimmt");
    assert.strictEqual(a.cat.spielstufe(), erwartet, "Tag " + tag);
  }
});

test("Vor dem Start bleibt sie auf Stufe 0", async () => {
  const a = amTag(-5);
  await ruhe();
  assert.strictEqual(a.cat.spielstufe(), 0);
});

test("Was erst spaeter kommt, kommt auch erst spaeter ins Bild", () => {
  // Wangen erst ab Stufe 2, Schleife erst nach zehn Streicheleinheiten.
  // Nicht am Quelltext gemessen, sondern am gemalten Bild: --cat-b ist die
  // Farbe von Wangen und Schleife.
  const B = ladeBild();
  assert.strictEqual(farbzahl(malen(B, { spiel: 1 }), "--cat-b"), 0, "Stufe 1 hat noch keine Wangen");
  assert.strictEqual(farbzahl(malen(B, { spiel: 2 }), "--cat-b"), 2, "ab Stufe 2 zwei Wangen");
  assert.strictEqual(farbzahl(malen(B, { spiel: 0, schleife: true }), "--cat-b"), 5,
    "die Schleife haengt am Streicheln, nicht an der Stufe");

  const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8");
  for (const pose of ["tailplay", "pounce", "knead", "belly"]) {
    assert.match(css, new RegExp("#cat\\.is-" + pose), pose + " fehlt");
  }
  for (const kf of ["tailplay", "pounce", "belly"]) {
    assert.match(css, new RegExp("@keyframes " + kf + "\\b"), "@keyframes " + kf + " fehlt");
  }
});

test("Das Gesicht steckt jetzt im Pixelbild", () => {
  const bild = fs.readFileSync(path.join(__dirname, "..", "public", "cat-pixel.js"), "utf8");
  for (const teil of ["KOPF", "OHREN", "AUGEN", "MAUL"]) {
    assert.match(bild, new RegExp("var " + teil + " ="), teil + " fehlt");
  }
  // Die Augen koennen mehr als auf und zu — daran haengen Blinzeln und Laune.
  const augen = /var AUGEN = (\{[\s\S]*?\});/.exec(bild);
  assert.ok(augen, "Augen gefunden");
  for (const a of ["offen", "halb", "zu", "schlitz", "boese"]) {
    assert.ok(augen[1].includes('"' + a + '"'), a + " fehlt");
  }
  // Der Kopf muss sich drehen lassen, sonst wirkt die Bewegung starr.
  assert.match(bild, /function bauKopf\(ohren, augen, maul, dreh, nick\)/, "Kopf dreht");
});
