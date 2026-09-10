/**
 * Die Kette lief in die falsche Richtung.
 *
 * Der Punkt, der sich heute fuellt, stand ganz rechts — am anderen Ende von
 * allem, was sonst ueber heute spricht: der Zahl links, der Zeile daneben.
 * Wer nachsehen wollte, ob der heutige Haken angekommen ist, musste erst ans
 * Ende der Reihe schauen. Und weil die Kette bei 21 oder 34 Punkten umbrach,
 * rutschte heute in die zweite Zeile, an eine Stelle, die nach Anfang aussah.
 *
 * Sie laeuft jetzt herum: heute steht vorn, dahinter geht es zurueck in die
 * Vergangenheit. Der Punkt, auf den es ankommt, ist immer der erste.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }

/** Ein Log ueber `tage` Tage rueckwaerts; `luecken` sind Abstaende zu heute. */
function gerendert(tage, luecken) {
  const heute = new Date();
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  const log = {};
  for (let i = 0; i < tage; i++) {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    log[iso(d)] = (luecken || []).includes(i)
      ? { p1: {} }
      : { p1: { wasser: true, lesen: true } };
  }
  const start = new Date(heute);
  start.setDate(heute.getDate() - (tage - 1));
  log[iso(start)].p1.start = iso(start);

  return ladeApp(["render", "dom"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

async function kette(tage, luecken) {
  const a = gerendert(tage, luecken);
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  const k = /<div class="chain"[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/div>/.exec(html);
  assert.ok(k, "die Kette steht");
  return {
    label: k[1],
    punkte: k[2].match(/<span class="dot[^"]*"[^>]*><\/span>/g) || [],
    html,
  };
}

test("Der erste Punkt ist heute", async () => {
  const k = await kette(10);
  assert.ok(/^<span class="dot voll heute"/.test(k.punkte[0]),
    "vorn steht heute, und heute ist voll");
  assert.strictEqual(
    k.punkte.filter((p) => / heute"/.test(p)).length, 1,
    "und nur dieser eine traegt die Markierung");
});

test("Dahinter geht es rueckwaerts, nicht vorwaerts", async () => {
  const k = await kette(10);
  const heute = new Date();
  const tagIm = (i) => {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    return d.getDate();
  };

  // title="12. Mär: dabei" — die Zahl vorn genuegt, um die Reihenfolge zu sehen.
  const tage = k.punkte.map((p) => Number(/title="(\d+)\./.exec(p)[1]));
  assert.strictEqual(tage[0], tagIm(0), "erster Punkt: heute");
  assert.strictEqual(tage[1], tagIm(1), "zweiter Punkt: gestern");
  assert.strictEqual(tage[tage.length - 1], tagIm(tage.length - 1),
    "letzter Punkt: der aelteste Tag des Fensters");
});

test("Eine Luecke steht dort, wo sie war — von heute aus gezaehlt", async () => {
  const k = await kette(12, [3]);            // vor drei Tagen war nichts
  assert.ok(!/ voll/.test(k.punkte[3]), "der vierte Punkt von vorn ist leer");
  assert.ok(/ voll/.test(k.punkte[2]) && / voll/.test(k.punkte[4]),
    "seine beiden Nachbarn nicht");
});

test("Der Screenreader hoert die Richtung mit", async () => {
  const k = await kette(10);
  assert.ok(/heute zuerst/.test(k.label),
    "sonst liest er eine Reihe, deren Anfang er nicht einordnen kann");
});

test("Die Kette steht neben dem Text, nicht darin", async () => {
  const k = await kette(10);
  // Sie braucht die ganze Breite der Karte, sonst passen 34 Punkte auf keinem
  // Handy in eine Zeile. Also schliesst .txt vor ihr.
  assert.ok(/<\/div><\/div><div class="chain"/.test(k.html),
    "die Textspalte ist zu, bevor die Kette anfaengt");
});
