/**
 * Der Wochenrückblick zählt, ohne zu bewerten — aber er darf mehr zeigen.
 *
 * Er nannte drei Saetze und eine Zahl. Sieben volle Tage lasen sich dabei
 * wie sieben gleiche Tage, obwohl einer neun Kleinigkeiten hatte und ein
 * anderer eine. Dazu kam, was nur die Woche weiss: was zum ersten Mal
 * ueberhaupt dastand, wie die Woche davor aussah, der eigene Satz vom
 * Dienstag.
 *
 * Diese Tests halten beides fest: dass die Karte reicher ist — und dass sie
 * nichts erfindet, wenn es die Zeile nicht gibt.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }
function vorTagen(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return iso(d);
}

/** `bau(tag)` liefert den Eintrag fuer den Tag mit Abstand `tag` zu heute. */
function gerendert(tage, bau) {
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  const log = {};
  for (let i = 0; i < tage; i++) log[vorTagen(i)] = { p1: bau(i) };
  const start = vorTagen(tage - 1);
  // Der Kurtag entscheidet, welche Zeilen die Karte ueberhaupt zeigt — der
  // Start gehoert deshalb in die Einstellungen, nicht nur ins Log.
  const settings = { p1: { start: { wert: start, ab: start } } };

  return ladeApp(["render", "dom"], {
    // Die Wochenkarte steht im Ort "Rückblick".
    speicher: {
      "kur.me": "p1", "kur.ansicht": "rueck", "kur.rueckteil": "woche",
      ["kur.rb." + start + "." + Math.min(4, Math.ceil(tage / 7))]: "1",
    },
    fetch: () => Promise.resolve(antwort({ people, log, settings })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

async function karte(tage, bau) {
  const a = gerendert(tage, bau);
  await ruhe();
  a.render();
  const html = a.dom.elemente.get("root").innerHTML;
  const m = /<div class="card rueck">([\s\S]*?)<\/section>/.exec(html);
  assert.ok(m, "die Rueckblickkarte steht");
  return m[1];
}

/** Ein voller Tag, mit `n` zusaetzlichen Kleinigkeiten. */
function voll(n) {
  const e = { wasser: true };
  ["lesen", "meditation", "beeren", "schoko"].slice(0, n).forEach((k) => { e[k] = true; });
  return e;
}

test("Die Woche hat eine Form, nicht nur eine Zahl", async () => {
  const k = await karte(20, (i) => voll(i % 5));
  const bars = /<div class="tr-bars wform"[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/div>/.exec(k);
  assert.ok(bars, "sieben Balken, einer je Tag");
  assert.strictEqual((bars[2].match(/class="tr-stab/g) || []).length, 7);
  assert.match(bars[1], /Kleinigkeiten je Tag:/, "und ein Satz fuer den Screenreader");

  const hoehen = [...bars[2].matchAll(/height:(\d+)px/g)].map((x) => Number(x[1]));
  assert.ok(Math.max(...hoehen) > Math.min(...hoehen),
    "verschieden volle Tage sehen verschieden aus");
});

test("Ein stiller Tag bleibt als Strich stehen", async () => {
  const k = await karte(20, (i) => (i === 2 ? {} : voll(2)));
  const bars = /<div class="tr-bars wform"[\s\S]*?<\/div>/.exec(k)[0];
  assert.strictEqual((bars.match(/class="tr-stab/g) || []).length, 7,
    "der leere Tag faellt nicht heraus");
  assert.match(bars, /height:3px/, "er steht nur flach da");
  assert.match(k, /6 von 7/, "und die Zahl oben weiss davon");
});

test("Die Woche davor steht daneben, sobald es sie gibt", async () => {
  const kurz = await karte(9, () => voll(1));
  assert.ok(!/<small>davor/.test(kurz), "in Woche zwei gibt es noch keine zweite Woche");

  const lang = await karte(20, (i) => (i >= 7 && i < 10 ? {} : voll(1)));
  assert.match(lang, /<small>davor 4<\/small>/, "vier von sieben in der Woche davor");
});

test("Der eigene Satz kommt zurueck", async () => {
  const k = await karte(20, (i) => {
    const e = voll(1);
    if (i === 3) e.notiz = "Kurz.";
    if (i === 2) e.notiz = "Heute war der Kopf leer und das war in Ordnung.";
    return e;
  });
  assert.match(k, /Heute war der Kopf leer/, "der Satz mit dem meisten drin");
  assert.ok(!/Kurz\./.test(k), "nicht alle, nur einer");
});

test("Lange Namen stehen kurz, wenn sie mitten im Satz stehen", async () => {
  const k = await karte(20, () => ({ wasser: true }));
  assert.match(k, /Am häufigsten: Warmes Wasser \(7×\)/,
    "der volle Name sprengt die Zeile, der kurze nicht");
});

test("Nichts-muss, Bereitschaft und der Feiertag besetzen die Zeilen nicht", async () => {
  // Sie sind keine Kleinigkeiten, sondern haben ihre eigenen Zeilen — sonst
  // hiesse es "Am häufigsten: Nichts muss" und "Zum ersten Mal dabei: Feiertag".
  // i zählt Tage rückwärts: 0 ist heute. Die Karte sieht die letzten sieben.
  const k = await karte(20, (i) => (i < 3
    ? { "kein-druck": true, bereit: true, feier: true }
    : { wasser: true }));
  assert.ok(!/Am häufigsten: (Nichts muss|Feiertag|Hingeschaut)/.test(k),
    "nicht in der Häufigkeit");
  assert.ok(!/Zum ersten Mal dabei: [^<]*(Feiertag|Nichts muss)/.test(k),
    "und nicht unter den Premieren");
  assert.match(k, /Frei genommen: an \d+ Tagen/, "der freie Tag hat seine eigene Zeile");
});

test("Was zum ersten Mal dastand, sagt die Karte", async () => {
  const k = await karte(20, (i) => (i === 2 ? { wasser: true, meditation: true } : { wasser: true }));
  assert.match(k, /Zum ersten Mal dabei: /, "in drei Wochen war das noch nie da");

  // In der ersten Kurwoche ist alles neu — dann sagt die Zeile nichts.
  const erste = await karte(8, () => voll(3));
  assert.ok(!/Zum ersten Mal dabei/.test(erste), "vier Premieren sind keine Nachricht");
});

test("Eine leise Woche bekommt keine Karte voller Nullen", async () => {
  const k = await karte(20, (i) => (i < 7 ? { wasser: true } : voll(2)));
  assert.ok(!/Zum ersten Mal dabei/.test(k), "nichts Neues heisst: keine Zeile");
  assert.ok(!/Hingeschaut/.test(k), "kein Vorsatz heisst: keine Zeile");
  assert.ok(!/tr-zitat/.test(k), "keine Notiz heisst: kein Zitat");
  assert.match(k, /Keine Wertung\. Nur, was war\./, "der Schlusssatz bleibt");
});
