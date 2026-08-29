/**
 * Der Worker ist die einzige Stelle, an der fremde Eingaben ankommen. Diese
 * Tests halten fest, was er annimmt, was er ablehnt und was er aushaelt.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeWorker, db } = require("./worker-laden.js");

const w = ladeWorker(["normalize", "leer", "readState", "addPerson", "putEntry"]);

/* ---- normalize --------------------------------------------------------- */

test("normalize nimmt an, was die App schickt", () => {
  assert.strictEqual(w.normalize(true), true);
  assert.strictEqual(w.normalize(3), 3);
  assert.deepStrictEqual(w.normalize([3, 1, 1]), [1, 3]);
  assert.strictEqual(w.normalize("  hallo  "), "hallo");
  assert.deepStrictEqual(w.normalize({ m: 12, n: 3 }), { m: 12, n: 3 });
});

test("normalize lehnt ab, was nicht passt", () => {
  for (const [wert, muster] of [
    [0.5, /Wert ungültig/],
    [[], /Leere Liste/],
    ["   ", /Leerer Text/],
    [{}, /falsche Größe/],
    [{ zulangerschluessel: 1 }, /Schlüssel ungültig/],
    [{ m: -1 }, /Messwert ungültig/],
  ]) {
    assert.throws(() => w.normalize(wert), muster, JSON.stringify(wert));
  }
});

test("Zu lange Listen fliegen raus, bevor sie durchlaufen werden", () => {
  // Frueher stand die Laengenpruefung hinter dem filter: eine Liste aus einer
  // Million untauglicher Werte wurde erst komplett durchgegangen und meldete
  // dann "Leere Liste" — falsche Auskunft und unnoetige Arbeit.
  const riesig = new Array(200000).fill("kein Integer");
  const start = Date.now();
  assert.throws(() => w.normalize(riesig), /Zu viele Werte/);
  assert.ok(Date.now() - start < 50, "wird nicht erst durchlaufen");

  assert.throws(() => w.normalize(new Array(65).fill(1)), /Zu viele Werte/);
  assert.deepStrictEqual(w.normalize(new Array(64).fill(0).map((_, i) => i)).length, 64);
});

/* ---- readState --------------------------------------------------------- */

test("Eine kaputte Zeile legt nicht den ganzen Endpunkt lahm", async () => {
  const daten = db({
    people: [{ id: "p1", name: "Kim", created_at: 0 }],
    entries: [
      { date: "2026-08-27", person_id: "p1", habit: "wasser", value: "true" },
      { date: "2026-08-28", person_id: "p1", habit: "notiz", value: "{kaputt" },
      { date: "2026-08-28", person_id: "p1", habit: "lesen", value: "true" },
    ],
  });
  const stand = await w.readState(daten);
  assert.strictEqual(stand.log["2026-08-27"].p1.wasser, true);
  assert.strictEqual(stand.log["2026-08-28"].p1.lesen, true, "die gute Zeile daneben bleibt");
  assert.ok(!("notiz" in stand.log["2026-08-28"].p1), "die kaputte faellt weg");
});

/* ---- addPerson --------------------------------------------------------- */

test("addPerson legt an und kuerzt den Namen", async () => {
  const daten = db({ people: [] });
  const p = await w.addPerson(daten, { name: "  " + "x".repeat(40) + "  " });
  assert.strictEqual(p.name.length, 24);
  assert.match(p.id, /^p[a-z0-9]{8}$/);
});

test("addPerson haelt die Obergrenze in einem einzigen Schreibvorgang", async () => {
  const voll = new Array(20).fill(0).map((_, i) => ({ id: "p" + i, name: "P", created_at: 0 }));
  const daten = db({ people: voll });
  await assert.rejects(() => w.addPerson(daten, { name: "Einer zuviel" }), /Zu viele Personen/);
  assert.strictEqual(voll.length, 20);

  // Kein getrenntes COUNT mehr davor: zwischen Zaehlen und Einfuegen passt
  // sonst ein zweiter Request.
  const zaehlt = daten.protokoll.filter((z) => /^SELECT COUNT/.test(z.sql));
  assert.deepStrictEqual(zaehlt, [], "kein eigenes COUNT vor dem INSERT");
});

test("addPerson besteht auf einem Namen", async () => {
  await assert.rejects(() => w.addPerson(db({ people: [] }), { name: "   " }), /Name fehlt/);
});

/* ---- putEntry ---------------------------------------------------------- */

test("putEntry loescht bei leeren Werten und schreibt sonst", async () => {
  const daten = db({ people: [{ id: "p1", name: "Kim", created_at: 0 }] });
  const heute = new Date().toISOString().slice(0, 10);
  assert.deepStrictEqual(await w.putEntry(daten, { date: heute, person: "p1", habit: "x", value: [] }),
    { ok: true, deleted: true });
  assert.deepStrictEqual(await w.putEntry(daten, { date: heute, person: "p1", habit: "x", value: true }),
    { ok: true });
});

test("putEntry prueft Datum, Person und Eintrag", async () => {
  const daten = db({ people: [{ id: "p1", name: "Kim", created_at: 0 }] });
  const heute = new Date().toISOString().slice(0, 10);
  await assert.rejects(() => w.putEntry(daten, { date: "kaputt", person: "p1", habit: "x", value: true }), /Datum ungültig/);
  await assert.rejects(() => w.putEntry(daten, { date: heute, person: "X", habit: "x", value: true }), /Person ungültig/);
  await assert.rejects(() => w.putEntry(daten, { date: heute, person: "p1", habit: "GROSS", value: true }), /Eintrag ungültig/);
  await assert.rejects(() => w.putEntry(daten, { date: "2099-01-01", person: "p1", habit: "x", value: true }), /Zukunft/);
  await assert.rejects(() => w.putEntry(daten, { date: heute, person: "p9", habit: "x", value: true }), /gibt es nicht/);
});
