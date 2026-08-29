CREATE TABLE IF NOT EXISTS people (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS entries (
  date       TEXT NOT NULL,
  person_id  TEXT NOT NULL,
  habit      TEXT NOT NULL,
  value      TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (date, person_id, habit)
);

CREATE INDEX IF NOT EXISTS entries_by_date ON entries (date);

-- Einstellungen gehoeren nicht ins Tagesprotokoll. Dort standen sie unter dem
-- Tag, an dem sie zuletzt geaendert wurden, und verschwanden mit ihm, sobald
-- /api/state nur noch 90 Tage zurueckreichte: Minimum, Wenn-dann-Plaene und
-- vor allem das Startdatum. Danach fiel die Kur auf den fest eingebauten
-- Termin zurueck. "ab" ist der Tag, ab dem die Einstellung gilt.
CREATE TABLE IF NOT EXISTS settings (
  person_id  TEXT NOT NULL,
  key        TEXT NOT NULL,
  value      TEXT NOT NULL,
  ab         TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (person_id, key)
);

-- Einmalige Uebernahme des Bestands. Je Person und Schluessel gilt der
-- juengste Eintrag; die alten Zeilen bleiben im Protokoll stehen, damit
-- nichts verloren geht, werden aber nicht mehr gelesen.
INSERT OR IGNORE INTO settings (person_id, key, value, ab, updated_at)
SELECT e.person_id, e.habit, e.value, e.date, e.updated_at
  FROM entries e
 WHERE (e.habit IN ('start', 'minimum', 'pledge') OR e.habit LIKE 'plan-%')
   AND e.date = (SELECT MAX(e2.date) FROM entries e2
                  WHERE e2.person_id = e.person_id AND e2.habit = e.habit);

-- Nach Person zu suchen kam bisher ohne Index aus: bei drei Leuten egal,
-- aber billig zu haben.
CREATE INDEX IF NOT EXISTS entries_by_person ON entries (person_id);

-- Namen sind in dieser App die Identitaet — zweimal "Kim" waere in der Liste,
-- in der Heatmap und beim Zuwinken nicht auseinanderzuhalten. NOCASE, damit
-- auch "kim" nicht durchrutscht.
--
-- ACHTUNG bei Bestandsdaten: gibt es bereits zwei gleiche Namen, schlaegt
-- diese Zeile fehl und db:remote bricht ab. Dann erst umbenennen:
--   npx wrangler d1 execute kur --remote \
--     --command "UPDATE people SET name = name || ' 2' WHERE id = '<die-id>'"
CREATE UNIQUE INDEX IF NOT EXISTS people_by_name ON people (name COLLATE NOCASE);
