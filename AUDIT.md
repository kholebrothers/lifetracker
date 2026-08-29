# Audit — Vier-Wochen-Kur

Stand: 2026-08-29 · geprüft: `src/worker.js`, `public/app.js`, `public/style.css`,
`public/index.html`, `schema.sql`, `wrangler.jsonc`

Behobene Punkte sind aus diesem Dokument entfernt; was hier steht, ist offen.

Kein XSS gefunden — `esc()` ist konsequent, alles übrige Dynamische geht über
`textContent`. Die gefundenen Logikfehler stecken in vier Funktionen:
`normalize()`, `dayNumber()`, `settingAb()` und `habitById()`.

---

## 🔴 Echte Bugs

### 1. Tote Katzenzeile

`KATZE.leer` hat eine Zeile mit `wenn: c.p === "spaet"`, aber `phase()` liefert
nur `nacht | morgen | tag | abend`. Die Zeile kann nie erscheinen. Entweder
`"nacht"` daraus machen oder streichen.

### 2. Unschlossene `<div class="card">`

`abschlussHtml` und der Leer-Zweig von `minimumHtml` öffnen
`<div class="card …">`, schließen aber nur `</section>`. Der Parser repariert
das still, die Struktur weicht aber von allen anderen Karten ab — anfällig,
sobald jemand CSS auf Geschwisterebene anfasst.

---

## 🟠 Verhalten & Robustheit

**3. Fehlermeldung lügt.** `save()`s `.catch` zeigt immer „Verbindung weg" —
auch bei 400/404 vom Server. Die eigentliche Ursache (Bugs 1 und 2) war dadurch
unsichtbar. Response lesen und `body.error` zeigen.

**4. Einstellungen verfallen nach 90 Tagen.** `settingAb` schaut `HEAT_DAYS`
zurück, und `readState` liefert ohnehin nur 90 Tage. Minimum, Wenn-dann-Pläne
und vor allem `start` verschwinden danach lautlos — nach zwei „Nochmal"-Runden
fällt die Kur auf `START = "2026-08-28"` zurück. Einstellungen gehören in eine
eigene Tabelle (oder auf ein festes Pseudodatum), nicht ins Tagesprotokoll.

**5. Tracker-Schreibvorgänge zählen nicht in `pending`.** `tracker.schreiben`
benutzt rohes `fetch`, der Poll blockiert also nicht — die „Automatisch
gemessen"-Karte springt zwischendurch auf einen bis zu 5 Minuten alten Stand
zurück.

**6. `localStorage`-Müll.** `kur.stups.<datum>` legt pro Tag einen Schlüssel an
und räumt nie auf.

**7. Keine Offline-Warteschlange.** Ein Häkchen bei schlechtem Netz ist
verloren — lokal gesetzt, nie gespeichert, beim nächsten Poll weg. Für einen
Tracker, der auch mal im Wald angetippt wird, wäre eine kleine Retry-Queue in
`localStorage` der größte einzelne Zuverlässigkeitsgewinn.

**8. `activePeople`-Fallback ist irreführend.** `list.length ? list :
state.people` — für Tage vor der ersten Person zählt plötzlich jeder mit, was
die Heatmap historisch verfälscht.

**9. Kommentar/Code weichen ab.** „danach viertelstuendlich geprueft" bei
`setInterval(nachtModus, 300000)` — das sind 5 Minuten.

**10. `save2` ist ein reines Alias** für `save`. Weg damit.

**11. `zing` überschreibt seinen eigenen Parameter** `extra` mit
`var extra = Math.floor(k*3)`. Funktioniert durch Hoisting, liest sich aber wie
ein Bug. Umbenennen.

---

## 🟡 Performance

Ein `render()` ist deutlich teurer, als es aussieht — und läuft alle 15 Sekunden.

Die Kette ist `dabei()` → `minimumAb()` → `settingAb()`, und **`settingAb`
schleift jedes Mal bis zu 91 Tage durch das Log**. Damit kostet ein einziges
`dabei()` ~91 Lookups. Darüber:

| Aufruf | grob |
| --- | --- |
| `personStreak` | 400 × 91 ≈ 36 000 |
| `bestStreak` | 90 × 91 ≈ 8 000 |
| `bestTeamStreak` | 90 × N × 91 ≈ 25 000 (N=3) |
| `heatmap` (91 Zellen × `teamRatio` + `doneCount` im `title`) | ≈ 35 000 |
| `rueckblickHtml` (`daysSince` je Habit) | 7 × 30 × 90 ≈ 19 000 |

Zusammen leicht **>150 000 Operationen pro Render**, plus `dailyHabits()`, das
bei jedem Aufruf die Arrays neu baut. Auf einem älteren Handy sind das spürbare
Ruckler alle 15 s.

Zwei kleine Änderungen bringen fast alles:

1. `settingAb` und `minimumAb` pro Render cachen (Cache invalidieren, wenn
   `state.log` ersetzt oder `applyLocal` gerufen wird). Das allein nimmt den
   Faktor 91 raus.
2. `dailyHabits()` einmal berechnen und als Konstante halten.

**Gemessen nach der Umstellung** (3 Personen, 90 Tage Log, ein Render-Durchlauf):

```
get()-Aufrufe pro Render
  ohne Cache: 61.340
  mit  Cache: 20.471   → Faktor 3,0×
```

Der Rest steckt jetzt fast vollständig in `doneCount`, das die Heatmap für jeden
der 91 Tooltips je Person einmal aufruft (~17 000 Lookups). Wer weiter will:
den `title` erst beim Hovern berechnen oder `doneCount` je Tag memoisieren.

Serverseitig: `/api/state` liefert alle 15 s das komplette 90-Tage-Protokoll
aller Personen (bis zu ~63 000 Zeilen) ohne ETag. Ein `If-None-Match` gegen
`MAX(updated_at)` oder ein `?since=`-Parameter spart fast den gesamten Traffic.

---

## 🔵 Sicherheit & API

- **Keine Authentifizierung, per Design.** Wer den Link hat, kann als *jede*
  Person schreiben (`putEntry` prüft nur, ob die id existiert). Für den
  Freundeskreis okay — sollte aber im README stehen, damit es eine bewusste
  Entscheidung bleibt und nicht später überrascht.
- **`normalize` filtert Arrays vor der Längenprüfung.** `if (list.length > 64)`
  steht nach dem `filter`; ein 1-Mio-Element-Array wird erst komplett
  durchlaufen. Prüfung auf `value.length` vorziehen.
- `addPerson` prüft `COUNT` und `INSERT` nicht atomar (`MAX_PEOPLE` umgehbar bei
  parallelen Requests). Praktisch irrelevant.
- `JSON.parse(row.value)` in `readState` ist ungeschützt — eine kaputte Zeile
  legt den ganzen Endpunkt lahm. Ein `try/catch` mit `continue` kostet nichts.

---

## 🟣 Zugänglichkeit

- **Verschachtelte interaktive Elemente:** der Plan-Griff
  (`span[role=button][tabindex=0]`) liegt *in* der Zeile, die selbst
  `role="button"` ist (`rowHtml`). Klick-Routing funktioniert, aber Screenreader
  stolpern. Den Griff aus dem Button-Container herausziehen.
- **Heatmap-Zellen sind Buttons ohne Namen** — nur `title`. `aria-label` mit
  Datum + Stand ergänzen.
- **`title` funktioniert auf Touch nicht** — die Ketten-Punkte und die
  Nacht-Balken haben ihre einzige Erklärung dort.
- Die Selbst-Rad-Chips brauchen `aria-pressed`.

---

## ⚪ Projektebene

- **Google Fonts wird direkt von Google geladen.** Bei deutschen Nutzern ist das
  der bekannte DSGVO-Stolperstein (LG München). Fraunces und Karla selbst hosten
  unter `public/fonts/` — spart nebenbei zwei `preconnect`-Roundtrips.
- **Kein `manifest.json`, kein Service Worker.** Für einen Tracker, den man
  täglich vom Homescreen antippt, wäre beides wenig Arbeit und würde Punkt 12
  (Offline) gleich mit erschlagen. `apple-mobile-web-app-capable` ist inzwischen
  zugunsten von `mobile-web-app-capable` deprecated.
- **Keine Tests, kein Lint.** Für `normalize()`, `dayNumber()`, `nacht()` und
  `dabei()` — die vier Funktionen, in denen alle gefundenen Logikfehler stecken —
  wären ein Dutzend reine Unit-Tests ohne Framework-Aufwand machbar und hätten
  Bug 1, 2 und 5 gefunden.
- `entries` hat keinen Index auf `person_id`, `people` keinen Unique auf `name`.
  Bei dieser Größe egal, aber billig zu haben.

---

## Reihenfolge

1. Fehlermeldung ehrlich machen (3) — deckt künftige Serverfehler überhaupt erst auf
2. Kleinkram am Weg räumen: 1, 2, 9, 10, 11
3. `doneCount` in den Heatmap-Tooltips (Performance)
4. Zugänglichkeit: verschachtelte Buttons, `aria-label`, `aria-pressed`
5. Einstellungen aus dem Tagesprotokoll holen (4) — die einzige echte Umbaumaßnahme
6. Offline-Warteschlange (7) und Service Worker, falls die App aufs Homescreen soll
