/**
 * Daten überleben Verfahren.
 *
 * Der Vorsatz war eine Weile ausgebaut und ist wieder da. In der Zwischenzeit
 * standen seine Einträge unberührt im Log — `vorsatz`, `plan-*`,
 * `vorsatz-best` in den Einstellungen, `bereit` und `v-was` an den Tagen.
 *
 * Gelöscht wurde nichts, und genau deshalb findet der zurückgebaute Vorsatz
 * seinen alten Stand wieder vor. Diese Tests halten beides fest: dass die
 * alten Zahlen weiter stimmen, und dass die alten Einstellungen wieder
 * greifen statt nur herumzuliegen.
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
                  "habitById", "koerbe", "get", "ansichtSetzen"], {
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

test("Ein Vorsatz von damals wird wieder aufgenommen", async () => {
  const a = alteWelt();
  await ruhe();
  // Ab der Kurmitte steht die App beim ersten Aufmachen im Rückblick. Hier
  // geht es um den Tag.
  a.ansichtSetzen("heute");
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  assert.ok(html.length > 2000, "die Seite steht");

  // "wasser,3" ab Tag −5, und Wasser stand an allen Tagen: drei von drei.
  assert.ok(/Mehrere Tage/.test(html), "der Stufenregler ist zurück");
  assert.ok(/data-act="vor-stufe" data-v="2"/.test(html), "mit allen drei Stufen");
  assert.ok(/gehalten/.test(html), "und der alte Stand ist ausgerechnet: erfüllt");

  // "vorsatz-best": 2 war schon geschafft — Stufe 2 steht offen, nicht zu.
  const stufe2 = /data-act="vor-stufe" data-v="2"[^>]*>/.exec(html)[0];
  assert.ok(!/ zu"/.test(stufe2), "und was einmal geschafft war, bleibt offen");

  assert.ok(/planbtn/.test(html), "der Griff hängt wieder an den Zeilen");
  assert.ok(/Nach dem Aufstehen\./.test(html),
    "und der Wenn-dann-Satz von damals steht wieder an seiner Zeile");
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

test("Der Vorsatz macht aus einer Kleinigkeit keinen Favoriten", async () => {
  const a = alteWelt();
  await ruhe();
  const k = a.koerbe();
  // "wasser" ist Favorit — aber weil es in `minimum` steht, nicht weil ein
  // Vorsatz darauf läuft. Die beiden sind getrennt, auch wenn sie sich hier
  // überschneiden.
  assert.deepStrictEqual(k.fokus.map((hb) => hb.id).sort(), ["lesen", "wasser"]);
});
