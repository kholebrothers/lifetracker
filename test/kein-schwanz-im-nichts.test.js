/**
 * Eine halbe Katze ergibt nur am Rand einen Sinn.
 *
 * Die Randposen zeigen absichtlich nur ein Stueck von ihr: um die Ecke
 * linsen. Am Bildrand liest sich das als "sie steckt dahinter". Mitten auf
 * der Seite liest es sich als Fehler.
 *
 * Die dritte Randpose — "tailonly", nur der wedelnde Schwanz — gibt es nicht
 * mehr. Sie stand und fiel damit, dass Timer, Ueberblendung und Weltposition
 * auf den Frame genau zusammenpassen, und war zweimal nachgebessert und
 * zweimal wiedergekommen. Siehe test/naht-app-welt.test.js fuer die Luecke,
 * aus der solche Bilder stammen.
 *
 * Dieselbe Scheibe entsteht hinter einer Karte: sie wartet dort, die Seite
 * scrollt, die Karte wandert unter ihr weg — und weil beim Verstecken alle
 * Karten vor ihr liegen, blieb von ihr genau das sichtbar, was in die Luecke
 * zwischen zwei Karten fiel.
 *
 * Zwei Waechter, viermal in der Sekunde: die Randpose muss am Rand stehen,
 * das Versteck muss ganz verdecken.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

const ruhe = () => new Promise((r) => setTimeout(r, 5));

function app(knoten) {
  return ladeApp(["cat"], {
    uhr: true,
    knoten: knoten,
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people: [{ id: "p1", name: "Kim", created_at: 0 }], log: {}, settings: {},
    })),
  });
}

test("Am Bildrand darf sie halb verdeckt stehen", async () => {
  const a = app();
  await ruhe();

  a.cat.abgang(-34, 300, 1100, "peek-l");    // an den linken Rand
  a.uhrVor(1101);
  a.cat.wachen();
  assert.strictEqual(a.cat.poseJetzt(), "peek-l",
    "draussen ist die Randpose richtig — dort steckt sie wirklich dahinter");
});

test("Mitten auf der Seite nicht — da geht sie weiter", async () => {
  const a = app();
  await ruhe();

  a.cat.abgang(200, 300, 1100, "peek-l");    // mitten im Bild stehengeblieben
  a.uhrVor(1101);
  assert.strictEqual(a.cat.poseJetzt(), "peek-l", "so faengt der Fehler an");

  a.cat.wachen();
  assert.notStrictEqual(a.cat.poseJetzt(), "peek-l",
    "eine halbe Katze mitten im Bild");
});

test("Verdeckt heisst ganz verdeckt", async () => {
  const a = app({ ".card": 3 });
  await ruhe();

  assert.ok(a.cat.spiele.verstecken(), "sie findet eine Karte");
  a.uhrVor(1500);                              // angekommen, der Waechter ist scharf
  assert.ok(a.dom.document.body.classList.contains("katz-verdeckt"),
    "hinter der Karte liegen alle Karten vor ihr");

  a.cat.wachen();
  assert.ok(a.dom.document.body.classList.contains("katz-verdeckt"),
    "ganz dahinter darf sie bleiben");

  // Und jetzt rutscht sie aus dem Versteck — im echten Betrieb, weil die
  // Seite unter ihr scrollt.
  a.cat.abgang(20, 700, 1100, "sit");
  a.uhrVor(1101);
  a.cat.wachen();
  assert.ok(!a.dom.document.body.classList.contains("katz-verdeckt"),
    "wer hervorragt, ist nicht mehr versteckt — sonst bleibt eine Scheibe von ihr stehen");
});
