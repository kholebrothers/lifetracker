/**
 * doneCount() wird pro Tag und Person gespeichert. Ein Speicher, der nicht
 * geleert wird, ist schlimmer als der Aufwand, den er spart — diese Tests
 * halten die Invalidierung fest.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }
function tage(n) {
  const heute = new Date(), raus = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    raus.push(iso(d));
  }
  return raus;
}

/** App mit einem Log, das der Server geliefert hat. */
function app(log) {
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  return ladeApp(["doneCount", "applyLocal", "state", "logGeaendert", "today", "load"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("doneCount zaehlt, was im Log steht", async () => {
  const [heute] = tage(1);
  const a = app({ [heute]: { p1: { wasser: true, eier: 2, lesen: true } } });
  await ruhe();
  // eier ist type:"count" mit target 2 — zaehlt also mit.
  assert.strictEqual(a.doneCount(heute, "p1"), 3);
});

test("Ein Haken danach aendert die Zahl sofort", async () => {
  const [heute] = tage(1);
  const a = app({ [heute]: { p1: { wasser: true } } });
  await ruhe();
  assert.strictEqual(a.doneCount(heute, "p1"), 1, "erst gelesen, jetzt gespeichert");
  a.applyLocal(heute, "p1", "lesen", true);
  assert.strictEqual(a.doneCount(heute, "p1"), 2, "applyLocal muss den Speicher leeren");
  a.applyLocal(heute, "p1", "wasser", undefined);
  assert.strictEqual(a.doneCount(heute, "p1"), 1, "Loeschen genauso");
});

test("Ein neuer Serverstand wirft den Speicher weg", async () => {
  const [heute] = tage(1);
  const a = app({ [heute]: { p1: { wasser: true } } });
  await ruhe();
  assert.strictEqual(a.doneCount(heute, "p1"), 1);

  // Was der naechste Poll bringt: jemand anders hat mitgehakt.
  a.state.log[heute].p1.lesen = true;
  assert.strictEqual(a.doneCount(heute, "p1"), 1, "ohne logGeaendert bleibt der alte Stand");
  a.logGeaendert();
  assert.strictEqual(a.doneCount(heute, "p1"), 2);
});

test("Der Speicher verwechselt Tage und Personen nicht", async () => {
  const [heute, gestern] = tage(2);
  const a = app({
    [heute]:   { p1: { wasser: true }, p2: { wasser: true, lesen: true } },
    [gestern]: { p1: { wasser: true, lesen: true, furz: true } },
  });
  await ruhe();
  assert.strictEqual(a.doneCount(heute, "p1"), 1);
  assert.strictEqual(a.doneCount(heute, "p2"), 2);
  assert.strictEqual(a.doneCount(gestern, "p1"), 3);
  assert.strictEqual(a.doneCount(gestern, "p2"), 0);
});

test("Ein Habit namens wie eine Object-Eigenschaft kippt nichts", async () => {
  // doneSpeicher haengt an Object.create(null) — sonst waere "constructor"
  // schon belegt, bevor irgendwer etwas gespeichert hat.
  const [heute] = tage(1);
  const a = app({ [heute]: { constructor: { wasser: true } } });
  await ruhe();
  assert.strictEqual(a.doneCount(heute, "constructor"), 1);
  assert.strictEqual(a.doneCount("toString", "p1"), 0);
});
