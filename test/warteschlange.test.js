/**
 * Ein Haekchen bei schlechtem Netz war verloren: lokal gesetzt, nie
 * gespeichert, beim naechsten Poll weg. Jetzt wird es gemerkt und nachgeholt.
 *
 * Wichtig ist die Unterscheidung: nur wenn gar keine Antwort kam, lohnt ein
 * zweiter Versuch. Was der Server abgelehnt hat, wird er wieder ablehnen.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");

function heute() { return new Date().toISOString().slice(0, 10); }

/** @param antworten  Funktion (url, nr) -> "netz weg" | {ok, status, body} */
function app(antworten, speicher) {
  const anfragen = [];
  const a = ladeApp(
    ["save", "setSetting", "state", "warteAbarbeiten", "warteLesen", "today", "dom"],
    {
      speicher: Object.assign({ "kur.me": "p1" }, speicher),
      lesen: ["pending"],
      fetch: (url, init) => {
        const nr = anfragen.length;
        anfragen.push({ url, body: init && init.body ? JSON.parse(init.body) : null });
        if (url === "/api/state") {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({
              people: [{ id: "p1", name: "Kim", created_at: 0 }],
              log: {}, settings: {},
            }),
          });
        }
        const a = antworten(url, nr);
        if (a === "netz weg") return Promise.reject(new TypeError("Failed to fetch"));
        return Promise.resolve({
          ok: a.ok !== false,
          status: a.status || 200,
          json: () => Promise.resolve(a.body || { ok: true }),
        });
      },
    }
  );
  a.anfragen = anfragen;
  return a;
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Ein Haken ohne Netz geht in die Warteschlange", async () => {
  const a = app(() => "netz weg");
  await ruhe();
  a.save(heute(), "p1", "wasser", true);
  await ruhe();

  const warte = a.warteLesen();
  assert.strictEqual(warte.length, 1);
  assert.strictEqual(warte[0].u, "/api/entry");
  assert.deepStrictEqual(warte[0].b, {
    date: heute(), person: "p1", habit: "wasser", value: true,
  });
});

test("Was eine Antwort bekommen hat, wird nicht wieder versucht", async () => {
  // Ein 400 kommt beim zweiten Mal genauso zurueck; ein 500 wuerde bei jedem
  // Poll erneut laufen, solange der Server kaputt ist. Beides gehoert gesagt,
  // nicht wiederholt.
  for (const status of [400, 404, 500]) {
    const a = app(() => ({ ok: false, status, body: { error: "geht nicht" } }));
    await ruhe();
    a.save("2026-01-01", "p1", "wasser", true);
    await ruhe();
    assert.deepStrictEqual(a.warteLesen(), [], "Status " + status);
  }
});

test("Derselbe Eintrag steht nur einmal drin, mit dem letzten Wert", async () => {
  const a = app(() => "netz weg");
  await ruhe();
  a.save(heute(), "p1", "wasser", true);
  a.save(heute(), "p1", "wasser", undefined);
  a.save(heute(), "p1", "lesen", true);
  await ruhe();

  const warte = a.warteLesen();
  assert.strictEqual(warte.length, 2, "wasser einmal, lesen einmal");
  const wasser = warte.find((x) => x.b.habit === "wasser");
  assert.strictEqual(wasser.b.value, null, "der letzte Stand gilt");
});

test("Einstellungen warten genauso", async () => {
  const a = app(() => "netz weg");
  await ruhe();
  a.setSetting("minimum", "wasser,lesen");
  await ruhe();
  const warte = a.warteLesen();
  assert.strictEqual(warte.length, 1);
  assert.strictEqual(warte[0].u, "/api/setting");
  assert.strictEqual(warte[0].b.key, "minimum");
});

test("Kommt das Netz wieder, wird nachgeholt und die Schlange geleert", async () => {
  let netz = false;
  const a = app((url) => (netz ? { ok: true } : "netz weg"));
  await ruhe();
  a.save(heute(), "p1", "wasser", true);
  a.save(heute(), "p1", "lesen", true);
  await ruhe();
  assert.strictEqual(a.warteLesen().length, 2);

  netz = true;
  const vorher = a.anfragen.length;
  a.feuere("online");
  await ruhe();

  const nachgeholt = a.anfragen.slice(vorher).filter((x) => x.url === "/api/entry");
  assert.strictEqual(nachgeholt.length, 2, "beide nachgereicht");
  assert.deepStrictEqual(a.warteLesen(), [], "und die Schlange ist leer");
});

test("Beim Nachholen bleibt drin, was wieder kein Netz hatte", async () => {
  const a = app((url, nr) => (nr % 2 === 0 ? { ok: true } : "netz weg"), {
    "kur.warte": JSON.stringify([
      { u: "/api/entry", b: { date: heute(), person: "p1", habit: "a", value: true }, k: "e|" + heute() + "|p1|a" },
      { u: "/api/entry", b: { date: heute(), person: "p1", habit: "b", value: true }, k: "e|" + heute() + "|p1|b" },
    ]),
  });
  await ruhe();
  await a.warteAbarbeiten();
  await ruhe();
  const rest = a.warteLesen();
  assert.strictEqual(rest.length, 1, "einer ging durch, einer bleibt");
});

test("Die Schlange laeuft nicht ueber", async () => {
  const viele = [];
  for (let i = 0; i < 300; i++) {
    viele.push({ u: "/api/entry", b: { date: heute(), person: "p1", habit: "h" + i, value: true }, k: "e|x|" + i });
  }
  const a = app(() => "netz weg", { "kur.warte": JSON.stringify(viele) });
  await ruhe();
  a.save(heute(), "p1", "neu", true);
  await ruhe();
  assert.ok(a.warteLesen().length <= 200, "gedeckelt: " + a.warteLesen().length);
});
