/**
 * Zwischen dem Druck auf einen Knopf und dem Klick liegt der focusout des
 * Feldes, aus dem der Finger kommt. Rendert die App dort den ausgelassenen
 * Poll nach, ersetzt sie das ganze innerHTML — samt dem Knopf, auf dem der
 * Finger noch liegt. Der Klick trifft dann ins Leere, und was im Feld stand,
 * hat nie jemand gelesen.
 *
 * Diese Tests halten fest, dass der nachgeholte Render wartet, bis der Klick
 * durch ist. Betroffen waren alle Felder, deren Text erst ein Knopf abholt:
 * der Rueckmeldebogen (#v-was und Geschwister), der Wenn-dann-Plan
 * (#planText) und die Unterschrift (#sig).
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** Eine geladene App, deren Uhr der Test selbst weiterstellt. */
async function app() {
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  const a = ladeApp(["renderBg", "get", "today"], {
    uhr: true,
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({ people, log: {}, settings: {} })),
  });
  await ruhe();
  return a;
}

/** Setzt den Cursor in ein Feld unter #root — so wie ein Tippen es taete. */
function tippeIn(a, id, txt) {
  const root = a.dom.elemente.get("root");
  const feld = a.dom.document.createElement();
  feld.id = id;
  feld.tagName = id === "sig" ? "INPUT" : "TEXTAREA";
  feld.value = txt || "";
  root.appendChild(feld);
  a.dom.document.activeElement = feld;
  return { root, feld };
}

/* Jedes Feld der App, dessen Text erst ein Knopf abholt. Der Bogen hat vier
   davon; #v-was steht hier fuer alle vier, sie haengen am selben Knopf. */
const FELDER = ["planText", "v-was", "sig", "notiz"];

test("waehrend getippt wird, rendert der Poll nicht", async () => {
  const a = await app();
  const { root } = tippeIn(a, "planText");
  root.innerHTML = "";
  a.renderBg();
  assert.strictEqual(root.innerHTML, "", "der halbe Satz haette dran glauben muessen");
});

for (const id of FELDER) {
  test("der Knopf bleibt stehen, bis der Klick angekommen ist — #" + id, async () => {
    const a = await app();
    const { root, feld } = tippeIn(a, id, "halb getippt");
    a.renderBg();                       // Poll waehrend des Tippens: nachzuholen

    root.innerHTML = "";
    root.feuere("pointerdown", { target: root });
    a.dom.document.activeElement = null;   // der Finger nimmt den Fokus mit
    root.feuere("focusout", { target: feld });
    a.uhrVor(10);

    assert.strictEqual(root.innerHTML, "",
      "der Nachhol-Render hat den Knopf unter dem Finger weggerissen");
  });
}

/* Die Notiz ist der Sonderfall: sie holt ihren Text im focusout selbst ab,
   noch bevor irgendein Render drankaeme. Sie war deshalb nie betroffen —
   das soll so bleiben. */
test("die Notiz speichert im focusout, vor jedem Render", async () => {
  const a = await app();
  const { root, feld } = tippeIn(a, "notiz", "  Heute ging es  ");
  a.renderBg();

  a.dom.document.activeElement = null;
  root.feuere("focusout", { target: feld });

  assert.strictEqual(a.get(a.today(), "p1", "notiz"), "Heute ging es",
    "die Notiz war nach dem Verlassen des Feldes nicht im Stand");
});

test("nach dem Klick wird nachgeholt", async () => {
  const a = await app();
  const { root, feld } = tippeIn(a, "planText");
  a.renderBg();

  root.innerHTML = "";
  root.feuere("pointerdown", { target: root });
  a.dom.document.activeElement = null;
  root.feuere("focusout", { target: feld });
  a.uhrVor(10);
  a.feuere("pointerup", { target: root });
  a.uhrVor(10);

  assert.ok(root.innerHTML.length > 0, "der ausgelassene Poll blieb ausgelassen");
});

test("ohne Klick reicht das Verlassen des Feldes", async () => {
  const a = await app();
  const { root, feld } = tippeIn(a, "planText");
  a.renderBg();

  root.innerHTML = "";
  a.dom.document.activeElement = null;
  root.feuere("focusout", { target: feld });
  a.uhrVor(10);

  assert.ok(root.innerHTML.length > 0, "das freie Feld haette den Render freigeben muessen");
});

test("ein voller Render loescht die Nachholmarke", async () => {
  const a = await app();
  const { root, feld } = tippeIn(a, "planText");
  a.renderBg();                       // nachzuholen gesetzt

  a.dom.document.activeElement = null;
  root.feuere("focusout", { target: feld });
  a.uhrVor(10);                       // holt nach -> Marke muss weg sein

  root.innerHTML = "";
  a.feuere("pointerup", { target: root });
  a.uhrVor(10);
  assert.strictEqual(root.innerHTML, "", "es wurde ein zweites Mal nachgeholt");
});
