/**
 * schema.sql laeuft bei jedem Deploy (`npm run db:remote`) — es muss also
 * zweimal hintereinander dasselbe Ergebnis liefern, und die Uebernahme der
 * alten Einstellungen aus dem Tagesprotokoll muss stimmen.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

let DatabaseSync;
try {
  ({ DatabaseSync } = require("node:sqlite"));
} catch (e) {
  DatabaseSync = null;
}

const SCHEMA = fs.readFileSync(path.join(__dirname, "..", "schema.sql"), "utf8");
const TRENNER = "-- Einstellungen gehoeren";

test("schema.sql uebernimmt alte Einstellungen und laeuft zweimal gleich", { skip: !DatabaseSync }, () => {
  const db = new DatabaseSync(":memory:");

  // Stand vor der Umstellung: Einstellungen lagen im Tagesprotokoll.
  const alt = SCHEMA.split(TRENNER)[0];
  assert.ok(alt.length < SCHEMA.length, "der Trenner steht noch in schema.sql");
  db.exec(alt);
  const ein = db.prepare("INSERT INTO entries VALUES (?,?,?,?,?)");
  [
    ["2025-01-01", "p1", "start", '"2025-01-01"', 1],
    ["2025-06-01", "p1", "start", '"2025-06-01"', 2],
    ["2025-06-01", "p1", "minimum", '"wasser,lesen"', 3],
    ["2025-06-01", "p1", "plan-wasser", '"Wenn ich aufstehe."', 4],
    ["2025-06-01", "p1", "pledge", "true", 5],
    ["2025-06-02", "p1", "wasser", "true", 6],
    ["2025-02-02", "p2", "minimum", '"furz"', 7],
  ].forEach((r) => ein.run(...r));

  db.exec(SCHEMA);
  db.exec(SCHEMA);   // jeder Deploy fuehrt es erneut aus

  // node:sqlite gibt Zeilen ohne Prototyp zurueck — fuer den Vergleich flach kopieren.
  const raus = db.prepare("SELECT person_id, key, value, ab FROM settings ORDER BY person_id, key")
    .all().map((r) => ({ ...r }));
  assert.deepStrictEqual(raus, [
    { person_id: "p1", key: "minimum", value: '"wasser,lesen"', ab: "2025-06-01" },
    { person_id: "p1", key: "plan-wasser", value: '"Wenn ich aufstehe."', ab: "2025-06-01" },
    { person_id: "p1", key: "pledge", value: "true", ab: "2025-06-01" },
    { person_id: "p1", key: "start", value: '"2025-06-01"', ab: "2025-06-01" },
    { person_id: "p2", key: "minimum", value: '"furz"', ab: "2025-02-02" },
  ]);

  assert.strictEqual(db.prepare("SELECT COUNT(*) n FROM entries").get().n, 7,
    "das Protokoll bleibt unangetastet");
  assert.strictEqual(db.prepare("SELECT COUNT(*) n FROM settings WHERE key='wasser'").get().n, 0,
    "Haekchen sind keine Einstellung");
  db.close();
});

test("schema.sql legt an, was der Worker abfragt", { skip: !DatabaseSync }, () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const tabellen = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    .all().map((r) => r.name);
  assert.deepStrictEqual(tabellen, ["entries", "people", "settings"]);
  db.close();
});

test("Indizes: nach Person suchen, Namen nur einmal vergeben", { skip: !DatabaseSync }, () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);

  const plan = db.prepare(
    "EXPLAIN QUERY PLAN SELECT * FROM entries WHERE person_id = 'p1'"
  ).all().map((r) => r.detail).join(" ");
  assert.match(plan, /USING INDEX/, "sonst wird die ganze Tabelle gelesen: " + plan);

  db.exec("INSERT INTO people VALUES ('p1','Kim',1)");
  assert.throws(() => db.exec("INSERT INTO people VALUES ('p2','Kim',2)"), /UNIQUE|constraint/i);
  assert.throws(() => db.exec("INSERT INTO people VALUES ('p3','kim',3)"), /UNIQUE|constraint/i,
    "Gross- und Kleinschreibung unterscheidet nicht");
  db.exec("INSERT INTO people VALUES ('p4','Alex',4)");
  db.close();
});
