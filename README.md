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
Favoriten, die Wenn-dann-Pläne, die selbst angelegten Kleinigkeiten und die
Unterschrift. Je Person und Schlüssel ein
Wert plus `ab` — der Tag, ab dem er gilt. Diese Tabelle wird ohne Datumsgrenze
gelesen; sonst wäre nach zwei „Nochmal"-Runden das Startdatum weg und die Kur
fiele auf den fest eingebauten Termin zurück.

Die Favoriten liegen unter dem Schlüssel `minimum` — sie waren einmal eins.
Damals hielt nur eine der drei gewählten Kleinigkeiten den Tag; wer acht andere
Dinge tat, bekam trotzdem „Gestern war frei" zu lesen. Heute zählt jedes
Häkchen, und die Auswahl sortiert nur noch nach oben. Der Schlüssel heißt
weiter `minimum`, damit die vorhandenen Zeilen ohne Wanderung passen.

### Was nur das Gerät weiß

Daneben gibt es einen dritten Ort, der nie zum Server geht: den
`localStorage`. Dort steht, wer an diesem Telefon angemeldet ist, welcher Ort
zuletzt offen stand, welche Effekte schon vorkamen,
wie oft die Katze gestreichelt wurde — und die Warteschlange der Häkchen, die
offline gesetzt wurden.

Der Speicher kann jederzeit werfen (privates Fenster, voller Speicher,
gesperrte Seitendaten). Deshalb geht **jeder** Zugriff durch vier Funktionen,
die nie werfen: `hol`, `merk`, `vergiss`, `holJson`. Fällt der Speicher aus,
liest die App ihre Standardwerte und schreibt ins Leere; sie läuft dann ohne
Gedächtnis weiter. Das ist in Ordnung — nichts davon ist ein Nutzdatum.

## Der Vorsatz

Eine Karte im Kopf, **zwei Stufen**, ein Regler darunter. Der Regler steht
immer da, in jeder Tageszeit und ab dem ersten Tag. Er ist keine
Aufforderung: ein Regler auf Stufe 0 fragt nichts.

| Stufe | heißt | was in der Karte steht |
| --- | --- | --- |
| **0** | Nichts muss | der Check-in: ein Häkchen, irgendeins, und der Tag zählt |
| **1** | Vorsatz | eine Sache, für so viele Tage, wie du wählst |

Es waren drei: „Ein Tag" und „Mehrere Tage" standen nebeneinander und
entschieden **dasselbe** — ob ich mir etwas vornehme. Sie unterschieden sich
nur in einer Zahl, und die wurde zwei Zeilen tiefer im Bogen ohnehin noch
einmal gewählt. Ein Vorsatz über drei Tage ist kein anderes Verfahren als
einer über einen; er ist länger. Also ein Knopf, und die Länge steht da, wo
alle anderen Einzelheiten stehen: im Bogen.

Die Farbe folgt der Stufe. Stufe 0 ist beerenfarben — sie ist das Herz dieser
App, nicht ihre Vorstufe. Auf Stufe 1 wird es salbeigrün, die Farbe der
gesetzten Haken.

Gespeichert wird er als Einstellung `vorsatz` mit dem Wert `<habit>,<tage>`;
das vorhandene `ab` trägt den ersten Tag, für den er gilt. Ein Tageseintrag
könnte das nicht — die API verbietet Einträge in der Zukunft, und ein Vorsatz
für morgen ist genau das.

### Vier Zustände, alle gerechnet

Gespeichert ist nur die Verabredung; wie es um sie steht, rechnet jeder
Render aus dem Log:

Auf **jeder** Stufe steht eine Sache, die man antippen kann: auf Stufe 0 der
Check-in, auf Stufe 1 der Vorsatz selbst — als dieselbe Zeile wie überall
sonst in der App, mit Haken, Takt und Wenn-dann-Satz darunter. Er stand eine
Weile nur als Name in fetter Schrift da (außer im Zustand `läuft`); man sah
ihn und musste zum Abhaken in den Tag hinunterscrollen. Eine Karte, die eine
Sache nennt und sie nicht anfassen lässt, ist ein Aushang, kein Eintrag.

Ein Vorsatz, der ab morgen gilt, lässt sich heute trotzdem antippen: er ist
eine ganz gewöhnliche Kleinigkeit, und der Tag zählt sie wie jede andere. Nur
*für den Vorsatz* zählt sie erst ab morgen.

| Zustand | wann | was die Karte anbietet |
| --- | --- | --- |
| `morgen` | gesetzt, gilt ab morgen | die Zeile, Wenn-dann-Satz schreiben, etwas anderes wählen |

| `laeuft` | heute ist er dran | die Zeile zum Abhaken — oder „Aufschreiben"; die Kopfzeile sagt „Tag 2 von 3" |
| `erfuellt` | die vorgenommenen Tage stehen | die Zeile, nochmal, einen mehr, oder etwas anderes |
| `verfallen` | ein Tag verging ohne Haken **und** ohne Zeile | die Zeile, nochmal morgen |

**Auslaufen lässt ihn das Schweigen, nicht das Nichtschaffen.** Wer schreibt,
nimmt ihn mit in den nächsten Tag. Das ist die ganze Idee: Bereitschaft
genügt. Der Rückmeldebogen hat vier Fragen, keine davon Pflicht; steht auch
nur ein Satz darin, setzt er `bereit` — **ein** Häkchen, nicht vier, damit der
Tag einmal zählt und nicht viermal.

Keiner dieser Wege kann einen Tag entwerten. `dabei()` wird nicht angefasst,
es kommt nur ein Häkchen dazu. Das ist der ganze Unterschied zum verworfenen
„Minimum", das als unbefristete, unsichtbare Bedingung über allen Tagen lag.

### Die Leiter

Länger als `vorsatz-best + 1` Tage geht nie — man kommt immer genau **einen
Schritt** weiter als das, was schon stand. Freigespielt wird am Haken, nicht
am Kalender: `vorsatzFreispielen()` hängt an `change()`, nicht am Rendern. Ein
Blick auf die Karte schaltet nichts frei.

Die Leiter greift an **einer** Stelle: der Tageswahl im Bogen. Vorher waren es
zwei — ein verschlossener Knopf „Mehrere Tage 🔒" *und* eine gekappte Liste im
Bogen, die dasselbe sagten. Am Anfang, wenn nur ein Tag möglich ist, fällt die
Tageswahl ganz weg; an ihrer Stelle steht die Auskunft, die vorher das Schloss
trug: *„Ein Tag für den Anfang. Längere gehen auf, sobald einer wirklich
gestanden hat."*

### Vorsatz und Favorit sind zwei Dinge

Sie wurden einmal zusammengelegt, weil beide „das, was ich mir vorgenommen
habe" bedeuteten — der Vorsatz war vier Wochen lang ganz ausgebaut. Der
Unterschied ist aber genau der, um den es hier geht:

- Ein **Favorit** ist eine Sortierung. Er sagt: *das steht oben.*
- Ein **Vorsatz** ist eine Festlegung. Er sagt: *das nehme ich mir vor, für
  so viele Tage, ab dann* — und danach fragt er nach.

Ohne ihn lag zwischen der Unterschrift an Tag 1 und dem Häkchen an Tag 16
nichts, worauf man sich festlegt. In der Zeit ohne ihn wurde nichts gelöscht:
`vorsatz`, `plan-*`, `vorsatz-best`, `bereit` und `v-*` standen unberührt im
Log, und deshalb findet der zurückgebaute Vorsatz seinen alten Stand wieder
vor. `test/alte-daten.test.js` hält das fest, `test/vorsatz.test.js` den Rest.

### Der Wenn-dann-Satz

An jeder Zeile hängt ein kleiner Griff (`+`, mit Satz `✎`). Dahinter steht ein
Satz mit Ankerpunkt: *„Nach dem Zähneputzen …"*, *„Sobald der Kaffee durch
ist …"*. Konkrete Vorsätze dieser Form werden nachweislich deutlich häufiger
umgesetzt als Vorsätze ohne Ankerpunkt. Er steht als Einstellung
`plan-<habit>` und ersetzt in der Zeile den Hinweistext.

## Die Kette

Unter der Karte liegt eine Reihe Punkte über deren ganze Breite: ein Punkt je
Tag, voll für „dabei gewesen". **Heute steht vorn**, dahinter geht es zurück in
die Vergangenheit. Sie zeigte einmal die letzten sieben Tage — eine Gewohnheit
aus dem Kalender, kein Argument. Daneben stand die Strähne („8 Tage dabei")
und zählte weiter, als die Kette schon aufhörte: zwei Zahlen zum selben Lauf,
die sich widersprachen.

Die Kette deckt den Lauf jetzt immer ganz ab und rastet dabei auf der
Fibonacci-Leiter ein: **5, 8, 13, 21, 34**. Sie wächst nicht Tag für Tag,
sondern springt eine Stufe, sobald der Lauf die alte sprengt. Die leeren
Punkte am Ende sind kein Versäumnis, sondern der Weg bis zur nächsten Stufe
— am Tag nach einem Sprung ist fast ein Drittel der Reihe leer, und das ist
Absicht.

Die Richtung war lange andersherum: heute ganz rechts, am anderen Ende von
allem, was sonst über heute spricht — der Zahl links, der Zeile daneben. Wer
nachsehen wollte, ob der Haken von eben angekommen ist, musste erst ans Ende
der Reihe schauen. Und weil die Reihe bei 21 oder 34 Punkten umbrach, rutschte
heute in die zweite Zeile, an eine Stelle, die nach Anfang aussah.

**Die Kette bricht nicht mehr um.** Sie hat eine eigene Zeile über die ganze
Karte, und statt in eine zerrupfte zweite Zeile zu fallen, schrumpfen die
Punkte mit: sie teilen sich die Breite, und der Abstand dazwischen ist ein
Anteil davon statt eines festen Werts — sonst fräßen bei 34 Punkten die Lücken
die Punkte auf. Nach oben sind sie gedeckelt, damit eine kurze Kette nicht zu
Klötzen aufgeblasen wird; sie bleibt dann links stehen und wächst mit dem Lauf
nach rechts. `test/kette-faengt-bei-heute-an.test.js` hält die Richtung fest.

**34 ist eine Stufe über den 28 Tagen der Kur.** Die Kur passt damit ganz
hinein, und die letzte Stufe überlebt ihr Ende. Darüber hinaus übernimmt die
Heatmap mit ihren 90 Tagen; die Kette soll nicht deren Arbeit machen.

Einen einzelnen Leertag überspringt `kettenFenster()` genauso wie
`personStreak()` — sonst wären die beiden wieder verschiedener Meinung. Er
bleibt aber als leerer Punkt mitten in der Reihe stehen, statt die Kette
stillschweigend abzuschneiden. Genau das war vorher unsichtbar und ließ die
zwei Zahlen auseinanderlaufen. Die Zahl neben der Tageszeile („8 von 8
Tagen") und das Label für den Screenreader nennen dasselbe Fenster.

## Der Wochenrückblick

Ab Kurtag 7 steht unter dem Tag eine Karte, die zählt, ohne zu bewerten. Sie
nannte einmal drei Sätze und eine Zahl — und sieben volle Tage lasen sich
darin wie sieben gleiche Tage, obwohl einer neun Kleinigkeiten hatte und ein
anderer eine.

Dazu kam jetzt, was nur die Woche weiß und der einzelne Tag nicht:

- **die Form der Woche** — ein Balken je Tag, hoch wie die Zahl der
  Kleinigkeiten. Den Maßstab gibt der höchste Tag: die Woche vergleicht sich
  mit sich selbst, nicht mit einem Soll. Ein stiller Tag bleibt als flacher,
  neutraler Strich stehen — er gehört dazu, er war nur still.
- **die Woche davor** als zweite Zahl neben der ersten. Kein Pfeil, kein
  Delta, keine Farbe: nur, was war.
- **was zum ersten Mal überhaupt dastand.** In der ersten Kurwoche ist alles
  neu — dann sagt die Zeile nichts und fällt weg (ab vier Premieren).
- **der eigene Satz.** Die Notiz mit dem meisten drin kommt als Zitat zurück,
  mit ihrem Datum. Sie verschwand sonst im Log.
- **Hingeschaut, statt es zu schaffen** — an wie vielen Tagen der zweite Weg
  des Vorsatzes den Tag getragen hat.
- **die Spanne der Nächte** neben ihrem Schnitt, wenn sie weit genug
  auseinanderliegen.

Jede Zeile fällt weg, wenn es sie nicht gibt: eine leise Woche bekommt eine
kurze Karte, keine Karte voller Nullen. Die Balken benutzen dieselben Klassen
wie die Nächte-Balken weiter unten — zwei Balkenreihen auf einer Seite dürfen
nicht zwei Sprachen sprechen; nur die Farbe ist die eigene, wie bei der Kette.

Namen sind hier Sätze, wenn sie im Tagesbogen stehen müssen („Kein Anspruch.
Kein Erwartungsdruck. Nichts erreichen müssen."). Mitten in einer
Rückblickzeile sprengen sie die Zeile, deshalb gibt es daneben ein kurzes
`kurz` — die `id` und der lange Name bleiben, wie sie sind.

## Der Kopf

Titelzeile, Lauf und Vorsatz standen einmal als drei Blöcke untereinander —
und stehen heute wieder als eine Fläche zusammen:
drei Ränder, drei Schatten, drei Abstände für eine einzige Aussage — wo stehst
du gerade. Sie sind jetzt **eine Fläche mit drei Zeilen** darin:

    Kur  TAG 18/28                              (K)
    ────────────────────────────────────────────────────
     9    Der Tag zählt.
    Tage  2 Kleinigkeiten — alles weitere ist Zugabe.
    dabei
    ●●●●●●●●●○○○○           9 von 13 Tagen
    ────────────────────────────────────────────────────
    AB MORGEN
    ( Nichts muss )  ( Vorsatz )
    ☑ Du bist da.                      🕯 Feiertag

Der Kopf **klebt dafür nicht mehr oben** — dazu ist er zu hoch geworden. Beim
Scrollen bleibt stattdessen die Ortsleiste stehen, und die ist auch das
Einzige, was man unterwegs braucht.

Der Satz zum Tag und die Markierungen standen eine Weile mit darin. Dort waren
sie die beiden **untersten** von acht Blöcken — und die beiden **lautesten**:
ein großes Eingabefeld und zwei gefüllte Chips, ganz unten, wo der Blick schon
müde ist. Sie sind auch keine Kopfsache: man schreibt abends, nicht beim
Aufmachen. Sie stehen jetzt am Fuß des Tages, unter „Wie war der Tag?".

**Drei Serifenauftritte, keine zwei gleich groß** — Wortmarke (17 px), Lauf
(34 px), Tagessatz (19 px). Der Name des Vorsatzes war eine Zeit lang ein
vierter, in 17 px Fraunces direkt unter dem Tagessatz. Er spricht jetzt Karla:
er nennt eine Kleinigkeit, und Kleinigkeiten heißen in dieser App überall
Karla.

### Die Reiter im Kopf gab es nur kurz

Unter dem Lauf standen eine Zeit lang drei Pillen — **Ich bin da · Favoriten ·
Gern** —, und sie steuerten, was darunter steht. Zwölf Pixel tiefer stand die
Ortsleiste. **Zwei Umschaltleisten übereinander**, beide gleich aussehend,
beide umschaltend, und keine sagte, wofür sie zuständig ist.

Schlimmer noch: die obere war die unwichtigere. „Favoriten" führte zu zwei
Zeilen, „Gern" an den meisten Tagen zu dem Satz *„Nichts angefangen, was noch
wartet. Im Tag liegt alles, was es gibt."* — ein Menüpunkt, dessen Inhalt
darin bestand, woanders hinzuschicken. Darunter kamen dann 26 Zeilen in
genau derselben Form wie die zwei oben.

Der Fehler war nicht die Leiste, es war der Kopf. **„Ich bin da" ist kein Ort
wie „Favoriten" und „Gern"** — es ist das, was man täglich *tut*: ein Knopf,
ein Satz, eine Markierung. Die anderen beiden sind Listen. Eine Handlung, die
man jeden Tag macht, gehört hinter keinen Reiter; und sobald sie davorsteht
statt darin, braucht der Kopf überhaupt kein Menü mehr.

Also: die Listen sind nach unten zu den anderen Listen gezogen. Im Kopf steht
seitdem wieder der Vorsatz mit seinem Stufenregler, und auf Stufe 0 ist das
der Check-in.

Der Regler ist **kein** Widerspruch zu dem, was hier gerade stand: er wählt
keinen Ort, er stellt etwas ein — `fein`, nicht `haupt`. Es gibt weiterhin
**genau eine Navigationsleiste auf der Seite**, und das ist geprüft. An alten
Tagen gibt es den Regler nicht: dort steht, was war.

### Was nachgemessen dabei herauskam

Er wirkte mächtig, und das war er: **431 px, 52 % eines Telefonschirms**, bevor
irgendein Inhalt anfing. Nachgezählt stand darin die Zahl **9 fünfmal** — als
Flamme oben, als große Zahl, im Satz („9 am Stück"), als Fensterzählung („9 von
13 Tagen") und als gemeinsamer Lauf („🤝 9 gemeinsam"), wobei die letzte eine
*andere* Neun war. Dazu vier Serifengrößen übereinander.

Gestrichen wurde, was doppelt dastand:

- **die Flamme in der Titelzeile** — dieselbe Zahl, die zwei Zentimeter tiefer
  groß steht;
- **„9 am Stück" im Tagessatz** — der Satz sagt jetzt, was der Tag ist, die
  Zahl daneben, wie lange das schon so geht;
- **die zwei Chips** (gemeinsamer Lauf, Selbst-Rad) — beide stehen anderswo
  vollständig;
- **das Wort „VORSATZ"** über drei Knöpfen, die schon selbst sagen, worum es
  geht. Die Zeile steht nur noch da, wenn sie einen Zustand trägt („Tag 2 von
  3", „ab morgen", „gehalten");
- **das Credo** („Kein Anspruch …") verschwindet, sobald eingecheckt ist — es
  hat dann getan, wofür es da war.

**„9 von 13 Tagen"** blieb, wanderte aber an die Kette: es ist deren
Bildunterschrift, nicht eine dritte Zahl im Textblock.

Typografisch gibt es jetzt genau drei Serifenauftritte, keine zwei gleich groß:
die Wortmarke (17 px) nennt die App, der Lauf (34 px) die Zahl, der Tagessatz
(19 px) den Stand. Alles andere ist Karla. Ergebnis: **368 → 344 px, 41 %**.

Auf der Personenwahl und vor der Unterschrift bleibt der Kopf die Titelzeile
allein: Lauf und Reiter gibt es dort noch nicht.

## Die Wahlzeile

Eine Reihe Knöpfe, einer ist an. Davon gab es drei Bauarten, die dasselbe
taten und sich in nichts einig waren: die Orte oben, der Stufenregler im
Vorsatz, die Segmente im Vorsatzbogen und beim Anlegen. Wer zwei davon
untereinander sah, sah zweimal dasselbe Ding und musste raten, welches wofür
zuständig ist.

Jetzt ist es ein Bauteil (`wahlHtml(act, opts, aktiv, art, label)`) mit zwei
Gewichten:

| `art` | Aussehen | Bedeutung | wo |
| --- | --- | --- | --- |
| `haupt` | gefüllte Schiene, breit, klebend | „hier wechselst du den Ort" | genau einmal auf der Seite |
| `leise` | Umrissknöpfe, dürfen umbrechen | „hier stellst du etwas ein" | der Stufenregler, Ab-wann und Wie-lang im Vorsatzbogen, Tageszeit beim Anlegen |

Sie sehen bewusst **nicht** gleich aus. Eine Schiene ist Navigation, Umrisse
sind eine Einstellung — vorher standen zwei fast identische Reihen
übereinander, und der Unterschied war nur zu erraten.

Von der Sorte `haupt` gibt es genau eine auf der Seite — das ist inzwischen
keine Empfehlung mehr, sondern geprüft (`koerbe-und-eigenes.test.js`).

Wer die Leiste liest und wer sie schreibt, ist dieselbe Liste:
`reiter(key, liste)` nimmt aus dem Gerätespeicher nur einen Wert, der in der
Liste steht, `reiterHtml` zeichnet dieselbe Liste. Eine Ansicht kann damit
nicht verschwinden, ohne dass ihr Speicherwert mitverschwindet.

## Die drei Orte

Die App hatte eine Weile neun Klappbereiche untereinander — Rückblick, Zahlen,
die vier Körbe, „Immer wieder", das Selbst-Rad, „Etwas Neues", die anderen.
Jeder einzelne war richtig; zusammen waren sie eine Ziehharmonika, in der man
erst aufmachen muss, um zu sehen, ob etwas drin ist.

Es gibt deshalb **eine Umschaltleiste mit drei Orten**, direkt über dem Inhalt
und klebend, damit der Wechsel immer einen Daumen weit weg ist. Innerhalb eines
Ortes klappt nichts mehr: alles steht offen da, in denselben Karten wie im Rest
der App.

| Ort | was dort steht | Zahl in der Leiste |
| --- | --- | --- |
| **Der Tag** | was läuft: „Favoriten", „Läuft von allein", „Immer wieder", die anderen | — |
| **Vorrat** | was nicht läuft: „Gern", „Noch nie dran", „Etwas Neues" | wie viel dort wartet |
| **Der Bogen** | eine Seite mit Gefälle: Der Bogen · Was trägt · Abstriche & Kraft · Deine Sätze · Gemeinsam | — |

Der Vorrat war schon einmal ein Ort und wurde eingezogen, als die laufenden
Kleinigkeiten in den Kopf wanderten. Jetzt kommen sie von dort zurück in den
Tag — und der Vorrat ist wieder das, was er immer war: die 23 Zeilen, die man
nicht jeden Tag sehen will, aber jederzeit finden können muss. Angelegt wird
auch dort: **etwas Neues füllt den Vorrat, nicht den Tag.**

Der ganze Kopf — Lauf, Kette, Reiter — steht **über** der Leiste: er gilt an
jedem Ort. Welcher Ort zuletzt offen war, merkt sich das Gerät (`kur.ansicht`).
Beim Wechsel in ein neues Kurviertel steht die App beim ersten Aufmachen einmal
im Rückblick.

## Der Check-in und der freie Tag

Der kleinste mögliche Eintrag ist ein Knopf: **„Ich bin da"** — dahinter steht
weiter der Eintrag `kein-druck`, damit alte Tage und die Zählung nichts
merken. Darunter, freiwillig, **ein Satz**. Er stand einmal als eigene Karte
weit unten zwischen dem Selbst-Rad und den anderen Leuten und wurde
entsprechend selten geschrieben; jetzt hängt er am Check-in. Beides zusammen
ist der kleinste vollständige Eintrag des Tages — und beides einzeln genügt
auch.

### Die Frage

Sie stand erst auf „Wie geht es dir gerade?". Das ist an Tag eins beliebig und
an Tag 28 immer noch beliebig: die Antwort gilt für eine Stunde und ist am
nächsten Morgen nichts mehr wert. Eine Frage, die an **beiden Enden** etwas
taugt, muss sich sammeln lassen — 28 Antworten müssen zusammen etwas ergeben,
das man am Ende lesen will.

> **Was hat dich heute getragen?**

Am ersten Tag zu beantworten, ohne dass irgendetwas vorher passiert sein
müsste — es trägt immer etwas, und sei es der Kaffee. Am letzten Tag stehen
achtundzwanzig Antworten untereinander, die zusammen sagen, was in diesen vier
Wochen wirklich zählte. Kein Stimmungsprotokoll, sondern die Ernte in eigenen
Worten: dieselbe Sprache wie im Rückblick, wo gezählt wird, was getragen hat —
hier steht es ungezählt daneben.

Die Gegenleistung für die Frage ist **„Deine Sätze"** im Rückblick: alle Sätze
der Kur, neu nach alt, mit Datum, ein freier Tag in seiner Farbe. Ohne diese
Seite wäre die Frage an Tag 28 dasselbe wie an Tag eins — man hätte geschrieben
und nie gelesen. Die Abschlusskarte zählt sie und schickt hin.

Daneben steht **🕯 Feiertag** (`feier`). Ein bewusst freier Tag zählt wie jeder
andere Eintrag, die Kette läuft weiter — aber er sieht anders aus: in der
Kette bekommt er seine eigene Farbe (`--feier`), oben steht „Heute ist frei."
statt „Der Tag zählt.", und der Wochenrückblick zählt ihn eigens. Ein leerer
Punkt heißt „da war nichts", und das ist etwas anderes als „da war frei".

Wie `kein-druck` und `bereit` ist er ein ganz gewöhnlicher Tageseintrag, damit
`dabei()` und `doneCount()` keine Sonderregel brauchen. In den Körben taucht er
nicht auf, und in den Zeilen des Wochenrückblicks („am häufigsten", „zum ersten
Mal dabei") auch nicht: er ist keine Kleinigkeit, die man sich vornimmt.

## Die Körbe

Die Kur hatte ihre Kleinigkeiten nach der Tageszeit sortiert: Morgens,
Tagsüber, Abends. Das ist die Ordnung eines Kochbuchs — richtig, wenn man
etwas nachschlagen will, nutzlos, wenn man wissen will, wo man steht.
Fünfundzwanzig Zeilen in drei Kästen sehen alle gleich wichtig aus, und keine
sagt, ob sie läuft.

Sortiert wird deshalb nach der **Rolle, die etwas gerade spielt** — vier Körbe.
Sie heißen im Code so, wie `koerbe()` sie zurückgibt; sichtbar werden sie unter
den Namen der Stelle, an der sie stehen:

| Korb | wer darin liegt | wo er auftaucht |
| --- | --- | --- |
| `fokus` | die Favoriten | Der Tag, „Favoriten" |
| `taeglich` | an ≥ 3 der letzten 14 Tage dagewesen | Der Tag, „Läuft von allein" |
| `waere` | in der Kur schon dagewesen, aber noch nicht eingespielt | Vorrat, „Gern" |
| `nie` | nie dagewesen — ausprobieren oder ausmisten | Vorrat, „Noch nie dran" |

Jede Kleinigkeit liegt in **genau einem** Korb, und sie wandern von allein: was
man dreimal tut, rutscht nach oben — und damit aus dem Vorrat in den Tag. Die
Oberfläche erzählt denselben Weg, den die Kur meint.

Vierzehn Tage sind die Schwelle, weil kürzere Fenster die Liste von Tag zu Tag
flackern lassen — und eine Oberfläche, die jeden Morgen anders aussieht, ist
das Gegenteil von Routine.

Am ersten Tag liegt alles in `nie` — der Tag ist leer, der Vorrat voll, und
die Leiste sagt es mit der Zahl daneben. Das ist kein Mangel, das ist der
Vorrat: man fängt darin an. Deshalb braucht der Anfang keine zweite
Oberfläche.

### Zwei Karten, nicht eine

`fokus` und `taeglich` standen eine Weile als **eine** Karte im Tag, unter der
Überschrift „Favoriten". Das war falsch, und zwar sichtbar falsch: wer nie
Favoriten ausgesucht hatte, las dort trotzdem zwölf Zeilen unter einem Wort,
das eine Auswahl behauptet, die er nie getroffen hat. Die Karte log über ihren
eigenen Inhalt.

| Karte | wer darin steht | leer heißt |
| --- | --- | --- |
| **Favoriten** | `fokus` — was du ausgesucht hast | die Karte bleibt stehen und lädt ein: „Favoriten aussuchen" |
| **Läuft von allein** | `taeglich` — was sich ergeben hat | die Karte fällt weg |

Der Unterschied ist der Kern der Körbe: das eine hast du **entschieden**, das
andere hat sich **ergeben**. Ein Name für beides macht aus dem Ergebnis eine
Behauptung. `koerbe-und-eigenes.test.js` hält das fest.

„Immer wieder" steht daneben im Tag: seine drei Zeilen haben einen Takt und
ein Fenster, und das gehört nicht in eine Sortierung nach Täglichkeit.

### Das Selbst-Rad wurde eine Markierung

Elf Knöpfe standen als eigene Karte im Tag und fragten jeden Abend „Was hast du
heute berührt?". Elf Fragen täglich beantwortet niemand.

Sie sind jetzt die **Einordnung des Tagessatzes**: höchstens zwei Felder, direkt
unter der Zeile, in der steht, was getragen hat. Zugeklappt ist das ein stilles
Wort („einordnen"), aufgeklappt die Liste. Und im Bogen steht unter **„Berührt"**,
was die Kur wirklich genährt hat — eine Markierung allein ist eine Laune,
sechzig ergeben ein Bild. Gespeichert wird weiter unter `selbst`: dieselben
Daten, ein anderer Ort und eine andere Frage.

## Etwas Neues

Die Kur bringt 25 Tageskleinigkeiten mit. Was fehlt, ist das, was nur diese
Person betrifft — und das lässt sich nicht vorher wissen. Im Vorrat, unter „Etwas
Neues", genügen zwei Angaben: wie es heißt, und wann am Tag es dran ist. Alles
andere — Zähler, Takt, Fenster — wäre eine Einstellung zu viel für etwas, das
man in zehn Sekunden anlegen können soll.

Eigene liegen als Einstellung `eigene`: eine JSON-Liste aus `{id, name, when}`,
höchstens zwölf. Kein Tageseintrag, denn sie gelten ab dem Tag, an dem sie
angelegt werden, und dürfen nicht mit dem Log verfallen. Die `id` beginnt mit
`e` und trägt den Anlegezeitpunkt — eindeutig, ohne dass jemand mitzählen muss,
und niemals eine Kollision mit einer eingebauten `id`.

Von da an ist eine eigene Kleinigkeit wie jede andere: sie zählt in
`dailyHabits()`, hält den Tag, kann Favorit werden, bekommt einen
Wenn-dann-Plan und liegt im Korb, in den ihre Häufigkeit sie bringt.

**Gelöscht wird die Kleinigkeit, nicht ihre Vergangenheit.** Alte Häkchen
bleiben im Log stehen, sie tauchen nur nirgends mehr auf. Aus den Favoriten
fliegt sie beim Löschen mit raus — sonst stünde dort eine `id`, die niemand
mehr auflösen kann.

## Der Rückblick

Er war erst ein Band, dann vier Karten untereinander, dann eine Wahlzeile mit
fünf Stücken — und damit die **dritte** waagrechte Menüzeile auf derselben
Seite. Ein drittes Menü ordnet nichts mehr, es ist das Eingeständnis, dass die
Seite nicht sortiert, sondern verwaltet wird.

Sortiert ist sie jetzt nach dem, worum es in dieser Phase der Kur geht: sich
der Ernte bewusst werden, Abstriche machen bei dem, was am Anfang geholfen hat,
und die Kraft in das stecken, was schon trägt. Von oben nach unten wird es
leiser:

| Abschnitt | was er beantwortet |
| --- | --- |
| **Der Bogen** | Wo stehst du? Die vier Viertel, die Woche darin, die Zahlen, dein Satz der Woche |
| **Was trägt** | Was ist die Ernte? Eine Rangliste des laufenden Viertels mit dem Takt daneben |
| **Was kommt** | Der Takt fürs nächste Viertel, was gehen darf, was einen Schubs braucht |
| **Deine Sätze** | Der Verlauf in eigenen Worten |
| **Berührt** | Was die Kur genährt hat — die Markierungen, über die Kur gezählt |
| **Gemeinsam** | Die anderen, ganz unten und ruhig |

Was gemessen wird und niemanden zu einer Entscheidung bringt, steht gar nicht
mehr dort: die Karte „Automatisch · gemessen" ist weg. Gemessen wird weiter,
und die Nächte stehen als eine Zeile im Bogen — weil die zu einer Entscheidung
führen.

**Der Bogen** ist die frühere Wochenkarte, um die vier Viertel erweitert. Zwei
Maßstäbe in einer Karte: der große gibt die Richtung, der kleine den Takt. Vor
Tag 12 gibt es nur den kleinen.

**Was trägt** misst sich am Häufigsten, nicht an einem Soll — es gibt kein
Ziel, nur ein Verhältnis.

**Abstriche & Kraft** sind die beiden Entscheidungen dieser Phase, und sie
stehen in einer Karte, weil sie zusammengehören: man macht Platz, um ihn
woanders zu haben. Je Seite höchstens eine Zeile — drei Vorschläge sind eine
Mängelliste, einer ist eine Einladung. „Fast Routine" nennt, was an zwei der
letzten vierzehn Tage dastand: einmal mehr, und es läuft.

Der Zeitpunkt ist die Mitte — davor liegt zu wenig hinter einem, als dass sich
ein Muster zeigt, danach ändert eine Entscheidung zu wenig. Nach Tag 28 fällt
die Karte weg; dort übernimmt die Abschlusskarte. Die Woche, Gemeinsam und
Automatisch stehen im Rückblick unabhängig davon, vom ersten Tag an.

Es rechnet in **Vierteln der Kur**: vier Blöcke zu sieben Tagen, gezählt ab dem
eigenen Startdatum (`kurPhase`, `phaseVon`, `phaseStand`). Das ist der einzige
Takt, den die 28 Tage von sich aus haben — die Kalenderwoche fällt mitten
hinein, und die Mondphase (`mondPhase`) läuft weiter, wenn die Kur längst
vorbei ist. Sie bleibt der Takt der wiederkehrenden Ziele; wo im Code „Phase"
ohne Mond steht, ist das Kurviertel gemeint.

- **Bisher** — die vier Viertel als Balken, hoch wie die Tage, an denen jemand
  dabei war. Der Maßstab sind die sieben Tage eines Viertels, nicht der beste
  Block: sonst wüchse ein schwaches Viertel neben einem noch schwächeren zur
  vollen Höhe. Ein Viertel, das noch nicht angefangen hat, steht gestrichelt da
  und heißt „steht noch aus" — dieselbe Unterscheidung wie bei der Kette oben.
  Dazu der längste Lauf, wie viele verschiedene Kleinigkeiten überhaupt schon
  dastanden, und die häufigste.
- **Diese Woche** — wo die wiederkehrenden Ziele im laufenden Viertel stehen.
  Ihr eigenes Fenster rollt (drei, sechs oder neun Tage, beim Sport
  Mondphasen) und fällt mit dem Viertel nicht zusammen; hier steht deshalb nur,
  wie oft etwas in diesen sieben Tagen dastand, und daneben die Zahl aus dem
  Ziel als *Takt*, nicht als Soll. Verbindlich bleibt die Zeile im Abschnitt
  „Immer wieder".
- **Ernte** — der Herbst der Kur, siehe unten.

### Die Ernte

Der dritte Abschnitt ist ein Herbst: erst das Eingefahrene, dann das Mitnehmen,
dann ein einziges Loslassen.

- **Getragen hat diese Woche** — die drei häufigsten Kleinigkeiten des
  laufenden Viertels, mit ihrer Zahl. Was nur einmal dastand, fällt weg, sobald
  es etwas gibt, das zweimal dastand; gab es nur Einzelfunde, sind sie die
  Ernte und bleiben stehen.
- **Mitnehmen** — der Takt der wiederkehrenden Ziele für das kommende Viertel,
  mit dessen Tagesspanne in der Überschrift. Im letzten Viertel steht dort
  stattdessen, dass am Ende nichts mehr zu planen ist.
- **Eine Einladung** — genau eine.

Genau eine, und das ist der Punkt: drei Vorschläge nebeneinander sind eine
Liste von Mängeln, einer ist eine Einladung. Welche es ist, entscheidet der
Stand:

| Fall | Satz | Knopf |
| --- | --- | --- |
| ein Favorit hat das Viertel über nicht getragen | „Eine Sache darf fallen" | abwerfen |
| etwas stand in der ganzen Kur noch nie da, und es ist Platz | „Eine Sache darf dazukommen" | aufnehmen |
| dasselbe, aber drei Favoriten sind gewählt | „Eine Sache wartet" | keiner |
| nichts davon | „Nichts drängt auf Veränderung." | keiner |

Abwerfen geht vor Säen — erst Platz machen, dann Neues. Liegen mehrere
Favoriten still, kommt der dran, der am längsten aus dem Blick ist. Beurteilt
wird erst ab dem dritten Tag eines Viertels: an Tag eins liegt alles still, und
dafür soll niemand dastehen müssen. Ein Knopf, der ins Leere führt, wäre
schlimmer als keiner — deshalb steht der vierte Fall ohne einen da.

Angefasst werden dabei ausschließlich die **Favoriten**. Die Kleinigkeit selbst
verschwindet nie: sie steht weiter in ihrer Gruppe und ist jederzeit wieder
anzuhaken. Gespeichert wird in derselben Einstellung wie bisher (`minimum`), es
gibt also keinen zweiten Ort für dieselbe Sache.

### Er zeigt sich einmal von selbst

Beim Wechsel in ein neues Viertel steht die App beim ersten Aufmachen im
Rückblick statt bei Heute — einmal, gemerkt in `localStorage` unter
`kur.rb.<start>.<viertel>`, nicht im Log. Wer weitergeht, ist weiter. Der
Schlüssel hängt am Startdatum, damit „Nochmal vier Wochen" wieder von vorn
anfängt.

Namen, die im Tagesbogen ganze Sätze sind, sprengen mitten in einer
Rückblickzeile die Zeile. Dafür gibt es neben dem Namen ein kurzes `kurz` —
„Etwas Kreatives, 1+ Stunde" heißt in der Aufzählung „Etwas Kreatives". Die
`id` und der lange Name bleiben, wie sie sind.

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

| ab Tag | Stufe | was dazukommt | wie sie aussieht |
| --- | --- | --- | --- |
| 1 | 0 | sitzen, laufen, dösen, verstecken, um die Ecke linsen | klein, nichts um |
| 4 | 1 | sie entdeckt ihren Schwanz und schaut ihm nach | **Halsband**, 8 % größer |
| 10 | 2 | sie fängt ihn manchmal, knetet, macht Sätze | **rote Wangen**, 16 % größer |
| 18 | 3 | sie legt sich vor dir auf den Rücken, Herzchen beim Streicheln | **Anhänger** am Halsband, 24 % größer |

Die Schleife gehört nicht in diese Reihe: die gibt es nach zehn
Streicheleinheiten, egal an welchem Tag. Sie ist verdient, nicht abgesessen.

Das Halsband ist dabei kein Strich. Es lag einmal als sieben gleiche Pixel in
einer festen Zeile — quer über der Kinnzeile, und wenn die Katze beim Ausatmen
den Kopf senkte, deckte es genau die Zeile zu, die sich bewegt hatte. Jetzt
baut `bauHalsband()` es um einen runden Hals: die Kehle hängt ein Pixel tiefer
als die Enden, steht mitsamt dem linken Rand im Schatten (`--cat-c2`), und
dieser tiefste Punkt wandert mit dem Blick. Der Anhänger hängt an der Kehle,
nicht an einer festen Spalte. Gemalt wird der ganze Schmuck — Band, Wangen,
Schleife — mit demselben Atemversatz wie der Kopf, damit er mitgeht statt die
Bewegung zuzumalen.

Die Stufe hängt als Klasse `spiel-0` … `spiel-3` am `#cat`; was daran sichtbar
ist, steht im CSS, die Szenen dazu im JS. Laufen, Springen und Klettern sehen
in jeder Stufe gleich aus — Schmuck sitzt an Kopf und Hals und wird deshalb nur
bei den Sitzposen gemalt.

### Sie wächst, aber ihre Füße bleiben stehen

Gerechnet wird durchgehend in **72 × 56** — das ist die Größe, die `cat-welt.js`
kennt und mit der jede Kante, jeder Sprung und jeder Abgang über den Rand
rechnet. Gewachsen wird ausschließlich im Bild: `app.js` hängt ein
`scale(1 + stufe × 0.08)` an das `transform` des `#cat`, und im CSS steht dazu
`transform-origin: 50% 100%`.

Der Bezugspunkt unten in der Mitte ist der ganze Trick. Er ist genau der
Fußpunkt, mit dem die Welt rechnet — also bleibt er beim Skalieren stehen, und
die Welt muss von der Größe nichts wissen. Ohne ihn würde eine größere Katze
in der Luft hängen oder in der Kante stecken.

Eine Stelle musste trotzdem nachziehen: `treffer()` in `cat-pixel.js`, der Test
fürs Streicheln, nimmt die Pixelgröße jetzt aus dem gemessenen Rechteck
(`r.width / BREIT`) statt aus dem Wert, mit dem gezeichnet wurde. Sonst läge der
antippbare Bereich bei Stufe 3 um ein Viertel daneben.

### Zwei Regler, nicht einer

Die Stufe ist der lange Bogen über vier Wochen. Daneben gibt es den **Schwung**:
wie viele Kleinigkeiten heute schon stehen, `min(1, doneCount / 6)`. Sechs
reichen für volle Fahrt — mehr ändert nichts, sonst wäre ein voller Tag Pflicht
statt Zugabe.

Beide ziehen in dieselbe Richtung, aber unabhängig voneinander:

- im Bild (`cat-pixel.js`): schnellerer und weiterer Schwanzschlag, häufigeres
  Blinzeln, tieferes Atmen, mehr Ohrenzucken
- in der Welt (`cat-welt.js`, `setSchwung()`): sie läuft bis zu 45 % zügiger
  und sitzt bis zu 45 % kürzer herum
- in den Szenen (`app.js`): die Pausen dazwischen schrumpfen um bis zu 40 %

Gemessen an den Bildwechseln je Sekunde beim Sitzen: **14,6/s** am ersten Tag
ohne ein Häkchen, **46,7/s** in Woche vier mit sechs. `test/wachsen.test.js`
hält fest, dass beide Regler wirken.

Beides wird höchstens einmal je Sekunde neu bestimmt (`leben()` in `app.js`) —
`malen()` läuft sechzigmal, und `doneCount()` zählt jedes Häkchen des Tages
durch.

### Eine Ruhepose hält die Welt an

Beim Zeichnen gewinnt die Welt: `pose: weltPose || aktPose`. Das ist richtig,
solange sie unterwegs ist — aber es hieß auch, dass eine Ruhepose gar nicht zu
sehen war, wenn die Welt gerade lief. Wer eine laufende Katze streichelte, sah
kein Schnurren: sie lief weiter und pulsierte nur dabei. Gemessen zeigten von
93 Bildern mit `is-purr` ganze **21** wirklich die Schnurrpose.

`pose()` ruft für die Posen in `HALTEN` deshalb `KatzeWelt.anhalten()`. Nicht
warten, sondern anhalten — Streicheln muss sofort beantwortet werden. `sit`
steht bewusst **nicht** in der Liste: genau damit übergibt die App an die Welt.

`anhalten()` räumt den Plan aber nicht blind weg. Mitten im Sprung oder an der
Wand stünde sie sonst in der Luft und würde im nächsten Bild auf die Kante
gerissen — wieder der Ruck, den es hier nicht geben soll. Der laufende Schritt
kommt zu Ende, samt der `ziel`-Schritte dahinter, die ihr die Kante zuweisen,
auf der sie landet. Der Rest fällt weg. `test/anhalten.test.js`.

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

### Die Wache gegen das Versetztwerden

Zwei Wege blieben trotzdem offen, auf denen sie in einem einzigen Bild
woanders stand. Beide sind jetzt zu, `test/kein-teleport.test.js` misst dafür
den größten Versatz zwischen zwei aufeinanderfolgenden Bildern — **ab der
Stelle, an der sie vorher stand**, denn genau dort steckt der Ruck.

- **Eine Ruhepose räumte ihren Heimweg weg.** `pose()` ruft erst
  `manuell(false)` — die Welt plant den Weg zurück — und danach `anhalten()`,
  das genau diesen Plan wieder wegnimmt. Übrig blieb das harte
  `Z.fy = Z.kante.y` im nächsten Bild: gemessen 180 px von draußen mitten ins
  Bild, ein Sprung ohne Sprung.
- **Die Kante unter ihr wechselte.** Scrollt eine Karte aus dem messbaren
  Bereich, bindet `messen()` sie an die nächstgelegene Kante — und zog sie im
  selben Bild dorthin: gemessen 524 px in einem Bild.

`tick()` prüft deshalb vor jedem Schritt, ob sie überhaupt dort steht, wo ihre
Kante liegt. Ist es eine andere Kante und liegt sie mehr als 60 px entfernt,
sammelt sie sich und **springt** hin — auch mitten in einem Gehschritt, denn
sonst glitt sie die Differenz senkrecht ab, in Laufpose.

### Sie geht mit der Seite, nicht gegen sie

Zwischen „teleportiert" und „viel zu schnell" liegt aus zwei Metern Abstand
kein Unterschied, und der zweite Fall war der eigentliche. `FOLGE` stand auf
24 px je Bild: bei 60 Bildern **1441 px in der Sekunde**. Gedacht war das als
Scroll-Nachführung, angewandt wurde es auf jede Höhendifferenz. Im Browser
gemessen: ein senkrechter Schuss von y=251 auf y=155 in vier Bildern, in
Duckpose, lange nachdem das Scrollen aufgehört hatte.

Der Rückstand entstand bei jedem Wisch neu, weil `frisch()` erst ab 4 px
Scrollweg neu vermisst. Deshalb wird das Scrollen jetzt **mitgenommen**
(`scrollMitnehmen`): die Seite scrollt starr, also wandern Kanten, Wände und
die Katze um dieselbe Strecke — relativ zur Karte steht sie still, und genau
so sieht es auch aus. Nur der Fensterboden bleibt, wo er ist; er hängt am
Fenster, nicht an der Seite. Wer das übersieht, schiebt sie beim Scrollen vom
Boden und lässt sie zurückrutschen: gemessen 360 px/s Zappeln.

`FOLGE` ist damit auf 6 px je Bild (360 px/s) heruntergegangen und deckt nur
noch kleine Korrekturen nach einem Umbau der Seite. Im Browser nachgemessen:

| | vorher | nachher |
|---|---|---|
| Gehen | 1441 px/s | 84 px/s |
| Stehen, während die Seite scrollt | 1440 px/s | **0 px/s** eigene Bewegung |
| Sprung über die volle Höhe | 1090 px/s | 520 px/s |

Der Sprung wurde langsamer, weil seine Flugdauer bei 0,85 s gedeckelt war —
ein Satz über die ganze Seite wurde damit zum Strich. Jetzt sind es 1,15 s.

`test/tempo.test.js` rechnet in px/s statt in Pixeln je Bild und trennt nach
dem, was sie gerade tut: ein Sprung darf schnell sein, ein Gang nicht, und
beim Scrollen soll gar keine Eigenbewegung übrig bleiben. Die älteren Tests
messen den Versatz zwischen zwei Bildern — die sehen einen Ruck, aber kein
Gleiten. Beim Sammeln vor diesem Heimsprung bleibt sie stehen —
hinbringen soll sie der Sprung, nicht das Ducken davor. Und weil ein Fall über
eine halbe Seite in 0,28 s ein Strich war, geht die Fallhöhe jetzt auch in die
Sprungdauer ein.

### Nur ein Fahrer zur Zeit

Zwei Dinge bewegen dieselbe Katze: die App schiebt sie mit einer
CSS-Überblendung (`place()`, 1100 ms), die Welt setzt sie Bild für Bild. Die
Naht dazwischen war eine Lüge — `place()` setzte `pos` und die Weltposition
**sofort** auf das Ziel, sichtbar war sie dort erst 1100 ms später.

Übernahm die Welt in dieser Lücke, setzte das nächste Bild in `malen()`
`transitionDuration` auf 0 und stellte die Katze an ihre eigene Zahl: sie
verschwand mitten auf der Seite und kam am Rand wieder herein. Ausgelöst hat
das jeder `pose("sit")` während eines Abgangs — ein gesetztes Häkchen genügt.

Solange eine Fahrt läuft, führt deshalb die App. Erst an deren Ende erfährt
die Welt, wo die Katze wirklich steht, und darf weitermachen. Das ist auch
der Grund, warum die beiden Wächter unten den Fall nie sahen: sie messen
`pos`, und `pos` war während einer Fahrt das Ziel, nicht die Stelle, an der
etwas zu sehen war. Sie schweigen jetzt, solange eine Fahrt läuft.

`test/naht-app-welt.test.js`.

### Der Katzendebugger

`public/katze.html`, online unter `/katze.html`. Drei Runden Fehlersuche im
Blindflug waren zwei zu viel.

Die Seite lädt **die echte `cat-welt.js`** — bei jedem Neustart frisch aus der
Datei, in einer eigenen Umgebung, deren Fenster und Scrollstand das Pult
steuert. Kein Nachbau. Die Bühne ist eine Seite mit denselben Klassen, die die
Welt vermisst, also sieht sie genau das, was sie in der App auch sähe.

- **Wiederholbar.** Der Zufall hängt an einem Startwert, jeder Eingriff steht
  mit seiner Bildnummer im Journal. Zurückspulen heißt: neue Welt, gleicher
  Zufall, dasselbe Journal noch einmal bis Bild *n*. Was man einmal gesehen
  hat, sieht man wieder — und kann von dort weiterlaufen lassen.
- **Bild für Bild.** Play/Pause, ein Bild vor, ein Bild zurück, Tempo von
  0,1× bis 2×. Die Zeitleiste zeigt je Bild einen Streifen; ein Klick springt
  dorthin.
- **Es sagt, wo man hinschauen soll.** Jedes Bild wird auf Rucke, zu schnelle
  Bewegung, Eigenbewegung beim Scrollen und unsichtbare Katzen geprüft. Funde
  landen in der Liste und als Marke in der Zeitleiste; ein Klick spult
  dreißig Bilder davor. `⚑` setzt eine eigene Marke.
- **Man sieht, was die Welt sieht.** Kanten, Wände, die aktuelle Kante, der
  Plan, die Laufspur der letzten vier Sekunden.

Gefunden hat er beim ersten Lauf, dass ein Daumenwisch die Katze über den
oberen Bildrand hinausträgt — sie stand bei y=−141 und tauchte Sekunden
später woanders auf.

### Zwei Wächter gegen falsche Bilder

Viermal in der Sekunde, in `malen()`:

- **Eine Randpose gehört an den Rand.** `peek-l` und `peek-r` zeigen
  absichtlich nur ein Stück von ihr. Am Bildrand liest sich das als „sie
  steckt dahinter"; mitten auf der Seite ist es falsch. Steht sie dabei nicht
  über einem Rand, übernimmt die Welt und sie geht weiter.

  Eine dritte Randpose gab es einmal: `tailonly`, nur der wedelnde Schwanz
  ohne Körper. Sie ist ersatzlos weg. Damit sie stimmte, mussten Timer,
  Überblendung und Weltposition auf das Bild genau zusammenpassen; ging eines
  daneben, stand ein Schwanz ohne Katze mitten auf der Seite. Zweimal
  nachgebessert, zweimal wiedergekommen — für neun Sekunden Schwanz am
  Bildrand zu teuer.
- **Verdeckt heißt ganz verdeckt.** Beim Verstecken liegen alle Karten vor
  ihr. Scrollt die Seite, während sie wartet, wandert die Karte unter ihr weg
  und sie liegt in der Lücke zwischen zwei Karten — sichtbar blieb genau die
  Scheibe von ihr, die in die Lücke fiel. Ragt sie irgendwo hervor, ist das
  Versteck vorbei. Solange es gilt, führt außerdem die App: die Welt darf sie
  nicht unsichtbar durch die Seite spazieren lassen.

`test/kein-schwanz-im-nichts.test.js`.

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
laden die ausgelieferten Dateien selbst, statt eine Kopie zu pflegen:

| Helfer | lädt | wofür |
| --- | --- | --- |
| `app-laden.js` | `app.js` mit einer DOM-Attrappe | Szenen, Rendern, Warteschlange |
| `worker-laden.js` | `worker.js` ohne Cloudflare-Laufzeit | die API |
| `welt-laden.js` | `cat-welt.js` mit erfundenen Karten | Wege, Sprünge, Klettern |
| `bild-laden.js` | `cat-pixel.js` mit einer Leinwand, die mitschreibt | was wo in welcher Farbe gemalt wird |

`bild-laden.js` misst Lebendigkeit mit zwei Zahlen, und die gehen auseinander:
`bilder` ist das Repertoire (wie viele verschiedene Einzelbilder vorkommen),
`wechsel` das Tempo (wie oft je Sekunde sich das Bild ändert). Wedelt der
Schwanz schneller, steigt das Tempo, das Repertoire aber nicht. Wer nur das
Repertoire misst und dabei zu grob abtastet, sieht sogar einen Rückgang, wo in
Wahrheit mehr los ist — genau das ist beim Nachmessen einmal passiert.

## Die Gewohnheiten ändern

Alles steht oben in `public/app.js` in `GROUPS` und `SELBST` — das ist der
Vorrat, den jede Person mitbekommt. Wer nur für sich etwas hinzufügen will,
braucht den Code nicht: dafür gibt es im Vorrat „Etwas Neues". Ein Eintrag ist
entweder ein Häkchen (nichts weiter angeben), ein Zähler
(`type:"count", target:2`) oder ein Häkchen mit Takt.

**Der Takt** hängt an `ziel` + `fenster`: `ziel:2, fenster:3` heißt „zwei von
drei Tagen". Gezählt wird in einem **rollenden Fenster**, das am betrachteten
Tag endet — nicht Montag bis Sonntag, damit am Montag nichts auf null
zurückfällt. Die Länge ist die eigentliche Taktangabe, denn `2/2` sieht überall
gleich aus, obwohl zwei in drei Tagen etwas anderes verlangt als zwei in neun.
Es gibt drei Stufen, und dabei soll es bleiben:

| `fenster` | verlangt | größte Lücke |
|---|---|---|
| 3 | eng — 2 von 3 Tagen | ein Aussetzer |
| 6 | regelmäßig — 2 in 6 Tagen | fünf Tage |
| 9 | locker — 2 in 9 Tagen | acht Tage |

**Der Mond als zweites Maß.** Steht `takt:"mond"` dabei, zählt `fenster` nicht
Tage, sondern Mondphasen — Blöcke von gut sieben Tagen, die nicht am Montag
anfangen, sondern wenn der Mond weiterrückt. `ziel:2, fenster:3, takt:"mond"`
heißt „in mindestens 2 der letzten 3 Mondphasen". Gezählt wird dabei, in wie
vielen Phasen überhaupt etwas stand, **nicht wie oft**: zwei Einheiten am
selben Wochenende füllen eine Phase, nicht zwei. So verlangt der Takt Abstand,
ohne einen Mindestabstand vorschreiben zu müssen. Angezeigt wird `2/2 in 3 🌙`.

Gerechnet wird mit dem *mittleren* Neumond (Meeus, k=0 am 6.1.2000 14:20 UT,
Periode 29,530588861 d). Der wahre Neumond weicht bis zu einem halben Tag ab,
weil der Mond auf einer Ellipse läuft — für Blöcke von sieben Tagen egal, für
Mondaufgangszeiten zu grob.

Ein Takt darf an **jedem** Häkchen stehen, auch an einem Tagesvorsatz: das
warme Wasser steht weiter unter „Morgens", zählt weiter für den Tag und zeigt
trotzdem sein `2/2 in 3 T`. `type:"weekly"` ist etwas anderes — es heißt nur,
dass die Zeile nicht zum einzelnen Tag gehört (also nicht in `dailyHabits()`
zählt) und unter „Immer wieder" steht.
**Ein kurzer Name** (`kurz:"HIIT"`) ist freiwillig und ändert nichts an der
`id` oder am Namen im Tagesbogen. Er wird nur dort genommen, wo der Name mitten
in einem Satz steht — im Wochenrückblick und im Rückblickband. Ein Name mit
Komma darin („Etwas Kreatives, 1+ Stunde") zerlegt sonst jede Aufzählung.

Die API nimmt außerdem kleine Mess-Objekte an — die braucht der Tracker.
Nach dem Ändern `npm run deploy` — alte Häkchen bleiben erhalten, solange die
`id` gleich bleibt.
