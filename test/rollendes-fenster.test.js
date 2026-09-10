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
  assert.strictEqual(a.fensterVon(a.habitById("sport")), 3);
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
    "2026-09-02": { p1: { hiit: true } },
    "2026-09-06": { p1: { hiit: true } },
  });
  await ruhe();
  assert.strictEqual(a.weeklyDone("2026-09-06", "p1", "hiit"), 2, "am Sonntag zwei");
  assert.strictEqual(a.weeklyDone("2026-09-07", "p1", "hiit"), 2, "am Montag immer noch zwei");
});

test("Die Fensterlaengen bleiben bei 3, 6 oder 9", async () => {
  const a = app({});
  await ruhe();
  const src = require("node:fs").readFileSync(APP, "utf8");
  for (const m of src.matchAll(/fenster:(\d+)/g)) {
    assert.ok([3, 6, 9].includes(+m[1]), `unerwartete Fensterlaenge ${m[1]}`);
  }
});

/* --- Der zweite Takt: Mondphasen -------------------------------------
   Sport misst sein Fenster nicht in Tagen, sondern in Mondphasen: 2 von 3.
   Gezaehlt wird, in wie vielen Phasen ueberhaupt etwas stand — zwei
   Einheiten am selben Wochenende fuellen eine Phase, nicht zwei. */

function mondApp(log) {
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  return ladeApp(["mondPhase", "mondName", "mondDone", "taktStand", "habitById"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}

test("Die Phase wechselt rund alle sieben Tage und laeuft fortlaufend weiter", async () => {
  const a = mondApp({});
  await ruhe();
  const p = (d) => a.mondPhase(d);
  assert.strictEqual(p("2026-09-09"), p("2026-09-11"), "innerhalb einer Phase gleich");
  assert.strictEqual(p("2026-09-12"), p("2026-09-11") + 1, "der Neumond rueckt eins weiter");
  // Vier Phasen sind ein synodischer Monat — knapp 29,5 Tage.
  assert.strictEqual(p("2026-10-09") - p("2026-09-09"), 4);
  // Der Zaehler springt am Monats- oder Jahreswechsel nicht zurueck.
  assert.ok(p("2027-01-02") > p("2026-12-30"));
});

test("Der 12.09.2026 ist ein Neumond — die Bilder stehen in der richtigen Reihenfolge", async () => {
  const a = mondApp({});
  await ruhe();
  assert.strictEqual(a.mondName("2026-09-12"), "Neumond");
  assert.strictEqual(a.mondName("2026-09-19"), "zunehmend");
  assert.strictEqual(a.mondName("2026-09-27"), "Vollmond");
  assert.strictEqual(a.mondName("2026-10-04"), "abnehmend");
});

test("Zwei Einheiten in derselben Phase fuellen eine Phase, nicht zwei", async () => {
  const a = mondApp({
    "2026-09-08": { p1: { sport: true } },   // beide in Phase 1319
    "2026-09-09": { p1: { sport: true } },
  });
  await ruhe();
  assert.strictEqual(a.mondPhase("2026-09-08"), a.mondPhase("2026-09-09"));
  assert.strictEqual(a.mondDone("2026-09-10", "p1", "sport", 3), 1, "eine Phase, nicht zwei");
});

test("Verteilt auf zwei Phasen zaehlt es doppelt — und das Ziel steht", async () => {
  const a = mondApp({
    "2026-08-28": { p1: { sport: true } },   // Vollmondphase
    "2026-09-09": { p1: { sport: true } },   // abnehmende Phase
  });
  await ruhe();
  const st = a.taktStand("2026-09-10", "p1", a.habitById("sport"));
  assert.strictEqual(st.n, 2);
  assert.strictEqual(st.ziel, 2);
  assert.match(st.mass, /3 🌙/, "das Mass nennt Monde, nicht Tage");
});

test("Was mehr als drei Phasen her ist, faellt aus dem Fenster", async () => {
  const a = mondApp({ "2026-08-01": { p1: { sport: true } } });
  await ruhe();
  const alt = a.mondPhase("2026-08-01"), jetzt = a.mondPhase("2026-09-10");
  assert.ok(jetzt - alt >= 3, "liegt wirklich ausserhalb");
  assert.strictEqual(a.mondDone("2026-09-10", "p1", "sport", 3), 0);
});

test("Sport misst in Monden, die anderen in Tagen", async () => {
  const a = mondApp({});
  await ruhe();
  assert.strictEqual(a.habitById("sport").takt, "mond");
  assert.strictEqual(a.habitById("sport").fenster, 3);
  assert.strictEqual(a.habitById("sport").ziel, 2);
  ["wasser", "hiit", "kreativ"].forEach((id) => {
    assert.ok(!a.habitById(id).takt, id + " bleibt beim Tagesfenster");
  });
});
