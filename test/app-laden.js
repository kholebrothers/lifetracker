/**
 * Laedt die echte public/app.js in einer Attrappen-Umgebung und gibt Inneres
 * heraus.
 *
 * app.js ist eine IIFE ohne Export — fuer den Browser genau richtig, fuer einen
 * Test unbrauchbar. Hier wird die aeussere Huelle abgestreift und ein return
 * angehaengt; gemessen und geprueft wird damit die ausgelieferte Datei, nicht
 * eine Kopie. Fuer einzelne Funktionen ohne Umgebung reicht test/quelle.js.
 */
const fs = require("node:fs");
const path = require("node:path");

const APP = path.join(__dirname, "..", "public", "app.js");
const KOPF = "(function(){";
const FUSS = "})();";

/** Genug DOM, damit app.js durchlaeuft. Mehr kann es nicht, mehr braucht es nicht. */
function element(id, rect) {
  const el = {
    id: id || "",
    className: "",
    innerHTML: "",
    textContent: "",
    style: { setProperty() {}, removeProperty() {} },
    dataset: {},
    kinder: [],
    classList: {
      _: new Set(),
      add(...c) { c.forEach((x) => this._.add(x)); },
      remove(...c) { c.forEach((x) => this._.delete(x)); },
      toggle(c, an) { an ? this._.add(c) : this._.delete(c); },
      contains(c) { return this._.has(c); },
    },
    appendChild(k) { el.kinder.push(k); return k; },
    removeChild(k) { el.kinder = el.kinder.filter((x) => x !== k); return k; },
    remove() {},
    /* Horcher merken statt wegwerfen: der Klick-vor-Render-Schutz haengt an
       pointerdown/focusout am #root, und ohne Zustellung waere davon nichts
       zu pruefen. el.feuere() ist der Test-Eingang. */
    _horcher: new Map(),
    addEventListener(typ, fn) {
      if (!el._horcher.has(typ)) el._horcher.set(typ, []);
      el._horcher.get(typ).push(fn);
    },
    removeEventListener(typ, fn) {
      const l = el._horcher.get(typ);
      if (l) el._horcher.set(typ, l.filter((x) => x !== fn));
    },
    feuere(typ, ev) {
      (el._horcher.get(typ) || []).forEach((fn) => fn(ev || { type: typ }));
    },
    /* Was angehaengt wurde, ist drin. Vorher log es immer "nein" — damit war
       tippt() im Test blind. */
    contains(k) { return el.kinder.indexOf(k) !== -1; },
    querySelector() { return element(); },
    querySelectorAll() { return []; },
    getBoundingClientRect() {
      const r = rect || { left: 0, top: 0, width: 100, height: 20 };
      return { ...r, right: r.left + r.width, bottom: r.top + r.height };
    },
    focus() {},
    setAttribute() {},
    getAttribute() { return null; },
    // Das Konfetti-Canvas. Zeichnen tut hier nichts, es darf nur nicht krachen.
    width: 800,
    height: 600,
    getContext: () => new Proxy({}, {
      get: (z, k) => (k in z ? z[k] : (z[k] = () => {})),
    }),
  };
  return el;
}

/**
 * @param {string[]} namen  Was aus dem Inneren herauskommen soll.
 * @param {object}   opt    .transform(src) darf die Quelle vor dem Lauf
 *                          umschreiben — so zaehlt der Bench Aufrufe mit,
 *                          ohne die ausgelieferte Datei anzufassen.
 *                          .speicher setzt localStorage vor dem Lauf.
 *                          .lesen nennt Variablen, die live abfragbar sein
 *                          sollen — sie kommen als o.lese.<name>() heraus.
 */
function ladeApp(namen, opt) {
  opt = opt || {};
  let src = fs.readFileSync(APP, "utf8").trim();
  if (!src.startsWith(KOPF) || !src.endsWith(FUSS)) {
    throw new Error("app.js ist keine IIFE mehr — test/app-laden.js anpassen");
  }
  src = src.slice(KOPF.length, -FUSS.length);
  if (opt.transform) src = opt.transform(src);

  const raus = namen
    .map((n) => `  try { o[${JSON.stringify(n)}] = ${n}; } catch(e) {}`)
    .join("\n");
  // Werte, die sich aendern, muessen bei jeder Frage neu gelesen werden —
  // eine Kopie beim Herausgeben waere sofort veraltet.
  const lese = (opt.lesen || [])
    .map((n) => `  o.lese[${JSON.stringify(n)}] = function(){ return ${n}; };`)
    .join("\n");
  src += `\n;var o = { lese: {} };\n${raus}\n${lese}\nreturn o;`;

  const speicher = new Map(Object.entries(opt.speicher || {}));
  const localStorage = {
    getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
    setItem: (k, v) => speicher.set(k, String(v)),
    removeItem: (k) => speicher.delete(k),
    get length() { return speicher.size; },
    key: (i) => [...speicher.keys()][i] ?? null,
  };
  /* Eine stellbare Uhr. Ohne opt.uhr bleibt setTimeout wie bisher ein
     Nichtstun — Tests, die auf eine Verzoegerung warten muessen, schalten sie
     ein und schieben die Zeit selbst weiter (o.uhrVor). */
  const auftraege = new Map();
  let naechsteId = 1, jetzt = 0;
  function setTimeoutFake(fn, ms) {
    const id = naechsteId++;
    auftraege.set(id, { fn, wann: jetzt + (ms || 0) });
    return id;
  }
  function clearTimeoutFake(id) { auftraege.delete(id); }
  function uhrVor(ms) {
    jetzt += ms;
    [...auftraege.entries()]
      .filter(([, a]) => a.wann <= jetzt)
      .sort((a, b) => a[1].wann - b[1].wann)
      .forEach(([id, a]) => { auftraege.delete(id); a.fn(); });
  }

  /* Knoten, die querySelectorAll finden soll: {".row": 3} legt drei an, jeder
     mit einem Rechteck mitten im Bild. Ohne opt.knoten bleibt es beim leeren
     Ergebnis wie bisher. */
  const knoten = new Map();
  for (const [sel, n] of Object.entries(opt.knoten || {})) {
    knoten.set(sel, Array.from({ length: n }, (_, i) =>
      element(sel.replace(/\W/g, "") + i,
        { left: 40 + i * 120, top: 200 + i * 40, width: 240, height: 96 })));
  }

  const elemente = new Map();
  const document = {
    hidden: false,
    body: element("body"),
    documentElement: element("html"),
    activeElement: null,
    getElementById(id) {
      if (!elemente.has(id)) elemente.set(id, element(id));
      return elemente.get(id);
    },
    querySelectorAll(sel) {
      for (const [k, v] of knoten) if (sel === k || sel.startsWith(k + " ")) return v;
      return [];
    },
    createElement: () => element(),
    _horcher: new Map(),
    addEventListener(typ, fn) {
      if (!this._horcher.has(typ)) this._horcher.set(typ, []);
      this._horcher.get(typ).push(fn);
    },
  };
  const window = { matchMedia: null, console };
  if (opt.welt) window.KatzeWelt = opt.welt;

  // addEventListener am Fenster: Handler merken statt wegwerfen. Der Tracker
  // haengt sein Schreiben an pagehide und visibilitychange — ohne das waere
  // davon nichts zu pruefen.
  const horcher = new Map();
  function addEventListener(typ, fn) {
    if (!horcher.has(typ)) horcher.set(typ, []);
    horcher.get(typ).push(fn);
  }
  function feuere(typ, ev) {
    (horcher.get(typ) || []).forEach((fn) => fn(ev || { type: typ }));
    (document._horcher.get(typ) || []).forEach((fn) => fn(ev || { type: typ }));
  }

  const bauen = new Function(
    "window", "document", "localStorage", "navigator", "matchMedia",
    "setInterval", "setTimeout", "clearTimeout", "requestAnimationFrame",
    "addEventListener", "scrollY", "innerWidth", "innerHeight",
    "devicePixelRatio", "fetch", "console",
    src
  );

  const inneres = bauen(
    window, document, localStorage, {}, null,
    () => 0,
    opt.uhr ? setTimeoutFake : () => 0,
    opt.uhr ? clearTimeoutFake : () => {},
    () => 0,
    addEventListener, 0, 390, 844, 2,
    opt.fetch || (() => new Promise(() => {})),   // haengt: kein Laden im Test
    opt.console || console
  );
  return { ...inneres, feuere, uhrVor, dom: { document, localStorage, elemente, speicher } };
}

module.exports = { ladeApp, APP };
