/**
 * Vier-Wochen-Kur — API.
 *
 * Statische Dateien liefert die Assets-Bindung von selbst aus; dieser Worker
 * bekommt nur, was darunter nicht passt: /api/*.
 */

const DAYS_BACK = 90;
const MAX_PEOPLE = 20;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404 });
    }
    try {
      if (url.pathname === "/api/state" && request.method === "GET") {
        return await stateAntwort(env.DB, request.headers.get("if-none-match"));
      }
      if (url.pathname === "/api/person" && request.method === "POST") {
        return json(await addPerson(env.DB, await request.json()));
      }
      if (url.pathname === "/api/entry" && request.method === "POST") {
        return json(await putEntry(env.DB, await request.json()));
      }
      if (url.pathname === "/api/setting" && request.method === "POST") {
        return json(await putSetting(env.DB, await request.json()));
      }
    } catch (err) {
      const status = err && err.status ? err.status : 500;
      return json({ error: err && err.message ? err.message : "Fehler" }, status);
    }
    return json({ error: "Unbekannter Endpunkt" }, 404);
  },
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function bad(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

/* ------------------------------------------------------------------ */
/* Lesen                                                               */
/* ------------------------------------------------------------------ */

/**
 * Der Client fragt alle fuenfzehn Sekunden — und bekam jedes Mal das komplette
 * 90-Tage-Protokoll aller Personen zurueck, auch wenn sich nichts geruehrt
 * hatte. Das ist praktisch der gesamte Traffic dieser App.
 *
 * Das ETag haengt am tatsaechlichen Inhalt, nicht an Zaehlern oder einem
 * MAX(updated_at): Loeschungen, das taegliche Weiterruecken des 90-Tage-
 * Fensters und alles andere sind damit von selbst mit drin. Ein verpasster
 * Wechsel waere schlimmer als die Ersparnis wert ist.
 */
async function stateAntwort(db, ifNoneMatch) {
  const body = JSON.stringify(await readState(db));
  const etag = await etagVon(body);
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    etag,
  };
  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(body, { status: 200, headers });
}

async function etagVon(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const hex = [...new Uint8Array(digest)]
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `"${hex}"`;
}

async function readState(db) {
  const since = isoDaysAgo(DAYS_BACK);
  const [people, entries, settings] = await Promise.all([
    db.prepare("SELECT id, name, created_at FROM people ORDER BY created_at").all(),
    db
      .prepare("SELECT date, person_id, habit, value FROM entries WHERE date >= ?")
      .bind(since)
      .all(),
    // Ohne Datumsgrenze: Einstellungen verfallen nicht.
    db.prepare("SELECT person_id, key, value, ab FROM settings").all(),
  ]);

  const log = {};
  for (const row of entries.results) {
    let wert;
    // Eine einzige unlesbare Zeile darf nicht den ganzen Endpunkt umlegen —
    // dann waere die App fuer alle tot, statt fuer einen Eintrag.
    try {
      wert = JSON.parse(row.value);
    } catch (err) {
      continue;
    }
    if (!log[row.date]) log[row.date] = {};
    if (!log[row.date][row.person_id]) log[row.date][row.person_id] = {};
    log[row.date][row.person_id][row.habit] = wert;
  }
  const einstellungen = {};
  for (const row of settings.results) {
    let wert;
    try {
      wert = JSON.parse(row.value);
    } catch (err) {
      continue;
    }
    if (!einstellungen[row.person_id]) einstellungen[row.person_id] = {};
    einstellungen[row.person_id][row.key] = { wert, ab: row.ab };
  }
  return { people: people.results, log, settings: einstellungen };
}

/* ------------------------------------------------------------------ */
/* Schreiben                                                           */
/* ------------------------------------------------------------------ */
async function addPerson(db, body) {
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 24) : "";
  if (!name) throw bad("Name fehlt");

  // Zaehlen und Einfuegen in einer einzigen Anweisung: zwischen ein getrenntes
  // COUNT und den INSERT passt sonst ein zweiter Request, der die Grenze
  // gemeinsam mit diesem hier ueberschreitet.
  const id = "p" + crypto.randomUUID().slice(0, 8);
  let res;
  try {
    res = await db
      .prepare(
        `INSERT INTO people (id, name, created_at)
         SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM people) < ${MAX_PEOPLE}`
      )
      .bind(id, name, Date.now())
      .run();
  } catch (err) {
    // Der Name ist eindeutig (NOCASE). Das ist keine Panne, sondern eine
    // Auskunft — und die gehoert lesbar zurueck, nicht als 500.
    if (/unique|constraint/i.test((err && err.message) || "")) {
      throw bad("Den Namen gibt es schon");
    }
    throw err;
  }
  if (!res || !res.meta || !res.meta.changes) throw bad("Zu viele Personen");
  return { id, name };
}

async function putEntry(db, body) {
  const date = body?.date;
  const person = body?.person;
  const habit = body?.habit;
  const value = body?.value === undefined ? null : body.value;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw bad("Datum ungültig");
  if (!/^p[a-z0-9]{1,16}$/.test(person || "")) throw bad("Person ungültig");
  if (!/^[a-z0-9-]{1,32}$/.test(habit || "")) throw bad("Eintrag ungültig");
  // Der Server rechnet in UTC, die Leute leben in Berlin: nach Mitternacht
  // ist ihr Datum dem UTC-Datum voraus. Ein Tag Spielraum fängt das ab.
  if (date > isoDaysAgo(-1)) throw bad("Datum liegt in der Zukunft");

  const known = await db.prepare("SELECT 1 FROM people WHERE id = ?").bind(person).first();
  if (!known) throw bad("Person gibt es nicht", 404);

  // Leer heisst weg: null, false, 0, aber auch die leere Liste und ein Text,
  // von dem nach dem Trimmen nichts uebrig bleibt. Der Client behandelt beides
  // schon lokal als Loeschung — der Server muss es genauso sehen, sonst
  // scheitert das Abwaehlen des letzten Eintrags mit einem 400.
  if (leer(value)) {
    await db
      .prepare("DELETE FROM entries WHERE date = ? AND person_id = ? AND habit = ?")
      .bind(date, person, habit)
      .run();
    return { ok: true, deleted: true };
  }

  const stored = normalize(value);
  await db
    .prepare(
      `INSERT INTO entries (date, person_id, habit, value, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (date, person_id, habit)
       DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    )
    .bind(date, person, habit, JSON.stringify(stored), Date.now())
    .run();
  return { ok: true };
}

/**
 * Einstellungen: Startdatum, Favoriten, Wenn-dann-Plaene, Unterschrift und der
 * Vorsatz fuer morgen. Der Vorsatz kann kein Tageseintrag sein: putEntry
 * verbietet die Zukunft, und "morgen" ist genau die.
 * Anders als Tageseintraege haben sie kein Datum, unter dem sie liegen,
 * sondern ein "ab" — den Tag, ab dem sie gelten.
 */
async function putSetting(db, body) {
  const person = body?.person;
  const key = body?.key;
  const ab = body?.ab;
  const value = body?.value === undefined ? null : body.value;

  if (!/^p[a-z0-9]{1,16}$/.test(person || "")) throw bad("Person ungültig");
  if (!/^[a-z0-9-]{1,32}$/.test(key || "")) throw bad("Einstellung ungültig");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ab || "")) throw bad("Datum ungültig");

  const known = await db.prepare("SELECT 1 FROM people WHERE id = ?").bind(person).first();
  if (!known) throw bad("Person gibt es nicht", 404);

  if (leer(value)) {
    await db
      .prepare("DELETE FROM settings WHERE person_id = ? AND key = ?")
      .bind(person, key)
      .run();
    return { ok: true, deleted: true };
  }

  const stored = normalize(value);
  await db
    .prepare(
      `INSERT INTO settings (person_id, key, value, ab, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (person_id, key)
       DO UPDATE SET value = excluded.value, ab = excluded.ab,
                     updated_at = excluded.updated_at`
    )
    .bind(person, key, JSON.stringify(stored), ab, Date.now())
    .run();
  return { ok: true };
}

/** Zaehlt als "weg" — siehe putEntry. */
function leer(value) {
  if (value === null || value === false || value === 0) return true;
  if (Array.isArray(value)) return !value.length;
  if (typeof value === "string") return !value.trim();
  return false;
}

/**
 * Erlaubt sind: true, eine kleine Zahl, eine Liste kleiner Zahlen, ein kurzer
 * Text — für Wenn-dann-Pläne, die Tagesnotiz und das eigene Minimum — oder ein
 * kleines Mess-Objekt, das der automatische Tracker schreibt.
 */
function normalize(value) {
  if (value === true) return true;
  if (typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 99) {
    return value;
  }
  if (Array.isArray(value)) {
    // Erst messen, dann filtern: sonst laeuft ein Millionen-Element-Array
    // komplett durch, bevor irgendwer merkt, dass es zu lang ist.
    if (value.length > 64) throw bad("Zu viele Werte");
    const list = value.filter((n) => Number.isInteger(n) && n >= 0 && n < 64);
    if (!list.length) throw bad("Leere Liste");
    return [...new Set(list)].sort((a, b) => a - b);
  }
  if (typeof value === "string") {
    const text = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 280);
    if (!text) throw bad("Leerer Text");
    return text;
  }
  if (value && typeof value === "object") {
    const keys = Object.keys(value);
    if (!keys.length || keys.length > 8) throw bad("Objekt hat die falsche Größe");
    const out = {};
    for (const k of keys) {
      if (!/^[a-z]{1,4}$/.test(k)) throw bad("Schlüssel ungültig");
      const n = value[k];
      if (!Number.isInteger(n) || n < 0 || n > 100000) throw bad("Messwert ungültig");
      out[k] = n;
    }
    return out;
  }
  throw bad("Wert ungültig");
}

function isoDaysAgo(days) {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().slice(0, 10);
}
