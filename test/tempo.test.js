/**
 * Wie schnell sie sich bewegen darf.
 *
 * "Teleportieren" und "viel zu schnell" sind aus zwei Metern Abstand dasselbe
 * Bild. Die bisherigen Tests messen den Versatz zwischen zwei Bildern und
 * fragen, ob er zu gross ist — sie sehen einen Ruck, aber kein Gleiten. Genau
 * das war der Fehler: FOLGE stand auf 24 px je Bild, und das sind bei 60
 * Bildern 1441 px in der Sekunde. Damit rutschte sie senkrecht ueber die
 * Seite, in Laufpose, lange nachdem das Scrollen aufgehoert hatte.
 *
 * Hier wird deshalb in px/s gerechnet, und getrennt nach dem, was sie tut:
 * ein Sprung darf schnell sein, ein Gang nicht, und beim Scrollen soll sie
 * ueberhaupt keine Eigenbewegung haben — sie steht ja auf einer Karte, die
 * sich bewegt.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeWelt, groessterVersatz } = require("./welt-laden.js");

const FPS = 60;

/** Eine Karte, die sich schieben laesst — die Seite scrollt ja unter ihr weg. */
function karte(left, top, width, height) {
  const r = { left, top, width, height };
  return {
    schieben(dy) { r.top += dy; },
    getBoundingClientRect: () => ({
      left: r.left, top: r.top, width: r.width, height: r.height,
      right: r.left + r.width, bottom: r.top + r.height,
    }),
    closest: () => null,
  };
}

/** Eine Seite wie die echte: Karten untereinander, Handybreite. */
function seite() {
  return [karte(16, 90, 358, 120), karte(16, 226, 358, 96), karte(16, 338, 358, 140),
          karte(16, 494, 358, 96), karte(16, 606, 358, 110)];
}

function welt() {
  const kanten = seite();
  const W = ladeWelt({ kanten, breite: 390, hoehe: 844 });
  W.messen();
  W.setzen(200, 226);
  W.manuell(false);
  for (let i = 0; i < 400; i++) W.tick(1 / FPS);   // ankommen, zur Ruhe kommen
  return W;
}

/** Jedes Bild: was tat sie, und wie schnell war sie dabei (px/s)? */
function tempo(W, bilder, proBild) {
  const out = [];
  let vor = W.position();
  for (let i = 0; i < bilder; i++) {
    const gescrollt = proBild ? (proBild(i) || 0) : 0;
    const b = W.tick(1 / FPS);
    const p = b || W.position();
    out.push({
      pose: (b && b.pose) || "steht",
      v: Math.hypot(p.fx - vor.fx, p.fy - vor.fy) * FPS,
      /* Was von ihrer Bewegung uebrig bleibt, wenn man das Scrollen abzieht:
         ihre echte Eigenbewegung. */
      eigen: Math.abs((p.fy - vor.fy) + gescrollt) * FPS,
    });
    vor = { fx: p.fx, fy: p.fy };
  }
  return out;
}

const spitze = (b, feld) => Math.max(0, ...b.map((x) => x[feld || "v"]));

test("Beim Scrollen bewegt sie sich nicht von der Stelle", () => {
  const W = welt();
  /* Eine Sekunde gemuetliches Scrollen, 120 px/s. So weit, dass ihre Karte
     im Bild bleibt — was passiert, wenn sie ganz wegscrollt, prueft der
     Daumenwisch unten. */
  const b = tempo(W, 90, (i) => { if (i < 60) { W.scrollen(2); return 2; } return 0; });

  assert.strictEqual(Math.round(spitze(b, "eigen")), 0,
    "sie zappelt gegen die Seite statt auf ihrer Karte zu bleiben: " +
    Math.round(spitze(b, "eigen")) + " px/s");
});

test("Bei einem Daumenwisch ueberholt sie die Seite nicht", () => {
  const W = welt();
  // 720 px in einer Sekunde — dabei scrollt ihre Karte aus dem Bild
  const b = tempo(W, 150, (i) => { if (i < 60) { W.scrollen(12); return 12; } return 0; });

  /* Mitfahren ist erlaubt und sieht ruhig aus — schneller als die Seite zu
     sein nicht. Genau das war der Fehler: bei 720 px/s Scrollen holte sie mit
     1441 px/s auf, also mit doppeltem Tempo. Ein Sprung ist ausgenommen, der
     darf schnell sein. */
  const ohneSprung = b.filter((x) => x.pose !== "luft" && x.pose !== "duck");
  assert.ok(spitze(ohneSprung) <= 780,
    "sie ueberholt die scrollende Seite: " + Math.round(spitze(ohneSprung)) +
    " px/s bei 720 px/s Scrolltempo");
});

test("Ein Daumenwisch traegt sie nicht aus dem Bild", () => {
  /* Ihre Karte darf hinausscrollen, sie nicht. Mitgetragen stand sie bei
     y=-141 — oberhalb des Fensters — und tauchte Sekunden spaeter irgendwo
     wieder auf. Das ist das gemeldete "verschwindet ploetzlich und kommt
     woanders wieder". Gefunden mit public/katze.html. */
  const W = welt();
  const orte = [];
  for (let i = 0; i < 300; i++) {
    if (i < 60) W.scrollen(12);
    const b = W.tick(1 / FPS);
    orte.push((b || W.position()).fy);
  }
  const hoch = Math.min(...orte), tief = Math.max(...orte);
  assert.ok(hoch >= 0, "sie war " + Math.round(-hoch) + " px ueber dem oberen Rand");
  assert.ok(tief <= 844, "sie war " + Math.round(tief - 844) + " px unter dem unteren Rand");
});

test("Gehen bleibt Gehen, Springen darf schnell sein", () => {
  const W = welt();
  const b = tempo(W, 900, (i) => { if (i % 300 === 0) W.streunen(); });

  const gehen = b.filter((x) => x.pose === "walk");
  const stehen = b.filter((x) => x.pose === "steht" || x.pose === "duck");
  const fliegen = b.filter((x) => x.pose === "luft");

  assert.ok(spitze(gehen) < 200, "zu schnell fuer einen Gang: " + Math.round(spitze(gehen)) + " px/s");
  assert.ok(spitze(stehen) < 400, "sie rutscht im Stehen: " + Math.round(spitze(stehen)) + " px/s");
  if (fliegen.length) {
    assert.ok(spitze(fliegen) < 900,
      "der Sprung ist ein Strich: " + Math.round(spitze(fliegen)) + " px/s");
  }
});

test("Kein einzelnes Bild versetzt sie", () => {
  const W = welt();
  const bilder = [W.position()];
  for (let i = 0; i < 900; i++) {
    if (i % 300 === 0) W.streunen();
    if (i > 200 && i < 260) W.scrollen(12);
    const b = W.tick(1 / FPS);
    if (b) bilder.push(b);
  }
  const { max, wo } = groessterVersatz(bilder);
  assert.ok(max <= 24, "ein Bild versetzt sie um " + max.toFixed(1) + " px: " + wo);
});
