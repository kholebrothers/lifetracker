/**
 * Die Katze spielt mit dem, was auf der Seite steht — aber sie fasst nur das
 * Bild an. Kein Haken wird gesetzt, kein Wert veraendert, kein Klick
 * ausgeloest. Diese Tests halten genau das fest: die Szene laeuft, das Element
 * bekommt seine Animation und gibt sie wieder her, und an den Server geht
 * dabei nichts.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** Eine Welt, die jeden Weg sofort als gegangen meldet. */
function welt() {
  const gerufen = [];
  return {
    _gerufen: gerufen,
    gehZu(el) { gerufen.push(el); return true; },
    beschaeftigt() { return false; },
    manuell() {}, setzen() {}, streunen() {}, zoomies() {},
    messen() {}, anhalten() {}, tick() { return null; },
    position() { return { fx: 0, fy: 0, dir: 1 }; }, blick() { return 0; },
  };
}

function app(knoten) {
  const geschrieben = [];
  const w = welt();
  const a = ladeApp(["cat"], {
    uhr: true,
    knoten,
    welt: w,
    speicher: { "kur.me": "p1" },
    fetch: (url, opt) => {
      if (opt && opt.method === "POST") geschrieben.push({ url, body: opt.body });
      return Promise.resolve(antwort({
        people: [{ id: "p1", name: "Kim", created_at: 0 }], log: {}, settings: {},
      }));
    },
  });
  return { a, w, geschrieben };
}

test("Am Haekchen tappen: die Zeile bekommt ihre Animation und gibt sie zurueck", async () => {
  const { a, w, geschrieben } = app({ ".row": 3 });
  await ruhe();

  assert.strictEqual(a.cat.spiele.tappen(), true, "sie findet eine Zeile");
  assert.strictEqual(w._gerufen.length, 1, "und laeuft hin");

  a.uhrVor(300);                       // angekommen(): sie wartet erst ab
  const zeile = w._gerufen[0];
  assert.ok(zeile.classList.contains("katz-tapp"), "die Zeile wackelt");

  a.uhrVor(600);
  assert.ok(!zeile.classList.contains("katz-tapp"), "und steht danach wieder still");
  assert.deepStrictEqual(geschrieben, [], "kein Haken, kein Schreiben");
});

test("An der Karte reiben und das Heatmap-Kaestchen schubsen", async () => {
  const { a, w, geschrieben } = app({ ".card": 2, ".hm-cell": 4 });
  await ruhe();

  assert.strictEqual(a.cat.spiele.reiben(), true);
  a.uhrVor(300);
  assert.ok(w._gerufen[0].classList.contains("katz-reib"), "die Karte gibt nach");
  a.uhrVor(1600);
  assert.ok(!w._gerufen[0].classList.contains("katz-reib"));

  assert.strictEqual(a.cat.spiele.schubsen(), true);
  a.uhrVor(600);
  assert.ok(w._gerufen[1].classList.contains("katz-schubs"), "das Kaestchen rutscht");
  a.uhrVor(700);
  assert.ok(!w._gerufen[1].classList.contains("katz-schubs"));

  assert.deepStrictEqual(geschrieben, [], "nichts davon aendert einen Wert");
});

test("Ohne Ziel im Bild sagt die Szene ab, statt ins Leere zu spielen", async () => {
  const { a } = app({});             // nichts zu finden
  await ruhe();
  assert.strictEqual(a.cat.spiele.tappen(), false);
  assert.strictEqual(a.cat.spiele.reiben(), false);
  assert.strictEqual(a.cat.spiele.schubsen(), false);
  assert.strictEqual(a.cat.spiele.verstecken(), false);
});

test("Verstecken legt die Karten vor sie — und nimmt das wieder zurueck", async () => {
  const { a, geschrieben } = app({ ".card": 3 });
  await ruhe();
  const body = a.dom.document.body;

  assert.strictEqual(a.cat.spiele.verstecken(), true);
  /* Noch nicht: sie laeuft erst hin. Wer die Karten schon beim Entschluss vor
     sie legt, laesst sie auf der Stelle verschwinden. */
  assert.ok(!body.classList.contains("katz-verdeckt"),
    "sie ist verdeckt, bevor sie hinter der Karte steht");
  a.uhrVor(1150);
  assert.ok(body.classList.contains("katz-verdeckt"), "angekommen, jetzt liegen sie vorn");

  a.uhrVor(16000);                    // sie wartet 6-15 s dahinter, dann kommt sie hervor
  a.uhrVor(1300);                     // und der Abgang zur Seite ist durch
  assert.ok(!body.classList.contains("katz-verdeckt"), "danach liegen sie wieder hinten");
  assert.deepStrictEqual(geschrieben, [], "verstecken schreibt nichts");
});

test("Die Reihenfolge der Abschnitte steht fest", () => {
  const app = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "..", "public", "app.js"), "utf8");
  // Im Tag: erst was du ausgesucht hast, dann was von allein läuft, dann
  // was einen eigenen Takt hat, dann die anderen. Im Vorrat: das Angefangene
  // vor dem nie Angefassten, und der Ort für Neues am Schluss — anlegen
  // füllt den Vorrat, nicht den Tag.
  const reihe = ['var h = [kartenHtml("Favoriten", k.fokus,',
                 'h.push(kartenHtml("Läuft von allein", k.taeglich));',
                 'h.push(kartenHtml("Immer wieder", wochenZiele()));',
                 "h.push(andereHtml());",
                 'h.push(kartenHtml("Gern", k.waere));',
                 'h.push(kartenHtml("Noch nie dran", k.nie));',
                 "h.push(neuHtml());"];
  let vor = -1;
  reihe.forEach((zeile) => {
    const i = app.indexOf(zeile);
    assert.ok(i > 0, zeile + " kommt vor");
    assert.ok(i > vor, zeile + " steht an der richtigen Stelle");
    vor = i;
  });
});

test("Die Körbe stehen nach Nähe sortiert, nicht nach Tageszeit", () => {
  const app = require("node:fs").readFileSync(
    require("node:path").join(__dirname, "..", "public", "app.js"), "utf8");
  // Die Reihenfolge steht dort, wo sie gilt: in der Ausgabe von koerbe().
  // Frueher stand sie zusaetzlich in einer Tabelle KOERBE daneben — die war
  // die einzige Leserin dieses Tests und sonst von niemandem benutzt.
  const ids = [...app.matchAll(/(fokus|taeglich|waere|nie):\[\]/g)].map((m) => m[1]);
  assert.deepStrictEqual(ids, ["fokus", "taeglich", "waere", "nie"],
    "vom Vorgenommenen zum nie Angefassten");
});
