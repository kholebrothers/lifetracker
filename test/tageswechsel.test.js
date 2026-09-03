/**
 * Der gezeigte Tag stand frueher nur beim Laden fest. Eine PWA auf dem
 * Homescreen ueberlebt aber die Nacht: am Morgen zeigte sie noch gestern, und
 * jeder Haken landete dort statt auf heute — die Serie blieb stehen, und der
 * Vortag wurde nachtraeglich aufgeblaeht.
 *
 * Die Uhr kommt hier aus dem localStorage, damit der Test sie mitten im Lauf
 * weiterstellen kann. Geprueft wird die ausgelieferte app.js, nicht eine Kopie.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n){ return n < 10 ? "0" + n : "" + n; }
function iso(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

// Ein fester Kalender, damit kein Testlauf von der echten Uhr abhaengt.
const T = new Date(2026, 8, 3);
function tag(off){ const d = new Date(T); d.setDate(T.getDate() + off); return iso(d); }
function um(off, std){ const d = new Date(T); d.setDate(T.getDate() + off); d.setHours(std, 0, 0, 0); return +d; }

const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** app.js liest die Uhr an vielen Stellen — alle bekommen dieselbe Attrappe. */
function transform(src){
  return 'var __T = function(){ return +localStorage.getItem("__t"); };\n' +
    src.split("new Date()").join("new Date(__T())").split("Date.now()").join("__T()");
}

/** Fuenf Tage am Stueck, der letzte ist gestern. Heute ist noch leer. */
function fuenfTage(){
  const log = {};
  for (let i = 1; i <= 5; i++) log[tag(-i)] = { p1: { wasser: true } };
  return log;
}

function app(geladenUm, log){
  return ladeApp(["change", "personStreak", "today", "state", "doneCount", "tagWaehlen"], {
    transform,
    speicher: { "kur.me": "p1", __t: String(geladenUm) },
    lesen: ["viewDate"],
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings: {},
    })),
  });
}

test("Frisch am Morgen geoeffnet: der Haken zaehlt fuer heute", async () => {
  const a = app(um(0, 8), fuenfTage());
  await ruhe();
  assert.strictEqual(a.personStreak("p1"), 5, "vor dem Haken");
  a.change("lesen", true, false);
  assert.strictEqual(a.personStreak("p1"), 6, "nach dem Haken");
});

test("Ueber Nacht offen geblieben: der Haken zaehlt trotzdem fuer heute", async () => {
  const a = app(um(-1, 23), fuenfTage());          // abends um 23 Uhr geladen
  await ruhe();
  assert.strictEqual(a.lese.viewDate(), tag(-1), "beim Laden war gestern");

  a.dom.speicher.set("__t", String(um(0, 8)));     // liegen gelassen, morgens wieder da
  a.feuere("visibilitychange");
  await ruhe();

  assert.strictEqual(a.lese.viewDate(), tag(0), "der gezeigte Tag folgt dem Datum");
  a.change("lesen", true, false);
  assert.strictEqual(a.doneCount(tag(0), "p1"), 1, "der Haken gehoert auf heute");
  assert.strictEqual(a.doneCount(tag(-1), "p1"), 1, "und blaeht gestern nicht auf");
  assert.strictEqual(a.personStreak("p1"), 6, "die Serie springt von 5 auf 6");
});

test("Ein Haken nach Mitternacht landet auch ohne Wechsel in den Vordergrund richtig", async () => {
  const a = app(um(-1, 23), fuenfTage());
  await ruhe();
  a.dom.speicher.set("__t", String(um(0, 8)));     // kein visibilitychange, kein Poll
  a.change("lesen", true, false);
  assert.strictEqual(a.doneCount(tag(0), "p1"), 1, "change() prueft den Tag selbst");
  assert.strictEqual(a.personStreak("p1"), 6);
});

test("Ein bewusst gewaehlter Tag wird nicht weggezogen", async () => {
  const a = app(um(-1, 23), fuenfTage());
  await ruhe();

  // Ueber die Heatmap zurueck auf vorgestern — das ist eine Entscheidung,
  // keine Momentaufnahme. Mitternacht darf sie nicht ueberschreiben.
  a.tagWaehlen(tag(-2));
  a.dom.speicher.set("__t", String(um(0, 8)));
  a.feuere("visibilitychange");
  await ruhe();
  assert.strictEqual(a.lese.viewDate(), tag(-2), "der gewaehlte Tag bleibt stehen");

  // Und wer zurueck auf heute geht, folgt dem Datum wieder.
  a.tagWaehlen(tag(0));
  a.dom.speicher.set("__t", String(um(1, 8)));
  a.feuere("visibilitychange");
  await ruhe();
  assert.strictEqual(a.lese.viewDate(), tag(1), "zurueck auf heute heisst wieder mitlaufen");
});
