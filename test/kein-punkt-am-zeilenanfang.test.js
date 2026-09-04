/**
 * Ein Trenner gehoert zwischen zwei Dinge, nicht an den Rand.
 *
 * Beobachtet auf schmalen Karten: die Unterzeile des Tages bricht um, und
 * "· 7 von 7 Tagen" faengt die zweite Zeile mit dem Trennpunkt an. Das liest
 * sich wie ein Aufzaehlungszeichen vor dem Nichts.
 *
 * Der Punkt haengt deshalb mit einem geschuetzten Leerzeichen am Satz davor,
 * und der Nachsatz bricht als Ganzes um.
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

test("Der Trenner klebt am Satz davor", async () => {
  const a = gerendert();
  await ruhe();
  a.render();

  const html = a.dom.elemente.get("root").innerHTML;
  const sub = /<span class="sub">([\s\S]*?)<\/span><\/div>/.exec(html);
  assert.ok(sub, "die Unterzeile steht");

  const roh = sub[1];
  assert.ok(/\d+ von \d+ Tagen/.test(roh), "der Nachsatz ist da");
  assert.ok(/<span class="sieben">/.test(roh),
    "der Nachsatz ist ein eigenes Stueck und bricht als Ganzes um");
  assert.ok(/\u00a0\u00b7 /.test(roh),
    "geschuetztes Leerzeichen haelt den Trenner am Satz davor");
  assert.ok(!/ \u00b7/.test(roh),
    "ein gewoehnliches Leerzeichen davor liesse den Punkt eine Zeile anfangen");
});
