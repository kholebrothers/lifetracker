/**
 * Zwei Zahlen zum selben Lauf duerfen sich nicht widersprechen.
 *
 * Links stand "8 Tage dabei", darunter sieben Punkte und "7 von 7 Tagen".
 * Die sieben waren eine Gewohnheit aus dem Kalender, kein Argument — die
 * Straehne lief weiter, die Kette hoerte auf. Beobachtet als: unlogisch.
 *
 * Die Kette deckt jetzt immer den ganzen Lauf ab und rastet dabei auf der
 * Fibonacci-Leiter ein: 5, 8, 13, 21, 34. Die leeren Punkte am Anfang sind
 * der Weg zur naechsten Stufe. Ein einzelner Leertag beendet sie nicht —
 * genau wie bei der Straehne —, er steht als leerer Punkt drin.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }

/** Ein Log ueber `tage` Tage rueckwaerts; `luecken` sind Abstaende zu heute. */
function gerendert(tage, luecken) {
  const heute = new Date();
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  const log = {};
  for (let i = 0; i < tage; i++) {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    log[iso(d)] = (luecken || []).includes(i)
      ? { p1: {} }
      : { p1: { wasser: true, lesen: true } };
  }
  const start = new Date(heute);
  start.setDate(heute.getDate() - (tage - 1));
  log[iso(start)].p1.start = iso(start);

  return ladeApp(["render", "dom"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

async function hero(tage, luecken) {
  const a = gerendert(tage, luecken);
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  const kette = /<div class="chain"[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/div>/.exec(html);
  assert.ok(kette, "die Kette steht");
  return {
    punkte: (kette[2].match(/class="dot/g) || []).length,
    voll: (kette[2].match(/class="dot voll/g) || []).length,
    label: kette[1],
    sub: /<span class="sieben">([\s\S]*?)<\/span>/.exec(html)[1],
  };
}

test("Zehn Tage am Stueck: die Stufe darueber, nicht sieben Punkte", async () => {
  const k = await hero(10);
  assert.strictEqual(k.punkte, 13, "der Lauf passt ganz hinein, die Stufe ist 13");
  assert.strictEqual(k.voll, 10, "und die drei davor stehen leer davor");
  assert.ok(/10 von 13 Tagen/.test(k.sub), "die Zahl daneben sagt dasselbe Fenster");
  assert.ok(/Tag 1 bis heute/.test(k.label), "auch fuer den Screenreader");
});

test("Genau auf einer Stufe springt sie nicht weiter", async () => {
  const k = await hero(8);
  assert.strictEqual(k.punkte, 8, "acht Tage fuellen die Acht aus");
  assert.strictEqual(k.voll, 8, "kein leerer Punkt davor");
});

test("Fuenf ist die unterste Stufe", async () => {
  const k = await hero(3);
  assert.strictEqual(k.punkte, 5, "kurze Laeufe haben trotzdem etwas Kette");
  assert.strictEqual(k.voll, 3);
  assert.ok(/3 von 5 Tagen/.test(k.sub));
});

test("34 ist die letzte Stufe — eine ueber der Kur", async () => {
  const k = await hero(40);
  assert.strictEqual(k.punkte, 34, "die 28 Tage der Kur passen hinein, dann Schluss");
  assert.strictEqual(k.voll, 34, "danach uebernimmt die Heatmap");
});

test("Ein Leertag beendet die Kette nicht, er steht drin", async () => {
  const k = await hero(12, [3]);           // vor vier Tagen war nichts
  assert.strictEqual(k.punkte, 13, "der Lauf reicht darueber hinweg");
  assert.strictEqual(k.voll, 11, "und der leere Tag bleibt sichtbar leer");
});

/**
 * Der Morgen nach einem freien Tag: heute steht noch nichts, gestern war
 * nichts. Beobachtet als: "14 Tage dabei" und daneben "3 von 5 Tagen",
 * fuenf Punkte. Der laufende Tag war als zweite Luecke gezaehlt worden und
 * hat die Kette beendet, obwohl die Straehne weiterlief.
 */
test("Heute noch offen, gestern frei: die Kette bleibt so lang wie der Lauf", async () => {
  const k = await hero(15, [0, 1]);        // heute offen, gestern frei, davor 13
  assert.strictEqual(k.punkte, 21, "der Lauf von 13 sprengt die 13er-Stufe");
  assert.strictEqual(k.voll, 13, "und die beiden Leertage stehen vorn leer drin");
  assert.ok(/13 von 21 Tagen/.test(k.sub), "die Zahl daneben sagt dasselbe");
});

test("Heute noch offen, gestern dabei: unveraendert", async () => {
  const k = await hero(11, [0]);           // heute offen, davor 10 am Stueck
  assert.strictEqual(k.punkte, 13);
  assert.strictEqual(k.voll, 10);
});
