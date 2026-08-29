/**
 * Der Poll laeuft alle fuenfzehn Sekunden. Wenn sich nichts geaendert hat,
 * soll er das erfahren, ohne das ganze Protokoll noch einmal zu bekommen.
 */
const test = require("node:test");
const assert = require("node:assert");
const { ladeApp } = require("./app-laden.js");
const { antwort, stand } = require("./attrappen.js");

const ruhe = () => new Promise((r) => setTimeout(r, 5));

function app(antworten) {
  const anfragen = [];
  const a = ladeApp(["state", "render", "load", "today"], {
    speicher: { "kur.me": "p1" },
    fetch: (url, init) => {
      anfragen.push({ url, init, wennAnders: init && init.headers && init.headers["if-none-match"] });
      return Promise.resolve(antworten(url, anfragen.length - 1));
    },
  });
  a.anfragen = anfragen;
  return a;
}

test("Das ETag wird beim naechsten Mal mitgeschickt", async () => {
  const a = app(() => antwort(stand({ log: {} }), { headers: { etag: '"abc123"' } }));
  await ruhe();
  await a.load(true);
  await ruhe();

  const state = a.anfragen.filter((x) => x.url === "/api/state");
  assert.ok(state.length >= 2, "zweimal gefragt");
  assert.strictEqual(state[0].wennAnders, undefined, "beim ersten Mal gibt es noch keins");
  assert.strictEqual(state[1].wennAnders, '"abc123"');
});

test("Bei 304 bleibt der Stand stehen und wird nicht geleert", async () => {
  const daten = stand({ log: { "2026-08-28": { p1: { wasser: true } } } });
  const a = app((url, nr) =>
    nr === 0
      ? antwort(daten, { headers: { etag: '"v1"' } })
      : antwort(undefined, { status: 304, headers: { etag: '"v1"' } })
  );
  await ruhe();
  assert.strictEqual(a.state.log["2026-08-28"].p1.wasser, true);

  await a.load(true);
  await ruhe();
  assert.strictEqual(a.state.log["2026-08-28"].p1.wasser, true, "nicht durch leer ersetzt");
  assert.strictEqual(a.state.people.length, 1);
});

test("Ein neues ETag bringt den neuen Stand", async () => {
  const a = app((url, nr) =>
    nr === 0
      ? antwort(stand({ log: { d1: { p1: { wasser: true } } } }), { headers: { etag: '"v1"' } })
      : antwort(stand({ log: { d2: { p1: { lesen: true } } } }), { headers: { etag: '"v2"' } })
  );
  await ruhe();
  assert.ok(a.state.log.d1);

  await a.load(true);
  await ruhe();
  assert.ok(a.state.log.d2, "der neue Stand ist da");
  assert.ok(!a.state.log.d1, "der alte ersetzt");

  await a.load(true);
  await ruhe();
  const letzte = a.anfragen[a.anfragen.length - 1];
  assert.strictEqual(letzte.wennAnders, '"v2"', "und das neue ETag wird weitergereicht");
});
