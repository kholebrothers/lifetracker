/**
 * Zwei Zahlen zum selben Lauf duerfen sich nicht widersprechen.
 *
 * Links stand "8 Tage dabei", darunter sieben Punkte und "7 von 7 Tagen".
 * Die sieben waren eine Gewohnheit aus dem Kalender, kein Argument — die
 * Straehne lief weiter, die Kette hoerte auf. Beobachtet als: unlogisch.
 *
 * Die Kette reicht jetzt so weit zurueck wie der Lauf: mindestens eine
 * Woche, hoechstens die vier Wochen der Kur. Ein einzelner Leertag beendet
 * sie nicht — genau wie bei der Straehne —, er steht als leerer Punkt drin.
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

test("Zehn Tage am Stueck: zehn Punkte, keine sieben", async () => {
  const k = await hero(10);
  assert.strictEqual(k.punkte, 10, "die Kette hoert nicht vor dem Lauf auf");
  assert.strictEqual(k.voll, 10);
  assert.ok(/10 von 10 Tagen/.test(k.sub), "und die Zahl daneben sagt dasselbe");
  assert.ok(/Letzte 10 Tage/.test(k.label), "auch fuer den Screenreader");
});

test("Eine Woche ist die Untergrenze", async () => {
  const k = await hero(3);
  assert.strictEqual(k.punkte, 7, "kurze Laeufe stehen weiter in ihrer Woche");
  assert.strictEqual(k.voll, 3);
  assert.ok(/3 von 7 Tagen/.test(k.sub));
});

test("Die Kur ist die Obergrenze", async () => {
  const k = await hero(40);
  assert.strictEqual(k.punkte, 28, "vier Wochen, dann uebernimmt die Heatmap");
});

test("Ein Leertag beendet die Kette nicht, er steht drin", async () => {
  const k = await hero(12, [3]);           // vorgestern-vorgestern war nichts
  assert.strictEqual(k.punkte, 12, "der Lauf reicht darueber hinweg");
  assert.strictEqual(k.voll, 11, "und der leere Tag bleibt sichtbar leer");
});
