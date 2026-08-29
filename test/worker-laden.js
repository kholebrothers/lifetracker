/**
 * Laedt src/worker.js ohne Cloudflare-Laufzeit und gibt Inneres heraus.
 *
 * Der Worker ist ein ESM-Modul mit genau einem Default-Export; die Funktionen
 * darunter sind nicht exportiert. Hier wird der Export abgeschnitten und ein
 * return angehaengt — gepruft wird die ausgelieferte Datei selbst.
 */
const fs = require("node:fs");
const path = require("node:path");

const WORKER = path.join(__dirname, "..", "src", "worker.js");

function ladeWorker(namen) {
  const roh = fs.readFileSync(WORKER, "utf8");
  const src = roh.replace(/export default[\s\S]*?\n};\n/, "");
  if (src === roh) throw new Error("Default-Export nicht gefunden — Helfer anpassen");

  const raus = namen
    .map((n) => `  try { o[${JSON.stringify(n)}] = ${n}; } catch(e) {}`)
    .join("\n");
  return new Function("crypto", `${src}\n;var o = {};\n${raus}\nreturn o;`)(globalThis.crypto);
}

/**
 * Eine D1-Attrappe: Zeilen in Arrays, SQL wird nur grob erkannt. Sie muss
 * nicht SQL koennen — nur das beantworten, was der Worker fragt.
 */
function db(daten) {
  const people = daten.people || [];
  const entries = daten.entries || [];
  const settings = daten.settings || [];
  const protokoll = [];

  return {
    protokoll,
    settings,
    prepare(sql) {
      const s = sql.replace(/\s+/g, " ").trim();
      let werte = [];
      const api = {
        bind(...a) { werte = a; return api; },
        async first(spalte) {
          protokoll.push({ sql: s, werte });
          if (/COUNT\(\*\) AS n FROM people/.test(s)) {
            return spalte === "n" ? people.length : { n: people.length };
          }
          if (/FROM people WHERE id = \?/.test(s)) {
            return people.some((p) => p.id === werte[0]) ? { 1: 1 } : null;
          }
          return null;
        },
        async all() {
          protokoll.push({ sql: s, werte });
          if (/FROM people/.test(s)) return { results: people };
          if (/FROM entries/.test(s)) return { results: entries };
          if (/FROM settings/.test(s)) return { results: settings };
          return { results: [] };
        },
        async run() {
          protokoll.push({ sql: s, werte });
          if (/^INSERT INTO settings/.test(s)) {
            const [person_id, key, value, ab, updated_at] = werte;
            const da = settings.find((x) => x.person_id === person_id && x.key === key);
            if (da) Object.assign(da, { value, ab, updated_at });
            else settings.push({ person_id, key, value, ab, updated_at });
            return { meta: { changes: 1 } };
          }
          if (/^DELETE FROM settings/.test(s)) {
            const [person_id, key] = werte;
            const i = settings.findIndex((x) => x.person_id === person_id && x.key === key);
            if (i >= 0) settings.splice(i, 1);
            return { meta: { changes: i >= 0 ? 1 : 0 } };
          }
          if (/^INSERT INTO people/.test(s)) {
            const grenze = /COUNT\(\*\) FROM people\) < (\d+)/.exec(s);
            if (grenze && people.length >= +grenze[1]) return { meta: { changes: 0 } };
            people.push({ id: werte[0], name: werte[1], created_at: werte[2] });
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 1 } };
        },
      };
      return api;
    },
  };
}

module.exports = { ladeWorker, db, WORKER };
