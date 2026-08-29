/**
 * Drei Punkte, die im Alltag auffallen: der Poll darf dem Tracker nicht
 * dazwischenfunken, localStorage darf nicht zuwachsen, und an Tagen vor der
 * ersten Person darf niemand mitgezaehlt werden.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }
function vorTagen(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return iso(d);
}

function app(opt) {
  opt = opt || {};
  const people = opt.people || [{ id: "p1", name: "Kim", created_at: 0 }];
  const log = opt.log || { [vorTagen(0)]: { p1: { wasser: true } } };
  const anfragen = [];
  const a = ladeApp(
    ["render", "state", "activePeople", "teamRatio", "heatmap", "today", "dom"],
    {
      speicher: Object.assign({ "kur.me": "p1" }, opt.speicher),
      lesen: ["pending", "loaded"],
      fetch: (url, init) => {
        anfragen.push({ url, init });
        if (url === "/api/state") {
          return Promise.resolve(antwort({ people, log, settings: {} }));
        }
        return new Promise((r) => (anfragen[anfragen.length - 1].fertig = r));
      },
    }
  );
  a.anfragen = anfragen;
  return a;
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Der Tracker blockiert den Poll, solange er schreibt", async () => {
  const a = app();
  await ruhe();
  assert.strictEqual(a.lese.loaded(), true, "geladen");

  // Beim Start schreibt der Tracker einmal (geoeffnet -> schreiben(true)).
  // Der zaehlt genauso mit; erst wenn er durch ist, ist der Poll wieder frei.
  assert.strictEqual(a.lese.pending(), 1, "der Start-Schreibvorgang blockiert schon");
  a.anfragen.filter((x) => x.fertig).forEach((x) => x.fertig(antwort({ ok: true })));
  await ruhe();
  assert.strictEqual(a.lese.pending(), 0, "danach frei");
  const vorher = a.anfragen.length;

  // Zurueck in den Vordergrund: der Tracker stempelt und schreibt. Ohne eine
  // Aenderung steigt schreiben() aus — das ist Absicht, kein Fehler.
  a.dom.document.hidden = false;
  a.feuere("visibilitychange");
  const schreibt = a.anfragen.slice(vorher).filter((x) => x.url === "/api/entry");
  assert.strictEqual(schreibt.length, 1, "der Tracker hat geschrieben");
  assert.strictEqual(a.lese.pending(), 1, "und blockiert den Poll dabei");

  schreibt[0].fertig(antwort({ ok: true }));
  await ruhe();
  assert.strictEqual(a.lese.pending(), 0, "danach wieder frei");
});

test("Der Zuwink-Hinweis legt nicht jeden Tag einen Schluessel an", async () => {
  const heute = vorTagen(0);
  const alt = {
    "kur.stups.2026-01-01": "1",
    "kur.stups.2026-01-02": "1",
    "kur.stups.2026-01-03": "1",
  };
  const a = app({
    speicher: alt,
    log: { [heute]: { p1: { wasser: true, stups: "Alex" } } },
  });
  await ruhe();

  const schluessel = [...a.dom.speicher.keys()].filter((k) => k.indexOf("kur.stups") === 0);
  assert.deepStrictEqual(schluessel, ["kur.stups"], "genau einer, und die alten sind weg");
  assert.strictEqual(a.dom.speicher.get("kur.stups"), heute);
});

test("An Tagen vor der ersten Person zaehlt niemand mit", async () => {
  const heute = vorTagen(0);
  const gestern = vorTagen(1);
  const vorgestern = vorTagen(2);
  const geburt = new Date(gestern + "T12:00:00Z").getTime();
  const a = app({
    people: [{ id: "p1", name: "Kim", created_at: geburt }],
    log: { [heute]: { p1: { wasser: true } }, [gestern]: { p1: { wasser: true } } },
  });
  await ruhe();

  assert.strictEqual(a.activePeople(heute).length, 1);
  assert.strictEqual(a.activePeople(gestern).length, 1, "am Tag des Beitritts zaehlt sie mit");
  assert.deepStrictEqual(a.activePeople(vorgestern), [], "davor niemand");
  assert.strictEqual(a.teamRatio(vorgestern), 0, "und der Tag ist leer, nicht voll");
});

test("Die Heatmap erfindet fuer leere Tage keine Namen", async () => {
  const heute = vorTagen(0);
  const geburt = new Date(heute + "T00:00:00Z").getTime();
  const a = app({
    people: [{ id: "p1", name: "Kim", created_at: geburt }],
    log: { [heute]: { p1: { wasser: true } } },
  });
  await ruhe();
  const html = a.heatmap(heute);
  const leerTag = vorTagen(5);
  const zelle = new RegExp('aria-label="([^"]*)"[^>]*data-d="' + leerTag + '"|data-d="' +
    leerTag + '"[^>]*aria-label="([^"]*)"').exec(html);
  assert.ok(zelle, "die Zelle gibt es");
  const label = zelle[1] || zelle[2];
  assert.ok(!/Kim/.test(label), "Kim war da noch nicht dabei: " + label);
});
