/**
 * Die Katze erscheint und verschwindet nie aus dem Nichts.
 *
 * Sie hat sich frueher auf der Stelle ausgeblendet (is-hide, opacity:0) und
 * ploppte per catpop irgendwo anders wieder auf. Und wenn die Welt sie nach
 * einer gefuehrten Pose uebernahm, zog das erste Bild sie von draussen auf die
 * naechste Kartenkante — beobachtet: is-sit@-33 gefolgt von is-loaf@584.
 *
 * Wer das Bild verlaesst oder betritt, geht ueber den Rand.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const lies = (p) => fs.readFileSync(path.join(PUBLIC, p), "utf8");

/** cat-welt.js in einer Attrappen-Umgebung. Ohne Karten bleibt der
    Fensterboden als Weg — den legt messen() immer an. */
function ladeWelt(opt) {
  opt = opt || {};
  const window = { scrollY: 0 };
  const document = { querySelectorAll: () => opt.kanten || [] };
  const fn = new Function(
    "window", "document", "innerWidth", "innerHeight", "scrollY",
    lies("cat-welt.js") + "\n;return window.KatzeWelt;"
  );
  return fn(window, document, opt.breite || 1000, opt.hoehe || 800, 0);
}

test("Von draussen kommt sie zu Fuss herein, nicht mit einem Sprung", () => {
  const W = ladeWelt();
  W.manuell(true);
  W.setzen(-100, 400);         // draussen links, wie nach einem Abgang
  W.manuell(false);            // die Welt uebernimmt

  const start = W.position().fx;
  assert.ok(start < 0, "sie steht beim Uebergeben noch draussen, nicht auf der Kante (war " + start + ")");

  let vor = start, groessterSchritt = 0, drin = false;
  for (let i = 0; i < 400; i++) {
    const b = W.tick(1 / 60);
    if (!b) continue;
    groessterSchritt = Math.max(groessterSchritt, Math.abs(b.fx - vor));
    vor = b.fx;
    if (b.fx > 0) drin = true;
  }
  assert.ok(groessterSchritt < 30, "kein Bild darf sie versetzen (groesster Schritt: " + groessterSchritt + ")");
  assert.ok(drin, "sie kommt auch wirklich an");
});

test("Wer schon im Bild steht, wird nicht an den Rand gezogen", () => {
  const W = ladeWelt();
  W.manuell(true);
  W.setzen(500, 400);
  W.manuell(false);
  assert.strictEqual(Math.round(W.position().fx), 500, "mittendrin bleibt mittendrin");
});

test("Es gibt kein Ein- und Ausblenden mehr", () => {
  const css = lies("style.css");
  assert.ok(!/#cat\.is-hide/.test(css), "is-hide blendet wieder aus");
  assert.ok(!/@keyframes catpop/.test(css), "catpop ploppt wieder aus dem Nichts auf");
  const catRegel = /#cat\{[^}]*\}/.exec(css);
  assert.ok(catRegel, "#cat gefunden");
  assert.ok(!/opacity/.test(catRegel[0]), "#cat blendet wieder ueber opacity: " + catRegel[0]);

  const bild = lies("cat-pixel.js");
  assert.ok(!/\bhide:\s*\{/.test(bild), "die Pose hide ist wieder da");
  assert.ok(!/\bpop:\s*\{/.test(bild), "die Pose pop ist wieder da");

  const app = lies("app.js");
  assert.ok(!/pose\("hide"\)|pose\("pop"/.test(app), "app.js setzt wieder hide oder pop");
});
