/**
 * Einstellungen kamen aus dem Tagesprotokoll und verfielen mit ihm nach 90
 * Tagen — Minimum, Wenn-dann-Plaene, Unterschrift und vor allem das
 * Startdatum. Danach fiel die Kur auf den fest eingebauten Termin zurueck.
 * Jetzt kommen sie aus einem eigenen Topf, der kein Datum kennt.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");

function iso(d) { return d.toISOString().slice(0, 10); }
function vorTagen(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return iso(d);
}

function app(opt) {
  opt = opt || {};
  const people = opt.people || [{ id: "p1", name: "Kim", created_at: 0 }];
  const anfragen = [];
  const a = ladeApp(
    ["state", "render", "setting", "settingAb", "setSetting", "minimum", "minimumAb",
     "startDatum", "dayNumber", "plan", "hasPledged", "today", "dom"],
    {
      speicher: { "kur.me": "p1" },
      fetch: (url, init) => {
        anfragen.push({ url, body: init && init.body ? JSON.parse(init.body) : null });
        if (url === "/api/state") {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({
              people,
              log: opt.log || {},
              settings: opt.settings || {},
            }),
          });
        }
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) });
      },
    }
  );
  a.anfragen = anfragen;
  return a;
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Das Startdatum ueberlebt ein Log, das nur 90 Tage kennt", async () => {
  // Genau der Fall aus dem Audit: zwei "Nochmal"-Runden sind vorbei, im Log
  // steht davon nichts mehr — die Einstellung aber schon.
  const lange = "2025-01-15";
  const a = app({ settings: { p1: { start: { wert: lange, ab: lange } } }, log: {} });
  await ruhe();
  assert.strictEqual(a.startDatum(), lange);
  assert.ok(a.dayNumber(a.today()) > 400, "Tag " + a.dayNumber(a.today()));
});

test("Ohne Einstellung bleibt der eingebaute Termin", async () => {
  const a = app({ settings: {}, log: {} });
  await ruhe();
  assert.match(a.startDatum(), /^\d{4}-\d{2}-\d{2}$/);
});

test("Minimum, Plan und Unterschrift kommen aus den Einstellungen", async () => {
  const ab = "2025-03-03";
  const a = app({
    settings: {
      p1: {
        minimum: { wert: "wasser,lesen", ab: ab },
        "plan-wasser": { wert: "Wenn ich aufstehe, dann ein Glas.", ab: ab },
        pledge: { wert: true, ab: ab },
      },
    },
    log: {},
  });
  await ruhe();
  assert.deepStrictEqual(a.minimum("p1"), ["wasser", "lesen"]);
  assert.strictEqual(a.minimumAb("p1").ab, ab, "das ab-Datum bleibt erhalten");
  assert.strictEqual(a.plan("wasser", "p1"), "Wenn ich aufstehe, dann ein Glas.");
  assert.strictEqual(a.hasPledged("p1"), true);
});

test("Eine geaenderte Einstellung wirkt sofort und geht an den Server", async () => {
  const a = app({ settings: {}, log: {} });
  await ruhe();
  const vorher = a.anfragen.length;

  a.setSetting("minimum", "wasser,lesen");
  assert.deepStrictEqual(a.minimum("p1"), ["wasser", "lesen"], "sofort sichtbar");

  const geschickt = a.anfragen.slice(vorher);
  assert.strictEqual(geschickt.length, 1);
  assert.strictEqual(geschickt[0].url, "/api/setting");
  assert.deepStrictEqual(geschickt[0].body, {
    person: "p1", key: "minimum", value: "wasser,lesen", ab: a.today(),
  });
});

test("Eine geloeschte Einstellung ist auch lokal weg", async () => {
  const a = app({
    settings: { p1: { minimum: { wert: "wasser", ab: "2025-01-01" } } },
    log: {},
  });
  await ruhe();
  assert.deepStrictEqual(a.minimum("p1"), ["wasser"]);
  a.setSetting("minimum", undefined);
  assert.deepStrictEqual(a.minimum("p1"), []);
  const letzte = a.anfragen[a.anfragen.length - 1];
  assert.strictEqual(letzte.url, "/api/setting");
  assert.strictEqual(letzte.body.value, null);
});

test("Einstellungen einer anderen Person bleiben getrennt", async () => {
  const a = app({
    people: [
      { id: "p1", name: "Kim", created_at: 0 },
      { id: "p2", name: "Alex", created_at: 0 },
    ],
    settings: {
      p1: { minimum: { wert: "wasser", ab: "2025-01-01" } },
      p2: { minimum: { wert: "lesen,furz", ab: "2025-01-01" } },
    },
    log: {},
  });
  await ruhe();
  assert.deepStrictEqual(a.minimum("p1"), ["wasser"]);
  assert.deepStrictEqual(a.minimum("p2"), ["lesen", "furz"]);
});

test("Ein Serverstand ohne Einstellungen kippt nichts", async () => {
  const a = app({ settings: undefined, log: {} });
  await ruhe();
  assert.deepStrictEqual(a.minimum("p1"), []);
  assert.strictEqual(a.setting("p1", "gibtsnicht"), undefined);
});
