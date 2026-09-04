# Audit — Vier-Wochen-Kur

Stand: 2026-09-03 · geprüft: `src/worker.js`, `public/app.js`, `public/style.css`,
`public/cat-pixel.js`, `public/cat-welt.js`, `public/index.html`, `schema.sql`,
`wrangler.jsonc`

Behobene Punkte sind aus diesem Dokument entfernt; was hier steht, ist offen.
Der Durchgang selbst steht im Git-Verlauf — ein Commit je Punkt, von
`Die Fehlermeldung sagt jetzt, woran es lag` bis
`Zwei Indizes, und Namen nur einmal`.

Alle 🔴 🟠 🟡 🔵 🟣 ⚪ Punkte des ursprünglichen Berichts sind umgesetzt.
Was bleibt, sind bewusste Entscheidungen und ein Rest.

---

## Durchgang vom 03.09.2026

Fünf Commits, `Der Haken landet auf heute` bis `Sie versteckt sich hinter
Karten und spielt mit der Seite`. Die Reihenfolge lohnt sich zu kennen, weil
zwei der Befunde einander ähnlich sahen und doch verschiedene Ursachen hatten.

**Der Haken landete auf gestern.** `viewDate` stand nur beim Laden fest. Eine
PWA auf dem Homescreen überlebt die Nacht: am Morgen zeigte sie noch gestern,
und weil jedes Schreiben auf `viewDate` geht, landete der Haken dort. Behoben —
der gezeigte Tag folgt jetzt dem Datum, solange niemand über die Heatmap bewusst
einen älteren gewählt hat.

**Das war aber nicht der gemeldete Fehler.** Gemeldet war „die Serie springt
morgens nicht von 5 auf 6". Ursache dafür war das Minimum: `dabei()` sah nur die
drei gewählten Kleinigkeiten an, und wer an einem Tag acht andere Dinge tat,
bekam „Gestern war frei" zu lesen. In den echten Daten traf das drei der
letzten sieben Tage. Beide Fehler waren echt; der zweite war der, der weh tat.
**Lehre:** ein Screenshot der echten Daten hätte die Diagnose in einem Schritt
entschieden, das Lesen des Codes führte auf die falsche Fährte.

**Die Katze verlor ihren Körper.** Beim „nur der Schwanz schaut raus" wurde die
Zielpose gesetzt, während die Katze noch 1100 ms lang sichtbar an den Rand
glitt. Im Browser nachgestellt: `tailonly` begann bei x=129, mitten im Text.

Danach zwei Regeln, die jetzt gelten und im README stehen: sie erscheint und
verschwindet nie aus dem Nichts, und ihre Spielszenen ändern keine Daten.

---

## Zweiter Durchgang am Bewegungsblatt, 03.09.2026

`public/cat-welt.js`. Drei Befunde, alle derselben Sorte: die Regel „nie aus
dem Nichts" war waagerecht durchgesetzt, senkrecht nicht.

**Der Abstieg endete mit einem Ruck nach oben.** `streunen()` hängte nach dem
Klettern immer `{t:"ziel", kante: oben}` an — die Oberkante der Karte, auch
wenn sie gerade nach *unten* geklettert war. Am Fuß der Wand angekommen, wurde
sie im nächsten Bild wieder hinaufgezogen. Im Attrappen-Aufbau gemessen: y=420
auf y=120, 300 Pixel in einem Bild. Behoben — die Landekante wird beim Planen
bestimmt (`kanteBei()`), und wenn unten keine liegt, klettert sie nicht.

**Der Weg zur Wand ging durch die Luft.** Der Kletterzweig nahm jede Wand
innerhalb von 340 px und ließ sie einfach hinlaufen, ohne zu prüfen, ob ihre
eigene Kante so weit reicht. Gemessen: von x=141 bis x=400 auf y=200, auf einer
Kante, die bei x=200 endete. Behoben — die Wand muss auf ihrer Kante stehen.

**Die Zoomies waren Teleportieren mit Zwischenbildern.** Drei beliebige Kanten
aus dem ganzen Fenster, Sprung hin. Jetzt rennt sie in der Pose `chase`, die
`cat-pixel.js` längst zeichnete und die die Welt nie benutzt hat.

**Lehre:** die drei Fehler lagen alle darin, dass ein Ziel *im Voraus* als Zahl
oder Objekt festgehalten wurde und die Welt sich danach änderte. Die neuen
Schrittarten `rennen` und `huepf` entscheiden erst beim Ausführen; der
Kletterschritt liest seine Zielhöhe bei jedem Bild aus der Kante.

Was nicht bestätigt wurde: der Verdacht, ein Scroll mitten im Sprung versetze
sie. Gemessen 4,1 px — das Nachbinden in `messen()` fängt es ab. Nicht angefasst.

`test/klettern.test.js` hält alle drei fest; der Attrappen-Lader liegt jetzt in
`test/welt-laden.js` und wird auch von `test/verschwinden.test.js` benutzt.

---

## Durchgang durch alle Animationen, 03.09.2026

Jede Pose einzeln gerendert und über 12 s abgetastet, dazu ein Mitschnitt aus
dem laufenden Betrieb: welche Klasse hängt am `#cat`, welche Pose wird im
selben Bild gezeichnet. Fünf Befunde, alle behoben.

**Eine Ruhepose war nicht zu sehen, wenn die Welt lief.** Beim Zeichnen gewinnt
`weltPose || aktPose`. Von 93 Bildern mit `is-purr` zeigten 21 wirklich das
Schnurren; der Rest lief, sprang oder duckte sich, während die CSS-Animation
darauf pulsierte. Behoben mit `HALTEN` in `pose()` — **anhalten statt warten**,
weil Streicheln sofort beantwortet werden muss. Dabei ist `anhalten()` in
`cat-welt.js` sprungsicher geworden: mitten im Flug den Plan wegzunehmen hätte
sie in der Luft stehen lassen und im nächsten Bild auf die Kante gerissen.

**`loaf` war eingefroren.** Drei verschiedene Einzelbilder in zwölf Sekunden,
gegen 21 bei `roll` und `purr` — `gelegt:true` schaltet den gewedelten Schwanz
ab, `augen:"schlitz"` das Blinzeln, und `atmung` fehlte. Der liegende Schwanz
hat jetzt drei Fassungen und zuckt; dazu `atmung:2`. Neu: 1,4 → 2,8 Wechsel je
Sekunde über die beiden Regler.

**Klettern hatte drei Bilder für die längste Bewegung.** `KANTE.griff` hatte
vier Phasen, davon `[10,16]` zweimal. Sechs verschiedene Griffe jetzt, dazu
blinzelt sie an der Wand. Ein Abstieg dauert gemessen gut vier Sekunden — das
war die stillste lange Bewegung.

**`@keyframes catwalk` lief nie.** Die Regel hing an `#cat.is-walk`, und
`pose("walk")` gibt es nirgends; im Mitschnitt über 659 Bilder kam `is-walk`
kein einziges Mal vor. Gelöscht statt angeschlossen: der Beintakt liegt bei
0,39 s (aus `v/24`), die CSS-Dauer bei 0,34 s — angeschlossen hätte das eine
sichtbare Schwebung gegeben, kein Wippen.

**`wedeln:0.4` an `chase` war tote Angabe.** Der Lauf-Zweig liest `wedeln`
nicht, das gilt nur beim Sitzen. (`schnell:2.4` dagegen ist live und greift in
der Schwanzjagd-Szene.)

### Dazu zwei Regler statt einem

Die Kurstufe war bisher der einzige Regler. Neu daneben der **Schwung** aus
`doneCount` des Tages. Und die Stufe zeigt sich jetzt auch am Körper: sie
wächst um 8 % je Stufe und bekommt Halsband, Wangen, Anhänger. Details im
README.

**Lehre aus dem Nachmessen:** „verschiedene Einzelbilder" ist das falsche Maß
für Lebendigkeit. Mit 5 Hz abgetastet sank die Zahl, als der Schwanz schneller
wedelte — reines Aliasing. Was zählt, ist die Änderungsrate bei 60 Hz. Beide
Maße stehen jetzt in `test/bild-laden.js`, mit dem Unterschied im Kommentar.

**Was nicht bestätigt wurde:** `pounce`, `hop` und `luft` liefern je nur ein
Einzelbild. Das ist Absicht — die Bewegung kommt aus dem CSS beziehungsweise
aus der Flugbahn. Nicht angefasst.

---

## Bewusst so

**Der Vorsatz nimmt nichts weg.** Die zweite Stufe neben dem Zwangsverbot ist
rein additiv: eine Rückmeldung ist ein Häkchen (`bereit`) wie jedes andere,
`dabei()` wurde nicht angefasst, und das Zwangsverbot bleibt auch während eines
laufenden Vorsatzes in `dailyHabits()`. Damit kann kein Pfad in diesem Feature
einen Tag von „zählt" auf „zählt nicht" drehen — der erste Test in
`test/vorsatz.test.js` vergleicht genau das. Naheliegend wäre gewesen, den
Freifahrtschein während eines Vorsatzes wegzunehmen; das wurde verworfen, weil
es Strafe wäre statt Unterstützung. Siehe README, „Der Vorsatz".

**Die Favoriten sind keine Bedingung mehr.** Sie hießen einmal „Minimum" und
entschieden allein, ob ein Tag zählt. Heute hält **jedes** Häkchen den Tag; die
Auswahl sortiert nur noch nach oben. Der Schlüssel in `settings` heißt weiter
`minimum`, damit die vorhandenen Zeilen ohne Wanderung passen — wer den Namen
angleichen will, braucht eine Migration und gewinnt nichts.

**Die Katze fasst nur das Bild an.** Ihre Spielszenen bewegen echte Elemente,
setzen aber keinen Haken und lösen keinen Klick aus. Das ist eine Zusage an den
Nutzer, kein Zufall: `test/spielen.test.js` erwartet die Liste der POSTs leer.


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

**Falsch einsortierte Häkchen aus der Zeit vor dem 03.09.2026.** Jedes Häkchen,
das in einer über Mitternacht offen gebliebenen Sitzung gesetzt wurde, steht auf
dem Vortag. Die Zeilen sind echt und stehen so in `entries`. Seit die Favoriten
keine Bedingung mehr sind, ist der Schaden klein — ein Tag, der durch ein
verrutschtes Häkchen zählt, ist immer noch ein Tag, an dem etwas passiert ist.
Wer es geradeziehen will, muss von Hand entscheiden, welcher Eintrag wohin
gehört; automatisch geht das nicht, weil die Uhrzeit nicht mitgeschrieben wird.

**Kein Remote.** Dieses Repository liegt ausschließlich auf dem Rechner des
Nutzers; `git remote -v` ist leer. Ein Plattenschaden kostet die gesamte
Historie. Das ist der offene Punkt mit dem größten Schadenspotenzial und der
kleinsten Mühe.
