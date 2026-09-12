/**
 * Die Meldung nach einem misslungenen Schreibvorgang muss die Wahrheit sagen:
 * "Verbindung weg" nur, wenn wirklich keine Antwort kam. Antwortet der Server
 * mit 4xx/5xx, steht in {error:"..."} die eigentliche Ursache — die gehoert
 * angezeigt, sonst bleibt jeder Serverfehler unsichtbar.
 */
const test = require("node:test");
const assert = require("node:assert");
const { funktion } = require("./quelle.js");

/** Baut save() bzw. addPerson() in einem Scope mit Attrappen nach. */
function stand(name, fetchFake, extras, flashFake) {
  const meldungen = [];
  const gemeckert = [];
  const src =
    "var pending = 0;\n" +
    "var window = { console: { error: function(){ gemeckert.push(arguments[0]); } } };\n" +
    'var WARTE = "kur.warte", WARTE_MAX = 200, warteLaeuft = false;\n' +
    "var localStorage = { _:{}, getItem: function(k){ return k in this._ ? this._[k] : null; },\n" +
    "  setItem: function(k,v){ this._[k] = String(v); },\n" +
    "  removeItem: function(k){ delete this._[k]; } };\n" +
    (extras || "") +
    funktion("hol") + "\n" +
    funktion("merk") + "\n" +
    funktion("vergiss") + "\n" +
    funktion("holJson") + "\n" +
    funktion("fertig") + "\n" +
    funktion("fehlerText") + "\n" +
    funktion("warteLesen") + "\n" +
    funktion("warteSchreiben") + "\n" +
    funktion("warteEinreihen") + "\n" +
    funktion("schreib") + "\n" +
    funktion("save") + "\n" +
    (name === "save" ? "" : funktion(name) + "\n") +
    "return { ruf: " + name + ", pending: function(){ return pending; }," +
    "         warte: warteLesen };";
  const bauen = new Function("fetch", "flash", "gemeckert", src);
  const teil = bauen(
    fetchFake,
    flashFake || function (text) { meldungen.push(text); },
    gemeckert
  );
  return { meldungen, gemeckert, ruf: teil.ruf, pending: teil.pending, warte: teil.warte };
}

/** Antwort wie fetch sie liefert. */
function antwort(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: function () {
      return body === undefined
        ? Promise.reject(new Error("kein JSON"))
        : Promise.resolve(body);
    },
  };
}

const ruhe = () => new Promise((r) => setImmediate(r));

test("Serverfehler: zeigt die Ursache aus dem Body, nicht die Verbindung", async () => {
  const s = stand("save", () => Promise.resolve(antwort(400, { error: "Leere Liste" })));
  s.ruf("2026-08-29", "pabc", "notiz", []);
  await ruhe();
  assert.match(s.meldungen[0], /Leere Liste/);
  assert.doesNotMatch(s.meldungen[0], /Verbindung/);
});

test("404 vom Server kommt als Ursache durch", async () => {
  const s = stand("save", () => Promise.resolve(antwort(404, { error: "Person gibt es nicht" })));
  s.ruf("2026-08-29", "pabc", "notiz", true);
  await ruhe();
  assert.match(s.meldungen[0], /Person gibt es nicht/);
});

test("Serverfehler ohne lesbaren Body nennt wenigstens den Status", async () => {
  const s = stand("save", () => Promise.resolve(antwort(500)));
  s.ruf("2026-08-29", "pabc", "notiz", true);
  await ruhe();
  assert.match(s.meldungen[0], /500/);
  assert.doesNotMatch(s.meldungen[0], /Verbindung/);
});

test("Netz wirklich weg: gemerkt statt verloren", async () => {
  const s = stand("save", () => Promise.reject(new TypeError("Failed to fetch")));
  s.ruf("2026-08-29", "pabc", "notiz", true);
  await ruhe();
  assert.match(s.meldungen[0], /Kein Netz/);
  assert.strictEqual(s.warte().length, 1, "und in der Warteschlange");
});

test("Ein abgelehnter Wert wandert nicht in die Warteschlange", async () => {
  // Ein 400 kommt beim zweiten Versuch genauso zurueck.
  const s = stand("save", () => Promise.resolve(antwort(400, { error: "Leere Liste" })));
  s.ruf("2026-08-29", "pabc", "notiz", []);
  await ruhe();
  assert.deepStrictEqual(s.warte(), []);
});

test("Erfolg meldet nichts", async () => {
  const s = stand("save", () => Promise.resolve(antwort(200, { ok: true })));
  s.ruf("2026-08-29", "pabc", "notiz", true);
  await ruhe();
  assert.deepStrictEqual(s.meldungen, []);
});

test("pending faellt in jedem Ausgang wieder auf null", async () => {
  const faelle = [
    () => Promise.resolve(antwort(200, { ok: true })),
    () => Promise.resolve(antwort(400, { error: "Leere Liste" })),
    () => Promise.resolve(antwort(500)),
    () => Promise.reject(new TypeError("Failed to fetch")),
  ];
  for (const f of faelle) {
    const s = stand("save", f);
    s.ruf("2026-08-29", "pabc", "notiz", true);
    assert.strictEqual(s.pending(), 1, "waehrend des Schreibens blockiert der Poll");
    await ruhe();
    assert.strictEqual(s.pending(), 0);
  }
});

const personenExtras =
  "var state = {people:[]}, me = null, sheetOpen = true;\n" +
  "function render(){}\n" +
  "var localStorage = { setItem: function(){}, getItem: function(){ return null; } };\n";

test("addPerson bei Netzausfall bleibt bei unserer Sprache", async () => {
  const s = stand("addPerson", () => Promise.reject(new TypeError("Failed to fetch")), personenExtras);
  s.ruf("Kim");
  await ruhe();
  assert.match(s.meldungen[0], /Verbindung weg/);
  assert.doesNotMatch(s.meldungen[0], /Failed to fetch/);
});

test("addPerson sagt ebenfalls, was der Server bemaengelt hat", async () => {
  const s = stand("addPerson", () => Promise.resolve(antwort(400, { error: "Zu viele Personen" })), personenExtras);
  s.ruf("Kim");
  await ruhe();
  assert.match(s.meldungen[0], /Zu viele Personen/);
});

test("Ein Fehler nach dem Anlegen wird nicht als Anlege-Fehler gemeldet", async () => {
  // render() kracht, die Person ist da. Frueher lief das in denselben .catch
  // und behauptete, das Anlegen sei gescheitert — mit internem Fehlertext.
  const kaputt = personenExtras.replace(
    "function render(){}",
    "function render(){ throw new TypeError(\"el.focus is not a function\"); }"
  );
  const s = stand("addPerson", () => Promise.resolve(antwort(200, { id: "pabc", name: "Kim" })), kaputt);
  s.ruf("Kim");
  await ruhe();
  const gelogen = s.meldungen.filter((m) => /nicht angelegt/.test(m));
  assert.deepStrictEqual(gelogen, [], "kein falscher Misserfolg");
  assert.ok(!s.meldungen.some((m) => /is not a function/.test(m)), "kein interner Text in der UI");
});

test("addPerson: pending faellt in jedem Ausgang wieder auf null", async () => {
  const faelle = [
    () => Promise.resolve(antwort(200, { id: "pabc", name: "Kim" })),
    () => Promise.resolve(antwort(400, { error: "Zu viele Personen" })),
    () => Promise.resolve(antwort(500)),
    () => Promise.reject(new TypeError("Failed to fetch")),
  ];
  for (const f of faelle) {
    const s = stand("addPerson", f, personenExtras);
    s.ruf("Kim");
    assert.strictEqual(s.pending(), 1);
    await ruhe();
    assert.strictEqual(s.pending(), 0);
  }
});

test("Auch wenn flash() selbst kracht, bleibt pending nicht haengen", async () => {
  // Sonst blockiert der 15-Sekunden-Poll dauerhaft. Und der Fehler darf nicht
  // stumm verschwinden — in einer Funktion, die gerade ehrlich werden sollte.
  const kaputt = () => { throw new Error("flash kaputt"); };
  for (const [name, args] of [
    ["save", ["2026-08-29", "pabc", "notiz", true]],
    ["addPerson", ["Kim"]],
  ]) {
    const s = stand(name, () => Promise.resolve(antwort(500)), personenExtras, kaputt);
    s.ruf(...args);
    await ruhe();
    assert.strictEqual(s.pending(), 0, name + ": pending zurueck");
    assert.match(String(s.gemeckert[0]), /flash kaputt/, name + ": Fehler in der Konsole");
  }
});
