/**
 * Wiederkehrende Ziele haengen nicht am Kalender. Statt Montag-bis-Sonntag
 * zaehlt ein rollendes Fenster, dessen Laenge am Ziel selbst steht: 3, 6 oder
 * 9 Tage, der betrachtete Tag mitgezaehlt. Diese Tests halten fest, dass das
 * Fenster rollt, dass jede Zeile ihr eigenes hat, und dass ein Fensterziel an
 * einem Tagesvorsatz haengen kann, ohne ihn aus dem Tag zu nehmen.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp, APP } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function app(log) {
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  return ladeApp(["weeklyDone", "fensterDates", "fensterVon", "habitById", "dailyHabits", "doneCount"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}
const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Das Fenster endet am betrachteten Tag und reicht so weit zurueck wie angegeben", async () => {
  const a = app({});
  await ruhe();
  const drei = a.fensterDates("2026-09-09", 3);
  assert.deepStrictEqual(drei, ["2026-09-07", "2026-09-08", "2026-09-09"]);
  assert.strictEqual(a.fensterDates("2026-09-09", 9).length, 9);
  // Ohne Angabe gilt die Voreinstellung.
  assert.strictEqual(a.fensterDates("2026-09-09").length, 9);
});

test("Jede Zeile bringt ihr eigenes Fenster mit", async () => {
  const a = app({});
  await ruhe();
  assert.strictEqual(a.fensterVon(a.habitById("wasser")), 3);
  assert.strictEqual(a.fensterVon(a.habitById("sport")), 6);
  assert.strictEqual(a.fensterVon(a.habitById("hiit")), 9);
  // Wer keins nennt, bekommt die Voreinstellung — und keine Anzeige.
  assert.strictEqual(a.fensterVon(a.habitById("lesen")), 9);
  assert.ok(!a.habitById("lesen").ziel, "lesen hat kein Fensterziel");
});

test("Warmes Wasser: zwei von drei Tagen, und der vierte faellt raus", async () => {
  const a = app({
    "2026-09-09": { p1: { wasser: true } },
    "2026-09-08": { p1: { wasser: true } },
    "2026-09-06": { p1: { wasser: true } },   // vier Tage vor dem 09.
  });
  await ruhe();
  assert.strictEqual(a.weeklyDone("2026-09-09", "p1", "wasser"), 2, "nur die letzten drei Tage");
  assert.strictEqual(a.habitById("wasser").ziel, 2);
  // Einen Tag frueher betrachtet liegt der 06. im Fenster, der 09. nicht.
  assert.strictEqual(a.weeklyDone("2026-09-08", "p1", "wasser"), 2);
});

test("Ein Fensterziel nimmt den Vorsatz nicht aus dem Tag", async () => {
  const a = app({ "2026-09-09": { p1: { wasser: true } } });
  await ruhe();
  const taeglich = a.dailyHabits().map((h) => h.id);
  assert.ok(taeglich.includes("wasser"), "wasser zaehlt weiter fuer den Tag");
  assert.ok(!taeglich.includes("sport"), "type:weekly zaehlt nicht fuer den Tag");
  assert.strictEqual(a.doneCount("2026-09-09", "p1"), 1);
});

test("Der Montag loescht nichts — das Fenster reicht ueber den Wochenwechsel", async () => {
  // 2026-09-06 ist ein Sonntag, 2026-09-07 der Montag danach.
  const a = app({
    "2026-09-05": { p1: { sport: true } },
    "2026-09-06": { p1: { sport: true } },
  });
  await ruhe();
  assert.strictEqual(a.weeklyDone("2026-09-06", "p1", "sport"), 2, "am Sonntag zwei");
  assert.strictEqual(a.weeklyDone("2026-09-07", "p1", "sport"), 2, "am Montag immer noch zwei");
});

test("Die Fensterlaengen bleiben bei 3, 6 oder 9", async () => {
  const a = app({});
  await ruhe();
  const src = require("node:fs").readFileSync(APP, "utf8");
  for (const m of src.matchAll(/fenster:(\d+)/g)) {
    assert.ok([3, 6, 9].includes(+m[1]), `unerwartete Fensterlaenge ${m[1]}`);
  }
});
