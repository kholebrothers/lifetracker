/**
 * Holt einzelne Funktionen als Quelltext aus public/app.js heraus.
 *
 * app.js laeuft im Browser als eine einzige IIFE und exportiert nichts. Statt
 * eine Kopie zu pflegen, die auseinanderlaeuft, schneidet dieser Helfer die zu
 * pruefende Funktion aus der ausgelieferten Datei aus; der Test setzt sie
 * anschliessend in einen Scope mit Attrappen fuer fetch, flash und Co.
 */
const fs = require("node:fs");
const path = require("node:path");

const APP = path.join(__dirname, "..", "public", "app.js");

/**
 * Quelltext von `function name(...)` samt Rumpf.
 *
 * Der Klammerzaehler ueberspringt Zeichenketten und Kommentare, aber keine
 * Regex-Literale: eine Funktion mit `/[{]/` darin liefert Unsinn. Bisher
 * braucht kein Test so eine — wer eine hinzunimmt, merkt es sofort, weil die
 * Klammern nicht aufgehen.
 */
function funktion(name) {
  const src = fs.readFileSync(APP, "utf8");
  const start = src.indexOf("function " + name + "(");
  if (start < 0) throw new Error("Funktion nicht gefunden: " + name);

  let i = src.indexOf("{", start);
  if (i < 0) throw new Error("Kein Rumpf: " + name);

  let tiefe = 0;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'") {           // Zeichenkette ueberspringen
      const q = c;
      for (i++; i < src.length && src[i] !== q; i++) if (src[i] === "\\") i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {  // Zeilenkommentar ueberspringen
      i = src.indexOf("\n", i);
      if (i < 0) break;
      continue;
    }
    if (c === "/" && src[i + 1] === "*") {  // Blockkommentar ueberspringen
      i = src.indexOf("*/", i) + 1;
      continue;
    }
    if (c === "{") tiefe++;
    if (c === "}" && --tiefe === 0) return src.slice(start, i + 1);
  }
  throw new Error("Klammern gehen nicht auf: " + name);
}

module.exports = { funktion };
