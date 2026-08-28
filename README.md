# Vier-Wochen-Kur

Gemeinsamer Tages-Tracker. Ein Link, mehrere Leute, kein Login: Beim ersten
Öffnen wählt man seinen Namen, der bleibt auf dem Gerät gespeichert.

- `public/` — die Seite (HTML, CSS, JS), wird als statische Datei ausgeliefert
- `src/worker.js` — die API (`/api/state`, `/api/person`, `/api/entry`)
- `schema.sql` — die zwei Tabellen in D1 (Cloudflares SQLite)

## Lokal starten

    npm install
    npm run db:local     # Tabellen in der lokalen DB anlegen
    npm run dev          # http://localhost:8787

## Veröffentlichen

    npx wrangler login                  # einmalig, öffnet den Browser
    npx wrangler d1 create kur          # database_id in wrangler.jsonc eintragen
    npm run db:remote                   # Tabellen in der echten DB anlegen
    npm run deploy

Danach läuft die App unter `https://vier-wochen-kur.<dein-name>.workers.dev`.

## Was automatisch mitläuft

Neben den Häkchen misst die App selbst, wann sie offen war: Zeit in der App,
Anzahl der Öffnungen, erste und letzte Minute des Tages. Das landet als
Eintrag `app` in derselben Tabelle, zählt aber bei keinem Zähler mit.

Die Nacht wird nicht gerechnet, sondern gemessen: der Client merkt sich in
`localStorage`, wann er zuletzt wach war, und trägt eine Pause zwischen drei
und vierzehn Stunden als Offline-Zeit ein. Nur wenn die fehlt, fällt die
Anzeige auf den Umweg zurück — letztes Öffnen am Vortag bis erstes an diesem.

## Die Gewohnheiten ändern

Alles steht oben in `public/app.js` in `GROUPS` und `SELBST`. Ein Eintrag ist
entweder ein Häkchen (nichts weiter angeben), ein Zähler
(`type:"count", target:2`) oder ein Wochenziel (`type:"weekly", target:2`).
Die API nimmt außerdem kleine Mess-Objekte an — die braucht der Tracker.
Nach dem Ändern `npm run deploy` — alte Häkchen bleiben erhalten, solange die
`id` gleich bleibt.
