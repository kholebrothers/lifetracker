/**
 * Die Katze taut ueber die vier Wochen auf: erst hoeflich und sitzend, dann
 * entdeckt sie ihren Schwanz, faengt ihn, und zuletzt legt sie sich auf den
 * Ruecken. Diese Tests halten die Tage fest, an denen etwas dazukommt —
 * verschiebt man sie, ist das eine Entscheidung und kein Versehen.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { ladeApp } = require("./app-laden.js");
const { antwort } = require("./attrappen.js");

function iso(d) { return d.toISOString().slice(0, 10); }

/** App, deren Kur vor `tage` Tagen begonnen hat (Tag 1 = vor 0 Tagen). */
function amTag(tag) {
  const start = new Date();
  start.setDate(start.getDate() - (tag - 1));
  const people = [{ id: "p1", name: "Kim", created_at: 0 }];
  return ladeApp(["cat", "dayNumber", "today", "render", "dom"], {
    speicher: { "kur.me": "p1" },
    fetch: () => Promise.resolve(antwort({
      people, log: {},
      settings: { p1: { start: { wert: iso(start), ab: iso(start) } } },
    })),
  });
}

const ruhe = () => new Promise((r) => setTimeout(r, 5));

test("Die Stufen wechseln an Tag 4, 10 und 18", async () => {
  for (const [tag, erwartet] of [
    [1, 0], [2, 0], [3, 0],
    [4, 1], [5, 1], [9, 1],
    [10, 2], [17, 2],
    [18, 3], [28, 3], [90, 3],
  ]) {
    const a = amTag(tag);
    await ruhe();
    assert.strictEqual(a.dayNumber(a.today()), tag, "Kurtag stimmt");
    assert.strictEqual(a.cat.spielstufe(), erwartet, "Tag " + tag);
  }
});

test("Vor dem Start bleibt sie auf Stufe 0", async () => {
  const a = amTag(-5);
  await ruhe();
  assert.strictEqual(a.cat.spielstufe(), 0);
});

test("Was erst spaeter kommt, steht auch erst spaeter im CSS", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8");
  // Wangen sind unsichtbar, bis Stufe 2 sie einblendet.
  assert.match(css, /\.cat-cheek\{[^}]*opacity:0/, "vorher unsichtbar");
  assert.match(css, /#cat\.spiel-2 \.cat-cheek[^{]*\{[^}]*opacity:\.85/);

  for (const pose of ["tailplay", "pounce", "knead", "belly"]) {
    assert.match(css, new RegExp("#cat\\.is-" + pose), pose + " fehlt");
  }
  for (const kf of ["tailplay", "tailwhip", "pounce", "knead", "belly"]) {
    assert.match(css, new RegExp("@keyframes " + kf + "\\b"), "@keyframes " + kf + " fehlt");
  }
});

test("Das niedliche Gesicht ist wirklich im SVG", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
  for (const teil of ["cat-nose", "cat-innerear", "cat-cheek", "cat-paw-l", "cat-paw-r"]) {
    assert.ok(app.includes(teil), teil + " fehlt im SVG");
  }
  // Der Mund ist jetzt ein Katzenmaul aus zwei Boegen, kein einzelner Strich.
  const mund = /class="cat-mouth" d="([^"]+)"/.exec(app);
  assert.ok(mund, "Mund gefunden");
  assert.strictEqual((mund[1].match(/q/g) || []).length, 2, "zwei Boegen: " + mund[1]);
});
