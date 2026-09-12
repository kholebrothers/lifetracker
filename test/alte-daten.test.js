/**
 * Was übrig bleibt, wenn ein Verfahren verschwindet.
 *
 * Der Vorsatz ist ausgebaut: Stufen, Wenn-dann-Plan, Rückmeldebogen. Im Log
 * stehen die Einträge von damals aber weiter — `vorsatz`, `plan-*`,
 * `vorsatz-best` in den Einstellungen, `bereit` und `v-was` an den Tagen.
 *
 * Gelöscht wird davon nichts: alte Tage sollen weiter zählen, was sie gezählt
 * haben. Sichtbar sein soll es auch nicht mehr. Diese Tests halten beides
 * fest — und dass nichts davon die App umwirft.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off) { const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }
const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** Ein Log, wie es nach zwei Wochen mit dem alten Vorsatz aussieht. */
function alteWelt() {
  const log = {};
  for (let i = 1; i <= 12; i++) log[tag(-i)] = { p1: { wasser: true } };
  log[tag(-3)].p1.bereit = true;
  log[tag(-3)].p1["v-was"] = "Ein Termin kam dazwischen.";
  log[tag(-3)].p1["v-plan"] = "Morgen gleich früh.";
  log[tag(-1)].p1["kein-druck"] = true;

  return ladeApp(["render", "dabei", "doneCount", "personStreak", "dailyHabits",
                  "habitById", "koerbe", "get"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }],
      log,
      settings: {
        p1: {
          vorsatz: { wert: "wasser,3", ab: tag(-5) },
          "vorsatz-best": { wert: 2, ab: tag(-5) },
          "plan-wasser": { wert: "Nach dem Aufstehen.", ab: tag(-9) },
          minimum: { wert: "wasser,lesen", ab: tag(-12) },
        },
      },
    })),
  });
}

test("Alte Vorsatz-Einstellungen werfen nichts um", async () => {
  const a = alteWelt();
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  assert.ok(html.length > 2000, "die Seite steht");
  assert.ok(!/Wenn-dann/.test(html), "der Plan taucht nicht mehr auf");
  assert.ok(!/Mehrere Tage/.test(html), "und der Stufenregler auch nicht");
  assert.ok(!/planbtn/.test(html), "kein Griff mehr an den Zeilen");
});

test("Ein Tag, den „Hingeschaut“ getragen hat, zählt weiter", async () => {
  const a = alteWelt();
  await ruhe();
  assert.ok(a.dabei(tag(-3), "p1"), "der Tag von damals bleibt ein Tag");
  assert.ok(a.dailyHabits().some((hb) => hb.id === "bereit"),
    "der Eintrag zählt weiter mit, auch ohne Verfahren dahinter");
});

test("Die Textfelder des Bogens zählen weiter nicht als Kleinigkeit", async () => {
  const a = alteWelt();
  await ruhe();
  assert.strictEqual(a.doneCount(tag(-3), "p1"), 2,
    "Wasser und das Häkchen — die beiden Texte nicht");
  assert.strictEqual(a.get(tag(-3), "p1", "v-was"), "Ein Termin kam dazwischen.",
    "geschrieben bleibt geschrieben");
});

test("Der alte Vorsatz macht aus einer Kleinigkeit keinen Favoriten mehr", async () => {
  const a = alteWelt();
  await ruhe();
  const k = a.koerbe();
  // "wasser" ist Favorit — aber weil es in `minimum` steht, nicht weil ein
  // Vorsatz darauf lief.
  assert.deepStrictEqual(k.fokus.map((hb) => hb.id).sort(), ["lesen", "wasser"]);
});
