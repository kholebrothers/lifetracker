# Vier-Wochen-Kur

Gemeinsamer Tages-Tracker. Ein Link, mehrere Leute, kein Login: Beim ersten
Öffnen wählt man seinen Namen, der bleibt auf dem Gerät gespeichert.

## Wer den Link hat, ist drin

Es gibt keine Anmeldung, und zwar mit Absicht: die App ist für einen
Freundeskreis gedacht, nicht für die Öffentlichkeit. Praktisch heißt das, wer
die Adresse kennt, kann alles lesen und **als jede Person schreiben** — der
Server prüft beim Eintragen nur, ob es die Person überhaupt gibt, nicht, ob du
sie bist. Der Name im Gerät ist eine Bequemlichkeit, keine Absicherung.

Wer das nicht will, braucht echte Authentifizierung davor (Cloudflare Access
oder ein geteiltes Geheimnis im Worker). Solange die nicht da ist: den Link
nicht öffentlich streuen.

## Aufbau

- `public/` — die Seite (HTML, CSS, JS), wird als statische Datei ausgeliefert
- `public/cat-pixel.js` — die Katze als Pixelbild; jedes Einzelbild wird
  gerechnet, nicht geladen (aus einer Silhouette entsteht die Kontur nach Regel)
- `public/cat-welt.js` — ihre Bewegung: sie liest Karten- und Zeilenkanten als
  Wege und laeuft, springt und klettert daran entlang
- `src/worker.js` — die API (`/api/state`, `/api/person`, `/api/entry`)
- `schema.sql` — die drei Tabellen in D1 (Cloudflares SQLite)
- `public/fonts/` — Fraunces und Karla als eigene Kopie, siehe unten
- `tools/schriften-holen.sh` — holt sie neu, wenn sich die Schnitte ändern
- `public/sw.js`, `public/manifest.webmanifest` — Homescreen und Offline-Start
- `tools/icons-bauen.js` — malt die App-Symbole (reines Node, keine Bibliothek)

## Lokal starten

    npm install
    npm run db:local     # Tabellen in der lokalen DB anlegen
    npm run dev          # http://localhost:8787

## Veröffentlichen

    npx wrangler login                  # einmalig, öffnet den Browser
    npx wrangler d1 create kur          # database_id in wrangler.jsonc eintragen
    npm run db:remote                   # Tabellen anlegen — auch bei jedem Update
    npm run deploy

`schema.sql` ist so geschrieben, dass es mehrfach laufen darf: alles ist
`CREATE TABLE IF NOT EXISTS`, und die einmalige Übernahme alter Einstellungen
ist `INSERT OR IGNORE`. Vor einem `npm run deploy` also ruhig `db:remote`
mitlaufen lassen — sonst fehlt der App eine Tabelle, die der Worker abfragt.

Danach läuft die App unter `https://vier-wochen-kur.<dein-name>.workers.dev`.

## Einstellungen liegen woanders

Häkchen, Notizen und Messwerte stehen in `entries`, unter dem Tag, zu dem sie
gehören. `/api/state` liefert davon 90 Tage — für eine Heatmap reicht das.

Was dauerhaft gilt, steht dagegen in `settings`: das Startdatum, die eigenen
Favoriten, die Wenn-dann-Pläne und die Unterschrift. Je Person und Schlüssel ein
Wert plus `ab` — der Tag, ab dem er gilt. Diese Tabelle wird ohne Datumsgrenze
gelesen; sonst wäre nach zwei „Nochmal"-Runden das Startdatum weg und die Kur
fiele auf den fest eingebauten Termin zurück.

Die Favoriten liegen unter dem Schlüssel `minimum` — sie waren einmal eins.
Damals hielt nur eine der drei gewählten Kleinigkeiten den Tag; wer acht andere
Dinge tat, bekam trotzdem „Gestern war frei" zu lesen. Heute zählt jedes
Häkchen, und die Auswahl sortiert nur noch nach oben. Der Schlüssel heißt
weiter `minimum`, damit die vorhandenen Zeilen ohne Wanderung passen.

## Was automatisch mitläuft

Neben den Häkchen misst die App selbst, wann sie offen war: Zeit in der App,
Anzahl der Öffnungen, erste und letzte Minute des Tages. Das landet als
Eintrag `app` in derselben Tabelle, zählt aber bei keinem Zähler mit.

Die Nacht wird nicht gerechnet, sondern gemessen: der Client merkt sich in
`localStorage`, wann er zuletzt wach war, und trägt eine Pause zwischen drei
und vierzehn Stunden als Offline-Zeit ein. Nur wenn die fehlt, fällt die
Anzeige auf den Umweg zurück — letztes Öffnen am Vortag bis erstes an diesem.

## Schriften

Fraunces und Karla liegen unter `public/fonts/` und werden vom eigenen Server
ausgeliefert. Vorher holte `index.html` sie direkt bei Google — damit geht bei
jedem Aufruf die IP-Adresse der Besucherin an einen Dritten, in Deutschland
der bekannte Stolperstein (LG München I, 3 O 17493/20). Nebenbei fallen zwei
`preconnect`-Roundtrips weg.

Beides sind Variable Fonts: eine Datei je Familie und Subset (nur Latein)
deckt alle Gewichte ab, zusammen 164 KB. Neu holen mit
`tools/schriften-holen.sh`, danach die `unicode-range`-Angaben in
`public/fonts.css` gegen die Antwort von Google prüfen.

## Die Katze

Sie taut über die vier Wochen auf, wie ihre Sätze auch (die haben je ein
`ab`). `spielstufe()` in `app.js` rechnet den Kurtag in eine Stufe um:

| ab Tag | was dazukommt |
| --- | --- |
| 1 | sitzen, laufen, dösen, verstecken, um die Ecke linsen |
| 4 | sie entdeckt ihren Schwanz und schaut ihm nach |
| 10 | sie fängt ihn manchmal, knetet, macht Sätze — und bekommt rote Wangen |
| 18 | sie legt sich vor dir auf den Rücken, Streicheln gibt Herzchen |

Die Stufe hängt als Klasse `spiel-0` … `spiel-3` am `#cat`; was daran sichtbar
ist, steht im CSS, die Szenen dazu im JS. Am gezeichneten Bild ändert die Stufe
nur bei den Sitzposen etwas: Wangen ab Stufe 2, dazu ein schnellerer und
weiterer Schwanzschlag und häufigeres Blinzeln. Laufen, Springen und Klettern
sehen in jeder Stufe gleich aus.

### Sie erscheint und verschwindet nie aus dem Nichts

Das ist eine Regel, keine Feinheit. Wer das Bild verlässt oder betritt, tut das
sichtbar — entweder über den Rand oder hinter eine Karte:

- **Über den Rand.** `abgang(x, y, ms, ziel)` läuft erst hinaus und wechselt die
  Pose erst beim Ankommen. Vorher wurde die Zielpose sofort gesetzt, und beim
  „nur der Schwanz schaut raus" rutschte ein körperloser Schwanz quer durch die
  Häkchen.
- **Hinter eine Karte.** `hinterKarte()` setzt `katz-verdeckt` an den `body` —
  nicht an die Karte. `render()` ersetzt das ganze `innerHTML`; eine Klasse an
  der Karte wäre beim nächsten Poll weg und die Katze stünde plötzlich wieder
  obenauf. Solange die Klasse gilt, liegen **alle** Karten vor ihr, auch die,
  die erst der nächste Render anlegt.
- **Kein `opacity`.** Es gibt kein `is-hide` und kein `catpop` mehr. Wer wieder
  eins einführt, bricht die Regel — `test/verschwinden.test.js` schlägt an.
- **Die Übergabe an `KatzeWelt` versetzt sie nicht.** `manuell(false)` lässt sie
  am Rand hereinlaufen, wenn sie draußen steht, und auf die Kante springen, wenn
  sie daneben steht. Früher zog das erste Bild sie hart auf die nächste
  Kartenkante — gemessen ein Satz von x=-33 auf x=584.

### Sie klettert nur dorthin, wo etwas ist

Dieselbe Regel, nur senkrecht. Eine Wand wird erst zum Weg, wenn zwei Dinge
stimmen:

- **Die Wand steht auf ihrer eigenen Kante.** Sonst lief sie waagerecht durch
  die Luft dorthin — gemessen ein Marsch von x=141 bis x=400 auf einer Kante,
  die bei x=200 endete.
- **Am Fuß der Wand liegt eine Kante.** Nach oben ist das die Oberkante der
  Karte selbst, nach unten muss eine andere dort liegen (`kanteBei()`). Findet
  sich keine, klettert sie nicht. Vorher bekam sie in beiden Fällen die
  Oberkante zugewiesen: nach dem Abstieg stand sie unten im Nichts und wurde im
  nächsten Bild hinaufgerissen — 300 Pixel in einem einzigen Bild.

Die Zielhöhe steht nicht als Zahl im Schritt, sondern wird bei jedem Bild aus
der Zielkante gelesen; `messen()` bindet die Kanten beim Scrollen neu.
`test/klettern.test.js` hält beides fest.

### Zoomies sind Rennen, keine Sätze

Sie zog früher drei beliebige Kanten aus dem ganzen Fenster und sprang hin —
Sätze über die halbe Seite, also genau das Teleportieren, das `cat-welt.js`
abschaffen sollte. Jetzt rennt sie in der schon gezeichneten Pose `chase` von
Kantenende zu Kantenende, mit kurzen Hüpfern auf Nachbarkanten dazwischen.

Beide Schrittarten (`rennen`, `huepf`) entscheiden **erst beim Ausführen**,
wohin es geht. Ein im Voraus ausgerechnetes Ziel wäre nach dem ersten Hüpfer
falsch: sie stünde auf einer anderen Kante und liefe dem Ende der alten
hinterher.

### Sie spielt mit der Seite, ändert dabei aber nichts

Drei Szenen fassen echte Elemente an: ans Kästchen tippen, an einer Karte
reiben, ein Heatmap-Kästchen anschubsen. Sie liegen im selben Topf wie die
Szenen mit dem eigenen Schwanz. Bewegt wird ausschließlich das Bild über eine
CSS-Animation — **kein Haken, kein Wert, kein Klick**. `test/spielen.test.js`
hält das fest, indem es die Liste der abgeschickten POSTs leer erwartet.

Findet sie kein passendes Element im Bild, wird es die Szene mit dem eigenen
Schwanz statt eines Spiels ins Leere.

## Bewegung

Die App richtet sich bewusst **nicht** nach „Bewegung reduzieren". Auf dem
iPhone meldet Safari diese Einstellung nämlich auch im Stromsparmodus — ein
halbleerer Akku ließ die Katze einfrieren, ohne dass jemand eine
Bedienungshilfe angefasst hatte. Katze, Konfetti und Effekte laufen deshalb
immer.

Wer das zurückdrehen will, führt `calm()` wieder ein (Abfrage auf
`prefers-reduced-motion`) und hängt die Effekte daran; `test/bewegung.test.js`
schlägt dann an und will angepasst werden.

## Auf dem Homescreen

`manifest.webmanifest` und `public/sw.js` machen die Seite installierbar. Der
Service Worker geht für alles zuerst ans Netz und fällt nur auf seinen Vorrat
zurück, wenn keins da ist — eine neue Fassung ist damit beim nächsten Öffnen
da, nicht beim übernächsten. Ausgenommen sind `fonts/` und `icons/`: die
ändern sich praktisch nie und kommen direkt aus dem Vorrat.

**`/api/` fasst er nie an.** Das sind Tagebücher, keine Statik. Was ohne Netz
verlorenginge, fängt die Warteschlange in `app.js` ab — nicht der Cache.

Ändert sich die Dateiliste in `sw.js`, die Zahl in `VORRAT` hochzählen; dann
wird beim nächsten Start alles Alte weggeräumt. Symbole neu malen mit
`node tools/icons-bauen.js`.

## Tests

    npm test

Läuft mit `node --test`, ohne weitere Abhängigkeit. Die Helfer in `test/`
laden die ausgelieferten Dateien selbst (`app.js` mit einer DOM-Attrappe,
`worker.js` ohne Cloudflare-Laufzeit), statt eine Kopie zu pflegen.

## Die Gewohnheiten ändern

Alles steht oben in `public/app.js` in `GROUPS` und `SELBST`. Ein Eintrag ist
entweder ein Häkchen (nichts weiter angeben), ein Zähler
(`type:"count", target:2`) oder ein Wochenziel (`type:"weekly", target:2`).
Die API nimmt außerdem kleine Mess-Objekte an — die braucht der Tracker.
Nach dem Ändern `npm run deploy` — alte Häkchen bleiben erhalten, solange die
`id` gleich bleibt.
