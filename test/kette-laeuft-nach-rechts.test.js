/**
 * Die Kette laeuft in Leserichtung.
 *
 * Zuerst stand heute ganz rechts und die Kette wuchs nach links — der Punkt,
 * auf den es ankommt, lag am anderen Ende von allem, was sonst ueber heute
 * spricht. Dagegen wurde sie herumgedreht: heute vorn, dahinter rueckwaerts
 * in die Vergangenheit.
 *
 * Damit war sie zwar vorn verankert, las sich aber gegen die Leserichtung,
 * und beide Sorten leerer Punkt sahen gleich aus — der ausgelassene Tag im
 * Lauf und die Tage, die es noch gar nicht gibt. Beobachtet als: "ein
 * ungetrackter Tag ganz links und mehrere rechts, das ist komisch."
 *
 * Jetzt laeuft sie wie ein Balken: ganz links Tag 1 des Laufs, nach rechts
 * fuellt sie sich, heute ist der letzte Tag mit Vergangenheit. Was dahinter
 * steht, sind die Tage bis zur naechsten Stufe — blass, als eigene Sorte.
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

test("Der letzte gelebte Tag ist heute", async () => {
  const k = await kette(10);
  const gelebt = k.punkte.filter((p) => !/ kommt/.test(p));
  assert.ok(/ heute"/.test(gelebt[gelebt.length - 1]),
    "heute steht am Ende des Gelebten, davor der Lauf, dahinter das Kommende");
  assert.strictEqual(
    k.punkte.filter((p) => / heute"/.test(p)).length, 1,
    "und nur dieser eine traegt die Markierung");
});

test("Von links nach rechts wird es juenger", async () => {
  const k = await kette(10);
  const heute = new Date();
  const tagIm = (i) => {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    return d.getDate();
  };

  // title="12. Mär: dabei" — die Zahl vorn genuegt, um die Reihenfolge zu sehen.
  const tage = k.punkte.map((p) => Number(/title="(\d+)\./.exec(p)[1]));
  assert.strictEqual(tage[0], tagIm(9), "erster Punkt: Tag 1 des Laufs");
  assert.strictEqual(tage[9], tagIm(0), "zehnter Punkt: heute");
});

test("Was es noch nicht gibt, ist eine eigene Sorte", async () => {
  const k = await kette(10);                 // Lauf 10, Stufe 13
  const kommt = k.punkte.filter((p) => / kommt/.test(p));
  assert.strictEqual(kommt.length, 3, "drei Tage fehlen bis zur Stufe 13");
  assert.ok(kommt.every((p) => !/ voll/.test(p)), "und keiner davon ist voll");
  assert.ok(/steht noch aus/.test(kommt[0]),
    "sie heissen anders als ein ausgelassener Tag");
  assert.ok(k.punkte.slice(0, 10).every((p) => !/ kommt/.test(p)),
    "sie stehen alle hinten, nie im Lauf");
});

test("Eine Luecke steht dort, wo sie war — im Lauf, nicht dahinter", async () => {
  const k = await kette(12, [3]);            // vor drei Tagen war nichts
  const luecke = k.punkte.findIndex((p) => !/ voll/.test(p));
  assert.strictEqual(luecke, 8, "vier Punkte von hinten: der Lauf ist 12 lang");
  assert.ok(!/ kommt/.test(k.punkte[luecke]), "sie ist ein Leertag, kein fehlender");
  assert.ok(/nicht dabei/.test(k.punkte[luecke]), "und sagt das auch so");
  assert.ok(/ voll/.test(k.punkte[7]) && / voll/.test(k.punkte[9]),
    "ihre beiden Nachbarn sind voll");
});

test("Der Screenreader hoert die Richtung mit", async () => {
  const k = await kette(10);
  assert.ok(/Tag 1 bis heute/.test(k.label),
    "sonst liest er eine Reihe, deren Anfang er nicht einordnen kann");
  assert.ok(/dann noch 3 Tage bis 13/.test(k.label),
    "und erfaehrt, was die blassen Punkte am Ende sind");
});

test("Die Kette steht neben dem Text, nicht darin", async () => {
  const k = await kette(10);
  // Sie braucht die ganze Breite der Karte, sonst passen 34 Punkte auf keinem
  // Handy in eine Zeile. Also schliesst .txt vor ihr.
  assert.ok(/<\/span><\/div><div class="chain-zeile"><div class="chain"/.test(k.html),
    "die Textspalte ist zu, bevor die Kette anfaengt");
});
