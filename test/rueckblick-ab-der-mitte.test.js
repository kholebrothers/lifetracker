/**
 * Das Rueckblickband unter dem Kopf.
 *
 * Der Wochenrueckblick weiter unten zaehlt sieben Tage. Was fehlte, war die
 * Kur als Ganzes: ab der Mitte liegt genug hinter einem, dass sich ein
 * Muster zeigt, und genug davor, dass eine Entscheidung noch etwas aendert.
 *
 * Diese Tests halten fest, wann das Band da ist, dass es in Vierteln der Kur
 * rechnet (nicht in Kalenderwochen und nicht in Mondphasen), und dass die
 * Rotation nur auf Knopfdruck etwas anfasst — und dann nur die Favoriten.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n) { return n < 10 ? "0" + n : "" + n; }
function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off) { const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }

const ruhe = () => new Promise((r) => setTimeout(r, 5));

/**
 * Eine Kur, die heute bei `kurtag` steht.
 * `bau(i)` liefert den Eintrag fuer den i-ten Kurtag (0 = Starttag).
 */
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

  // Der Rückblick ist einer von drei Orten; geprüft wird er, also steht die
  // App dort. Beim Wechsel in ein neues Viertel springt sie von selbst
  // dorthin — wer das nicht prüfen will, setzt die Marke vorher.
  const speicher = { "kur.me": "p1", "kur.ansicht": opt.ort || "rueck" };
  if (opt.schonGesehen) {
    const viertel = Math.min(4, Math.ceil(kurtag / 7));
    speicher["kur.rb." + start + "." + viertel] = "1";
  }

  return ladeApp(["render", "minimum", "kurPhase", "phaseStand"], {
    speicher,
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings,
    })),
  });
}

async function html(...args) {
  const a = await gestartet(...args);
  return a.html;
}

async function gestartet(kurtag, bau, opt) {
  const a = app(kurtag, bau, opt);
  await ruhe();
  a.render();
  return { a, html: a.dom.elemente.get("root").innerHTML };
}

/** Ein Klick auf ein Element mit diesem data-act und diesen Attributen. */
function klick(a, act, mehr) {
  const attrs = { "data-act": act, ...(mehr || {}) };
  const el = { getAttribute: (k) => attrs[k] ?? null };
  a.dom.elemente.get("root").feuere("click", { target: { closest: () => el } });
  return a.dom.elemente.get("root").innerHTML;
}

const voll = () => ({ wasser: true, lesen: true });

/** Die Karte „Die Kur“ im Ort Rückblick. Daneben stehen dort die Wochenkarte,
    der gemeinsame Lauf und das Gemessene — geprüft wird nur die Kur. */
const rbKoerper = (h) => {
  const i = h.indexOf('<div class="card kurblick">');
  if (i < 0) return "";
  const j = h.indexOf('<section class="group">', i);
  return j < 0 ? h.slice(i) : h.slice(i, j);
};
const reiter = (h) => !!rbKoerper(h);

test("Vor der Mitte der Kur gibt es das Band noch nicht", async () => {
  const h = await html(11, voll);
  assert.ok(!reiter(h), "an Tag 11 steht kein Rückblick");
});

test("Ab Tag 12 steht die Kur im Rückblick, und der Ort ist von überall erreichbar", async () => {
  const h = await html(12, voll);
  assert.ok(reiter(h), "an Tag 12 ist sie da");
  const leiste = /<div class="wahl haupt"[\s\S]*?<\/div>/.exec(h);
  assert.ok(leiste, "die Leiste steht da");
  assert.deepStrictEqual([...leiste[0].matchAll(/data-v="(\w+)"/g)].map((m) => m[1]),
    ["heute", "vorrat", "rueck"], "drei Orte, Heute zuerst");

  // Auch von Heute aus führt ein Tipp hin.
  const vonHeute = await html(12, voll, { ort: "heute", schonGesehen: true });
  assert.ok(!reiter(vonHeute), "dort steht die Kur nicht im Weg");
  assert.ok(/data-v="rueck"/.test(vonHeute), "der Weg dorthin schon");
});

test("Nach Tag 28 ist die Kur vorbei und das Band weg", async () => {
  const h = await html(29, voll);
  assert.ok(!reiter(h), "danach übernimmt der Abschluss");
});

test("Ein neues Viertel zeigt sich einmal von selbst, danach nicht mehr", async () => {
  // Ohne Marke steht die App im Rückblick, auch wenn sie bei Heute stand.
  const hin = await html(15, voll, { ort: "heute" });
  assert.ok(rbKoerper(hin), "der Sprung in das dritte Viertel führt hin");

  const bleibt = await html(15, voll, { ort: "heute", schonGesehen: true });
  assert.ok(!rbKoerper(bleibt), "beim zweiten Mal bleibt man, wo man war");
});

test("Die Karte sagt, in welchem Viertel die Kur steht", async () => {
  // Elf von fünfzehn Tagen dabei: die ersten vier leer, der Rest voll.
  const h = await html(15, (i) => (i < 4 ? null : voll()), { schonGesehen: true });
  const kopf = /<h2>Die Kur[\s\S]*?<\/h2>/.exec(h);
  assert.ok(kopf, "die Überschrift steht");
  assert.ok(/Dritte Woche/.test(kopf[0]), "das laufende Viertel steht daneben");
  const koerper = rbKoerper(h);
  assert.ok(/Tag 15–21/.test(koerper), "mit seiner Spanne");
  assert.ok(/Dritte Woche: 1 von 7/.test(koerper),
    "und wie viele Tage des laufenden Viertels stehen");
});

test("Ein Tipp führt hin und wieder zurück", async () => {
  const { a, html: heute } = await gestartet(15, voll, { ort: "heute", schonGesehen: true });
  assert.ok(!rbKoerper(heute));
  assert.ok(rbKoerper(klick(a, "ort", { "data-v": "rueck" })), "hin");
  assert.ok(!rbKoerper(klick(a, "ort", { "data-v": "heute" })), "und zurück");
});

test("Aufgeklappt zeigt es die vier Viertel, nicht sieben Tage", async () => {
  // Erstes Viertel voll, zweites halb, drittes läuft.
  const h = await html(16, (i) => (i < 7 || i % 2 === 0 ? voll() : null));
  const koerper = rbKoerper(h);
  const balken = koerper.match(/class="rb-ph[ "]/g) || [];
  assert.strictEqual(balken.length, 4, "vier Viertel, eines je Woche der Kur");
  assert.ok(/rb-ph jetzt/.test(koerper), "das laufende ist markiert");
  assert.ok(/rb-ph kommt/.test(koerper), "das vierte hat noch nicht angefangen");
  assert.ok(/Die Kur in vier Vierteln/.test(koerper), "und es sagt als Ganzes, was es zeigt");
});

test("Die wiederkehrenden Ziele stehen mit ihrem Takt für dieses Viertel", async () => {
  const h = await html(16, (i) => (i === 14 ? { ...voll(), sport: true } : voll()));
  const koerper = rbKoerper(h);
  assert.ok(/Sport<\/span><span class="v">1× <small>von 2<\/small>/.test(koerper),
    "einmal Sport von zwei im Takt");
  assert.ok(/Mitnehmen: Sport 2×/.test(koerper), "und was in die kommende Woche mitgeht");
  assert.ok(/für Tag 22–28/.test(koerper), "mit ihrer Spanne");
});

test("Die Ernte schaut zuerst auf das, was getragen hat", async () => {
  // Wasser an allen Tagen des Viertels, Lesen an jedem zweiten.
  const h = await html(18, (i) => (i % 2 === 0 ? voll() : { wasser: true }));
  const koerper = rbKoerper(h);
  assert.ok(/<h3>Ernte/.test(koerper), "der dritte Abschnitt ist die Ernte");
  const zeile = /Getragen hat diese Woche: ([^<]*)\./.exec(koerper);
  assert.ok(zeile, "sie nennt, was getragen hat");
  assert.ok(/^Warmes Wasser \(4×\)/.test(zeile[1]), "das Häufigste zuerst: " + zeile[1]);
  assert.ok(/Lesen \(2×\)/.test(zeile[1]), "und was daneben stand");
});

test("Was diese Woche stillag, darf abgelegt werden — und verschwindet nur aus den Favoriten", async () => {
  // Tag 18: das dritte Viertel läuft seit vier Tagen. Vorher schlägt es
  // nichts vor — an Tag eins eines Viertels liegt alles still.
  const { a, html: h } = await gestartet(18, () => ({ wasser: true }),
    { favoriten: "wasser,meditation" });
  assert.ok(/„Meditation“ hat diese Woche nicht getragen/.test(h), "sie hat nicht getragen");
  assert.ok(!/„Warmes Wasser[\s\S]*?nicht getragen/.test(h), "das Wasser schon");

  const nachher = klick(a, "rb-ab", { "data-h": "meditation" });
  assert.deepStrictEqual(a.minimum("p1"), ["wasser"], "aus den Favoriten ist sie raus");
  // Verschwunden ist sie trotzdem nicht: sie rutscht aus dem Fokus in den
  // Korb, in den sie nach ihrer Häufigkeit gehört.
  const auf = klick(a, "ort", { "data-v": "vorrat" });
  assert.ok(/Meditation/.test(auf), "im Vorrat steht sie weiter");
});

test("Was noch nie dastand, darf einziehen — solange Platz ist", async () => {
  const { a, html: h } = await gestartet(16, () => ({ wasser: true }), { favoriten: "wasser" });
  const m = /data-act="rb-auf" data-h="([a-z-]+)"/.exec(h);
  assert.ok(m, "es gibt einen Vorschlag");
  klick(a, "rb-auf", { "data-h": m[1] });
  assert.deepStrictEqual(a.minimum("p1"), ["wasser", m[1]], "er steht jetzt bei den Favoriten");
});

test("Drei Favoriten sind voll — dann schlägt es vor, ohne einen Knopf danebenzustellen", async () => {
  const h = await html(16, () => ({ wasser: true, lesen: true, beeren: true }),
    { favoriten: "wasser,lesen,beeren" });
  const koerper = rbKoerper(h);
  assert.ok(/Drei Favoriten sind gewählt — erst müsste eine fallen/.test(koerper),
    "der Hinweis steht");
  assert.ok(!/data-act="rb-auf"/.test(koerper), "aber kein Knopf, der ins Leere führt");
});

test("Am Anfang eines Viertels hat noch nichts nicht getragen", async () => {
  const h = await html(15, () => ({ wasser: true }), { favoriten: "wasser,meditation" });
  assert.ok(!/nicht getragen/.test(h), "der erste Tag beurteilt niemanden");
});

test("Eingeladen wird immer nur eine Sache, nicht drei", async () => {
  // Zwei Favoriten liegen still — abgeworfen werden darf trotzdem nur einer.
  const h = await html(18, () => ({ wasser: true }),
    { favoriten: "wasser,meditation,lesen" });
  const knoepfe = (h.match(/data-act="rb-(ab|auf)"/g) || []);
  assert.strictEqual(knoepfe.length, 1, "genau eine Einladung");
  assert.strictEqual((h.match(/darf fallen|darf dazukommen|wartet/g) || []).length, 1,
    "und genau ein Satz dazu");
});

test("Stillliegen geht vor Säen: erst Platz machen, dann Neues", async () => {
  // Ein stiller Favorit und Platz für einen weiteren — die Einladung gilt
  // trotzdem dem stillen.
  const h = await html(18, () => ({ wasser: true }), { favoriten: "wasser,meditation" });
  assert.ok(/data-act="rb-ab"/.test(h), "abwerfen wird angeboten");
  assert.ok(!/data-act="rb-auf"/.test(h), "aufnehmen nicht gleichzeitig");
});

test("Die Kur rechnet in eigenen Vierteln, nicht in Kalenderwochen", async () => {
  const a = app(16, voll);
  await ruhe();
  // Viertel 1 sind die Tage 1–7 ab dem eigenen Start, egal welcher Wochentag.
  assert.strictEqual(a.kurPhase(tag(0)), 3, "Tag 16 liegt im dritten Viertel");
  assert.strictEqual(a.kurPhase(tag(-15)), 1, "Tag 1 im ersten");
  assert.strictEqual(a.kurPhase(tag(-9)), 1, "Tag 7 auch noch");
  assert.strictEqual(a.kurPhase(tag(-8)), 2, "Tag 8 im zweiten");
  assert.strictEqual(a.phaseStand(1, "p1", tag(0)).tage, 7, "ein volles Viertel hat sieben Tage");
});
