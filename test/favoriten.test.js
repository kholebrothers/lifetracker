/**
 * Was einen Tag haelt: irgendein Haekchen. Frueher entschied das Minimum —
 * standen an einem Tag acht Dinge, aber keines der drei gewaehlten, galt der
 * Tag als leer. Die Auswahl ist jetzt eine Sortierung ("Favoriten"), keine
 * Bedingung. Der Schluessel in der Datenbank heisst weiterhin "minimum".
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n){ return n < 10 ? "0" + n : "" + n; }
function iso(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off){ const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }
const ruhe = () => new Promise((r) => setTimeout(r, 5));

function app(log, favoriten){
  const settings = favoriten
    ? { p1: { minimum: { wert: favoriten, ab: tag(-30) } } }
    : {};
  return ladeApp(["dabei", "personStreak", "doneCount", "applyLocal", "minimum", "render"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings,
    })),
  });
}

test("Irgendein Haekchen laesst den Tag zaehlen, auch wenn es kein Favorit ist", async () => {
  const a = app({ [tag(0)]: { p1: { lesen: true } } }, "wasser,meditation");
  await ruhe();
  assert.deepStrictEqual(a.minimum("p1"), ["wasser", "meditation"], "die Favoriten stehen");
  assert.ok(a.dabei(tag(0), "p1"), "lesen ist kein Favorit und haelt den Tag trotzdem");
});

test("Ein Tag ohne jedes Haekchen zaehlt nicht", async () => {
  const a = app({}, "wasser,meditation");
  await ruhe();
  assert.ok(!a.dabei(tag(0), "p1"));
});

test("Acht Dinge ohne Favoriten sind kein leerer Tag", async () => {
  // Genau der Fall aus den echten Daten: viel getan, nichts davon ein Favorit.
  const viel = { bewegen: true, lesen: true, kuscheln: true, kreativ: true };
  const log = {};
  for (let i = 1; i <= 5; i++) log[tag(-i)] = { p1: { ...viel } };
  const a = app(log, "wasser,meditation,outlook");
  await ruhe();
  assert.strictEqual(a.personStreak("p1"), 5, "fuenf volle Tage sind fuenf");
  a.applyLocal(tag(0), "p1", "lesen", true);
  assert.strictEqual(a.personStreak("p1"), 6, "und heute macht sechs");
});

test("Die Favoriten stehen ueber den Gruppen", async () => {
  const a = app({ [tag(0)]: { p1: { lesen: true } } }, "wasser,meditation");
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  const favoriten = html.indexOf("Favoriten");
  assert.ok(favoriten >= 0, "die Ueberschrift heisst Favoriten");
  assert.ok(!/Minimum/.test(html), "das Wort Minimum steht nicht mehr in der Oberflaeche");
});
