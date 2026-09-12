/**
 * Der Rückblick — eine Seite, kein Menü.
 *
 * Er war erst ein Band, dann vier Karten untereinander, dann eine Wahlzeile
 * mit fünf Stücken — und damit die dritte waagrechte Menüzeile auf derselben
 * Seite. Ein drittes Menü ordnet nichts mehr, es verwaltet.
 *
 * Sortiert ist die Seite jetzt nach dem, worum es in dieser Phase der Kur
 * geht: sich der Ernte bewusst werden, Abstriche machen bei dem, was am
 * Anfang geholfen hat, und die Kraft in das stecken, was schon trägt.
 *
 *     Der Bogen · Was trägt · Abstriche & Kraft · Deine Sätze · Gemeinsam
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off) { const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }
const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** `bau(i)` liefert den Eintrag für den i-ten Kurtag (0 = Starttag). */
function app(kurtag, bau, opt) {
  opt = opt || {};
  const start = tag(-(kurtag - 1));
  const log = {};
  for (let i = 0; i < kurtag; i++) {
    const e = bau(i);
    if (e) log[tag(i - (kurtag - 1))] = { p1: e };
  }
  const settings = { p1: { start: { wert: start, ab: start } } };
  if (opt.favoriten) settings.p1.minimum = { wert: opt.favoriten, ab: start };

  // Beim Wechsel in ein neues Viertel stellt die App sich einmal von selbst
  // auf den Rückblick. Wer das nicht prüft, setzt die Marke vorher.
  const speicher = { "kur.me": "p1", "kur.ansicht": opt.ort || "rueck" };
  if (opt.schonGesehen) {
    speicher["kur.rb." + start + "." + Math.min(4, Math.ceil(kurtag / 7))] = "1";
  }

  return ladeApp(["render", "minimum", "kurPhase", "phaseStand"], {
    speicher,
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings,
    })),
  });
}

async function gestartet(kurtag, bau, opt) {
  const a = app(kurtag, bau, opt);
  await ruhe();
  a.render();
  return { a, html: a.dom.elemente.get("root").innerHTML };
}
const html = async (...args) => (await gestartet(...args)).html;

/** Ein Klick auf ein Element mit diesem data-act und diesen Attributen. */
function klick(a, act, mehr) {
  const attrs = { "data-act": act, ...(mehr || {}) };
  const el = { getAttribute: (k) => attrs[k] ?? null };
  a.dom.elemente.get("root").feuere("click", { target: { closest: () => el } });
  return a.dom.elemente.get("root").innerHTML;
}

/** Alles hinter der Ortsleiste — also die gewählte Ansicht. */
const seite = (h) => h.slice(h.indexOf('class="wahl haupt"'));
/** Die Überschriften der Ansicht, in ihrer Reihenfolge. */
const teile = (h) => [...seite(h).matchAll(/<h2>([^<]*)/g)].map((m) => m[1]);

const voll = () => ({ wasser: true, lesen: true });

test("Der Rückblick hat kein eigenes Menü mehr", async () => {
  const h = await html(18, voll, { schonGesehen: true });
  const leisten = (seite(h).match(/class="wahl fein/g) || []).length;
  assert.strictEqual(leisten, 0, "keine zweite Wahlzeile in der Ansicht");
  assert.strictEqual((h.match(/class="wahl haupt/g) || []).length, 1,
    "genau eine Schiene auf der Seite");
});

test("Die Seite hat ein Gefälle: wo du stehst, was trägt, was kommt, deine Worte", async () => {
  const h = await html(18, voll, { schonGesehen: true, favoriten: "wasser,meditation" });
  assert.deepStrictEqual(teile(h),
    ["Der Bogen", "Was trägt", "Was kommt", "Deine Sätze", "Berührt", "Gemeinsam"],
    "Rückblick und Vorschau in einem Gefälle");
});

test("Vor der Mitte zeigt der Bogen nur die Woche", async () => {
  const h = await html(9, voll, { schonGesehen: true });
  assert.ok(/<h2>Der Bogen/.test(h), "die Karte steht");
  assert.ok(!/rb-phasen/.test(h), "die vier Viertel noch nicht");
  assert.ok(/Diese Woche dabei/.test(h), "die Woche schon");
  assert.ok(!/<h2>Was trägt/.test(h), "und die Ernte hat noch nichts zu ernten");
});

test("Ab Tag 12 stehen die vier Viertel darin", async () => {
  const h = await html(12, voll, { schonGesehen: true });
  const balken = (h.match(/class="rb-ph[ "]/g) || []).length;
  assert.strictEqual(balken, 4, "vier Viertel, eines je Woche der Kur");
  assert.ok(/rb-ph jetzt/.test(h), "das laufende ist markiert");
  assert.ok(/Tagen dabei · längster Lauf/.test(h), "und die Zahlen darunter");
});

test("Nach Tag 28 ist die Kur vorbei", async () => {
  const h = await html(29, voll, { schonGesehen: true });
  assert.ok(!/rb-phasen/.test(h), "keine Viertel mehr");
  assert.ok(!/<h2>Was trägt/.test(h), "und keine Ernte mehr");
});

test("Der Bogen nennt das laufende Viertel und seine Spanne", async () => {
  const h = await html(15, (i) => (i < 4 ? null : voll()), { schonGesehen: true });
  const kopf = /<h2>Der Bogen[\s\S]*?<\/h2>/.exec(h);
  assert.ok(kopf, "die Überschrift steht");
  assert.match(kopf[0], /Dritte Woche/);
  assert.match(kopf[0], /Tag 15–21/);
  assert.match(h, /11 von 15 Tagen dabei/);
});

test("Ein neues Viertel zeigt sich einmal von selbst, danach nicht mehr", async () => {
  const hin = await html(15, voll, { ort: "heute" });
  assert.ok(/<h2>Der Bogen/.test(hin), "der Sprung in das dritte Viertel führt hin");

  const bleibt = await html(15, voll, { ort: "heute", schonGesehen: true });
  assert.ok(!/<h2>Der Bogen/.test(bleibt), "beim zweiten Mal bleibt man, wo man war");
});

test("Ein Tipp führt hin und wieder zurück", async () => {
  const { a, html: heute } = await gestartet(15, voll, { ort: "heute", schonGesehen: true });
  assert.ok(!/<h2>Der Bogen/.test(heute));
  assert.ok(/<h2>Der Bogen/.test(klick(a, "ort", { "data-v": "rueck" })), "hin");
  assert.ok(!/<h2>Der Bogen/.test(klick(a, "ort", { "data-v": "heute" })), "und zurück");
});

test("„Was trägt“ ist eine Rangliste, kein Soll", async () => {
  // Wasser an allen Tagen des Viertels, Lesen an jedem zweiten.
  const h = await html(18, (i) => (i % 2 === 0 ? voll() : { wasser: true }),
    { schonGesehen: true });
  const karte = /<h2>Was trägt[\s\S]*?<\/section>/.exec(h);
  assert.ok(karte, "die Karte steht");
  const zeilen = [...karte[0].matchAll(/class="k">([^<]*)</g)].map((m) => m[1]);
  assert.strictEqual(zeilen[0], "Warmes Wasser", "das Häufigste zuerst");
  assert.ok(zeilen.includes("Lesen"), "und was daneben stand");
  assert.match(karte[0], /Sport 0\/2/, "der Takt steht darunter");
  assert.match(karte[0], /noch 3 Tage in diesem Viertel/);
});

test("Abstriche: was das Viertel über nicht getragen hat, darf fallen", async () => {
  const { a, html: h } = await gestartet(18, () => ({ wasser: true }),
    { schonGesehen: true, favoriten: "wasser,meditation" });
  assert.match(h, /„Meditation“ hat dieses Viertel nicht getragen/);

  const nachher = klick(a, "rb-ab", { "data-h": "meditation" });
  assert.deepStrictEqual(a.minimum("p1"), ["wasser"], "aus den Favoriten ist sie raus");
  // Verschwunden ist sie nicht: sie liegt im Vorrat.
  assert.match(klick(a, "ort", { "data-v": "vorrat" }), /Meditation/);
  assert.ok(nachher.length > 0);
});

test("Kraft: was fast Routine ist, bekommt einen Schubs statt eines Vorwurfs", async () => {
  // Beeren an zwei der letzten vierzehn Tage — einer fehlt.
  const h = await html(18, (i) => (i >= 16 ? { wasser: true, beeren: true } : { wasser: true }),
    { schonGesehen: true, favoriten: "wasser" });
  assert.match(h, /<b>Fast Routine:<\/b> „Beeren“ stand an 2 der letzten vierzehn Tage/);
  assert.match(h, /Einmal mehr, und es läuft/);
});

test("Drängt nichts, sagt die Karte das — statt eine Mängelliste zu erfinden", async () => {
  const h = await html(18, () => ({ wasser: true, lesen: true, beeren: true }),
    { schonGesehen: true, favoriten: "wasser,lesen,beeren" });
  assert.match(h, /Nichts drängt auf Abstriche/);
  assert.ok(!/data-act="rb-ab"/.test(h), "kein Knopf ohne Anlass");
});

test("Die Kur rechnet in eigenen Vierteln, nicht in Kalenderwochen", async () => {
  const a = app(16, voll, { schonGesehen: true });
  await ruhe();
  assert.strictEqual(a.kurPhase(tag(0)), 3, "Tag 16 liegt im dritten Viertel");
  assert.strictEqual(a.kurPhase(tag(-15)), 1, "Tag 1 im ersten");
  assert.strictEqual(a.kurPhase(tag(-9)), 1, "Tag 7 auch noch");
  assert.strictEqual(a.kurPhase(tag(-8)), 2, "Tag 8 im zweiten");
  assert.strictEqual(a.phaseStand(1, "p1", tag(0)).tage, 7, "ein volles Viertel hat sieben Tage");
});
