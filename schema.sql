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
