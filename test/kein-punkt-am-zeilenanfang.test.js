/**
 * Ein Trenner gehoert zwischen zwei Dinge, nicht an den Rand.
 *
 * Beobachtet auf schmalen Karten: die Unterzeile des Tages bricht um, und
 * "· 7 von 7 Tagen" faengt die zweite Zeile mit dem Trennpunkt an. Das liest
 * sich wie ein Aufzaehlungszeichen vor dem Nichts.
 *
 * Der erste Versuch hing den Punkt mit einem geschuetzten Leerzeichen an den
 * Satz davor. Damit stand er beim Umbruch nicht mehr am Anfang der zweiten,
 * sondern als Rest am Ende der ersten Zeile — verschoben, nicht geloest.
 *
 * Jetzt gibt es gar kein Trennzeichen mehr. Die Unterzeile ist eine Flex-Reihe
 * aus zwei Stuecken, die Luecke dazwischen macht der Abstand. Beim Umbruch
 * stehen die beiden Angaben sauber untereinander, und es bleibt nichts uebrig.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }

function gerendert() {
  const heute = new Date();
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  const log = {};
  for (let i = 0; i < 10; i++) {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    log[iso(d)] = { p1: { wasser: true, lesen: true } };
  }
  const start = new Date(heute);
  start.setDate(heute.getDate() - 9);
  log[iso(start)].p1.start = iso(start);

  return ladeApp(["render", "dom"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

async function unterzeile() {
  const a = gerendert();
  await ruhe();
  a.render();

  const html = a.dom.elemente.get("root").innerHTML;
  const sub = /<span class="sub">([\s\S]*?)<\/span><div class="chips">/.exec(html);
  assert.ok(sub, "die Unterzeile steht");
  return sub[1];
}

test("Die Unterzeile trennt mit Abstand, nicht mit einem Zeichen", async () => {
  const roh = await unterzeile();

  assert.ok(/\d+ von \d+ Tagen/.test(roh), "der Nachsatz ist da");
  assert.ok(/<span class="sieben">/.test(roh),
    "der Nachsatz ist ein eigenes Stueck und bricht als Ganzes um");
  assert.ok(!/·/.test(roh),
    "kein Trennpunkt — der konnte an keinem Zeilenrand mehr stranden");
});

test("Der Gedankenstrich faengt keine Zeile an", async () => {
  const roh = await unterzeile();
  // "Heute zwei Kleinigkeiten — alles weitere ist Zugabe." Auf 320px brach
  // der Satz vor dem Strich um, und die zweite Zeile begann mit "—". Ein
  // Gedankenstrich gehoert an das Wort davor; hier ist das geschuetzte
  // Leerzeichen kein Pflaster, sondern die Regel.
  assert.ok(/—/.test(roh), "der Satz mit dem Strich steht");
  assert.ok(/\u00a0—/.test(roh), "der Strich haengt am Wort davor");
  assert.ok(!/ —/.test(roh), "ein gewoehnliches Leerzeichen liesse ihn wandern");
});

test("Beide Angaben sind eigene Stuecke", async () => {
  const roh = await unterzeile();

  const stuecke = roh.match(/<span[^>]*>/g) || [];
  assert.strictEqual(stuecke.length, 2,
    "genau zwei — nur zwischen zweien kann der Abstand trennen");
  assert.ok(/^<span>/.test(roh), "der Vordersatz steht in einem eigenen span");
});
