/**
 * Der Vorsatz — eine Karte, drei Stufen: nichts muss, ein Tag, mehrere Tage.
 *
 * Die wichtigste Zusage dieses Features ist eine Unterlassung: es darf keinen
 * Tag entwerten. Das verworfene "Minimum" ist genau daran gescheitert, und die
 * ersten beiden Tests hier halten fest, dass der neue Weg das nicht wiederholt.
 * Alles Weitere prueft die zweite Zusage: Bereitschaft genuegt — wer schreibt,
 * statt zu schaffen, hat den Tag und behaelt den Vorsatz.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function pad(n){ return n < 10 ? "0" + n : "" + n; }
function iso(d){ return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function tag(off){ const d = new Date(); d.setDate(d.getDate() + off); return iso(d); }
/** Nur der Kopf — dort wohnt der Vorsatz. */
function kopf(a){
  const h = a.dom.elemente.get("root").innerHTML;
  return h.slice(0, h.indexOf("</header>"));
}
const ruhe = () => new Promise((r) => setTimeout(r, 5));

const NAMEN = ["vorsatz", "vorsatzStand", "vorsatzBest", "vorsatzMaxN",
  "vorsatzWahlHtml", "dabei", "personStreak", "doneCount", "applyLocal",
  "dailyHabits", "habitById", "tagWaehlen", "render"];

/** @param vorsatz  "<habit>,<tage>" oder null; ab ist der erste Tag. */
function app(log, vorsatz, ab, opt){
  const settings = vorsatz ? { p1: { vorsatz: { wert: vorsatz, ab: ab } } } : {};
  if (opt && opt.best !== undefined) {
    settings.p1 = settings.p1 || {};
    settings.p1["vorsatz-best"] = { wert: opt.best, ab: ab || tag(-3) };
  }
  return ladeApp(NAMEN, {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log, settings,
    })),
  });
}

test("Ein laufender Vorsatz entwertet keinen einzigen Tag", async () => {
  // Fuenf Tage voller anderer Dinge — und nichts davon ist der Vorsatz.
  const viel = { lesen: true, bewegen: true, kuscheln: true };
  const log = {};
  for (let i = 1; i <= 5; i++) log[tag(-i)] = { p1: { ...viel } };

  const ohne = app(log, null);
  const mit = app(log, "wasser,3", tag(-5));
  await ruhe();

  for (let i = 1; i <= 5; i++) {
    assert.strictEqual(mit.dabei(tag(-i), "p1"), ohne.dabei(tag(-i), "p1"),
      "Tag " + tag(-i) + " wird mit Vorsatz genauso bewertet wie ohne");
  }
  assert.strictEqual(mit.personStreak("p1"), ohne.personStreak("p1"),
    "und die Serie steht unveraendert");
  assert.strictEqual(mit.personStreak("p1"), 5);
});

test("Nichts muss bleibt registriert, auch waehrend ein Vorsatz laeuft", async () => {
  const a = app({ [tag(-1)]: { p1: { "kein-druck": true } } }, "wasser,3", tag(-1));
  await ruhe();
  const ids = a.dailyHabits().map((h) => h.id);
  assert.ok(ids.includes("kein-druck"), "sonst hoerten alte Nichts-muss-Tage auf zu zaehlen");
  assert.ok(a.dabei(tag(-1), "p1"), "und genau das tut dieser Tag nicht");
});

test("Aufschreiben statt schaffen laesst den Tag zaehlen", async () => {
  const a = app({ [tag(0)]: { p1: { bereit: true, "v-was": "Ein Termin kam dazwischen." } } },
    "wasser,1", tag(0));
  await ruhe();
  assert.ok(a.dabei(tag(0), "p1"), "Bereitschaft genuegt");
  assert.strictEqual(a.doneCount(tag(0), "p1"), 1,
    "eine Kleinigkeit, nicht vier — die Textfelder zaehlen nicht mit");
});

test("Wer schreibt, nimmt den Vorsatz mit in den naechsten Tag", async () => {
  const a = app({ [tag(-1)]: { p1: { bereit: true, "v-plan": "Glas neben das Bett." } } },
    "wasser,1", tag(-1));
  await ruhe();
  const s = a.vorsatzStand("p1");
  assert.strictEqual(s.zustand, "laeuft", "nicht geschafft ist nicht verfallen");
  assert.strictEqual(s.getan, 0);
});

test("Erst das Schweigen laesst ihn auslaufen — und die Serie bleibt davon unberuehrt", async () => {
  const log = { [tag(-1)]: { p1: { lesen: true } } };   // getan wurde etwas, nur nicht das
  const a = app(log, "wasser,1", tag(-1));
  await ruhe();
  const s = a.vorsatzStand("p1");
  assert.strictEqual(s.zustand, "verfallen");
  assert.strictEqual(s.offen, tag(-1));
  assert.ok(a.dabei(tag(-1), "p1"), "der Tag zaehlt trotzdem");
  assert.strictEqual(a.personStreak("p1"), 1, "und die Serie steht");
});

test("Zwei Tage in Folge: gezaehlt wird das Geschaffte, nicht das Geschriebene", async () => {
  const log = {
    [tag(-2)]: { p1: { wasser: true } },
    [tag(-1)]: { p1: { bereit: true, "v-was": "verschlafen" } },
    [tag(0)]:  { p1: { wasser: true } },
  };
  const a = app(log, "wasser,2", tag(-2));
  await ruhe();
  const s = a.vorsatzStand("p1");
  assert.strictEqual(s.zustand, "erfuellt", "zwei geschaffte Tage stehen");
  assert.strictEqual(s.getan, 2);

  // Derselbe Verlauf ohne den geschriebenen Tag dazwischen: er waere verfallen.
  const b = app({ [tag(-2)]: { p1: { wasser: true } }, [tag(0)]: { p1: { wasser: true } } },
    "wasser,2", tag(-2));
  await ruhe();
  assert.strictEqual(b.vorsatzStand("p1").zustand, "verfallen");
});

test("Ein Vorsatz fuer morgen wartet und mischt sich in heute nicht ein", async () => {
  const a = app({ [tag(0)]: { p1: { lesen: true } } }, "wasser,1", tag(1));
  await ruhe();
  assert.strictEqual(a.vorsatzStand("p1").zustand, "morgen");
  assert.ok(a.dabei(tag(0), "p1"));
});

test("Nichts muss und der Vorsatz sind eine Karte, kein zweiter Knopf", async () => {
  const a = app({ [tag(0)]: { p1: { lesen: true } } }, "wasser,1", tag(0));
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  assert.ok(/class="vorsatz/.test(html), "die Karte steht");
  assert.ok(!/class="verbot/.test(html), "der alte Knopf ist weg");
  assert.ok(!/Zwangsverbot/.test(html), "und der Name auch");
  assert.ok(/Bereitschaft genügt/.test(html), "das Credo steht darauf");
});

test("Auf jeder Stufe steht eine Sache, die man antippen kann", async () => {
  // Stufe 0 zeigt "Ich bin da" — einen Knopf, der den Tag traegt.
  const ohne = app({ [tag(0)]: { p1: { lesen: true } } }, null);
  await ruhe();
  ohne.render();
  const k0 = kopf(ohne);
  assert.match(k0, /data-act="bool" data-h="kein-druck"/, "Stufe 0: der Check-in");

  // Stufe 1 zeigte lange nur einen Namen in fetter Schrift — ausser im
  // Zustand "laeuft". Man sah den Vorsatz und konnte ihn nicht abhaken.
  for (const [wert, ab, wie] of [
    ["wasser,1", tag(1), "ab morgen"],
    ["wasser,2", tag(-1), "läuft"],
    ["wasser,1", tag(-1), "erfüllt"],
  ]) {
    const a = app({ [tag(0)]: { p1: { lesen: true, wasser: true } },
                    [tag(-1)]: { p1: { wasser: true } } }, wert, ab);
    await ruhe();
    a.render();
    const kop = kopf(a);
    assert.match(kop, /data-act="bool" data-h="wasser"/,
      wie + ": die Zeile laesst sich antippen");
    assert.ok(!/class="v-name"/.test(kop), wie + ": kein blosser Name mehr");
  }
});

test("Der Waehler ist eine Frage mit zwei Antworten", async () => {
  // Er darf nicht die Pflicht werden, die "nichts muss" abschafft — aber ein
  // Regler auf Stufe 0 fragt nichts, also gibt es keine Abendsperre mehr.
  //
  // "Ein Tag" und "Mehrere Tage" standen einmal nebeneinander und entschieden
  // dasselbe: ob ich mir etwas vornehme. Die Laenge steht im Bogen.
  const ohne = app({ [tag(0)]: { p1: { lesen: true } } }, null);
  await ruhe();
  ohne.render();
  const html = ohne.dom.elemente.get("root").innerHTML;
  assert.match(html, /Nichts muss/);
  assert.match(html, /Vorsatz/);
  assert.ok(!/Mehrere Tage/.test(html), "kein zweiter Knopf fuer dieselbe Frage");
  assert.strictEqual((html.match(/data-act="vor-stufe"/g) || []).length, 2,
    "genau zwei Knoepfe");
  assert.match(html, /class="vorsatz stufe-0/, "ohne Vorsatz steht er auf null");

  // Ein Tag und drei Tage sind dieselbe Stufe — sie unterscheiden sich in
  // einer Zahl, nicht im Verfahren.
  for (const wert of ["wasser,1", "wasser,3"]) {
    const mit = app({ [tag(0)]: { p1: { lesen: true } } }, wert, tag(0));
    await ruhe();
    mit.render();
    assert.match(mit.dom.elemente.get("root").innerHTML, /class="vorsatz stufe-1/,
      wert + " steht auf Stufe 1");
  }
});

test("Die Leiter greift nur noch an einer Stelle: im Bogen", async () => {
  // Vorher waren es zwei — ein verschlossener Knopf *und* eine gekappte
  // Liste, die dasselbe sagten.
  const zu = app({ [tag(0)]: { p1: { lesen: true } } }, null);
  await ruhe();
  assert.strictEqual(zu.vorsatzBest("p1"), 0);
  assert.strictEqual(zu.vorsatzMaxN("p1"), 1, "ohne Vorlauf geht nur ein Tag");
  assert.ok(!/wahl-b zu/.test(zu.vorsatzWahlHtml(0)),
    "der Regler traegt kein Schloss mehr");

  const auf = ladeApp(NAMEN.concat(["vorsatzBest", "vorsatzMaxN", "vorsatzWahlHtml"]), {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }],
      log: {},
      settings: { p1: { "vorsatz-best": { wert: 2, ab: tag(-3) } } },
    })),
  });
  await ruhe();
  assert.strictEqual(auf.vorsatzMaxN("p1"), 3, "immer genau einen Schritt weiter als das Geschaffte");
});

test("Der Bogen bietet genau so viele Tage an, wie die Leiter hergibt", async () => {
  const tippe = (a, act, v) => {
    a.dom.elemente.get("root").feuere("click", {
      target: { closest: () => ({ getAttribute: (k) => ({ "data-act": act, "data-v": v })[k] ?? null }) },
    });
    return a.dom.elemente.get("root").innerHTML;
  };
  const tage = (html) => [...html.matchAll(/data-act="vor-tage" data-v="(\d+)"/g)].map((m) => +m[1]);

  const ohne = app({ [tag(0)]: { p1: { lesen: true } } }, null);
  await ruhe();
  ohne.render();
  const h0 = tippe(ohne, "vor-stufe", "1");
  assert.deepStrictEqual(tage(h0), [], "ohne Vorlauf gibt es nichts zu wählen");
  // Was das Schloss am alten Knopf sagte, sagt jetzt der Bogen.
  assert.ok(/Längere gehen auf/.test(h0), "aber die Auskunft steht da");

  const auf = app({ [tag(0)]: { p1: { lesen: true } } }, null, null, { best: 2 });
  await ruhe();
  auf.render();
  const h2 = tippe(auf, "vor-stufe", "1");
  assert.deepStrictEqual(tage(h2), [1, 2, 3], "mit Vorlauf 2 gehen ein bis drei Tage");
  assert.ok(!/Längere gehen auf/.test(h2), "und dann braucht es die Zeile nicht mehr");
});

test("Alte Tage zeigen weiter ihr Haekchen, aber keinen Waehler", async () => {
  // Wer zurueckblaettert, soll den Tag lesen und nachtragen koennen — eine
  // Karte, die "heute ist dran" sagt, hat dort nichts verloren.
  const a = app({ [tag(-3)]: { p1: { "kein-druck": true } } }, "wasser,1", tag(0));
  await ruhe();
  a.tagWaehlen(tag(-3));
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  assert.match(html, /data-h="kein-druck"/, "das Haekchen steht");
  assert.ok(!/v-wahl/.test(html), "der Waehler nicht");
});

test("Ein unbekannter oder unsinniger Vorsatz wird still ignoriert", async () => {
  const a = app({}, "gibtsnicht,3", tag(0));
  await ruhe();
  assert.strictEqual(a.vorsatz("p1"), null);
  assert.strictEqual(a.vorsatzStand("p1"), null);
  const b = app({}, "kein-druck,3", tag(0));
  await ruhe();
  assert.strictEqual(b.vorsatz("p1"), null, "Stufe 0 ist selbst kein Vorsatz");
});

/* Ein Blatt ist modal — was darauf getippt wird, darf nichts verdecken. */
test("Die Boegen liegen ueber der Katze, nicht darunter", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8");
  const z = (sel) => {
    const block = css.slice(css.indexOf(sel + "{"));
    return +block.slice(0, block.indexOf("}")).match(/z-index:(\d+)/)[1];
  };
  assert.ok(z(".sheet") > z("#cat"), "der Bogen liegt ueber der Katze");
  assert.ok(z(".sheet-bg") > z("#cat"), "und der Schatten dahinter auch");
  assert.ok(z(".sheet") > z(".sheet-bg"), "der Bogen ueber seinem eigenen Schatten");
});
