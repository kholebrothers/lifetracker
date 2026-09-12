/**
 * Der Check-in und der freie Tag.
 *
 * "Ich bin da" ist der kleinste moegliche Eintrag; die Zeile darunter — wie
 * es einem damit geht — ist freiwillig und stand frueher als eigene Karte
 * weit unten, wo sie kaum jemand geschrieben hat. Beides gehoert zusammen
 * und in den Kopf.
 *
 * Und: ein bewusst freier Tag ist kein leerer Tag. Er zaehlt, die Kette
 * laeuft weiter, und er sieht anders aus als ein Tag, der durchgerutscht ist.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off) { const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }
const ruhe = () => new Promise((r) => setTimeout(r, 5));

function app(log) {
  return ladeApp(["render", "dabei", "doneCount", "personStreak", "dailyHabits",
                  "habitById", "koerbe", "ansichtSetzen"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings: {},
    })),
  });
}

async function markup(log) {
  const a = app(log);
  await ruhe();
  // Ab der Kurmitte steht die App beim ersten Aufmachen im Rückblick. Hier
  // geht es um den Tag.
  a.ansichtSetzen("heute");
  a.render();
  return { a, html: a.dom.elemente.get("root").innerHTML };
}

test("Der Check-in steht im Kopf, der Satz zum Tag am Fuß des Tages", async () => {
  // Irgendein Tag im Log, sonst steht die Unterschriftsseite davor.
  const { html } = await markup({ [tag(-1)]: { p1: { lesen: true } } });
  const kopf = html.slice(0, html.indexOf("</header>"));
  const rest = html.slice(html.indexOf("</header>"));

  assert.ok(/Ich bin da/.test(kopf), "der kleinste Eintrag ist ein Satz, kein Kästchen");

  // Das Feld stand eine Weile mit im Kopf. Dort war es einer von acht
  // Blöcken und einer der beiden lautesten — und man schreibt abends, nicht
  // beim Aufmachen. Es steht jetzt am Fuß des Tages.
  assert.ok(!/id="notiz"/.test(kopf), "nicht mehr im Kopf");
  assert.ok(/<h2>Wie war der Tag\?/.test(rest), "sondern unter einer eigenen Frage");
  assert.ok(/Was hat dich heute getragen/.test(rest),
    "die Frage ist sammelbar — nicht die Stimmung dieser Stunde");
  assert.strictEqual((html.match(/id="notiz"/g) || []).length, 1,
    "und das Feld steht genau einmal auf der Seite");
});

test("Angekommen heißt angekommen: der Knopf trägt den Tag", async () => {
  const a = app({ [tag(0)]: { p1: { "kein-druck": true } } });
  await ruhe();
  assert.ok(a.dabei(tag(0), "p1"), "ein Check-in reicht");
  assert.strictEqual(a.doneCount(tag(0), "p1"), 1);
  a.render();
  assert.ok(/Du bist da\./.test(a.dom.elemente.get("root").innerHTML),
    "und der Knopf sagt es danach");
});

test("Ein freier Tag ist kein leerer Tag", async () => {
  const log = {};
  for (let i = 1; i <= 4; i++) log[tag(-i)] = { p1: { lesen: true } };
  log[tag(0)] = { p1: { feier: true } };

  const a = app(log);
  await ruhe();
  assert.ok(a.dabei(tag(0), "p1"), "er zählt");
  assert.strictEqual(a.personStreak("p1"), 5, "und die Kette läuft weiter");

  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  assert.ok(/Heute ist frei\./.test(html), "der Satz oben sagt es");
  assert.ok(/Nicht vergessen, sondern genommen/.test(html), "und warum das etwas anderes ist");
  assert.ok(/class="dot voll frei/.test(html), "der Punkt in der Kette hat seine eigene Farbe");
});

test("Der Feiertag liegt in keinem Korb — man nimmt ihn sich nicht vor", async () => {
  const a = app({ [tag(0)]: { p1: { feier: true } } });
  await ruhe();
  const k = a.koerbe();
  const alle = [...k.fokus, ...k.taeglich, ...k.waere, ...k.nie].map((hb) => hb.id);
  assert.ok(!alle.includes("feier"), "er steht nicht zwischen den Kleinigkeiten");
  assert.ok(a.dailyHabits().some((hb) => hb.id === "feier"), "gezählt wird er trotzdem");
  assert.strictEqual(a.habitById("feier").name, "Feiertag");
});

test("Ohne Feiertag bleibt ein leerer Tag ein leerer Tag", async () => {
  const { html } = await markup({ [tag(-1)]: { p1: { lesen: true } } });
  assert.ok(!/dot voll frei/.test(html), "keine Farbe ohne Anlass");
  assert.ok(/class="v-frei"[\s\S]*?Feiertag/.test(html), "aber der Knopf steht bereit");
});

test("Die Frage sammelt sich: aus einer Notiz wird ein Verlauf", async () => {
  // Am ersten Tag ein Satz, am letzten achtundzwanzig — nur deshalb lohnt
  // sich die Frage an beiden Enden.
  const log = {};
  for (let i = 0; i < 6; i++) {
    log[tag(-i)] = { p1: { lesen: true, notiz: "Tag minus " + i + "." } };
  }
  log[tag(-2)].p1.feier = true;
  const start = tag(-5);
  const a = ladeApp(["render"], {
    speicher: { "kur.me": "p1", "kur.ansicht": "rueck", ["kur.rb." + start + ".1"]: "1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log,
      settings: { p1: { start: { wert: start, ab: start } } },
    })),
  });
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;

  assert.ok(/Deine Sätze/.test(html), "sie haben einen eigenen Platz im Rückblick");
  // Nur die Karte "Deine Sätze" — der Bogen zitiert oben auch einen Satz.
  const karte = html.slice(html.indexOf("<h2>Deine Sätze"));
  const saetze = [...karte.matchAll(/<blockquote>([^<]*)<\/blockquote>/g)].map((m) => m[1]);
  assert.strictEqual(saetze.length, 6, "alle sechs stehen da");
  assert.strictEqual(saetze[0], "Tag minus 0.", "der neueste zuerst");
  assert.strictEqual(saetze[5], "Tag minus 5.", "der erste zuletzt");
  assert.ok(/class="satz frei"/.test(karte), "ein freier Tag ist auch im Verlauf zu sehen");
});

test("Ohne Sätze steht dort kein leerer Kasten, sondern eine Einladung", async () => {
  const a = ladeApp(["render"], {
    speicher: { "kur.me": "p1", "kur.ansicht": "rueck" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }],
      log: { [tag(-1)]: { p1: { lesen: true } } }, settings: {},
    })),
  });
  await ruhe();
  a.render();
  assert.match(a.dom.elemente.get("root").innerHTML, /Noch nichts aufgeschrieben/);
});
