/**
 * Wenn die Katze die Buehne verlaesst, geht sie hinaus — sie loest sich nicht
 * an Ort und Stelle auf.
 *
 * place() schiebt sie ueber eine CSS-Ueberblendung an den Rand; 1100 ms lang
 * ist sie also noch mitten auf der Seite zu sehen. Die Zielpose wurde frueher
 * sofort gesetzt: beim "nur der Schwanz schaut raus" verlor sie augenblicklich
 * ihren Koerper, und ein einzelner Schwanz rutschte quer durch die Haekchen.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

const ruhe = () => new Promise((r) => setTimeout(r, 5));

function app() {
  return ladeApp(["cat"], {
    uhr: true,
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log: {}, settings: {},
    })),
  });
}

test("Unterwegs nach draussen bleibt sie ganz", async () => {
  const a = app();
  await ruhe();

  a.cat.abgang(-46, 120, 1100, "tailonly");
  assert.strictEqual(a.cat.poseJetzt(), "abgang",
    "waehrend der 1100 ms ist sie noch zu sehen — also mit Koerper");

  a.uhrVor(1099);
  assert.strictEqual(a.cat.poseJetzt(), "abgang", "kurz vor dem Rand immer noch");

  a.uhrVor(2);
  assert.strictEqual(a.cat.poseJetzt(), "tailonly", "draussen angekommen, jetzt der Schwanz");
});

test("Ein Abgang haelt eine neue Pose nicht mehr auf", async () => {
  const a = app();
  await ruhe();

  a.cat.abgang(-46, 120, 1100, "tailonly");
  a.cat.komm();                       // dazwischen ruft jemand die Katze
  const zwischen = a.cat.poseJetzt();
  a.uhrVor(5000);
  assert.notStrictEqual(a.cat.poseJetzt(), "tailonly",
    "der abgelaufene Abgang darf die neue Pose nicht ueberschreiben (war: " + zwischen + ")");
});

test("Die Laufpose gibt es im Pixelbild wirklich", () => {
  const bild = fs.readFileSync(path.join(__dirname, "..", "public", "cat-pixel.js"), "utf8");
  assert.match(bild, /abgang:\s*\{art:"lauf"\}/, "abgang fehlt in POSEN");
});
