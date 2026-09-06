/**
 * Die Naht zwischen App und Welt.
 *
 * Zwei Fahrer bewegen dieselbe Katze: die App schiebt sie mit einer
 * CSS-Ueberblendung (place(), 1100 ms), die Welt setzt sie Bild fuer Bild.
 * Dazwischen liegt eine Luecke, die kein Test bisher gesehen hat, weil beide
 * Seiten einzeln geprueft wurden: place() setzt `pos` und die Weltposition
 * sofort auf das Ziel, sichtbar ist sie dort erst 1100 ms spaeter.
 *
 * Uebernimmt die Welt in dieser Luecke, setzt das naechste Bild
 * transitionDuration auf 0 und stellt sie an ihre Zahl — die Katze
 * verschwindet mitten auf der Seite und taucht am Rand wieder auf. Genau
 * das ist der gemeldete "Teleport von A nach B".
 *
 * Waehrend einer Fahrt fuehrt deshalb die App, und erst an deren Ende
 * erfaehrt die Welt, wo die Katze steht.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** Eine Welt, die nichts tut, ausser mitzuschreiben, was die App ihr sagt. */
function protokollWelt() {
  const w = {
    manuellStand: null, gesetzt: null, setzZaehler: 0,
    messen() {}, streunen() {}, zoomies() {}, anhalten() {}, setSchwung() {},
    schau() {}, blick: () => 0, gehZu: () => false, beschaeftigt: () => false,
    tick: () => null,
    position: () => ({ fx: 0, fy: 0, dir: 1 }),
    /* Die Reihenfolge ist der Kern: abgesetzt wird vor dem Uebergeben. */
    spur: [],
    setzen(fx, fy) { w.gesetzt = [fx, fy]; w.setzZaehler++; w.spur.push("setzen"); },
    manuell(an) { w.manuellStand = !!an; w.spur.push("manuell:" + !!an); },
    breite: 72, hoehe: 56,
  };
  return w;
}

async function app(knoten) {
  const welt = protokollWelt();
  const a = ladeApp(["cat"], {
    uhr: true,
    welt: welt,
    knoten: knoten,
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log: {}, settings: {},
    })),
  });
  await ruhe();
  return { a, welt };
}

test("waehrend sie hinauslaeuft, uebernimmt die Welt nicht", async () => {
  const { a, welt } = await app();
  a.cat.abgang(-110, 300, 1100, "sit");   // sie laeuft nach links hinaus
  a.uhrVor(400);                          // mittendrin ...
  a.cat.komm(null);                       // ... haekt jemand etwas ab: pose("sit")

  assert.strictEqual(welt.manuellStand, true,
    "die Welt hat mitten in der Fahrt uebernommen — hier springt die Katze");
});

test("die Welt erfaehrt die Endstelle erst, wenn die Katze dort ist", async () => {
  const { a, welt } = await app();
  welt.gesetzt = null;
  a.cat.abgang(-110, 300, 1100, "sit");
  a.uhrVor(400);

  assert.strictEqual(welt.gesetzt, null,
    "die Welt kannte das Ziel, bevor die Katze dort war");
});

test("am Ende der Fahrt uebergibt die App an der richtigen Stelle", async () => {
  const { a, welt } = await app();
  a.cat.abgang(-110, 300, 1100, "sit");
  a.uhrVor(1200);

  assert.deepStrictEqual(welt.gesetzt, [-110 + 36, 300 + 56],
    "die Welt wurde nicht oder falsch uebergeben");
  assert.strictEqual(welt.manuellStand, false,
    "nach der Fahrt darf die Welt wieder fuehren");
});

test("eine Fahrt ohne Dauer uebergibt sofort", async () => {
  const { a, welt } = await app();
  a.cat.abgang(-110, 300, 0, "sit");
  a.uhrVor(1);

  assert.deepStrictEqual(welt.gesetzt, [-110 + 36, 300 + 56]);
  assert.strictEqual(welt.manuellStand, false);
});

test("der Waechter urteilt nicht ueber eine laufende Fahrt", async () => {
  const { a } = await app();
  a.cat.abgang(-110, 300, 1100, "sit");
  a.uhrVor(400);
  a.cat.wachen();                         // pos sagt -110, sichtbar ist sie drin

  assert.strictEqual(a.cat.poseJetzt(), "abgang",
    "der Waechter hat eine Fahrt abgebrochen, die er nicht beurteilen kann");
});

/* Der Weg aus dem Versteck ist der Fall aus dem Bugreport: sie wartet hinter
   einer Karte, kommt seitlich hervor — und uebergab dabei an die Welt,
   waehrend die Ueberblendung noch lief. */
test("nach dem Versteck uebernimmt die Welt dort, wo sie steht", async () => {
  const { a, welt } = await app({ ".card": 3 });
  assert.ok(a.cat.spiele.verstecken(), "sie findet eine Karte");

  a.uhrVor(600);                          // sie ist noch unterwegs hinter die Karte
  assert.strictEqual(welt.manuellStand, true, "waehrend der Fahrt fuehrt die App");

  /* Die Attrappenuhr feuert je Schritt nur, was beim Schritt schon eingetragen
     war — die Versteck-Kette traegt sich unterwegs selbst nach. Also in
     Sekundenschritten. */
  for (let i = 0; i < 40; i++) a.uhrVor(1000);   // warten, hervorkommen, uebergeben
  assert.strictEqual(welt.manuellStand, false, "am Ende fuehrt wieder die Welt");

  /* Vor jeder Uebergabe muss die Welt erfahren haben, wo die Katze steht.
     Uebergeben ohne vorheriges Absetzen heisst: sie rechnet mit einer alten
     Stelle und reisst die Katze im naechsten Bild dorthin. */
  welt.spur.forEach(function(e, i){
    if(e !== "manuell:false") return;
    const davor = welt.spur.slice(0, i).filter((x) => !x.startsWith("manuell:")).pop();
    assert.strictEqual(davor, "setzen",
      "uebergeben, ohne die Katze vorher abzusetzen (Spur: " + welt.spur.join(" ") + ")");
  });
});

test("die Schwanzpose gibt es nicht mehr", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  for (const datei of ["app.js", "cat-pixel.js"]) {
    const q = fs.readFileSync(path.join(__dirname, "..", "public", datei), "utf8");
    const code = q.replace(/\/\*[\s\S]*?\*\//g, "");   // Kommentare duerfen sie erwaehnen
    assert.ok(!/tailonly/.test(code), "tailonly steht noch in " + datei);
  }
});
