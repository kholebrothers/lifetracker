/**
 * Die Koerbe und die eigenen Kleinigkeiten.
 *
 * Sortiert wurde einmal nach der Tageszeit: Morgens, Tagsueber, Abends. Das
 * ist die Ordnung eines Kochbuchs — richtig zum Nachschlagen, nutzlos, wenn
 * man wissen will, wo man steht. Jetzt entscheidet die Rolle, die etwas
 * gerade spielt, und die Dinge wandern von allein: was man dreimal tut,
 * rutscht nach oben.
 *
 * Dazu das, was die Kur nicht vorhersehen kann — eigene Kleinigkeiten.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off) { const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }
const ruhe = () => new Promise((r) => setTimeout(r, 5));

const RAUS = ["render", "koerbe", "dailyHabits", "habitById", "minimum",
              "eigeneHabits", "eigeneAnlegen", "eigeneLoeschen", "get"];

/** `bau(i)` liefert den Eintrag fuer den i-ten Kurtag (0 = Starttag). */
function app(kurtag, bau, opt) {
  opt = opt || {};
  const start = tag(-(kurtag - 1));
  const log = {};
  for (let i = 0; i < kurtag; i++) {
    const e = bau(i);
    if (e) log[tag(i - (kurtag - 1))] = { p1: e };
  }
  // Unterschrieben ist immer — sonst steht die Unterschriftsseite davor und
  // es gibt gar keinen Tag zu sehen.
  const settings = {
    p1: { start: { wert: start, ab: start }, pledge: { wert: "Kim", ab: start } },
  };
  if (opt.favoriten) settings.p1.minimum = { wert: opt.favoriten, ab: start };
  if (opt.eigene) settings.p1.eigene = { wert: JSON.stringify(opt.eigene), ab: start };

  // Beim Wechsel in ein neues Kurviertel springt die App einmal von selbst
  // in den Rückblick. Diese Tests wollen den Sprung nicht — Marke gesetzt.
  const viertel = Math.min(4, Math.ceil(kurtag / 7));
  return ladeApp(RAUS, {
    speicher: {
      "kur.me": "p1",
      ["kur.rb." + start + "." + viertel]: "1",
      ...(opt.speicher || {}),
    },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings,
    })),
  });
}

const ids = (liste) => liste.map((hb) => hb.id);

test("Am Anfang liegt alles in „Noch nie dran“ — das ist der Vorrat, kein Mangel", async () => {
  const a = app(1, () => null);
  await ruhe();
  const k = a.koerbe();
  assert.strictEqual(k.fokus.length, 0);
  assert.strictEqual(k.taeglich.length, 0);
  assert.strictEqual(k.waere.length, 0);
  assert.ok(k.nie.length > 20, "der ganze Vorrat steht da: " + k.nie.length);

  a.render();
  const h = a.dom.elemente.get("root").innerHTML;
  // Der Tag ist leer — es läuft ja noch nichts. Die Leiste sagt trotzdem,
  // dass etwas da ist: die Zahl am Vorrat.
  assert.ok(/data-act="ort" data-v="vorrat"[^>]*>Vorrat<span class="wahl-n">2\d</,
    "die Leiste zeigt, wie viel im Vorrat liegt: " + (/Vorrat<span[^>]*>(\d+)/.exec(h) || [])[1]);
  assert.ok(!/<h2>Noch nie dran/.test(h), "aber die Liste steht nicht im Weg");
});

test("Drei Mal in vierzehn Tagen macht etwas täglich", async () => {
  // Beeren an genau drei der letzten vierzehn Tage, Schoko an zweien.
  const a = app(20, (i) => {
    const e = {};
    if (i >= 17) e.beeren = true;              // 3 Tage
    if (i >= 18) e.schoko = true;              // 2 Tage
    return e;
  });
  await ruhe();
  const k = a.koerbe();
  assert.ok(ids(k.taeglich).includes("beeren"), "drei reichen");
  assert.ok(!ids(k.taeglich).includes("schoko"), "zwei noch nicht");
  assert.ok(ids(k.waere).includes("schoko"), "zwei sind „wäre schön“");
});

test("Was lange her ist, fällt nicht zurück in „Noch nie dran“", async () => {
  // Nur am zweiten Kurtag, also weit vor dem Vierzehn-Tage-Fenster.
  const a = app(25, (i) => (i === 1 ? { lesen: true } : {}));
  await ruhe();
  const k = a.koerbe();
  assert.ok(ids(k.waere).includes("lesen"), "einmal dagewesen bleibt angefangen");
  assert.ok(!ids(k.nie).includes("lesen"));
});

test("Favoriten und Vorsatz stehen im Fokus, egal wie oft sie dastanden", async () => {
  const a = app(20, () => ({ beeren: true }), { favoriten: "meditation,beeren" });
  await ruhe();
  const k = a.koerbe();
  assert.deepStrictEqual(ids(k.fokus).sort(), ["beeren", "meditation"]);
  assert.ok(!ids(k.taeglich).includes("beeren"), "der Fokus geht vor");
});

test("Jede Kleinigkeit liegt in genau einem Korb", async () => {
  const a = app(20, (i) => ({ beeren: true, lesen: i % 3 === 0 }),
    { favoriten: "wasser", eigene: [{ id: "e1", name: "Gitarre", when: "abend" }] });
  await ruhe();
  const k = a.koerbe();
  const alle = [...k.fokus, ...k.taeglich, ...k.waere, ...k.nie].map((hb) => hb.id);
  assert.strictEqual(new Set(alle).size, alle.length, "keine doppelt");
  // Nichts-muss, Bereitschaft und der Feiertag sind keine Kleinigkeiten,
  // die man sich vornimmt — sie liegen in keinem Korb.
  const erwartet = a.dailyHabits()
    .filter((hb) => !["kein-druck", "bereit", "feier"].includes(hb.id)).length;
  assert.strictEqual(alle.length, erwartet, "und keine fehlt");
});

test("Eine eigene Kleinigkeit zählt wie jede andere", async () => {
  // Im Vorrat nachsehen: dort steht, was noch nie dran war, und dort wird
  // auch angelegt.
  const a = app(20, () => ({ beeren: true }), { speicher: { "kur.ansicht": "vorrat" } });
  await ruhe();
  const neu = a.eigeneAnlegen("Gitarre, zehn Minuten", "abend");
  assert.ok(neu && /^e/.test(neu.id), "sie bekommt eine eigene id: " + (neu && neu.id));

  assert.ok(a.dailyHabits().some((hb) => hb.id === neu.id), "sie zählt für den Tag");
  assert.strictEqual(a.habitById(neu.id).name, "Gitarre, zehn Minuten");
  assert.ok(ids(a.koerbe().nie).includes(neu.id), "und liegt bei dem, was noch nie dran war");

  a.render();
  assert.ok(/Gitarre, zehn Minuten/.test(a.dom.elemente.get("root").innerHTML),
    "sie steht in der Oberfläche");
});

test("Gelöscht wird die Kleinigkeit, nicht ihre Vergangenheit", async () => {
  const a = app(20, (i) => (i === 19 ? { beeren: true, e1: true } : { beeren: true }),
    { favoriten: "e1", eigene: [{ id: "e1", name: "Gitarre", when: "abend" }] });
  await ruhe();
  assert.deepStrictEqual(a.minimum("p1"), ["e1"], "sie war Favorit");

  a.eigeneLoeschen("e1");
  assert.deepStrictEqual(a.eigeneHabits(), [], "weg aus der Liste");
  assert.deepStrictEqual(a.minimum("p1"), [], "und weg aus den Favoriten");
  assert.strictEqual(a.get(tag(0), "p1", "e1"), true, "das Häkchen von heute steht noch im Log");
});

test("Kaputte eigene Einträge werfen die App nicht um", async () => {
  const a = ladeApp(RAUS, {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }],
      log: {},
      settings: { p1: { eigene: { wert: "{kein json", ab: tag(-5) } } },
    })),
  });
  await ruhe();
  assert.deepStrictEqual(a.eigeneHabits(), []);
  a.render();
  assert.ok(a.dom.elemente.get("root").innerHTML.length > 0, "gerendert wird trotzdem");
});

test("Die App merkt sich, an welchem Ort man war", async () => {
  const a = app(20, () => ({ beeren: true }), { speicher: { "kur.ansicht": "rueck" } });
  await ruhe();
  a.render();
  const h = a.dom.elemente.get("root").innerHTML;
  assert.ok(/<h2>Der Bogen/.test(h), "der Bogen steht offen da");
  assert.ok(!/<h2>Immer wieder/.test(h), "der Tag steht solange nicht im Weg");
  assert.ok(/class="wahl-b on" data-act="ort" data-v="rueck"/.test(h),
    "die Wahlzeile zeigt, wo man ist");
});

test("„Favoriten“ heißt nur, was ausgesucht wurde", async () => {
  // Der Fehler, den das hier festhält: „Favoriten“ und „Läuft von allein“
  // standen als eine Karte unter der Überschrift „Favoriten“. Wer nie welche
  // ausgesucht hatte, las dort trotzdem zwölf Zeilen unter einem Wort, das
  // eine Auswahl behauptet, die er nie getroffen hat.
  const viele = ["wasser", "lesen", "beeren", "bewegen", "spaz-a", "walnuesse"];
  const a = app(18, () => Object.fromEntries(viele.map((id) => [id, true])));
  await ruhe();
  const k = a.koerbe();
  assert.strictEqual(k.fokus.length, 0, "nichts ausgesucht");
  assert.strictEqual(k.taeglich.length, viele.length, "aber einiges läuft");

  a.render();
  const h = a.dom.elemente.get("root").innerHTML;
  const karte = (titel) => {
    const i = h.indexOf("<h2>" + titel);
    return i < 0 ? null : h.slice(i, h.indexOf("</section>", i));
  };

  const fav = karte("Favoriten");
  assert.ok(fav, "die Karte steht da — sie ist die Einladung");
  assert.strictEqual((fav.match(/class="row/g) || []).length, 0,
    "aber ohne eine einzige Zeile, solange nichts ausgesucht ist");
  assert.ok(/Favoriten aussuchen/.test(fav), "und mit dem Knopf, der es anbietet");

  const laeuft = karte("Läuft von allein");
  assert.ok(laeuft, "was von allein läuft, hat seinen eigenen Namen");
  viele.forEach((id) => assert.ok(laeuft.includes('data-row="' + id + '"'),
    id + " steht dort, nicht unter den Favoriten"));
});

test("Ausgesuchte Favoriten stehen in ihrer eigenen Karte", async () => {
  const a = app(18, () => ({ beeren: true, lesen: true }),
    { favoriten: "meditation,furz" });
  await ruhe();
  a.render();
  const h = a.dom.elemente.get("root").innerHTML;
  const fav = h.slice(h.indexOf("<h2>Favoriten"), h.indexOf("<h2>Läuft von allein"));
  assert.ok(/data-row="meditation"/.test(fav) && /data-row="furz"/.test(fav),
    "die beiden gewählten");
  assert.ok(!/data-row="beeren"/.test(fav), "und nichts, was nur von allein läuft");
  assert.ok(/Favoriten ändern/.test(fav), "der Knopf sagt jetzt „ändern“");
});

test("Ein Bogen, ein Knopf — nicht zwei nebeneinander", async () => {
  // Im Rückblick standen „Aussuchen“ und „Favoriten ändern“ zwei Zeilen
  // auseinander und machten denselben Bogen auf.
  const a = app(20, () => ({ beeren: true }), { speicher: { "kur.ansicht": "rueck" } });
  await ruhe();
  a.render();
  const h = a.dom.elemente.get("root").innerHTML;
  const kommt = h.slice(h.indexOf("<h2>Was kommt"));
  assert.strictEqual((kommt.match(/data-act="min-open"/g) || []).length, 1,
    "genau ein Weg zu den Favoriten in dieser Karte");
});

test("Drei Orte, und ein Tipp wechselt sie", async () => {
  const a = app(20, () => ({ beeren: true }));
  await ruhe();
  a.render();
  const leiste = /<div class="wahl haupt"[\s\S]*?<\/div>/.exec(
    a.dom.elemente.get("root").innerHTML);
  assert.deepStrictEqual([...leiste[0].matchAll(/data-v="(\w+)"/g)].map((m) => m[1]),
    ["heute", "vorrat", "rueck"], "Der Tag, Vorrat, Der Bogen");

  const el = (act, v) => ({ getAttribute: (k) => ({ "data-act": act, "data-v": v })[k] ?? null });
  const tippen = (act, v) => {
    a.dom.elemente.get("root").feuere("click", { target: { closest: () => el(act, v) } });
    return a.dom.elemente.get("root").innerHTML;
  };
  assert.ok(/<h2>Der Bogen/.test(tippen("ort", "rueck")), "zum Bogen");
  assert.ok(/<h2>Noch nie dran/.test(tippen("ort", "vorrat")), "in den Vorrat");
  assert.ok(/<h2>Immer wieder/.test(tippen("ort", "heute")), "und zurück in den Tag");
});

test("Genau eine Navigationsleiste, und der Kopf ist keine", async () => {
  const a = app(20, (i) => (i >= 18 ? { beeren: true } : { wasser: true }),
    { favoriten: "wasser" });
  await ruhe();
  a.render();
  const h = a.dom.elemente.get("root").innerHTML;
  const kopf = h.slice(0, h.indexOf("</header>"));

  assert.ok(/Ich bin da/.test(kopf), "der Check-in steht auf Stufe 0 da");
  // Im Kopf sitzt der Stufenregler — eine Einstellung ("fein"), keine
  // Navigation. Die Reiterleiste, die zwischen drei Listen umschaltete, ist
  // das, was nicht wiederkommt.
  assert.ok(!/wahl haupt/.test(kopf), "keine zweite Schiene über der einen");
  assert.strictEqual((kopf.match(/class="wahl fein"/g) || []).length, 1,
    "und genau ein Regler, nicht zwei");
  assert.ok(!/data-act="kopfteil"/.test(h), "die alten Reiter sind weg");
  assert.strictEqual((h.match(/class="wahl haupt"/g) || []).length, 1,
    "genau eine Navigationsleiste auf der ganzen Seite");

  // Was läuft, steht jetzt als erste Karte im Tag — nicht mehr hinter einem
  // Reiter im Kopf.
  assert.ok(/<h2>Favoriten/.test(h), "die Favoriten haben eine eigene Karte");
  assert.ok(h.indexOf("Warmes Wasser") > h.indexOf("</header>"),
    "und sie steht unter dem Kopf, nicht darin");
});
