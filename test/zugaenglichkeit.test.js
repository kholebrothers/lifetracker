/**
 * Prueft das erzeugte Markup: keine Bedienelemente ineinander, und alles, was
 * man antippen kann, hat einen Namen und sagt seinen Zustand.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }

/** App mit genug Verlauf, dass jede Karte im Markup vorkommt. */
function gerendert() {
  const heute = new Date();
  const people = [
    { id: "p1", name: "Kim", created_at: 0 },
    { id: "p2", name: "Alex", created_at: 0 },
  ];
  const log = {};
  for (let i = 0; i < 40; i++) {
    const d = new Date(heute);
    d.setDate(heute.getDate() - i);
    log[iso(d)] = {
      p1: { wasser: true, eier: 2, lesen: true, sport: true, selbst: [1, 3], notiz: "Ein Satz." },
      p2: { wasser: true },
    };
  }
  // Start vor 30 Tagen, damit Wochenrueckblick und Minimum-Karte auftauchen.
  const start = new Date(heute);
  start.setDate(heute.getDate() - 30);
  log[iso(start)].p1.start = iso(start);
  log[iso(start)].p1.minimum = "wasser,lesen";

  const a = ladeApp(["render", "state", "minSheetHtml", "planSheetHtml", "dom"], {
    // Alles aufgeklappt: die Reiter, die gekuerzten Tagesgruppen und das
    // Selbst-Rad. Sonst prueft der Test das halbe Markup.
    speicher: { "kur.me": "p1", "kur.marken": "auf" },
    fetch: () => Promise.resolve(antwort({ people, log, settings: {} })),
  });
  return a;
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

/* Es gibt drei Orte, und jeder zeigt anderes Markup. Geprueft wird alles —
   also wird jeder einmal gerendert und aneinandergehaengt. */
async function markupAllerOrte(a) {
  await ruhe();
  const raus = [];
  ["heute", "rueck"].forEach((ort) => {
    a.dom.speicher.set("kur.ansicht", ort);
    // Der Rückblick zeigt ein Stück nach dem anderen — hier alle vier.
    // Im Kopf steht je nach Reiter anderes — hier alle drei.
    (ort === "heute" ? ["da", "fav", "gern"] : [null]).forEach((teil) => {
      if (teil) a.dom.speicher.set("kur.kopf", teil);
      a.render();
      raus.push(a.dom.elemente.get("root").innerHTML);
    });
  });
  return raus.join("\n");
}

/** Alle offenen Tags in Reihenfolge, grob aber ausreichend fuer unser Markup. */
function tags(html) {
  return [...html.matchAll(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/gi)].map((m) => ({
    zu: m[1] === "/",
    name: m[2].toLowerCase(),
    attr: m[3],
    roh: m[0],
  }));
}

const BEDIENBAR = (t) =>
  t.name === "button" ||
  t.name === "a" ||
  /\brole="button"/.test(t.attr) ||
  /\btabindex="0"/.test(t.attr);

test("Kein Bedienelement steckt in einem anderen", async () => {
  const a = gerendert();
  const html = await markupAllerOrte(a);
  assert.ok(html.length > 2000, "es wurde ueberhaupt etwas gerendert");

  const stapel = [];
  const funde = [];
  for (const t of tags(html)) {
    if (t.name !== "button" && t.name !== "a" && t.name !== "span" && t.name !== "div") continue;
    if (t.zu) {
      const auf = stapel.pop();
      if (auf && auf.bedienbar) { /* fertig */ }
      continue;
    }
    if (/\/>$/.test(t.roh)) continue;
    const bedienbar = BEDIENBAR(t);
    if (bedienbar && stapel.some((x) => x.bedienbar)) funde.push(t.roh.slice(0, 90));
    stapel.push({ bedienbar });
  }
  assert.deepStrictEqual(funde, [], "verschachtelte Bedienelemente");
});

test("Heatmap-Zellen haben einen Namen, nicht nur einen Tooltip", async () => {
  const a = gerendert();
  const html = await markupAllerOrte(a);
  const zellen = tags(html).filter((t) => !t.zu && /class="hm-cell(?![-a-z])/.test(t.attr));
  assert.ok(zellen.length > 30, "Heatmap ist da (" + zellen.length + " Zellen)");
  const ohne = zellen.filter((t) => t.name === "button" && !/aria-label="/.test(t.attr));
  assert.deepStrictEqual(ohne.map((t) => t.roh.slice(0, 70)), []);
});

test("Umschalter sagen, ob sie an sind", async () => {
  const a = gerendert();
  // Das Auswahl-Blatt haengt an minOpen und kommt im normalen Render nicht vor;
  // dafuer wird es hier direkt gebaut.
  const html = (await markupAllerOrte(a)) + a.minSheetHtml();
  for (const klasse of ["chip", "min-chip", "row-main"]) {
    const stuecke = tags(html).filter(
      (t) => !t.zu && new RegExp('class="' + klasse + '(?![-a-z])').test(t.attr)
    );
    assert.ok(stuecke.length > 0, klasse + " kommt im Markup vor");
    const ohne = stuecke.filter((t) => !/aria-pressed="/.test(t.attr));
    assert.deepStrictEqual(ohne.map((t) => t.roh.slice(0, 70)), [], klasse + " ohne aria-pressed");
  }
});

test("Was nur einen Tooltip hatte, hat jetzt auch einen Namen", async () => {
  const a = gerendert();
  const html = await markupAllerOrte(a);
  // Ketten-Punkte und Nacht-Balken: title allein ist auf dem Handy unsichtbar.
  const kette = /<div class="chain"[^>]*aria-label="/.test(html);
  assert.ok(kette, "die Kette beschreibt sich als Ganzes");
  const punkteOhneAria = [...html.matchAll(/<span class="dot[^"]*"[^>]*>/g)]
    .filter((m) => !/aria-hidden="true"/.test(m[0]));
  assert.deepStrictEqual(punkteOhneAria.map((m) => m[0].slice(0, 60)), [],
    "einzelne Punkte werden nicht doppelt vorgelesen");
});
