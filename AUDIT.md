# Audit — Vier-Wochen-Kur

Stand: 2026-08-29 · geprüft: `src/worker.js`, `public/app.js`, `public/style.css`,
`public/index.html`, `schema.sql`, `wrangler.jsonc`

Behobene Punkte sind aus diesem Dokument entfernt; was hier steht, ist offen.
Der Durchgang selbst steht im Git-Verlauf — ein Commit je Punkt, von
`Die Fehlermeldung sagt jetzt, woran es lag` bis
`Zwei Indizes, und Namen nur einmal`.

Alle 🔴 🟠 🟡 🔵 🟣 ⚪ Punkte des ursprünglichen Berichts sind umgesetzt.
Was bleibt, sind drei bewusste Entscheidungen und ein Rest.

---

## Bewusst so

**Keine Authentifizierung.** Wer den Link hat, kann als jede Person schreiben.
Für einen Freundeskreis in Ordnung, für alles andere nicht — steht jetzt im
README, damit es eine Entscheidung bleibt und keine Überraschung wird. Wer sie
zurücknehmen will, braucht Cloudflare Access oder ein geteiltes Geheimnis im
Worker.

**Der Service Worker geht zuerst ans Netz.** Anders herum war es einmal —
Vorrat zuerst, Erneuerung im Hintergrund — und dann kam eine geänderte `app.js`
erst beim übernächsten Aufruf an. Das ist beim Entwickeln aufgefallen und
wurde umgestellt. Kosten: eine Netzanfrage je Datei, wenn online. `fonts/` und
`icons/` bleiben beim Vorrat, die ändern sich nicht.

**„Bewegung reduzieren" wird ignoriert.** Auf dem iPhone meldet Safari die
Einstellung auch im Stromsparmodus; die Katze saß dann nur noch da. Die App
animiert jetzt immer. Der Preis: wer die Bedienungshilfe wirklich braucht,
bekommt sie hier nicht — bewusst so entschieden, nachdem es zur Sprache kam.

**Die Messwerte des Trackers gehen nicht durch die Warteschlange.** Sie werden
laufend neu erhoben; ein nachgereichter alter Stand dürfte einen neueren nicht
überschreiben. Häkchen und Einstellungen warten, Messungen nicht.

---

## Rest

**Die alten Einstellungs-Zeilen stehen noch in `entries`.** `schema.sql` hat sie
nach `settings` kopiert, nicht verschoben — damit nichts verlorengeht, falls die
Übernahme daneben liegt. Gelesen werden sie nicht mehr. Der Filter in
`othersHtml`, der `minimum`, `start`, `pledge` und `plan-*` beim Zählen
überspringt, wird nur wegen dieser Reste noch gebraucht.

Wenn der neue Stand ein paar Wochen gehalten hat, kann beides weg:

    npx wrangler d1 execute kur --remote --command \
      "DELETE FROM entries WHERE habit IN ('start','minimum','pledge') OR habit LIKE 'plan-%'"

Danach den Filter in `othersHtml` vereinfachen — `app` und `notiz` und `stups`
bleiben, die gehören wirklich ins Tagesprotokoll.
