/**
 * Der Vorsatz — die zweite Stufe neben dem Zwangsverbot.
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
const ruhe = () => new Promise((r) => setTimeout(r, 5));

const NAMEN = ["vorsatz", "vorsatzStand", "dabei", "personStreak", "doneCount",
  "applyLocal", "dailyHabits", "habitById", "render"];

/** @param vorsatz  "<habit>,<tage>" oder null; ab ist der erste Tag. */
function app(log, vorsatz, ab){
  const settings = vorsatz ? { p1: { vorsatz: { wert: vorsatz, ab: ab } } } : {};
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

test("Das Zwangsverbot bleibt registriert, auch waehrend ein Vorsatz laeuft", async () => {
  const a = app({ [tag(-1)]: { p1: { "kein-druck": true } } }, "wasser,3", tag(-1));
  await ruhe();
  const ids = a.dailyHabits().map((h) => h.id);
  assert.ok(ids.includes("kein-druck"), "sonst hoerten alte Zwangsverbot-Tage auf zu zaehlen");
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

test("Der Vorsatz zeigt sich als Karte ueber dem Zwangsverbot", async () => {
  const a = app({ [tag(0)]: { p1: { lesen: true } } }, "wasser,1", tag(0));
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  const vorsatz = html.indexOf('class="vorsatz');
  const verbot = html.indexOf('class="verbot');
  assert.ok(vorsatz >= 0, "die Karte steht");
  assert.ok(verbot > vorsatz, "und zwar ueber dem Zwangsverbot");
  assert.ok(/Bereitschaft genügt/.test(html), "mit dem Credo darauf");
});

test("Ein unbekannter oder unsinniger Vorsatz wird still ignoriert", async () => {
  const a = app({}, "gibtsnicht,3", tag(0));
  await ruhe();
  assert.strictEqual(a.vorsatz("p1"), null);
  assert.strictEqual(a.vorsatzStand("p1"), null);
  const b = app({}, "kein-druck,3", tag(0));
  await ruhe();
  assert.strictEqual(b.vorsatz("p1"), null, "das Zwangsverbot ist kein Vorsatz");
});

/* Das Angebot haengt an der Tageszeit — die stellt der Test selbst. */
function abendApp(log, extra){
  return ladeApp(NAMEN.concat(["vorsatzAngebotHtml"]), {
    speicher: Object.assign({ "kur.me": "p1" }, extra || {}),
    transform: (src) => src + "\nphase = function(){ return 'abend'; };",
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }],
      log,
      settings: { p1: { start: { wert: tag(-6), ab: tag(-6) } } },
    })),
  });
}

test("Abends fragt die App einmal, ob man sich etwas vornehmen will", async () => {
  const a = abendApp({ [tag(0)]: { p1: { lesen: true } } });
  await ruhe();
  assert.match(a.vorsatzAngebotHtml(), /Vorsatz für morgen/);
});

test("Wer das Angebot weglegt, sieht es an diesem Tag nicht wieder", async () => {
  // Genau die Zusage, die diese App im Kern gibt: eine Einladung darf nicht
  // zu der Pflicht werden, die das Zwangsverbot abschaffen sollte.
  const a = abendApp({ [tag(0)]: { p1: { lesen: true } } }, { "kur.vor.weg": tag(0) });
  await ruhe();
  assert.strictEqual(a.vorsatzAngebotHtml(), "");
});

test("Am ersten Kurtag ist genug los — dann fragt sie gar nicht", async () => {
  const a = ladeApp(["vorsatzAngebotHtml"], {
    speicher: { "kur.me": "p1" },
    transform: (src) => src + "\nphase = function(){ return 'abend'; };",
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }],
      log: {}, settings: { p1: { start: { wert: tag(0), ab: tag(0) } } },
    })),
  });
  await ruhe();
  assert.strictEqual(a.vorsatzAngebotHtml(), "");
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
