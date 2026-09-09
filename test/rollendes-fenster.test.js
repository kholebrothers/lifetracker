/**
 * Die Wochenziele haengen nicht mehr am Kalender. Statt Montag-bis-Sonntag
 * zaehlt ein rollendes Fenster der letzten neun Tage — der betrachtete Tag
 * mitgezaehlt. Diese Tests halten fest, dass das Fenster wirklich rollt und
 * am Montag nichts auf null zurueckfaellt.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function app(log) {
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  return ladeApp(["weeklyDone", "fensterDates", "shift"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}
const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Das Fenster ist neun Tage lang und endet am betrachteten Tag", async () => {
  const a = app({});
  await ruhe();
  const f = a.fensterDates("2026-09-09");
  assert.strictEqual(f.length, 9);
  assert.strictEqual(f[0], "2026-09-01");
  assert.strictEqual(f[8], "2026-09-09");
});

test("Was neun Tage her ist, zaehlt — was zehn Tage her ist, nicht mehr", async () => {
  const a = app({
    "2026-09-01": { p1: { sport: true } },   // 9 Tage vor dem 09.
    "2026-08-31": { p1: { sport: true } },   // 10 Tage vor dem 09.
  });
  await ruhe();
  assert.strictEqual(a.weeklyDone("2026-09-09", "p1", "sport"), 1);
  // Einen Tag frueher betrachtet liegen beide im Fenster.
  assert.strictEqual(a.weeklyDone("2026-09-08", "p1", "sport"), 2);
});

test("Der Montag loescht nichts — das Fenster reicht ueber den Wochenwechsel", async () => {
  // 2026-09-06 ist ein Sonntag, 2026-09-07 der Montag danach.
  const a = app({
    "2026-09-05": { p1: { hiit: true } },
    "2026-09-06": { p1: { hiit: true } },
  });
  await ruhe();
  assert.strictEqual(a.weeklyDone("2026-09-06", "p1", "hiit"), 2, "am Sonntag zwei");
  assert.strictEqual(a.weeklyDone("2026-09-07", "p1", "hiit"), 2, "am Montag immer noch zwei");
});
