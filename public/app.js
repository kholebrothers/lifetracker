(function(){
  "use strict";

  /* ==================================================================
     Das Programm
     ================================================================== */
  /* Der kleinste Eintrag des Tages: nichts muss. Hiess einmal "Zwangsverbot"
     — der Scherz stand in Kapitaelchen ueber einem Satz, der das Gegenteil
     ausstrahlt, und danach eine Weile "Stufe 0 des Vorsatzes". Die id bleibt
     "kein-druck": die Namen haben sich geaendert, die Daten nicht. */
  var NICHTS = {id:"kein-druck", kurz:"Nichts muss",
    name:"Kein Anspruch. Kein Erwartungsdruck. Nichts erreichen müssen."};

  /* Der zweite Weg, einen Tag einzuloesen: nicht geschafft, aber
     hingeschaut. Ein Haekchen wie jedes andere — es steht in dailyHabits(),
     also zaehlt der Tag ueber den ganz normalen Weg und dabei() braucht keine
     Sonderregel. Genau daran ist das alte "Minimum" gescheitert: es hat Tage
     entwertet. Hier kommt nur etwas dazu. */
  var BEREIT = {id:"bereit", name:"Hingeschaut, statt es zu schaffen"};

  /* Ein bewusst freier Tag. Er zaehlt wie jeder andere Eintrag — die Kette
     laeuft weiter —, sieht aber anders aus: ein leerer Punkt heisst "da war
     nichts", und das ist etwas anderes als "da war frei". Wer sich einen Tag
     nimmt, hat ihn sich genommen; das gehoert nicht in dieselbe Farbe wie
     ein Tag, der einem durchgerutscht ist.

     Wie NICHTS und BEREIT ein ganz gewoehnlicher Tageseintrag, damit dabei()
     und doneCount() keine Sonderregel brauchen. In den Koerben taucht er
     nicht auf: er ist keine Kleinigkeit, die man sich vornimmt. */
  var FEIER = {id:"feier", name:"Feiertag", kurz:"Feiertag",
    hint:"bewusst frei — nicht vergessen"};

  /* Die vier Fragen des Rueckmeldebogens. Die letzte schaut nach vorn — ihre
     Antwort steht am naechsten Tag als Anlauf oben auf der Karte. */
  var RUECK = [
    {id:"v-was",   frage:"Was ist dazwischengekommen?",
                   platz:"Ein Termin, keine Zeit, schlicht vergessen …"},
    {id:"v-statt", frage:"Was hast du stattdessen gemacht oder vorgezogen?",
                   platz:"Was hat den Platz bekommen?"},
    {id:"v-wie",   frage:"Wie fühlst du dich damit?",
                   platz:"Ehrlich, nicht richtig."},
    {id:"v-plan",  frage:"Wie möchtest du morgen an die Sache gehen?",
                   platz:"Der nächste Anlauf …"}
  ];

  /* Sortiert nach dem Tag, nicht nach Thema: was morgens dran ist, steht
     oben; was abends passt, unten. Die ids bleiben wie sie waren, damit
     alte Häkchen, Pläne und das Minimum weiter passen. */
  var GROUPS = [
    {id:"morgen", title:"Morgens", when:"morgen", habits:[
      {id:"wasser",     name:"Warmes Wasser nach dem Aufstehen", kurz:"Warmes Wasser", when:"morgen", ziel:2, fenster:3},
      {id:"eier",       name:"Zwei Eier", type:"count", target:2, when:"morgen"},
      {id:"aepfel",     name:"Geköchelte Äpfel mit Zimt", kurz:"Geköchelte Äpfel", hint:"weckt den Verdauungstrakt", when:"morgen"},
      {id:"meditation", name:"Meditation", when:"morgen"},
      {id:"spaz-m",     name:"Morgens spazieren", when:"morgen"}
    ]},
    {id:"tag", title:"Tagsüber", when:"tag", habits:[
      {id:"walnuesse",  name:"Walnüsse", hint:"eine Handvoll", when:"tag"},
      {id:"sprossen",   name:"Brokkoli-Sprossen", when:"tag"},
      {id:"beeren",     name:"Beeren", when:"tag"},
      {id:"fermentiert",name:"Fermentiertes", hint:"Sauerkraut, Kimchi, Kefir, Joghurt", when:"tag"},
      {id:"schoko",     name:"Dunkle Schokolade", hint:"ein, zwei Stücke", when:"tag"},
      {id:"bewegen",    name:"Etwas Bewegung", when:"tag"},
      {id:"leere",      name:"An nichts denken", type:"count", target:4, hint:"2–3 Minuten, alle 2–3 Stunden", when:"tag"},
      {id:"furz",       name:"Ab und zu furzen", when:"tag"},
      {id:"finanzen",   name:"Finanzberater sprechen & Ziel klarmachen", kurz:"Finanzberater", when:"tag"},
      {id:"verrueckt",  name:"Etwas machen, „das man nicht macht“", kurz:"Etwas Verrücktes", hint:"ruhig ein bisschen peinlich", when:"tag"}
    ]},
    {id:"abend", title:"Abends", when:"abend", habits:[
      {id:"spaz-a",     name:"Abends spazieren", when:"abend"},
      {id:"kuscheln",   name:"Kuscheln und umarmen", when:"abend"},
      {id:"liebe",      name:"Liebe rein- und rauslassen", when:"abend"},
      {id:"revue",      name:"Den Tag Revue passieren lassen", when:"abend"},
      {id:"emotionen",  name:"Emotionen verarbeiten", when:"abend"},
      {id:"erinnerung", name:"Positive Erinnerungen erinnern", kurz:"Positive Erinnerungen", when:"abend"},
      {id:"lesen",      name:"Lesen", when:"abend"},
      {id:"outlook",    name:"Positiver Outlook", hint:"eine kleine Sache für morgen, auf die du dich freust", when:"abend"},
      {id:"chia",       name:"Chia + Flohsamen + Ballaststoffe", kurz:"Chia + Flohsamen", hint:"für morgen früh einlegen", when:"abend"},
      {id:"pause",      name:"10–12 Stunden Verdauungspause", kurz:"Verdauungspause", hint:"jetzt nichts mehr essen", when:"abend"}
    ]},
    /* type:"weekly" heisst nur: gehoert nicht zum einzelnen Tag, zaehlt also
       nicht in dailyHabits(). Das Fensterziel selbst haengt an "ziel" +
       "fenster" und kann an jedem Haekchen stehen — auch an einem
       Tagesvorsatz wie dem warmen Wasser oben, das ein Tageshaekchen bleibt
       und trotzdem seinen Takt zeigt. */
    {id:"woche", title:"Immer wieder", habits:[
      {id:"sport",      name:"Sport", type:"weekly", ziel:2, fenster:3, takt:"mond"},
      {id:"hiit",       name:"HIIT-Training", kurz:"HIIT", type:"weekly", ziel:2, fenster:9, hint:"kurz und knackig"},
      {id:"kreativ",    name:"Etwas Kreatives, 1+ Stunde", kurz:"Etwas Kreatives", type:"weekly", ziel:2, fenster:9}
    ]}
  ];

  var SELBST = ["Selbstvertrauen","Selbstwirksamkeit","Selbstwertgefühl","Selbstwahrnehmung",
    "Selbstregulation","Selbstberuhigung","Selbstfürsorge","Selbstakzeptanz","Selbstmitgefühl",
    "Selbstbehauptung","Selbstbestimmung"];

  var COLORS = ["#B9761A","#43724D","#8E4A63","#3E6E86","#7A5CA8","#8A6D3B"];
  var DOW  = ["So","Mo","Di","Mi","Do","Fr","Sa"];
  var MON = ["Januar","Februar","März","April","Mai","Juni","Juli","August",
             "September","Oktober","November","Dezember"];
  var START = "2026-08-28";
  var HEAT_DAYS = 90;

  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>';

  /* ==================================================================
     Sonne

     Grobe Sonnenzeiten fuer Berlin (NOAA-Naeherung, auf die Minute
     genau genug). Danach richtet sich, was "morgens" heisst und wann
     die App in den Nachtmodus geht.
     ================================================================== */
  var LAT = 52.52, LON = 13.405;

  function sonne(date){
    var d = parse(date);
    // Runden, nicht abschneiden: ueber die Zeitumstellung fehlt bzw. kommt
    // eine Stunde dazu, und floor macht daraus einen ganzen Tag Fehler.
    var tagImJahr = Math.round((d - new Date(d.getFullYear(),0,0)) / 86400000);
    var rad = Math.PI/180;
    var gamma = 2*Math.PI/365 * (tagImJahr - 1);
    var eqtime = 229.18*(0.000075 + 0.001868*Math.cos(gamma) - 0.032077*Math.sin(gamma)
               - 0.014615*Math.cos(2*gamma) - 0.040849*Math.sin(2*gamma));
    var decl = 0.006918 - 0.399912*Math.cos(gamma) + 0.070257*Math.sin(gamma)
             - 0.006758*Math.cos(2*gamma) + 0.000907*Math.sin(2*gamma)
             - 0.002697*Math.cos(3*gamma) + 0.00148*Math.sin(3*gamma);
    var cosH = Math.cos(90.833*rad) / (Math.cos(LAT*rad)*Math.cos(decl))
             - Math.tan(LAT*rad)*Math.tan(decl);
    if(cosH > 1 || cosH < -1) return {auf:6*60, unter:20*60};   // Polartag/-nacht
    var ha = Math.acos(cosH) / rad;
    // Minuten in UTC, danach in die lokale Zone schieben.
    var aufUTC   = 720 + 4*(-LON - ha) - eqtime;
    var unterUTC = 720 + 4*(-LON + ha) - eqtime;
    var versatz = -d.getTimezoneOffset();
    return {auf: Math.round(aufUTC + versatz), unter: Math.round(unterUTC + versatz)};
  }

  /* Tageszeit nach dem Stand der Sonne, nicht nach festen Stunden. */
  function phase(){
    var jetzt = minuteOfDay(new Date()), s = sonne(today());
    if(jetzt < s.auf - 45 || jetzt >= 22*60) return "nacht";
    if(jetzt < s.auf + 240)  return "morgen";
    if(jetzt < s.unter - 120) return "tag";
    return "abend";
  }
  function istNacht(){ return phase() === "nacht"; }
  /* Wie tief in der Nacht sind wir? 0 = gerade erst, 1 = mitten drin. */
  function nachtTiefe(){
    var m = minuteOfDay(new Date());
    if(m >= 22*60) return Math.min(1, (m - 22*60) / 180);
    var s = sonne(today());
    return m < s.auf ? Math.max(0, 1 - (s.auf - m) / 240) : 0;
  }

  /* ==================================================================
     Das Gedaechtnis des Geraets

     Alles, was nur dieses Telefon angeht: wer hier angemeldet ist, welcher
     Reiter zuletzt offen stand, welche Effekte schon vorkamen, wie oft die
     Katze gestreichelt wurde. Es liegt im localStorage, und der kann jederzeit
     werfen — im privaten Fenster, bei vollem Speicher, wenn jemand Seitendaten
     sperrt. Deshalb stand jeder einzelne Zugriff in seinem eigenen try/catch:
     achtundzwanzigmal dasselbe Geruest um eine Zeile herum.

     Es sind jetzt vier Funktionen, und sie werfen nie. Faellt der Speicher
     aus, liest die App ihre Standardwerte und schreibt ins Leere — sie laeuft
     dann ohne Gedaechtnis weiter. Das ist richtig so: nichts hiervon ist ein
     Nutzdatum, die liegen alle in D1.
     ================================================================== */
  function hol(key, standard){
    try {
      var v = localStorage.getItem(key);
      return v === null ? standard : v;
    } catch(e){ return standard; }
  }
  function merk(key, wert){
    try { localStorage.setItem(key, wert); } catch(e){}
  }
  function vergiss(key){
    try { localStorage.removeItem(key); } catch(e){}
  }
  /* Dasselbe fuer das, was als JSON darin liegt. Kaputtes JSON zaehlt wie kein
     Eintrag: dann gilt der Standard. */
  function holJson(key, standard){
    try { return JSON.parse(localStorage.getItem(key)) || standard; }
    catch(e){ return standard; }
  }

  /* ==================================================================
     Zustand
     ================================================================== */
  var state = {people:[], log:{}, settings:{}};
  var me = null, loaded = false, pending = 0;
  var viewDate = iso(new Date());
  /* Welcher Tag gezeigt wird, stand frueher nur beim Laden fest. Eine PWA auf
     dem Homescreen ueberlebt aber die Nacht: am Morgen zeigte sie noch gestern,
     und weil jeder Haken auf viewDate geht, landete er dort statt auf heute —
     die Serie blieb stehen, der Vortag wurde nachtraeglich aufgeblaeht. Der
     gezeigte Tag folgt dem Datum deshalb mit, solange niemand ueber die Heatmap
     bewusst einen aelteren gewaehlt hat. */
  var folgtHeute = true;
  function tagPruefen(){
    if(!folgtHeute || viewDate === today()) return false;
    viewDate = today();
    return true;
  }
  function tagWaehlen(d){
    viewDate = d;
    folgtHeute = d === today();
  }
  var sheetOpen = false, catStarted = false, minOpen = false, planFor = null;
  var vorSheet = null, rueckFor = null;
  var flashOnce = {};

  me = hol("kur.me", null);

  var root = document.getElementById("root");

  /* ==================================================================
     Datum
     ================================================================== */
  function iso(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
  function pad(n){ return n<10 ? "0"+n : ""+n; }
  function parse(s){ var a=s.split("-"); return new Date(+a[0], +a[1]-1, +a[2]); }
  function shift(s, days){ var d=parse(s); d.setDate(d.getDate()+days); return iso(d); }
  function today(){ return iso(new Date()); }
  /* ==================================================================
     Mond

     Ein zweiter Takt neben dem Tag. Der synodische Monat dauert 29,53 Tage
     und zerfaellt in vier Phasen zu je gut sieben — Neumond, zunehmend,
     Vollmond, abnehmend. Wer sein Fenster in Mondphasen misst, zaehlt in
     Bloecken von rund einer Woche, die aber nicht am Montag anfangen,
     sondern dann, wenn der Mond weiterrueckt.

     Gerechnet wird mit dem *mittleren* Neumond (Meeus, k=0 am 6.1.2000
     14:20 UT, Periode 29,530588861 d). Der wahre Neumond weicht davon bis
     zu einem halben Tag ab, weil der Mond auf einer Ellipse laeuft. Fuer
     Bloecke von sieben Tagen ist das egal; wer hier je Mondaufgangszeiten
     anzeigen will, braucht etwas Besseres.
     ================================================================== */
  var MOND = 29.530588861;
  var MOND0 = Date.UTC(2000,0,6,14,20);

  /* Fortlaufende Nummer der Mondphase, in der dieser Tag liegt. Fortlaufend
     und nicht 0–3, damit sich zwei Tage direkt vergleichen lassen, ohne dass
     der Zaehler beim Neumond umspringt und die Rechnung kippt. Gemessen wird
     zur Tagesmitte — an einem Phasenwechsel entscheidet so der groessere
     Teil des Tages, nicht die Zeitzone. */
  function mondPhase(s){
    var t = parse(s).getTime() + 12*3600000;
    return Math.floor((t - MOND0) / 86400000 / (MOND/4));
  }
  /* Die Phasen in der Reihenfolge des Monats. Der Rest von vier:
     0 Neumond, 1 zunehmend, 2 Vollmond, 3 abnehmend. */
  var MONDNAME = ["Neumond","zunehmend","Vollmond","abnehmend"];
  function mondName(s){ var i = ((mondPhase(s) % 4) + 4) % 4; return MONDNAME[i]; }

  /* In wie vielen der letzten n Mondphasen stand dieser Eintrag mindestens
     einmal da? Nicht wie oft — in wie vielen. Das ist der Unterschied zum
     Tagesfenster und der eigentliche Sinn: zwei Einheiten am selben
     Wochenende fuellen eine Phase, nicht zwei. Der Takt verlangt Abstand,
     ohne einen Mindestabstand vorschreiben zu muessen. */
  function mondDone(date, pid, hid, phasen){
    var jetzt = mondPhase(date), aeltest = jetzt - phasen + 1, treffer = {};
    for(var i=0; i<Math.ceil(MOND/4*phasen)+3; i++){
      var d = shift(date,-i), ph = mondPhase(d);
      if(ph < aeltest) break;
      if(get(d,pid,hid)) treffer[ph] = 1;
    }
    return Object.keys(treffer).length;
  }

  /* Das Fenster der wiederkehrenden Ziele: die letzten n Tage, den
     betrachteten mitgezaehlt. Rollend statt Montag-bis-Sonntag — so faellt am
     Montag nicht alles auf null zurueck, und was am Sonntag geschafft war,
     zaehlt noch ein paar Tage weiter.

     Die Laenge steht am Ziel selbst (3, 6 oder 9), denn sie ist die eigentliche
     Taktangabe: 2 in 6 Tagen verlangt einen engeren Rhythmus als 2 in 9, ohne
     dass sich die Zahl 2 aendert. Kurze Fenster mahnen frueher und schwanken
     staerker, lange stehen ruhiger. Neun ist der lockere Fall — dort bleibt ein
     Ziel von zwei auch dann erreichbar, wenn eine Einheit knapp ans Ende der
     einen und die naechste an den Anfang der uebernaechsten Woche rutscht.
     Drei ist der enge Fall: zwei von drei Tagen, also hoechstens ein
     Aussetzer am Stueck.

     Dieselben drei Zahlen gelten in Mondphasen, wenn takt:"mond" dabeisteht —
     dann sind es drei, sechs oder neun Phasen zu je gut sieben Tagen, und
     gezaehlt wird, in wie vielen davon ueberhaupt etwas stand. */
  var FENSTER = 9;
  function fensterVon(hb){
    var n = hb && hb.fenster;
    return (typeof n === "number" && n > 0) ? n : FENSTER;
  }
  function fensterDates(s, tage){
    var n = tage || FENSTER, out=[];
    for(var i=n-1;i>=0;i--) out.push(shift(s,-i));
    return out;
  }
  function longDate(s){ var d = parse(s); return d.getDate()+". "+MON[d.getMonth()]; }
  /* Runden statt abschneiden — sonst frisst die Sommerzeit einen Tag und die
     Kur erreicht Tag 28 nie. */
  function dayNumber(s){ return Math.round((parse(s) - parse(startDatum()))/86400000) + 1; }
  /* Wer verlaengert, faengt bei Tag 1 an — der eigene Start liegt dann im Log. */
  function startDatum(){
    var v = me ? setting(me, "start") : null;
    return (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) ? v : START;
  }

  /* ---- Die Kur in vier Phasen --------------------------------------
     Die Kur hat einen eigenen Takt, den weder der Kalender noch der Mond
     kennt: vier Viertel zu sieben Tagen, gezaehlt ab dem eigenen Startdatum.
     Er faengt an, wenn die Kur anfaengt, und hoert mit ihr auf — anders als
     die Kalenderwoche, die mitten hineinfaellt, und anders als die Mondphase,
     die den Takt der wiederkehrenden Ziele gibt und dafuer weiterlaeuft.

     Der Rueckblick rechnet in diesen Vierteln. "Phase" heisst hier also
     Kurviertel; wo im Code mondPhase() steht, ist immer noch der Mond
     gemeint. */
  var PHASE_TAGE = 7, PHASEN = 4;
  var PHASENNAME = ["Erste Woche", "Zweite Woche", "Dritte Woche", "Letzte Woche"];
  /* 1 bis 4. 0 heisst: vor dem Start. Nach Tag 28 bleibt es bei 4 — eine
     fuenfte Phase gibt es nicht, dort uebernimmt der Abschluss. */
  function kurPhase(s){
    var n = dayNumber(s);
    return n < 1 ? 0 : Math.min(PHASEN, Math.ceil(n / PHASE_TAGE));
  }
  function phaseVon(n){ return shift(startDatum(), (n - 1) * PHASE_TAGE); }
  function phaseBis(n){ return shift(startDatum(), n * PHASE_TAGE - 1); }
  function phaseName(n){ return PHASENNAME[n - 1] || ("Phase " + n); }
  function phaseSpanne(n){
    return "Tag " + ((n - 1) * PHASE_TAGE + 1) + "\u2013" + (n * PHASE_TAGE);
  }
  /* Die Tage einer Phase, die es schon gibt — hinter `bis` faengt die
     Zukunft an, und die zaehlt nirgends mit. */
  function phaseDates(n, bis){
    var out = [], d = phaseVon(n);
    for(var i=0; i<PHASE_TAGE; i++){
      if(d > bis) break;
      out.push(d);
      d = shift(d, 1);
    }
    return out;
  }
  /* Was in einem Viertel stand: an wie vielen seiner Tage jemand dabei war,
     und wie oft jede einzelne Kleinigkeit dastand. */
  function phaseStand(n, pid, bis){
    var tage = phaseDates(n, bis), da = 0, zahl = {};
    tage.forEach(function(d){
      if(dabei(d, pid)) da++;
      GROUPS.forEach(function(g){
        g.habits.forEach(function(hb){
          if(get(d, pid, hb.id)) zahl[hb.id] = (zahl[hb.id] || 0) + 1;
        });
      });
    });
    return {n:n, tage:tage.length, da:da, zahl:zahl};
  }
  /* Die wiederkehrenden Ziele quer durch die Gruppen. */
  function wochenZiele(){
    var out = [];
    GROUPS.forEach(function(g){
      g.habits.forEach(function(hb){ if(hb.type === "weekly") out.push(hb); });
    });
    return out;
  }

  /* ==================================================================
     Log lesen und schreiben
     ================================================================== */
  function entry(date, pid){
    var d = state.log[date];
    return (d && d[pid]) || {};
  }
  function get(date, pid, hid){ return entry(date,pid)[hid]; }

  function applyLocal(date, pid, hid, val){
    if(!state.log[date]) state.log[date] = {};
    if(!state.log[date][pid]) state.log[date][pid] = {};
    var e = state.log[date][pid];
    if(val === 0 || val === false || val === undefined || val === null ||
       (Array.isArray(val) && !val.length)) delete e[hid];
    else e[hid] = val;
    logGeaendert();
  }

  /* Einstellungen zu lesen heisst, bis zu 91 Tage rueckwaerts zu suchen, und
     dabei() haengt an genau dieser Suche. Ein Render fragt das zehntausendfach,
     also wird gemerkt, was einmal gefunden wurde. Der Speicher wird geleert,
     sobald sich am Log etwas aendert — beim eigenen Schreiben und bei jedem
     Poll. Damit ist er nie aelter als 15 Sekunden und ueberlebt auch
     Mitternacht nicht. */
  var minimumSpeicher, doneSpeicher;
  function logGeaendert(){
    minimumSpeicher = Object.create(null);   // kein geerbtes "toString" im Weg
    doneSpeicher = Object.create(null);
  }
  logGeaendert();

  /* ---- Eigene Kleinigkeiten ----------------------------------------
     Die Kur bringt 25 Tageskleinigkeiten mit. Was fehlt, ist das, was nur
     diese Person betrifft — und das laesst sich nicht vorher wissen.

     Eigene liegen als Einstellung "eigene": eine JSON-Liste aus {id, name,
     when}. Kein Tageseintrag, denn sie gelten ab dem Tag, an dem sie
     angelegt werden, und duerfen nicht mit dem Log verfallen. Die id
     beginnt mit "e" und traegt den Anlegezeitpunkt — sie ist damit
     eindeutig, ohne dass irgendwer mitzaehlen muss, und kollidiert nie mit
     einer eingebauten id.

     Geloescht wird die Kleinigkeit, nicht ihre Vergangenheit: alte Haekchen
     bleiben im Log stehen. Sie tauchen dann nur nirgends mehr auf. */
  var EIGEN_MAX = 12;
  function eigeneRoh(){
    var v = setting(me, "eigene");
    return typeof v === "string" ? v : "";
  }
  function eigeneHabits(){
    var roh = eigeneRoh();
    if(!roh) return [];
    var liste;
    try { liste = JSON.parse(roh); } catch(e){ return []; }
    if(!liste || !liste.length) return [];
    return liste.filter(function(x){ return x && x.id && x.name; })
      .slice(0, EIGEN_MAX)
      .map(function(x){
        return {id:String(x.id), name:String(x.name), eigen:true,
                when:(x.when === "morgen" || x.when === "abend") ? x.when : "tag"};
      });
  }
  function eigeneSichern(liste){
    setSetting("eigene", liste.length ? JSON.stringify(liste.map(function(x){
      return {id:x.id, name:x.name, when:x.when};
    })) : undefined);
    DAILY = null;
  }
  function eigeneAnlegen(name, when){
    var liste = eigeneHabits();
    if(liste.length >= EIGEN_MAX) return null;
    var neu = {id:"e" + Date.now().toString(36), name:name.slice(0, 60),
               when:when, eigen:true};
    liste.push(neu);
    eigeneSichern(liste);
    return neu;
  }
  function eigeneLoeschen(hid){
    eigeneSichern(eigeneHabits().filter(function(x){ return x.id !== hid; }));
    var fav = minimum(me).filter(function(x){ return x !== hid; });
    if(fav.length !== minimum(me).length)
      setSetting("minimum", fav.length ? fav.join(",") : undefined);
  }

  /* Der Speicher haelt nur, solange die eigene Liste dieselbe ist — sonst
     fehlte eine gerade angelegte Kleinigkeit ueberall, wo gezaehlt wird. */
  var DAILY = null, DAILY_KEY = null;
  function dailyHabits(){
    var key = eigeneRoh();
    if(DAILY && DAILY_KEY === key) return DAILY;
    var out = [NICHTS, BEREIT, FEIER];
    GROUPS.forEach(function(g){
      g.habits.forEach(function(h){ if(h.type !== "weekly") out.push(h); });
    });
    eigeneHabits().forEach(function(h){ out.push(h); });
    DAILY = out;
    DAILY_KEY = key;
    return out;
  }
  /* Sucht in allen Gruppen, auch den Wochenzielen und den eigenen — sonst
     stehen bei den anderen rohe ids statt Namen. */
  function habitById(hid){
    if(hid === NICHTS.id) return NICHTS;
    if(hid === BEREIT.id) return BEREIT;
    if(hid === FEIER.id) return FEIER;
    var found = null;
    GROUPS.forEach(function(g){
      g.habits.forEach(function(h){ if(h.id === hid) found = h; });
    });
    if(!found) eigeneHabits().forEach(function(h){ if(h.id === hid) found = h; });
    return found;
  }
  /* Ein Render fragt denselben Tag mehrfach: die Heatmap einmal fuer die
     Faerbung (ueber teamRatio -> dabei) und gleich noch einmal fuer den
     Tooltip, die Streaks noch einmal. Jede Frage kostet 26 Lookups. Gerechnet
     wird deshalb einmal je Tag und Person; logGeaendert() wirft den Speicher
     weg, sobald sich am Log etwas aendert. */
  function doneCount(date, pid){
    var k = date + "|" + pid;
    if(k in doneSpeicher) return doneSpeicher[k];
    var n = 0;
    dailyHabits().forEach(function(h){
      var v = get(date,pid,h.id);
      if(h.type === "count"){ if(v >= h.target) n++; }
      else if(v) n++;
    });
    if((get(date,pid,"selbst")||[]).length) n++;
    doneSpeicher[k] = n;
    return n;
  }
  function weeklyDone(date, pid, hid){
    return fensterDates(date, fensterVon(habitById(hid)))
      .filter(function(d){ return !!get(d,pid,hid); }).length;
  }
  /* ---- Serien ------------------------------------------------------
     Der laufende Tag zählt erst, wenn etwas drin steht — sonst stünde
     die Serie jeden Morgen um 0 Uhr auf null. */
  /* Wie viele Tage ist es her, dass dieser Eintrag zuletzt stand?
     -1 heisst: noch nie. Der Blick reicht so weit zurueck wie das Log. */
  function daysSince(pid, hid, before){
    for(var i=1;i<=HEAT_DAYS;i++){
      if(get(shift(before,-i), pid, hid)) return i;
    }
    return -1;
  }

  function streakFrom(date, ok){
    var d = date;
    if(!ok(d)) d = shift(d,-1);
    var n = 0;
    while(ok(d) && n < 400){ n++; d = shift(d,-1); }
    return n;
  }
  /* Ein ausgelassener Tag beendet den Lauf nicht — zwei hintereinander schon.
     Ein einzelner Aussetzer stoert die Gewohnheit nachweislich kaum; was
     schadet, ist das Gefuehl, die Kette sei sowieso hin. */
  function personStreak(pid){
    var d = today();
    if(!dabei(d, pid)) d = shift(d,-1);          // heute ist noch offen
    var n = 0, luecke = 0;
    for(var i=0;i<400;i++){
      if(dabei(d, pid)){ n++; luecke = 0; }
      else { luecke++; if(luecke >= 2) break; }
      d = shift(d,-1);
    }
    return n;
  }

  /* An wie vielen der letzten sieben Tage war jemand da? */
  function letzteSieben(pid, bis){
    return dabeiIn(pid, bis, 7);
  }
  function dabeiIn(pid, bis, tage){
    var n = 0;
    for(var i=0;i<tage;i++) if(dabei(shift(bis,-i), pid)) n++;
    return n;
  }

  /* Der Lauf und das Fenster, in dem er steht: {weit, fenster}.

     `weit` ist die Laenge des laufenden Laufs in Tagen, von heute aus
     zurueckgezaehlt — der erste Punkt der Kette. `fenster` ist die Stufe,
     bis zu der die Kette reicht.

     Wie viele Tage die Kette zeigt: sieben Punkte waren eine Gewohnheit aus
     dem Kalender, kein Argument: daneben stand "8 Tage dabei" und zaehlte
     weiter, als die Kette laengst aufhoerte — zwei Zahlen zum selben Lauf,
     die sich widersprachen.

     Die Kette deckt deshalb den ganzen Lauf ab, rastet dabei aber auf der
     Fibonacci-Leiter ein: 5, 8, 13, 21, 34. Sie waechst nicht Tag fuer Tag,
     sondern springt eine Stufe, sobald der Lauf die alte sprengt — und die
     leeren Punkte hinter heute sind die Tage bis dahin. 34 ist eine Stufe ueber
     den 28 Tagen der Kur: die Kur passt ganz hinein, und die letzte Stufe
     ueberlebt ihr Ende. Danach uebernimmt die Heatmap.

     Der Lauf toleriert einen einzelnen Leertag (wie personStreak); der ist
     dann als leerer Punkt zu sehen, statt die Kette zu beenden.

     Der laufende Tag zaehlt dabei nicht als Leertag, solange nichts drin
     steht — genau wie bei personStreak. Sonst war er am Morgen nach einem
     freien Tag schon die zweite Luecke: daneben stand "14 Tage dabei" und
     die Kette zeigte fuenf Punkte, drei davon voll. */
  var LEITER = [5, 8, 13, 21, 34];
  function kettenLauf(pid, bis){
    var d = bis, luecke = 0, weit = 0, max = LEITER[LEITER.length-1], ab = 0;
    if(!dabei(d, pid)){ d = shift(d,-1); ab = 1; }   // heute ist noch offen
    for(var i=0;i<max-ab;i++){
      if(dabei(d, pid)){ luecke = 0; weit = ab + i + 1; }
      else { luecke++; if(luecke >= 2) break; }
      d = shift(d,-1);
    }
    if(weit < 1) weit = 1;                           // heute allein ist auch ein Anfang
    for(var j=0;j<LEITER.length;j++) if(LEITER[j] >= weit) return { weit:weit, fenster:LEITER[j] };
    return { weit:weit, fenster:max };
  }

  /* Gestern nichts, heute noch nichts — der Moment, in dem es kippt. */
  function gesternLeer(pid){
    return !dabei(shift(today(),-1), pid);
  }
  /* Gemeinsam heißt: alle, die an dem Tag schon dabei waren, haben etwas. */
  /* Die Unterschrift ist eine Einstellung, kein Tageseintrag: sie gilt ab dem
     Tag, an dem sie geleistet wurde, und darf nicht mit dem Log verfallen —
     sonst wuerde nach 90 Tagen erneut danach gefragt, obwohl das Startdatum
     noch steht. */
  function hasPledged(pid){
    return !!settingAb(pid || me, "pledge");
  }
  function hasAnything(pid){
    for(var d in state.log){ for(var k in entry(d,pid)) return true; }
    return false;
  }

  /* ------------------------------------------------------------------
     Einstellungen liegen nicht im Tagesprotokoll, sondern in state.settings:
     je Person und Schluessel ein Wert plus "ab" — der Tag, ab dem er gilt.

     Vorher standen sie unter dem Tag ihrer letzten Aenderung, und settingAb
     suchte bis zu 91 Tage rueckwaerts. Beides war falsch: /api/state liefert
     nur 90 Tage, also verschwanden Minimum, Wenn-dann-Plaene, Unterschrift
     und Startdatum nach zwei "Nochmal"-Runden lautlos — die Kur fiel auf den
     fest eingebauten Termin zurueck. Und die Sucherei kostete bei jedem
     Zugriff bis zu 91 Lookups.
     ------------------------------------------------------------------ */
  function setting(pid, key){
    var s = settingAb(pid, key);
    return s ? s.wert : undefined;
  }
  /* Auch: seit wann sie gilt. Einstellungen wirken nie rueckwirkend — ein
     heute geaenderter Wenn-dann-Plan soll nicht so tun, als haette er letzte
     Woche schon so dagestanden. */
  function settingAb(pid, key){
    var fuer = state.settings[pid];
    var s = fuer && fuer[key];
    return (s && s.wert !== undefined) ? s : null;
  }
  /* Setzen heisst: ab heute. Lokal sofort, damit die Oberflaeche nicht auf
     den Server wartet — und dann hinterher. */
  function setSetting(key, value){
    var d = today();
    applyEinstellung(me, key, value, d);
    saveSetting(me, key, value, d);
  }

  function applyEinstellung(pid, key, value, ab){
    if(!state.settings[pid]) state.settings[pid] = {};
    if(value === undefined || value === null || value === false || value === "" ||
       (Array.isArray(value) && !value.length)) delete state.settings[pid][key];
    else state.settings[pid][key] = {wert:value, ab:ab};
    logGeaendert();
  }

  /* Bis zu drei selbst gewaehlte Kleinigkeiten. Steht eine davon, zaehlt
     der Tag — egal was sonst noch passiert oder nicht. */
  function minimum(pid){
    var m = minimumAb(pid);
    return m ? m.ids : [];
  }
  function minimumAb(pid){
    pid = pid || me;
    if(pid in minimumSpeicher) return minimumSpeicher[pid];
    var s = settingAb(pid, "minimum"), fund = null;
    if(s && typeof s.wert === "string"){
      var ids = s.wert.split(",").filter(function(id){ return !!habitById(id); });
      if(ids.length) fund = {ids:ids.slice(0,3), ab:s.ab};
    }
    minimumSpeicher[pid] = fund;
    return fund;
  }
  /* Ein selbst geschriebener Wenn-dann-Satz je Eintrag:
     "Nach dem Kaffee trinke ich warmes Wasser." Konkrete Vorsaetze dieser
     Form werden nachweislich deutlich haeufiger umgesetzt als Vorsaetze
     ohne Ankerpunkt. */
  function plan(hid, pid){
    var v = setting(pid || me, "plan-" + hid);
    return typeof v === "string" ? v : "";
  }

  /* ---- Der Vorsatz ------------------------------------------------
     Stufe 1 und 2 des Vorsatzes. Stufe 0 heisst "nichts muss" und bleibt, wo
     sie ist — sie ist das Herz dieser App, nicht ihre Vorstufe. Ab Stufe 1
     nimmt man sich eine Sache vor, fuer heute oder fuer morgen. Einloesen
     laesst sie sich auf zwei Wegen: machen, oder aufschreiben, was
     dazwischenkam. Beides zaehlt den Tag.

     Keiner dieser Wege kann einen Tag entwerten. dabei() wird hier nicht
     angefasst, es kommt nur ein Haekchen dazu (BEREIT). Das ist der ganze
     Unterschied zum verworfenen "Minimum", das als unbefristete, unsichtbare
     Bedingung ueber allen Tagen lag und volle Tage leer aussehen liess.

     Gespeichert als Einstellung "vorsatz" mit dem Wert "<habit>,<tage>"; das
     vorhandene "ab" traegt den ersten Tag, fuer den er gilt. Ein Tageseintrag
     koennte das nicht — die API verbietet Eintraege in der Zukunft, und ein
     Vorsatz fuer morgen ist genau das. */
  function vorsatz(pid){
    var s = settingAb(pid || me, "vorsatz");
    if(!s || typeof s.wert !== "string") return null;
    var teil = s.wert.split(","), hb = habitById(teil[0]);
    if(!hb || hb.id === NICHTS.id || hb.id === BEREIT.id) return null;
    var n = parseInt(teil[1], 10);
    return {hb:hb, hid:hb.id, n:(n >= 1 && n <= 7) ? n : 1, ab:s.ab};
  }
  function vorsatzGetan(v, d, pid){
    var val = get(d, pid || me, v.hid);
    return v.hb.type === "count" ? val >= v.hb.target : !!val;
  }
  /* Wie steht es um ihn? Gerechnet wird bei jedem Render aus dem Log;
     gespeichert ist nur die Verabredung.

       morgen    — gesetzt, gilt ab morgen
       laeuft    — heute ist er dran
       erfuellt  — die vorgenommenen Tage stehen, er wartet auf eine Antwort
       verfallen — ein Tag verging ohne Haken und ohne Zeile

     Auslaufen laesst ihn das Schweigen, nicht das Nichtschaffen: wer schreibt,
     nimmt ihn mit in den naechsten Tag. Das ist die ganze Idee — Bereitschaft
     genuegt. */
  function vorsatzStand(pid){
    pid = pid || me;
    var v = vorsatz(pid);
    if(!v) return null;
    var t = today();
    if(v.ab > t) return {v:v, zustand:"morgen", getan:0};

    var d = v.ab, getan = 0;
    while(d < t){
      if(vorsatzGetan(v, d, pid)){
        getan++;
        if(getan >= v.n) return {v:v, zustand:"erfuellt", getan:getan};
      } else if(!get(d, pid, BEREIT.id)){
        return {v:v, zustand:"verfallen", getan:getan, offen:d};
      }
      d = shift(d, 1);
    }
    if(vorsatzGetan(v, t, pid)){
      getan++;
      return {v:v, zustand:(getan >= v.n ? "erfuellt" : "laeuft"),
              getan:getan, heuteGetan:true};
    }
    return {v:v, zustand:"laeuft", getan:getan, heuteGetan:false,
            heuteGeschrieben:!!get(t, pid, BEREIT.id)};
  }
  /* Die letzte Antwort auf "wie gehst du morgen an die Sache" steht am
     naechsten Tag oben auf der Karte — sonst waere sie nur abgelegt. */
  function vorsatzAnlauf(pid){
    var s = get(shift(today(),-1), pid || me, "v-plan");
    return typeof s === "string" ? s : "";
  }
  function setzeVorsatz(hid, n, ab){
    var wert = hid + "," + Math.max(1, Math.min(7, n || 1));
    applyEinstellung(me, "vorsatz", wert, ab);
    saveSetting(me, "vorsatz", wert, ab);
    try { localStorage.removeItem("kur.vor.weg"); } catch(e){}
  }
  /* Tagsueber nimmt man sich etwas fuer heute vor, abends fuer morgen. Beides
     ist einen Tipp weit entfernt; das ist nur die wahrscheinlichere Wahl. */
  function vorsatzWannVor(){
    var p = phase();
    return (p === "abend" || p === "nacht") ? "morgen" : "heute";
  }
  function loescheVorsatz(){
    applyEinstellung(me, "vorsatz", undefined, today());
    saveSetting(me, "vorsatz", undefined, today());
  }

  /* War jemand an dem Tag dabei? Genau eine Stelle entscheidet das.
     Ein einziges Haekchen reicht — egal welches. Frueher entschieden das die
     drei gewaehlten Kleinigkeiten allein: wer an einem Tag acht andere Dinge
     tat und keine davon, bekam "Gestern war frei" zu lesen und sah die Kette
     stehenbleiben. Die Auswahl ist deshalb eine Sortierung geworden
     (der Korb "Im Fokus") und keine Bedingung mehr. */
  function dabei(date, pid){
    pid = pid || me;
    return doneCount(date, pid) > 0;
  }

  /* Wer an diesem Tag schon dabei war. Frueher fiel das auf alle Personen
     zurueck, wenn die Liste leer blieb — damit zaehlte an Tagen vor der
     ersten Anmeldung ploetzlich jeder mit und die Heatmap log ueber die
     eigene Vergangenheit. Leer ist die richtige Antwort; teamDay, teamRatio
     und die Heatmap kommen damit klar. */
  function activePeople(date){
    var t = parse(date).getTime() + 86399000;
    return state.people.filter(function(p){ return !p.created_at || p.created_at <= t; });
  }
  function teamDay(date){
    var list = activePeople(date);
    if(!list.length) return false;
    return list.every(function(p){ return dabei(date, p.id); });
  }
  function teamStreak(){ return streakFrom(today(), teamDay); }
  /* Der laengste Lauf dieser Person, so weit das Log zurueckreicht. */
  function bestStreak(pid){
    var best = 0, run = 0, d = shift(today(), -(HEAT_DAYS-1));
    for(var i=0;i<HEAT_DAYS;i++){
      run = dabei(d, pid) ? run+1 : 0;
      if(run > best) best = run;
      d = shift(d,1);
    }
    return best;
  }

  function bestTeamStreak(){
    var best = 0, run = 0, d = shift(today(), -(HEAT_DAYS-1));
    for(var i=0;i<HEAT_DAYS;i++){
      run = teamDay(d) ? run+1 : 0;
      if(run > best) best = run;
      d = shift(d,1);
    }
    return best;
  }
  /* Anteil der Leute, die an dem Tag ueberhaupt da waren — nicht, wie
     viel sie geschafft haben. Ein Haekchen zaehlt so viel wie zwanzig. */
  function teamRatio(date){
    var list = activePeople(date);
    if(!list.length) return 0;
    var da = list.filter(function(p){ return dabei(date, p.id); }).length;
    return da / list.length;
  }

  /* ==================================================================
     Kleinkram
     ================================================================== */
  function initials(name){
    var parts = name.trim().split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
  }
  function colorOf(pid){
    var i = state.people.findIndex(function(p){ return p.id===pid; });
    return COLORS[(i<0?0:i) % COLORS.length];
  }
  function personName(pid){
    var p = state.people.filter(function(x){ return x.id===pid; })[0];
    return p ? p.name : "";
  }
  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function buzz(ms){
    try { if(navigator.vibrate) navigator.vibrate(ms); } catch(e){}
  }

  /* Schreibt gerade jemand? render() ersetzt das ganze innerHTML und nimmt
     halb getippten Text und den Cursor mit — der Poll alle 15 Sekunden hat
     so schon Saetze gefressen. Hintergrund-Renders warten deshalb, bis das
     Feld wieder frei ist. */
  function tippt(){
    var a = document.activeElement;
    return !!a && root.contains(a) && (a.tagName === "TEXTAREA" || a.tagName === "INPUT");
  }
  var nachzuholen = false;
  function renderBg(){
    if(tippt()){ nachzuholen = true; return; }
    nachzuholen = false;
    render();
  }

  /* ==================================================================
     Server
     ================================================================== */
  /* Alle fuenfzehn Sekunden das komplette Protokoll zu holen, obwohl sich
     nichts geruehrt hat, ist der gesamte Traffic dieser App. Das ETag vom
     letzten Mal geht deshalb mit; kommt 304 zurueck, bleibt der Stand stehen
     und es wurden nur ein paar Byte uebertragen. */
  var stateEtag = null;

  function load(quiet){
    var kopf = {accept:"application/json"};
    if(stateEtag) kopf["if-none-match"] = stateEtag;
    return fetch("/api/state", {headers:kopf})
      .then(function(r){
        if(r.status === 304) return null;
        if(!r.ok) throw new Error(r.status);
        stateEtag = r.headers.get("etag");
        return r.json();
      })
      .then(function(data){
        if(data){
          state.people = data.people || [];
          state.log = data.log || {};
          state.settings = data.settings || {};
          logGeaendert();
        }
        loaded = true;
        if(me && !state.people.some(function(p){ return p.id===me; })) me = null;
        renderBg();
        maybeGreet();
        maybeStups();
        warteAbarbeiten();
      })
      .catch(function(){
        if(!quiet) flash(loaded ? "Keine Verbindung — Stand kann veraltet sein"
                                : "Laden hat nicht geklappt", true, 6000);
      });
  }

  /* Ende eines Schreibvorgangs. Der Poll wartet auf pending, der Zaehler muss
     also in jedem Ausgang zurueck. Was hier als Fehler ankommt, hat seine
     Meldung schon hinter sich — es kann nur noch ein Fehler in flash() oder im
     Erfolgspfad selbst sein. Der gehoert in die Konsole, nicht in eine Meldung,
     die dem Nutzer etwas Falsches ueber seinen Klick erzaehlt. */
  function fertig(fehler){
    pending--;
    if(fehler && window.console) window.console.error(fehler);
  }

  /* ------------------------------------------------------------------
     Warteschlange fuer schlechtes Netz

     Ein Haken im Wald war bisher verloren: lokal gesetzt, nie gespeichert,
     beim naechsten Poll weg. Was keine Antwort bekommen hat, wird deshalb
     gemerkt und nachgereicht.

     Nur das. Wer eine Antwort bekommen hat, hat sein Ergebnis — auch ein
     schlechtes. Ein 400 kommt beim zweiten Mal genauso zurueck, und ein 500
     wuerde bei jedem Poll erneut versucht, solange der Server kaputt ist. Also
     wartet ausschliesslich, wer gar keine Antwort bekam.
     ------------------------------------------------------------------ */
  var WARTE = "kur.warte", WARTE_MAX = 200;

  function warteLesen(){
    var l = holJson(WARTE, []);
    return Array.isArray(l) ? l : [];
  }
  function warteSchreiben(liste){
    if(liste.length) merk(WARTE, JSON.stringify(liste.slice(-WARTE_MAX)));
    else vergiss(WARTE);
  }
  /* Derselbe Haken zweimal ergibt einen Auftrag, nicht zwei — es zaehlt der
     letzte Stand, nicht der Weg dorthin. */
  function warteEinreihen(auftrag){
    var liste = warteLesen().filter(function(x){ return x.k !== auftrag.k; });
    liste.push(auftrag);
    warteSchreiben(liste);
  }

  var warteLaeuft = false;
  function warteAbarbeiten(){
    if(warteLaeuft) return Promise.resolve();
    var liste = warteLesen();
    if(!liste.length) return Promise.resolve();
    warteLaeuft = true;
    warteSchreiben([]);

    var bleibt = [];
    return liste.reduce(function(kette, auftrag){
      return kette.then(function(){
        return fetch(auftrag.u, {
          method:"POST",
          headers:{"content-type":"application/json"},
          body:JSON.stringify(auftrag.b)
        }).then(function(){
          // Antwort gekommen, egal welche: der Auftrag ist erledigt.
        }, function(){
          bleibt.push(auftrag);
        });
      });
    }, Promise.resolve()).then(function(){
      warteLaeuft = false;
      // Was in der Zwischenzeit dazukam, darf nicht verlorengehen.
      warteSchreiben(bleibt.concat(warteLesen()));
      if(!bleibt.length && liste.length) load(true);
    });
  }

  addEventListener("online", function(){ warteAbarbeiten(); });

  /* Warum es schiefging. Der Server schickt bei 4xx/5xx {error:"..."} — das ist
     die eigentliche Ursache und gehoert angezeigt. "Verbindung weg" darf nur
     stehen, wenn gar keine Antwort kam; sonst bleibt jeder Serverfehler
     unsichtbar hinter einer Meldung, die nicht stimmt. */
  function fehlerText(r){
    return r.json().then(function(b){
      return (b && b.error) ? b.error : "Serverfehler " + r.status;
    }, function(){
      return "Serverfehler " + r.status;
    });
  }

  function save(date, pid, hid, val){
    var body = {date:date, person:pid, habit:hid, value:(val === undefined ? null : val)};
    schreib("/api/entry", body, "e|" + date + "|" + pid + "|" + hid);
  }

  /* Wie save(), aber fuer Einstellungen — sie haben kein Datum, unter dem sie
     liegen, sondern ein "ab". */
  function saveSetting(pid, key, value, ab){
    var body = {person:pid, key:key, value:(value === undefined ? null : value), ab:ab};
    schreib("/api/setting", body, "s|" + pid + "|" + key);
  }

  /* Ein Schreibvorgang, der schlechtes Netz aushaelt. schluessel sagt, welchen
     frueheren Auftrag dieser hier ersetzt. */
  function schreib(url, body, schluessel){
    pending++;
    fetch(url, {
      method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify(body)
    }).then(function(r){
      if(r.ok) return;
      return fehlerText(r).then(function(t){
        flash("Nicht gespeichert — " + t, true, 6000);
      });
    }, function(){
      // Keine Antwort: das kann ein zweiter Versuch richten.
      warteEinreihen({u:url, b:body, k:schluessel});
      flash("Kein Netz — wird nachgeholt", false, 4000);
    }).then(function(){ fertig(); }, function(e){ fertig(e); });
  }

  function addPerson(name){
    pending++;
    return fetch("/api/person", {
      method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({name:name})
    }).then(function(r){
      if(!r.ok){
        return fehlerText(r).then(function(t){
          flash("Person konnte nicht angelegt werden — " + t, true, 5000);
        });
      }
      // Bewusst innerhalb des Erfolgszweigs: was hier noch schiefgeht, ist
      // passiert, nachdem die Person angelegt wurde. Das darf nicht als
      // "konnte nicht angelegt werden" beim Nutzer landen.
      return r.json().then(function(p){
        state.people.push(p);
        me = p.id;
        merk("kur.me", me);
        sheetOpen = false;
        render();
        flash("Willkommen, " + p.name + " 👋", false, 3000);
      });
    }, function(){
      flash("Person konnte nicht angelegt werden — Verbindung weg", true, 5000);
    }).then(function(){ fertig(); }, function(e){ fertig(e); });
  }

  setInterval(function(){
    if(tagPruefen()) renderBg();
    if(pending || document.hidden) return;
    load(true);
  }, 15000);
  document.addEventListener("visibilitychange", function(){
    if(document.hidden) return;
    if(tagPruefen()) renderBg();
    if(!pending) load(true);
  });

  /* ==================================================================
     Konfetti
     ================================================================== */
  var fx = document.getElementById("fx");
  var ctx = fx.getContext("2d");
  var parts = [], raf = null;

  function sizeFx(){
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = innerWidth * dpr;
    fx.height = innerHeight * dpr;
    fx.style.width = innerWidth + "px";
    fx.style.height = innerHeight + "px";
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  sizeFx();
  addEventListener("resize", sizeFx);

  function css(name){
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#B9761A";
  }

  function burst(x, y, opts){
    opts = opts || {};
    var count = opts.count || 18;
    var power = opts.power || 7;
    var colors = opts.colors || [css("--yolk"), css("--sage"), css("--flame"), css("--berry")];
    for(var i=0;i<count;i++){
      var a = opts.spread === "all"
        ? Math.random()*Math.PI*2
        : -Math.PI/2 + (Math.random()-0.5)*2.0;
      var v = power * (0.55 + Math.random()*0.75);
      var sc = opts.scale || 1;
      parts.push({
        x:x, y:y,
        vx:Math.cos(a)*v, vy:Math.sin(a)*v,
        form: opts.form || "eck",
        drift: opts.drift ? (Math.random()-0.5)*opts.drift : 0,
        g:(opts.g === undefined ? 0.24 + Math.random()*0.12 : opts.g),
        w:(4 + Math.random()*5)*sc, h:(3 + Math.random()*5)*sc,
        rot:Math.random()*Math.PI, vr:(Math.random()-0.5)*0.4,
        life:1, fade:(0.012 + Math.random()*0.012) / (opts.life || 1),
        c:colors[(Math.random()*colors.length)|0]
      });
    }
    if(!raf) raf = requestAnimationFrame(tick);
  }

  function tick(){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=parts.length-1;i>=0;i--){
      var p = parts[i];
      p.vy += p.g; p.vx *= 0.995;
      p.x += p.vx; p.y += p.vy;
      p.rot += p.vr; p.life -= p.fade;
      if(p.life <= 0 || p.y > innerHeight + 40){ parts.splice(i,1); continue; }
      if(p.drift) p.x += Math.sin(p.life*9) * p.drift;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      if(p.form === "stern") stern(ctx, p.w);
      else if(p.form === "herz") herz(ctx, p.w);
      else if(p.form === "rund"){
        ctx.beginPath(); ctx.arc(0,0,p.w/2,0,Math.PI*2); ctx.fill();
      } else {
        ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      }
      ctx.restore();
    }
    if(parts.length){
      raf = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0,0,innerWidth,innerHeight);
      raf = null;
    }
  }


  /* ==================================================================
     Das Effekt-Repertoire

     Nicht jeder Haken loest etwas aus, und nie immer dasselbe. Jeder
     Effekt hat ein "ab" (Kurtag) und teils einen Mindest-Lauf — so ist
     auch in Woche drei noch etwas dabei, das man vorher nie gesehen hat.
     Was oft kam, wird seltener; was noch nie kam, bevorzugt.
     ================================================================== */
  var EFFEKTE = [
    {id:"welle", ab:1, tu:function(el){
      var r = el.getBoundingClientRect();
      var w = document.createElement("div");
      w.className = "fx-welle";
      w.style.left = (r.left + r.width/2) + "px";
      w.style.top  = (r.top + r.height/2) + "px";
      document.body.appendChild(w);
      setTimeout(function(){ w.remove(); }, 900);
    }},
    {id:"regen", ab:3, lauf:3, tu:function(){ rain(); }},
    {id:"kette", ab:5, tu:function(){
      var dots = root.querySelectorAll(".hero .dot.voll");
      [].forEach.call(dots, function(d, i){
        setTimeout(function(){ d.classList.add("pling"); }, i*90);
      });
    }},
    {id:"sterne", ab:8, tu:function(el){
      burstAt(el, {count:20, power:8, form:"stern", scale:1.5, life:1.5,
        colors:[css("--yolk"), "#F2D07A", css("--flame")], spread:"all"});
    }},
    {id:"katze", ab:10, tu:function(el){
      var r = el.getBoundingClientRect();
      cat.komm(el);
    }},
    {id:"funken", ab:12, tu:function(){
      for(var i=0;i<3;i++) (function(k){
        setTimeout(function(){
          burst(innerWidth*Math.random(), -10,
            {count:14, power:1.5, g:0.05, drift:1.4, form:"rund", scale:.7, life:3,
             colors:[css("--yolk"), "#F4E2B0"], spread:"all"});
        }, k*260);
      })(i);
    }},
    {id:"feuerwerk", ab:14, lauf:7, tu:function(el){
      var r = el.getBoundingClientRect();
      [0,220,440].forEach(function(ms, i){
        setTimeout(function(){
          burst(r.left + r.width*(0.2 + 0.3*i), r.top - i*30,
            {count:22, power:10, spread:"all", scale:1.2, life:1.4});
        }, ms);
      });
    }},
    {id:"spirale", ab:18, tu:function(el){
      var r = el.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2;
      for(var i=0;i<26;i++) (function(k){
        setTimeout(function(){
          var w = k/26 * Math.PI*4;
          burst(x + Math.cos(w)*k*2.2, y + Math.sin(w)*k*2.2,
            {count:1, power:2, form:"rund", scale:1.1, life:1.6, spread:"all"});
        }, k*22);
      })(i);
    }},
    {id:"herzen", ab:21, tu:function(el){
      burstAt(el, {count:16, power:5, form:"rund", scale:1.3, life:2, spread:"all",
        colors:[css("--berry"), "#E8A0B8"]});
    }},
    {id:"nachtlicht", ab:1, nur:"nacht", tu:function(el){
      el.classList.add("fx-glimm");
      setTimeout(function(){ el.classList.remove("fx-glimm"); }, 1600);
    }},
    {id:"stille", ab:6, tu:function(){
      // Absicht: gar nichts. Manchmal ist das die schoenste Antwort.
      flash("…", false, 900);
    }}
  ];

  var gesehen = holJson("kur.fx", {});

  /* Waehlt bis zu "wie viele" Effekte, die gerade erlaubt sind. */
  function effektWahl(wieViele, kontext){
    var kand = EFFEKTE.filter(function(e){
      if(e.ab > kontext.tag) return false;
      if(e.lauf && kontext.st < e.lauf) return false;
      if(e.nur === "nacht" && kontext.p !== "nacht") return false;
      if(!e.nur && kontext.p === "nacht" && e.id !== "welle" && e.id !== "stille") return false;
      return true;
    });
    var raus = [];
    for(var k=0;k<wieViele && kand.length;k++){
      var gew = [], summe = 0;
      kand.forEach(function(e){
        var n = gesehen[e.id] || 0;
        var w = n === 0 ? 4 : 1/Math.pow(1+n, 0.9);   // Unbekanntes zuerst
        gew.push(w); summe += w;
      });
      var r = Math.random()*summe, acc = 0, tr = kand.length-1;
      for(var j=0;j<kand.length;j++){ acc += gew[j]; if(r <= acc){ tr = j; break; } }
      var e2 = kand.splice(tr,1)[0];
      gesehen[e2.id] = (gesehen[e2.id] || 0) + 1;
      raus.push(e2);
    }
    merk("kur.fx", JSON.stringify(gesehen));
    return raus;
  }

  /* Der erste Haken des Tages: je laenger der Lauf, desto mehr passiert.
     Jeder weitere Haken: manchmal was, meistens nichts extra. */
  function zeremonie(el, erst){
    if(!el) return;
    var kontext = {tag: Math.max(1, dayNumber(today())), st: personStreak(me), p: phase()};
    var wieViele = erst
      ? 1 + Math.min(2, Math.floor(kontext.st / 6))
      : (Math.random() < 0.3 ? 1 : 0);
    effektWahl(wieViele, kontext).forEach(function(e, i){
      setTimeout(function(){ try { e.tu(el); } catch(err){} }, i*180);
    });
  }

  /* Der erste Haken am Tag ist ein Pieks, der zehnte ein Fest.
     n = wie viele Sachen heute schon stehen, 0 -> leise, 12+ -> volle Breitseite. */
  function zing(el, n, extra){
    var k = Math.min(1, Math.max(0, (n - 1 + (extra || 0)) / 11));
    burstAt(el, {
      count: Math.round(7 + k*30),
      power: 4.5 + k*8,
      scale: 1 + k*0.9,
      life:  1 + k*0.8,
      spread: k > 0.5 ? "all" : null
    });
    // Ab der Haelfte kommt Nachschlag von den Seiten dazu.
    var nachschlag = Math.floor(k * 3);
    for(var i=0;i<nachschlag;i++){
      (function(j){
        setTimeout(function(){
          var r = el.getBoundingClientRect();
          burst(r.left + r.width*(j%2 ? 0.1 : 0.9), r.top + r.height/2,
            {count:8 + Math.round(k*14), power:6 + k*7, scale:1 + k*0.6, spread:"all"});
        }, 90 + j*110);
      })(i);
    }
    buzz(k < 0.25 ? 8 : k < 0.6 ? [10,40,14] : [12,40,16,40,24]);
    return k;
  }

  /* Erstes Mal, Rueckkehr nach langer Pause, und der Tages-Streak.
     Gibt einen Faktor zurueck, der oben auf die Konfetti-Staerke draufkommt. */
  function bonus(hid, n){
    var extra = 0;

    var since = daysSince(me, hid, viewDate);
    var neu = false;
    for(var i=1;i<=HEAT_DAYS && !neu;i++){
      for(var k in entry(shift(viewDate,-i), me)) { neu = true; }
    }
    if(since === -1 && neu){
      extra += 6;
      flash("Zum ersten Mal. 🌱", false, 3400);
      cat.say(cat.satz("neu"), 4000);
      rain();
      buzz([12,50,12,50,20]);
    } else if(since >= 7){
      extra += 4;
      flash(since >= 21 ? "Nach " + since + " Tagen wieder da. 👋" : "Lange nicht mehr. Schön. 🍃",
        false, 3400);
      cat.say(cat.satz("zurueck"), 3800);
      buzz([10,50,18]);
    }

    // Der erste Eintrag des Tages ist der wichtige: er haelt die Kette.
    if(n === 1){
      var st = personStreak(me);
      var hero = document.getElementById("hero");
      if(hero) hero.classList.add("blitz");
      extra += st >= 2 ? Math.min(6, st / 2) : 2;
      flash(st >= 28 ? "Vier Wochen am Stück. Jeden einzelnen Tag. 🏵"
          : st >= 14 ? st + " Tage am Stück. Zwei Wochen ohne Lücke. 🔥"
          : st >= 7  ? st + " Tage am Stück. Eine ganze Woche. 🔥"
          : st >= 2  ? "Der Tag zählt. " + st + " am Stück."
          : "Der Tag zählt.", false, 3600);
      if(st >= 7){ rain(); buzz([15,60,15,60,25]); }
      else buzz([10,50,14]);
    }
    return extra;
  }

  /* Runde Zahlen am Tag kriegen ihren eigenen Moment. */
  function dayMilestone(n){
    var key = viewDate + ":n" + n;
    if(flashOnce[key]) return;
    if(n === 5){
      flashOnce[key] = true;
      flash("Fünf. Heute hast du Lust. 🌤", false, 3000);
    } else if(n === 10){
      flashOnce[key] = true;
      flash("Zehn. Alles Zugabe. 🎊", false, 3800);
      rain();
      buzz([15,60,15,60,30]);
    } else if(n === 20){
      flashOnce[key] = true;
      flash("Zwanzig. Was für ein Übermut. 🎪", false, 4200);
      rain();
      setTimeout(rain, 500);
      buzz([20,60,20,60,20,60,40]);
    }
  }

  function herz(c, r){
    var s = r / 9;
    c.beginPath();
    c.moveTo(0, 3.2*s);
    c.bezierCurveTo(-5*s, -1.4*s, -3*s, -5.2*s, 0, -2.1*s);
    c.bezierCurveTo(3*s, -5.2*s, 5*s, -1.4*s, 0, 3.2*s);
    c.closePath(); c.fill();
  }

  function stern(c, r){
    c.beginPath();
    for(var i=0;i<10;i++){
      var rad = i%2 ? r*0.42 : r;
      var w = Math.PI/5 * i - Math.PI/2;
      c[i ? "lineTo" : "moveTo"](Math.cos(w)*rad, Math.sin(w)*rad);
    }
    c.closePath(); c.fill();
  }

  function burstAt(el, opts){
    if(!el) return;
    var r = el.getBoundingClientRect();
    burst(r.left + r.width/2, r.top + r.height/2, opts);
  }

  function rain(){
    for(var i=0;i<5;i++){
      (function(k){
        setTimeout(function(){
          burst(innerWidth*(0.15 + 0.7*Math.random()), innerHeight*0.28,
            {count:26, power:11, spread:"all"});
        }, k*130);
      })(i);
    }
  }



  /* ==================================================================
     Automatischer Tracker

     Kein Haekchen, sondern Messung: wann war die App offen, wie lange,
     wie oft. Aus dem Abstand zwischen dem letzten Oeffnen am Abend und
     dem ersten am naechsten Morgen wird die Nacht geschaetzt.
     ================================================================== */
  var APP_ID = "app";
  var NACHT_MIN = 180, NACHT_MAX = 840;   // 3 bis 14 Stunden gelten als Nacht

  function appRec(date, pid){
    var v = get(date, pid || me, APP_ID);
    return (v && typeof v === "object" && !Array.isArray(v)) ? v : null;
  }
  function minuteOfDay(d){ return d.getHours()*60 + d.getMinutes(); }
  function span(m){
    if(m < 60) return m + " min";
    var h = Math.floor(m/60), r = m%60;
    return r ? h + " h " + r + " min" : h + " h";
  }

  /* Die Nacht, die in diesen Tag hineinfuehrt.
     Am liebsten die tatsaechlich gemessene Pause (g/gs) — die stimmt auch,
     wenn jemand um halb eins noch mal reinschaut. Sonst der Umweg ueber
     letztes Oeffnen am Vortag und erstes an diesem Tag. */
  function nacht(date){
    var heute = appRec(date);
    if(heute && heute.g >= NACHT_MIN && heute.g <= NACHT_MAX && heute.gs != null){
      return {min:heute.g, von:heute.gs, bis:(heute.gs + heute.g) % 1440, gemessen:true};
    }
    var vor = appRec(shift(date,-1));
    if(!vor || !heute || vor.l == null || heute.f == null) return null;
    var m = (1440 - vor.l) + heute.f;
    if(m < NACHT_MIN || m > NACHT_MAX) return null;
    return {min:m, von:vor.l, bis:heute.f, gemessen:false};
  }

  var tracker = (function(){
    var tag = null, rec = null, dirty = false, lastFlush = 0, beats = 0;

    function frisch(){
      var m = minuteOfDay(new Date());
      return {f:m, l:m, m:0, n:0};
    }
    function laden(){
      tag = today();
      var vorhanden = appRec(tag);
      rec = vorhanden
        ? {f:vorhanden.f, l:vorhanden.l, m:vorhanden.m||0, n:vorhanden.n||0,
           g:vorhanden.g||0, gs:vorhanden.gs}
        : frisch();
      if(!rec.g){ delete rec.g; delete rec.gs; }
    }
    function stempel(){
      var m = minuteOfDay(new Date());
      if(rec.f == null || m < rec.f) rec.f = m;
      rec.l = m;
      dirty = true;
      applyLocal(tag, me, APP_ID, rec);
    }
    /* Wie lange war zwischen dem letzten Lebenszeichen und jetzt nichts?
       Das ist die Offline-Zeit — nachts eben der Schlaf. */
    function luecke(){
      var vorher = +hol("kur.app.zuletzt", 0) || 0;
      merken();
      if(!vorher) return;
      var min = Math.round((Date.now() - vorher) / 60000);
      if(min < NACHT_MIN || min > NACHT_MAX) return;
      if((rec.g || 0) >= min) return;          // eine längere steht schon
      rec.g = min;
      rec.gs = minuteOfDay(new Date(vorher));
      dirty = true;
    }
    function merken(){
      merk("kur.app.zuletzt", Date.now());
    }

    function geoeffnet(){
      if(!me) return;
      if(tag !== today()){ schreiben(true); laden(); }
      luecke();
      rec.n = (rec.n || 0) + 1;
      stempel();
      schreiben(true);
    }
    function schlag(){
      if(!me || document.hidden) return;
      if(tag !== today()){ schreiben(true); laden(); rec.n = (rec.n||0) + 1; }
      rec.m = (rec.m || 0) + 1;
      stempel();
      merken();
      beats++;
      if(beats % 5 === 0) renderBg();   // sparsam neu zeichnen
      schreiben(false);
    }
    /* Hoechstens alle fuenf Minuten schreiben — ausser beim Weggehen. */
    function schreiben(sofort){
      if(!me || !rec || !dirty) return;
      var now = Date.now();
      if(!sofort && now - lastFlush < 300000) return;
      lastFlush = now;
      dirty = false;
      var body = JSON.stringify({date:tag, person:me, habit:APP_ID, value:rec});
      // Zaehlt in pending wie jeder andere Schreibvorgang: sonst laeuft der
      // Poll mitten hinein und ersetzt state.log durch einen Serverstand, der
      // diese Messung noch nicht kennt — die Karte springt dann bis zu fuenf
      // Minuten zurueck. keepalive bleibt, damit das Schreiben beim Weggehen
      // die Seite ueberlebt.
      pending++;
      try {
        fetch("/api/entry", {
          method:"POST", headers:{"content-type":"application/json"},
          body:body, keepalive:true
        }).then(function(){ fertig(); }, function(e){ fertig(e); });
      } catch(e){ fertig(e); }
    }

    function start(){
      if(!me) return;
      laden();
      geoeffnet();
      setInterval(schlag, 60000);
      addEventListener("visibilitychange", function(){
        if(document.hidden){ merken(); schreiben(true); }
        else geoeffnet();
      });
      addEventListener("pagehide", function(){ merken(); schreiben(true); });
    }
    return {start:start};
  })();


  /* ==================================================================
     Was die Katze sagen kann

     Jede Zeile hat ein "ab": den Kurtag, ab dem sie überhaupt auftauchen
     darf. So lernt die Katze über die vier Wochen dazu, statt am ersten
     Tag schon alles gesagt zu haben. Was oft gehört wurde, kommt seltener
     — darum kümmert sich waehle().

     Platzhalter: {v} Vorschlag, {st} Tage am Stück, {tag} Kurtag,
     {name} Name, {best} bester Lauf.
     ================================================================== */
  var KATZE = {
    /* Der Tag hat noch nichts. Einladen, nie mahnen. */
    leer: [
      {ab:1,  t:"Guten Morgen. Eine Kleinigkeit, und der Tag zählt schon.{v}", wenn:function(c){ return c.p === "morgen"; }},
      {ab:1,  t:"Der Tag ist noch ganz leer. Das Schöne daran: eine Sache reicht.{v}"},
      {ab:1,  t:"Mittendrin. Eine Kleinigkeit reicht für heute.{v}", wenn:function(c){ return c.p === "tag"; }},
      {ab:1,  t:"Der Abend ist ein guter Zeitpunkt für was Kleines.{v}", wenn:function(c){ return c.p === "abend"; }},
      {ab:2,  t:"Gestern hat gezählt. Heute reicht wieder eine Kleinigkeit.{v}", wenn:function(c){ return c.st === 1 && !c.gesternLeer; }},
      {ab:2,  t:"Gestern war nichts. Einmal auslassen ist nichts — zweimal wär schade.{v}", wenn:function(c){ return c.gesternLeer; }},
      {ab:5,  t:"Ein freier Tag gehört dazu. Heute wieder eine Kleinigkeit, dann läuft's weiter.{v}", wenn:function(c){ return c.gesternLeer; }},
      {ab:9,  t:"Die Kette hat ein Loch. Das ist normal — sie reißt erst, wenn zwei nebeneinander liegen.{v}", wenn:function(c){ return c.gesternLeer; }},
      {ab:3,  t:"{st} Tage am Stück. Eine Kleinigkeit hält die Kette.{v}", wenn:function(c){ return c.st >= 2; }},
      {ab:4,  t:"Ich hab mich schon hingesetzt. Fang du an, ich guck zu.{v}"},
      {ab:5,  t:"Wir müssen heute nichts reißen. Nur da sein.{v}"},
      {ab:6,  t:"Kleine Sachen, viele Tage. So war der Deal.{v}"},
      {ab:8,  t:"Zweite Woche. Ich kenn dich langsam.{v}"},
      {ab:8,  t:"Du hast das jetzt {tag} Tage lang gemacht. Heute wieder nur eine Sache.{v}"},
      {ab:10, t:"Manche Tage sind zäh. Für die gibt es die kleinen Sachen.{v}"},
      {ab:12, t:"Ich mach mir keine Sorgen. Du kommst immer wieder.{v}"},
      {ab:15, t:"Dritte Woche. Wir sind ein eingespieltes Team.{v}"},
      {ab:15, t:"Weißt du noch, Tag eins? Da hast du unterschrieben. Nicht perfekt, aber täglich.{v}"},
      {ab:18, t:"Dein bester Lauf waren {best} Tage. Heute ist wieder so einer möglich.{v}", wenn:function(c){ return c.best >= 3; }},
      {ab:22, t:"Letzte Woche. Nichts wird jetzt anders — eine Kleinigkeit reicht immer noch.{v}"},
      {ab:26, t:"Es sind nur noch ein paar Tage. Ich bleib trotzdem sitzen.{v}"},
      {ab:29, t:"Die vier Wochen sind rum. Ich bin noch da, falls du magst.{v}"}
    ],

    /* Der Tag ist gesichert. Ab hier ist alles freiwillig. */
    satt: [
      {ab:1,  t:"Der Tag zählt schon. Alles weitere ist Zugabe."},
      {ab:1,  t:"Heute steht was. Der Rest ist geschenkt."},
      {ab:1,  t:"Du warst da. Mehr war nie der Deal."},
      {ab:2,  t:"Nicht perfekt. Aber täglich. Läuft."},
      {ab:3,  t:"{st} Tage am Stück. Ich zähl die mit.", wenn:function(c){ return c.st >= 3; }},
      {ab:4,  t:"Ich hab nichts gemacht heute. Du schon. Passt so."},
      {ab:5,  t:"Wenn du magst, noch was.{v} Ganz ohne Druck.", wenn:function(c){ return !!c.v; }},
      {ab:7,  t:"Eine Woche. Und keine davon musste groß sein."},
      {ab:9,  t:"Ich mag, wie du das machst. Leise."},
      {ab:11, t:"Zwischenstand: {tag} Tage dabei. Kein einziger davon war Pflicht."},
      {ab:14, t:"Zwei Wochen. Wir könnten langsam Möbel zusammen kaufen."},
      {ab:16, t:"Du bist heute schon da gewesen. Ich leg mich wieder hin."},
      {ab:19, t:"So sieht das aus, wenn was zur Gewohnheit wird. Unspektakulär."},
      {ab:21, t:"Drei Wochen. Ich hätte das ehrlich gesagt nicht gewettet. (Doch, hätte ich.)"},
      {ab:24, t:"Kurz vor Schluss. Und immer noch dieselbe Regel: eine reicht."},
      {ab:28, t:"Tag {tag}. Das war die Kur. Du warst da, immer wieder."},
      {ab:29, t:"Offiziell vorbei. Inoffiziell mach ich weiter, wenn du willst."}
    ],

    /* Erster Haken des Tages. */
    erst: [
      {ab:1,  t:"Das war's schon. Der Tag zählt."},
      {ab:1,  t:"Fertig. Mehr war nie nötig."},
      {ab:3,  t:"Das war's schon. {st} Tage am Stück.", wenn:function(c){ return c.st >= 2; }},
      {ab:5,  t:"Kette gehalten. Ich hab's gesehen."},
      {ab:7,  t:"Eine Woche voll. Und es hat jedes Mal so wenig gebraucht."},
      {ab:9,  t:"Zack. Tag gesichert."},
      {ab:12, t:"Du machst das inzwischen fast nebenbei."},
      {ab:15, t:"{st} Tage. Ich fang an, das für normal zu halten.", wenn:function(c){ return c.st >= 7; }},
      {ab:20, t:"Immer noch da. Das ist das ganze Kunststück."},
      {ab:26, t:"Fast durch. Und heute wieder nur eine Kleinigkeit gebraucht."}
    ],

    /* Jeder weitere Haken. */
    mehr: [
      {ab:1,  t:"Zugabe."},
      {ab:1,  t:"Schau an."},
      {ab:2,  t:"Freiwillig ist das Schönste."},
      {ab:4,  t:"Nur zu, wenn du magst."},
      {ab:6,  t:"Heute hast du Lust, was?"},
      {ab:9,  t:"Ich mach mit. Also gedanklich."},
      {ab:13, t:"Du brauchst mich hier gar nicht mehr."},
      {ab:17, t:"Weiter so — aber wirklich nur, wenn's leicht geht."},
      {ab:23, t:"Der Endspurt sieht entspannt aus von hier."}
    ],

    /* Zum ersten Mal überhaupt gemacht. */
    neu: [
      {ab:1,  t:"Das war neu! Ich hab zugeschaut."},
      {ab:2,  t:"Noch nie dagewesen. Notiert."},
      {ab:6,  t:"Nach {tag} Tagen noch was Neues. Respekt."},
      {ab:12, t:"Ich dachte, ich kenne dein Repertoire."},
      {ab:20, t:"Premiere in Woche vier. Frech."}
    ],

    /* Nach langer Pause wieder aufgetaucht. */
    zurueck: [
      {ab:1,  t:"Die hattest du verlegt."},
      {ab:1,  t:"Wieder aufgetaucht!"},
      {ab:4,  t:"Ich dachte schon, die wär ausgezogen."},
      {ab:9,  t:"Hallo, alte Bekannte."},
      {ab:16, t:"Kommt alles wieder, wenn man wartet."}
    ],

    /* Streicheln: schnurren, rollen, jagen, wegflitzen. */
    schnurr: [
      {ab:1,  t:"Oh. Hallo."},
      {ab:1,  t:"Weiter. Nicht aufhören."},
      {ab:3,  t:"Genau da, ja."},
      {ab:7,  t:"Das ist jetzt unser Ding, oder?"},
      {ab:14, t:"Zwei Wochen Streicheleinheiten. Ich führ Buch."},
      {ab:21, t:"Du kannst gut kraulen. Musste mal gesagt werden."}
    ],
    roll: [
      {ab:1,  t:"Bauch. Aber nur kurz."},
      {ab:1,  t:"Ich rolle jetzt."},
      {ab:5,  t:"Das war knapp."},
      {ab:11, t:"Kein Bauch heute. Doch, Bauch."},
      {ab:18, t:"Ich mach das nur bei dir."}
    ],
    jagd: [
      {ab:1,  t:"Da war was!"},
      {ab:1,  t:"Mein Schwanz. Schon wieder."},
      {ab:4,  t:"Verfolgungsjagd."},
      {ab:10, t:"Diesmal krieg ich ihn."},
      {ab:17, t:"Wir sind beide dran an unseren Sachen."}
    ],
    weg: [
      {ab:1,  t:"Zu viel Nähe!"},
      {ab:1,  t:"Fang mich doch."},
      {ab:3,  t:"Hihi."},
      {ab:8,  t:"Ich bin gleich wieder da. Wie immer."},
      {ab:15, t:"Das ist ein Spiel. Du weißt das inzwischen."}
    ],

    /* Mitten in der Nacht. Nie mahnend, immer fragend. */
    nacht: [
      {ab:1,  t:"Es ist spät. Willst du wirklich noch was — oder eigentlich ins Bett?"},
      {ab:1,  t:"Ich schlaf schon halb. Du dürftest auch."},
      {ab:1,  t:"Was hält dich gerade wach?"},
      {ab:2,  t:"Morgen ist auch noch ein Tag. Der zählt dann wieder von vorn."},
      {ab:3,  t:"Bist du gerade gut zu dir? Ehrliche Frage."},
      {ab:4,  t:"Wenn dich was umtreibt: schreib's in den Satz zum Tag. Dann liegt es da und nicht in dir."},
      {ab:5,  t:"Der Tag ist gelaufen, so oder so. Schlaf ist auch eine Kleinigkeit für dich."},
      {ab:7,  t:"Wir zwei um diese Zeit. Wieder mal.", wenn:function(c){ return c.tiefe > 0.4; }},
      {ab:8,  t:"Noch wach wegen was Schönem oder wegen was Schwerem?"},
      {ab:10, t:"Ich frag nicht mehr, ob du müde bist. Ich frag, ob du gut zu dir bist."},
      {ab:12, t:"Es ist wirklich spät. Bett wäre jetzt die freundlichste Sache.", wenn:function(c){ return c.tiefe > 0.5; }},
      {ab:14, t:"Zwei Wochen kenn ich dich jetzt. Du wirst nachts nachdenklich, oder?"},
      {ab:16, t:"Was auch immer da noch offen ist — morgen sieht es kleiner aus."},
      {ab:19, t:"Leg dich hin. Ich pass auf die Kette auf."},
      {ab:22, t:"Kurz vor Ende der Kur, und du bist um diese Zeit noch wach. Alles okay bei dir?"}
    ],

    /* Wieder da nach dem Verstecken. */
    versteck: [
      {ab:1,  t:"Da bin ich wieder."},
      {ab:1,  t:"Hab nur kurz was erledigt."},
      {ab:2,  t:"Du hast mich gesucht, oder?"},
      {ab:6,  t:"Ich war die ganze Zeit hier. Ungefähr."},
      {ab:13, t:"Neues Versteck. Gutes Versteck."},
      {ab:20, t:"Irgendwann findest du alle."}
    ]
  };

  /* ==================================================================
     Die Katze

     Sie wohnt am unteren Rand, laeuft herum, versteckt sich, schaut um
     Ecken. Man kann sie streicheln. Je mehr am Tag steht, desto wacher
     ist sie — und wenn lange nichts passiert, stupst sie an.
     ================================================================== */
  var cat = (function(){

    var el = document.createElement("div");
    el.id = "cat";
    el.hidden = true;
    el.innerHTML = '<button class="cat-btn" aria-label="Die Katze streicheln">' +
        '<canvas class="cat-canvas" aria-hidden="true"></canvas>' +
      '</button><div class="cat-say" hidden></div>';
    document.body.appendChild(el);

    var btn = el.querySelector(".cat-btn");
    var leinwand = el.querySelector(".cat-canvas");
    var say = el.querySelector(".cat-say");
    var aktPose = "sit";
    var uhr0 = 0, letzteZeit = 0;
    var pos = {x:24, y:0}, timer = null, sayTimer = null, poseTimer = null;
    var pets, awake = true, lastPoke = Date.now(), lastSay = 0;
    pets = +hol("kur.cat.pets", 0) || 0;
    if(pets >= 10) el.classList.add("has-bow");

    function band(){
      // Sie wohnt am unteren Rand — hoch genug, dass sie nicht auf der
      // Statusleiste sitzt, tief genug, dass sie den Inhalt nicht zudeckt.
      var top = Math.max(70, innerHeight - 132);
      return top + Math.random() * 42;
    }
    /* Nur noch fuer die Posen, bei denen das Wegblenden Absicht ist:
       verstecken, um die Ecke linsen, nur den Schwanz zeigen. Alles
       andere laeuft ueber KatzeWelt und wird Bild fuer Bild gesetzt. */
    /* Gerechnet wird immer in der alten Groesse — 72x56, wie die Welt sie
       kennt. Gewachsen wird nur im Bild: transform-origin liegt im CSS unten
       in der Mitte, der Fusspunkt bleibt beim Skalieren also stehen. Damit
       muss weder die Welt noch der Abgang ueber den Rand etwas davon wissen. */
    function stellen(x, y){
      el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)" +
                           " scale(" + leben().gr.toFixed(3) + ")";
    }
    /* Eine Fahrt ist die CSS-Ueberblendung von place(). Sie dauert, pos ist
       aber sofort am Ziel — 1100 ms lang steht die Katze also woanders, als
       jede Zahl in dieser Datei behauptet.

       In dieser Luecke darf die Welt nicht uebernehmen. Tut sie es, setzt das
       naechste Bild in malen() transitionDuration auf 0 und stellt die Katze
       an ihre eigene Zahl: sie verschwindet mitten auf der Seite und kommt am
       Rand wieder herein. Das war der gemeldete Sprung von A nach B, und er
       traf jedes Mal, wenn waehrend eines Abgangs irgendetwas pose("sit")
       rief — ein gesetztes Haekchen genuegt.

       Also: waehrend einer Fahrt fuehrt die App. Erst an deren Ende erfaehrt
       die Welt, wo die Katze steht, und darf weitermachen. */
    var fahrt = null, fahrtTimer = null;
    function weltFuehren(){
      if(!window.KatzeWelt) return;
      window.KatzeWelt.manuell(!!GEFUEHRT[aktPose] || !!versteck || !!fahrt);
    }
    function fahrtEnde(){
      fahrt = null;
      clearTimeout(fahrtTimer);
      if(!window.KatzeWelt) return;
      window.KatzeWelt.setzen(pos.x + 36, pos.y + 56);
      weltFuehren();
    }
    function place(x, y, ms){
      pos.x = x; pos.y = y;
      ms = ms === undefined ? 900 : ms;
      el.style.transitionDuration = ms + "ms";
      stellen(x, y);
      clearTimeout(fahrtTimer);
      if(!ms){ fahrtEnde(); return; }
      fahrt = true;
      weltFuehren();
      fahrtTimer = setTimeout(fahrtEnde, ms);
    }
    /* Ausser Sicht heisst jetzt: ueber den Rand hinaus. Frueher gab es dafuer
       "is-hide" mit opacity:0 — sie loeste sich auf der Stelle auf. */
    function draussen(){ return pos.x + 72 < 0 || pos.x > innerWidth; }
    /* Bei diesen Posen fuehrt die App, sonst die Welt. */
    var GEFUEHRT = {"peek-l":1, "peek-r":1, abgang:1};
    /* Und bei diesen tut sie etwas an Ort und Stelle. Die Welt muss dafuer
       stillhalten, sonst gewinnt ihre Pose beim Zeichnen (weltPose || aktPose)
       und die Ruhepose ist nur noch eine CSS-Animation auf einer laufenden
       Katze. Gemessen: von 93 Bildern mit is-purr zeigten 21 wirklich das
       Schnurren, der Rest lief, sprang oder duckte sich dabei.

       "sit" gehoert nicht dazu — genau damit uebergibt die App an die Welt.
       anhalten() bricht keinen Sprung ab, siehe cat-welt.js. */
    var HALTEN = {roll:1, purr:1, knead:1, belly:1, loaf:1, sleep:1,
                  tailplay:1, pounce:1, duck:1, chase:1, hop:1};
    /* Diese beiden zeigen absichtlich nur einen Teil von ihr — und ergeben nur
       am Bildrand einen Sinn. Sie zeigen aber immerhin eine Katze.

       "tailonly" — nur der wedelnde Schwanz, ohne Koerper — ist ersatzlos
       weg. Die Pose war darauf angewiesen, dass Timer, CSS-Ueberblendung und
       Weltposition auf den Frame genau zusammenpassen; ging eines davon
       daneben, stand ein Schwanz ohne Katze mitten auf der Seite. Zweimal
       nachgebessert, zweimal wiedergekommen. Fuer neun Sekunden Schwanz am
       Bildrand ist das zu teuer. */
    var RANDPOSEN = {"peek-l":1, "peek-r":1};
    function pose(name, ms){
      aktPose = name;
      if(window.KatzeWelt){
        /* Wer hinter einer Karte wartet, wird auch von der Welt nicht
           herausgeholt: sonst spaziert sie unsichtbar weiter und taucht in
           der naechsten Luecke scheibchenweise wieder auf. Dasselbe gilt fuer
           eine laufende Fahrt — darum entscheidet weltFuehren(), nicht der
           Posenname allein. */
        weltFuehren();
        if(HALTEN[name]) window.KatzeWelt.anhalten();
      }
      el.className = el.className.replace(/\bis-\S+/g, "").trim() + " is-" + name;
      if(pets >= 10) el.classList.add("has-bow");
      clearTimeout(poseTimer);
      clearTimeout(abgangTimer);
      if(ms) poseTimer = setTimeout(function(){ pose("sit"); }, ms);
    }
    /* Hinausgehen und erst draussen verschwinden.
       place() schiebt ueber eine CSS-Ueberblendung — 1100 ms lang ist die
       Katze also noch zu sehen. Die Zielpose wurde trotzdem sofort gesetzt:
       beim "nur der Schwanz schaut raus" verlor sie augenblicklich ihren
       Koerper, und ein einzelner Schwanz rutschte quer durch die Haekchen,
       bis er den Rand erreichte. Erst laufen, dann die Pose. */
    var abgangTimer = null;
    function abgang(x, y, ms, ziel){
      var nachLinks = x < pos.x;
      pose("abgang");
      el.classList.toggle("flip", nachLinks);
      place(x, y, ms);
      abgangTimer = setTimeout(function(){ pose(ziel); }, ms);
    }
    /* ---- Zwei Waechter -------------------------------------------
       Beide gegen dasselbe: ein Bild, das aussieht, als waere sie versetzt
       oder zerschnitten worden.

       Der erste: ein Schwanz ohne Katze gehoert an den Bildrand. Steht sie
       mitten auf der Seite, ist die Randpose falsch — dann uebernimmt die
       Welt und sie geht weiter.

       Der zweite: verdeckt heisst ganz verdeckt. Sie wartet hinter einer
       Karte; scrollt die Seite dabei, wandert die Karte unter ihr weg und sie
       liegt in der Luecke zwischen zwei Karten. Zu sehen war dann eine
       Scheibe von ihr — meistens der Schwanz, mitten im Bild. Ragt sie
       irgendwo hervor, ist das Versteck vorbei. */
    var versteck = null, gewacht = 0;
    function versteckEnde(){
      if(!versteck) return;
      clearTimeout(versteck.warten);
      clearTimeout(versteck.scharf);
      clearTimeout(versteck.decken);
      versteck = null;
      document.body.classList.remove("katz-verdeckt");
      pose("sit");
      if(window.KatzeWelt) window.KatzeWelt.streunen();
    }
    function wachen(){
      /* Waehrend einer Fahrt ist pos das Ziel, nicht die Stelle, an der sie
         zu sehen ist. Darueber laesst sich nicht urteilen — und der Waechter,
         der genau diesen Fall abfangen sollte, war fuer ihn blind. */
      if(fahrt) return;
      if(RANDPOSEN[aktPose] && pos.x > -12 && pos.x + 72 < innerWidth + 12){
        pose("sit");
        if(window.KatzeWelt) window.KatzeWelt.streunen();
        return;
      }
      if(!versteck || !versteck.wachsam) return;
      var r = versteck.karte.getBoundingClientRect();
      if(pos.x >= r.left - 4 && pos.x + 72 <= r.right + 4 &&
         pos.y >= r.top - 4 && pos.y + 56 <= r.bottom + 4) return;
      versteckEnde();
    }

    /* Jedes Einzelbild wird gerechnet, nicht geladen. Was die Pose
       bedeutet, steht in cat-pixel.js; hier kommt nur dazu, wohin sie
       gerade schaut und wie zutraulich sie schon ist. */
    function malen(now){
      requestAnimationFrame(malen);
      if(el.hidden || document.hidden || !window.KatzeBild) return;
      if(!uhr0) uhr0 = now;
      var dt = letzteZeit ? Math.min((now - letzteZeit) / 1000, 0.1) : 0;
      letzteZeit = now;
      /* Viermal in der Sekunde reicht — jedes Bild waere ein Layout je Bild. */
      if(now - gewacht > 250){ gewacht = now; wachen(); }

      /* Die Welt sagt, wo sie steht und was sie dabei tut. Gibt sie keine
         Pose zurueck, steht sie still und die Szene bestimmt das Bild. */
      var weltPose = null, theta = null, wackel = 0, kantePh = 0;
      if(window.KatzeWelt){
        var b = window.KatzeWelt.tick(dt);
        if(b){
          pos.x = b.fx - 36; pos.y = b.fy - 56;
          el.style.transitionDuration = "0ms";
          stellen(pos.x, pos.y);
          el.classList.toggle("flip", b.dir < 0);
          weltPose = b.pose;
          theta = b.theta === undefined ? null : b.theta;
          wackel = b.wackel || 0;
          kantePh = b.kante || 0;
        }
      }
      var L = leben();
      window.KatzeBild.zeichne(leinwand, {
        pose: weltPose || aktPose,
        spiel: L.stufe,
        schwung: L.schwung,
        schleife: pets >= 10,
        blick: window.KatzeWelt ? window.KatzeWelt.blick() : 0,
        theta: (weltPose === "walk" || weltPose === "chase") ? theta : null,
        wackel: wackel,
        kante: kantePh,
        pixel: 3
      }, (now - uhr0) / 1000);
    }
    requestAnimationFrame(malen);

    /* Sie schaut dorthin, wo etwas passiert. Beim Zeiger reicht Hinsehen;
       ein Klick oder ein umgelegtes Haekchen ist ihr manchmal einen Weg
       wert. Genau das macht der Unterschied zum alten Herumspringen. */
    var letzterBlick = 0;
    document.addEventListener("pointermove", function(ev){
      if(!window.KatzeWelt || Date.now() - letzterBlick < 120) return;
      letzterBlick = Date.now();
      window.KatzeWelt.schau(ev.clientX, ev.clientY, false);
    }, {passive:true});
    document.addEventListener("pointerdown", function(ev){
      if(!window.KatzeWelt) return;
      window.KatzeWelt.schau(ev.clientX, ev.clientY, Math.random() < 0.3);
      lastPoke = Date.now();
    }, true);

    /* Aendert sich etwas an einer Zeile — Haekchen um, Chip gesetzt —,
       dreht sie den Kopf hin und geht manchmal nachsehen. */
    if(window.MutationObserver && root){
      var merker = 0;
      new MutationObserver(function(list){
        if(!window.KatzeWelt || el.hidden) return;
        if(Date.now() - merker < 900) return;
        for(var i=0;i<list.length;i++){
          var ziel = list[i].target;
          if(!ziel || !ziel.closest) continue;
          var zeile = ziel.closest(".row, .chip, .min-chip, .card");
          if(!zeile) continue;
          var r = zeile.getBoundingClientRect();
          if(r.top < 40 || r.top > innerHeight - 40) continue;
          merker = Date.now();
          window.KatzeWelt.schau(r.left + r.width / 2, r.top, Math.random() < 0.35);
          break;
        }
      }).observe(root, {subtree:true, attributes:true, attributeFilter:["class", "aria-checked"]});
    }

    function bubble(text, ms){
      if(!text) return;
      say.textContent = text;
      say.hidden = false;
      // Die Blase haengt an der Katze, darf aber nicht aus dem Bild laufen.
      var mitte = pos.x + 36;
      var halb = Math.min(240, innerWidth*0.6) / 2;
      var frei = Math.max(halb + 10, Math.min(innerWidth - halb - 10, mitte));
      say.style.left = (frei - pos.x) + "px";
      say.style.setProperty("--arrow", (mitte - frei) + "px");
      say.classList.add("show");
      lastSay = Date.now();
      clearTimeout(sayTimer);
      sayTimer = setTimeout(function(){
        say.classList.remove("show");
        setTimeout(function(){ say.hidden = true; }, 260);
      }, ms || 3400);
    }
    function pick(list){ return list[(Math.random()*list.length)|0]; }

    /* Was oft gehoert wurde, kommt seltener. Der Zaehler steht im
       localStorage, ueberlebt also die vier Wochen. */
    var gehoert = holJson("kur.cat.gehoert", {}), zuletzt = [];

    function ctx(){
      var t = today();
      var v = vorschlag();
      return {
        tag: Math.max(1, dayNumber(t)),
        st: me ? personStreak(me) : 0,
        n: me ? doneCount(t, me) : 0,
        best: me ? bestStreak(me) : 0,
        name: me ? personName(me) : "",
        p: phase(),
        gesternLeer: me ? gesternLeer(me) : false,
        tiefe: nachtTiefe(),
        sieben: me ? letzteSieben(me, t) : 0,
        v: v,
        vtext: v ? angebot(v) : ""
      };
    }
    function fuelle(t, c){
      return t.replace(/\{v\}/g, c.vtext)
              .replace(/\{st\}/g, c.st)
              .replace(/\{tag\}/g, c.tag)
              .replace(/\{best\}/g, c.best)
              .replace(/\{name\}/g, c.name);
    }
    function waehle(name, c){
      var pool = KATZE[name] || [];
      c = c || ctx();
      var kand = [];
      for(var i=0;i<pool.length;i++){
        var e = pool[i];
        if((e.ab || 1) > c.tag) continue;
        if(e.wenn && !e.wenn(c)) continue;
        kand.push({i:i, e:e});
      }
      if(!kand.length) return "";
      var gew = [], summe = 0;
      kand.forEach(function(k){
        var id = name + ":" + k.i;
        var w = 1 / Math.pow(1 + (gehoert[id] || 0), 1.6);
        if(zuletzt.indexOf(id) >= 0) w *= 0.05;      // gerade erst gesagt
        gew.push(w); summe += w;
      });
      var r = Math.random() * summe, acc = 0, treffer = kand.length - 1;
      for(var j=0;j<kand.length;j++){ acc += gew[j]; if(r <= acc){ treffer = j; break; } }
      var id = name + ":" + kand[treffer].i;
      gehoert[id] = (gehoert[id] || 0) + 1;
      zuletzt.push(id);
      if(zuletzt.length > 10) zuletzt.shift();
      merk("kur.cat.gehoert", JSON.stringify(gehoert));
      return fuelle(kand[treffer].e.t, c);
    }

    /* ---- Buddy ---------------------------------------------------
       Die Katze fuehrt durch den Tag: sie schlaegt genau eine kleine
       Sache vor, die gerade passt, und laest jede offen. Sie zaehlt nie
       auf, was fehlt, und bewertet keinen Tag. Der Massstab ist die
       Kette, nicht die Menge. */
    /* Ein Vorschlag, der zur Tageszeit passt — sonst irgendeiner. */
    function vorschlag(){
      if(!me) return null;
      var jetzt = phase(), t = today();
      var offen = dailyHabits().filter(function(h){
        return h.id !== NICHTS.id && h.id !== BEREIT.id && h.id !== FEIER.id &&
               !get(t, me, h.id);
      });
      if(!offen.length) return null;
      var passend = offen.filter(function(h){
        return h.when === jetzt || (jetzt === "nacht" && h.when === "abend");
      });
      return pick(passend.length ? passend : offen);
    }
    function angebot(h){
      if(!h) return "";
      return pick([
        " Wie wär's mit „" + h.name + "“?",
        " " + h.name + " wäre so eine.",
        " Zum Beispiel " + h.name + ".",
        " Ich hätte da: " + h.name + "."
      ]);
    }

    function buddy(){
      if(!me) return "";
      var c = ctx();
      if(c.p === "nacht") return waehle("nacht", c);
      return waehle(c.n === 0 ? "leer" : "satt", c);
    }

    /* ---- Szenen -------------------------------------------------- */
    function scene(){
      var n = me ? doneCount(today(), me) : 0;
      var r = Math.random();

      if(!awake){ awake = true; }

      // Nachts wird nicht getobt. Sie doest, schlaegt ab und zu die Augen
      // auf und fragt, ob es dir gut geht.
      if(istNacht()){
        pose("sleep");
        if(Math.random() < 0.55){
          setTimeout(function(){
            pose("hop", 700);
            bubble(waehle("nacht"), 6000);
            setTimeout(function(){ pose("sleep"); }, 1400);
          }, 1200);
        }
        return next(nachtTiefe() > 0.4 ? 240000 : 420000, 700000);
      }

      // Eigener Wurf, damit die Wahrscheinlichkeiten darunter bleiben, wie
      // sie waren — die Spielszenen kommen oben drauf, nicht statt etwas.
      var stufe = stufeZeigen();
      if(stufe >= 1 && Math.random() < 0.10 + stufe * 0.07){
        return spielszene(stufe);
      }

      if(n === 0 && r < 0.4){                 // müde, wenn nichts los ist
        pose("sleep");
        return next(9000, 16000);
      }
      if(r < 0.16){                            // ganz weg — wo ist sie hin?
        /* Frueher blendete sie hier auf der Stelle aus und ploppte irgendwo
           wieder auf. Sie geht jetzt entweder hinaus oder hinter eine Karte —
           aus dem Nichts erscheint und verschwindet sie nie. */
        if(Math.random() < 0.5 && hinterKarte()) return next(20000, 30000);
        var rechts = Math.random() < 0.5;
        abgang(rechts ? innerWidth + 40 : -110, band(), 1100, "sit");
        setTimeout(function(){
          pose("sit");                         // Welt uebernimmt: sie laeuft herein
          if(window.KatzeWelt) window.KatzeWelt.streunen();
          if(Math.random() < 0.5) setTimeout(function(){ bubble(waehle("versteck")); }, 1400);
        }, 7000 + Math.random()*12000);
        return next(20000, 30000);
      }
      if(r < 0.3){                             // linsen um die Ecke
        var links = Math.random() < 0.5;
        abgang(links ? -34 : innerWidth - 40, band(), 1100, links ? "peek-l" : "peek-r");
        return next(8000, 15000);
      }
      if(r < 0.52 && n >= 4){                  // Zoomies, wenn was los ist
        zoomies();
        return next(11000, 18000);
      }
      if(r < 0.62){
        pose("loaf");
        return next(9000, 16000);
      }
      // Standard: sie sucht sich selbst etwas — eine Kante entlang, auf
      // die naechste Karte hinueber oder eine Wand hoch. Frueher sprang
      // sie an eine Zufallsstelle; das sah nach Teleportieren aus.
      pose("sit");
      if(window.KatzeWelt) window.KatzeWelt.streunen();

      // Ab und zu ein Wort dazu.
      if(Math.random() < 0.45) setTimeout(function(){ bubble(buddy()); }, 1700);
      next(10000, 20000);
    }

    /* ---- Verspieltheit ------------------------------------------- */
    /* Sie taut auf. Die ersten Tage ist sie hoeflich und sitzt viel; dann
       faellt ihr auf, dass da hinten ein Schwanz ist; spaeter faengt sie ihn
       auch, knetet und macht Saetze; und irgendwann legt sie sich vor dir auf
       den Ruecken. Dieselbe Idee wie bei ihren Saetzen, die auch ein "ab"
       haben — es soll in Woche drei noch etwas Neues geben. */
    /* Die beiden Regler, aus denen alles Lebendige kommt.

       "stufe" ist der lange Bogen: Kurtag 1, 4, 10, 18 — sie waechst und
       bekommt Schmuck. "schwung" ist der Tag: wie viele Kleinigkeiten heute
       schon stehen. Sechs reichen fuer volle Fahrt; mehr aendert nichts mehr,
       sonst waere ein voller Tag Pflicht statt Zugabe.

       Beides wird hoechstens einmal je Sekunde neu bestimmt — malen() laeuft
       sechzigmal, und doneCount() zaehlt jedes Haekchen des Tages durch. */
    var kennzahl = {bis: 0, stufe: 0, schwung: 0, gr: 1};
    function leben(){
      var jetzt = Date.now();
      if(jetzt < kennzahl.bis) return kennzahl;
      kennzahl.bis = jetzt + 1000;
      kennzahl.stufe = spielstufe();
      var n = me ? doneCount(today(), me) : 0;
      kennzahl.schwung = Math.min(1, n / 6);
      kennzahl.gr = 1 + kennzahl.stufe * 0.08;
      /* Geprueft, nicht vorausgesetzt: app.js und cat-welt.js kommen einzeln
         aus dem Cache, eine aeltere Welt kennt setSchwung noch nicht. */
      if(window.KatzeWelt && window.KatzeWelt.setSchwung)
        window.KatzeWelt.setSchwung(kennzahl.schwung);
      return kennzahl;
    }

    function spielstufe(){
      var tag = Math.max(1, dayNumber(today()));
      return tag >= 18 ? 3 : tag >= 10 ? 2 : tag >= 4 ? 1 : 0;
    }
    /* Die Stufe haengt als Klasse am Element — daran haengt im CSS, was
       ueberhaupt zu sehen ist (Wangen zum Beispiel). */
    function stufeZeigen(){
      var stufe = spielstufe();
      for(var i=0;i<=3;i++) el.classList.toggle("spiel-" + i, i === stufe);
      return stufe;
    }

    /* Sich hinter einer Karte verstecken.
       Die Karte bekommt die Klasse nicht selbst — render() ersetzt das ganze
       innerHTML und wuerde sie mitnehmen, die Katze staende ploetzlich wieder
       obenauf. Stattdessen haengt eine Klasse am body: solange sie gilt, liegen
       alle Karten vor der Katze. Sie geht hinter eine hinein, wartet, kommt an
       der Seite wieder hervor — und erst wenn sie ueber keiner Karte mehr
       steht, wird die Klasse zurueckgenommen. */
    function hinterKarte(){
      var k = eins(sichtbar(".card", function(el, r){
        if(r.width < 170 || r.height < 90) return false;
        if(r.left < 100) return false;                    // links muss Platz zum Hervorkommen sein
        return pos.x + 72 < r.left || pos.x > r.right ||
               pos.y + 56 < r.top  || pos.y > r.bottom;   // nicht die, auf der sie steht
      }));
      if(!k) return false;
      var r = k.getBoundingClientRect();
      /* Erst ab dem Ankommen wird gewacht — der Weg dorthin fuehrt sie ja
         gerade erst hinter die Karte. */
      versteck = {karte: k, wachsam: false, warten: null, scharf: null};
      abgang(r.left + r.width/2 - 36, r.top + r.height/2 - 24, 1100, "sit");
      /* Die Klasse legt alle Karten vor sie. Sie stand hier eine Zeile zu
         frueh: gesetzt wurde sie im Moment des Entschlusses, hinter eine Karte
         zu gehen — wer dabei schon auf einer Karte stand, war auf der Stelle
         verschwunden, bevor er ueberhaupt losgelaufen war. Sie gilt erst,
         wenn die Katze auch wirklich dahinter steht. */
      versteck.decken = setTimeout(function(){
        if(!versteck) return;                       // unterwegs abgebrochen
        document.body.classList.add("katz-verdeckt");
      }, 1100);
      versteck.scharf = setTimeout(function(){
        if(versteck) versteck.wachsam = true;
      }, 1400);
      versteck.warten = setTimeout(function(){
        var r2 = k.getBoundingClientRect();
        versteck = null;                                  // ab hier darf sie hervorragen
        abgang(r2.left - 86, r2.top + 6, 1100, "sit");    // seitlich hervor, neben die Karte
        setTimeout(function(){
          document.body.classList.remove("katz-verdeckt");
          pose("sit");
          if(window.KatzeWelt) window.KatzeWelt.streunen();
          if(Math.random() < 0.5) bubble(waehle("versteck"));
        }, 1200);
      }, 6000 + Math.random()*9000);
      return true;
    }

    /* ---- Spielen mit dem, was auf der Seite steht ----------------
       Sie fasst nur das Bild an. Kein Haken wird gesetzt, kein Wert
       veraendert, kein Klick ausgeloest — was sich bewegt, bewegt sich
       ueber eine CSS-Animation und steht danach wieder, wo es stand. */
    function sichtbar(sel, pruef){
      var out = [], alle = document.querySelectorAll(sel);
      for(var i=0;i<alle.length;i++){
        var el = alle[i], r = el.getBoundingClientRect();
        if(r.width < 14 || r.height < 10) continue;
        if(r.top < 84 || r.bottom > innerHeight - 20) continue;
        if(pruef && !pruef(el, r)) continue;
        out.push(el);
      }
      return out;
    }
    function eins(liste){ return liste.length ? liste[(Math.random()*liste.length)|0] : null; }
    /* Der Weg dauert unterschiedlich lang — abwarten statt raten. */
    function angekommen(dann, spaetestens){
      var t0 = Date.now();
      (function warte(){
        if(!window.KatzeWelt || !window.KatzeWelt.beschaeftigt() ||
           Date.now() - t0 > (spaetestens || 7000)) return dann();
        setTimeout(warte, 160);
      })();
    }
    function kurz(el, klasse, ms){
      if(!el) return;
      el.classList.add(klasse);
      setTimeout(function(){ el.classList.remove(klasse); }, ms);
    }
    function hingehen(ziel){
      if(!ziel || !window.KatzeWelt) return false;
      return window.KatzeWelt.gehZu(ziel);
    }

    /* Mit der Pfote ans Kaestchen tippen. Es federt, die Zeile wackelt. */
    function spielTappen(){
      var ziel = eins(sichtbar(".row"));
      if(!hingehen(ziel)) return false;
      angekommen(function(){
        pose("pounce", 800);
        kurz(ziel, "katz-tapp", 480);
        kurz(ziel.querySelector(".check"), "katz-tipp", 480);
      });
      return true;
    }
    /* Sich an einer Karte reiben. Die Karte gibt ein wenig nach. */
    function spielReiben(){
      var ziel = eins(sichtbar(".card", function(el, r){ return r.height > 70 && r.width > 150; }));
      if(!hingehen(ziel)) return false;
      angekommen(function(){
        pose("knead", 3200);
        kurz(ziel, "katz-reib", 1500);
        if(Math.random() < 0.4) setTimeout(function(){ bubble(waehle("schnurr")); }, 900);
      });
      return true;
    }
    /* Ein Heatmap-Kaestchen anschubsen. Es rutscht und kommt zurueck. */
    function spielSchubsen(){
      var ziel = eins(sichtbar(".hm-cell"));
      if(!hingehen(ziel)) return false;
      angekommen(function(){
        pose("duck", 700);
        setTimeout(function(){ kurz(ziel, "katz-schubs", 560); }, 260);
      });
      return true;
    }

    function spielszene(stufe){
      var moeglich = ["schwanz", "tappen", "reiben"];
      if(stufe >= 2) moeglich.push("satz", "kneten", "schubsen");
      if(stufe >= 3) moeglich.push("bauch", "schwanz");
      var was = moeglich[(Math.random()*moeglich.length)|0];

      /* Findet sie gerade nichts zum Spielen — alles weggescrollt, die Liste
         leer —, wird es die Szene mit dem eigenen Schwanz. */
      if(was === "tappen"   && !spielTappen())   was = "schwanz";
      else if(was === "reiben"   && !spielReiben())   was = "schwanz";
      else if(was === "schubsen" && !spielSchubsen()) was = "schwanz";
      if(was === "tappen" || was === "reiben" || was === "schubsen") return next(11000, 19000);

      if(was === "schwanz"){
        // Erst faellt er ihr auf. Ab Stufe zwei erwischt sie ihn manchmal.
        pose("tailplay", 2600);
        if(stufe >= 2 && Math.random() < 0.5){
          setTimeout(function(){
            pose("chase", 1700);
            if(Math.random() < 0.6) bubble(waehle("jagd"));
          }, 2200);
          return next(13000, 21000);
        }
        return next(10000, 18000);
      }
      if(was === "satz"){
        pose("pounce", 780);
        return next(9000, 16000);
      }
      if(was === "kneten"){
        pose("knead", 3200);
        return next(10000, 17000);
      }
      pose("belly", 3600);
      if(Math.random() < 0.4) setTimeout(function(){ bubble(waehle("schnurr")); }, 700);
      return next(11000, 19000);
    }

    function zoomies(){
      pose("sit");
      if(window.KatzeWelt) window.KatzeWelt.zoomies();
    }

    /* Je mehr heute steht, desto kuerzer die Pausen zwischen den Szenen. */
    function next(min, max){
      clearTimeout(timer);
      var k = 1 - leben().schwung * 0.4;
      timer = setTimeout(scene, (min + Math.random()*(max-min)) * k);
    }

    /* ---- Streicheln ---------------------------------------------- */
    function streicheln(){
      pets++;
      merk("kur.cat.pets", pets);
      if(pets === 10) el.classList.add("has-bow");
      lastPoke = Date.now();
      buzz(6);

      var r = Math.random();
      if(r < 0.18){                              // erschrickt und flitzt weg
        pose("sit");
        if(window.KatzeWelt) window.KatzeWelt.zoomies();
        setTimeout(function(){ bubble(waehle("weg")); }, 500);
      } else if(r < 0.34){
        pose("roll", 1400);
        bubble(waehle("roll"));
      } else if(r < 0.5){
        pose("chase", 1600);
        bubble(waehle("jagd"));
      } else {
        var st = spielstufe();
        pose(st >= 2 && Math.random() < 0.4 ? "knead" : "purr", 1500);
        bubble(pets === 1 ? "Oh. Hallo." : (Math.random() < 0.5 ? waehle("schnurr") : buddy()));
        // Ab Stufe drei sind es Herzchen statt Konfetti.
        burstAt(btn, st >= 3
          ? {count:12, power:4, scale:1, form:"herz", colors:[css("--berry")]}
          : {count:8, power:4, scale:0.8, colors:[css("--berry"), css("--yolk")]});
      }
      if(pets === 10) bubble("Für dich. 🎀", 3600);
      if(pets % 25 === 0 && pets) { bubble("Wir zwei sind jetzt was Festes.", 4000); rain(); }
      next(9000, 16000);
    }
    /* Ueber die Tastatur geht der Knopf, mit dem Finger wird pixelgenau
       geprueft — sonst deckt das Rechteck die Kaestchen darunter zu. */
    btn.addEventListener("click", streicheln);
    document.addEventListener("click", function(ev){
      if(el.hidden || draussen()) return;
      if(!window.KatzeBild || !window.KatzeBild.treffer) return;
      if(!window.KatzeBild.treffer(leinwand, ev.clientX, ev.clientY)) return;
      ev.preventDefault();
      ev.stopPropagation();
      streicheln();
    }, true);

    /* ---- Reaktion auf Häkchen ------------------------------------ */
    function cheer(n, quelle){
      lastPoke = Date.now();
      var k = Math.min(1, Math.max(0, (n-1)/11));
      if(draussen()) return;                        // sie ist gerade nicht da
      if(k > 0.75 && Math.random() < 0.7){ zoomies(); }
      else if(quelle && Math.random() < 0.75){ komm(quelle); }
      else { pose("hop", 620); }
      if(Date.now() - lastSay < 1500){ /* der Bonus hat gerade schon was gesagt */ }
      else if(n === 1) bubble(waehle("erst"));
      else if(Math.random() < 0.25) bubble(waehle("mehr"));
      next(9000, 16000);
    }

    /* Lange nichts passiert? Dann meldet sie sich von selbst — und einmal,
       wenn der Tag in seinen naechsten Abschnitt kippt. */
    var letztePhase = null;
    setInterval(function(){
      if(!me || document.hidden) return;
      var jetzt = phase();
      if(letztePhase && jetzt !== letztePhase){
        letztePhase = jetzt;
        lastPoke = Date.now();
        bubble(buddy(), 5000);
        pose("hop", 600);
        return;
      }
      letztePhase = jetzt;
      if(Date.now() - lastPoke < 300000) return;
      lastPoke = Date.now();
      bubble(buddy(), 4600);
      pose("hop", 600);
    }, 30000);

    addEventListener("resize", function(){
      if(!window.KatzeWelt) return;
      window.KatzeWelt.anhalten();
      window.KatzeWelt.messen();
    });

    function start(){
      el.hidden = false;
      stufeZeigen();
      if(window.KatzeWelt) window.KatzeWelt.messen();
      place(-110, band(), 0);                  // draussen, noch nicht im Bild
      pose("sit");                             // und von dort zu Fuss herein
      if(window.KatzeWelt) window.KatzeWelt.streunen();
      next(6000, 11000);
    }

    /* Herkommen und sich freuen. Liegt die erledigte Zeile im Bild,
       setzt sie sich kurz obendrauf und geht danach zurueck an den Rand —
       stehen bleiben wuerde den Inhalt zudecken. */
    function komm(ziel){
      pose("sit");
      var geht = (window.KatzeWelt && ziel) ? window.KatzeWelt.gehZu(ziel) : false;
      if(!geht) pose("hop", 700);
      setTimeout(function(){ bubble(buddy(), 4200); }, geht ? 900 : 220);
    }

    /* spiele: die Szenen einzeln aufrufbar. Ueber die Szenenlotterie sind sie
       nicht zu pruefen — sie haengen an mehreren Math.random() hintereinander. */
    return {start:start, cheer:cheer, say:bubble, komm:komm,
            spielstufe:spielstufe, abgang:abgang, wachen:wachen,
            spiele:{tappen:spielTappen, reiben:spielReiben,
                    schubsen:spielSchubsen, verstecken:hinterKarte},
            poseJetzt:function(){ return aktPose; },
            satz:function(n){ return waehle(n); }};
  })();

  /* ==================================================================
     Begrüßung an einem neuen Tag
     ================================================================== */
  /* Frueher legte jeder Zuwink-Hinweis einen eigenen Schluessel je Tag an und
     niemand raeumte ihn je weg. Einmal beim Start durchgehen und die Reste
     entfernen — danach ist "kur.stups" der einzige.

     "kur.kopf" kommt dazu: der Reiter im Kopf, den es nicht mehr gibt. Ein
     Schluessel, den niemand mehr liest, ist kein Schaden, aber er laesst den
     naechsten Leser raten, ob er noch etwas bedeutet. */
  (function aufraeumen(){
    var weg = ["kur.kopf"];
    try {
      for(var i=0;i<localStorage.length;i++){
        var k = localStorage.key(i);
        if(k && k.indexOf("kur.stups.") === 0) weg.push(k);
      }
    } catch(e){}
    weg.forEach(vergiss);
  })();

  /* Hat mir heute jemand zugewinkt? Einmal zeigen, dann Ruhe. */
  function maybeStups(){
    if(!me || !loaded) return;
    var t = today(), von = get(t, me, "stups");
    if(typeof von !== "string") return;
    // Ein Schluessel mit dem Datum darin, nicht einer je Tag: sonst waechst
    // localStorage mit jedem Zuwinken um einen Eintrag, der nie wieder
    // gelesen wird.
    if(hol("kur.stups") === t) return;
    merk("kur.stups", t);
    setTimeout(function(){
      cat.say(von + " hat dir zugewinkt.", 5000);
    }, 2500);
  }

  function maybeGreet(){
    if(!me || !loaded) return;
    var t = today(), key = "kur.seen." + me;
    var last = hol(key, null);
    if(last === t) return;
    merk(key, t);
    if(!last) return;                 // beim allerersten Öffnen kein Trara
    greet(t, last);
  }

  function greet(t, last){
    var s = personStreak(me);
    var ts = teamStreak();
    var missed = Math.round((parse(t) - parse(last))/86400000);

    var num = null, cap, sub;
    if(s > 0){
      num = s;
      cap = s === 1 ? "Tag am Stück" : "Tage am Stück";
      sub = ts > 1 ? "Und ihr seid " + ts + " Tage gemeinsam dabei." : "Weiter geht's.";
    } else {
      cap = missed > 1 ? "Schön, dass du wieder da bist" : "Neuer Tag";
      sub = missed > 1 ? missed + " Tage Pause sind auch nur Tage. Fang klein an."
                       : "Ein leeres Blatt. Nichts musst du.";
    }

    var el = document.createElement("div");
    el.className = "splash";
    el.innerHTML = '<div class="inner">' +
      '<div class="flame-big">' + (s > 0 ? "🔥" : "🌱") + '</div>' +
      (num !== null ? '<div class="num">' + num + '</div>' : "") +
      '<div class="cap">' + esc(cap) + '</div>' +
      '<div class="sub">' + esc(sub) + '</div>' +
      '<button class="go">Los</button></div>';
    document.body.appendChild(el);

    var close = function(){
      el.style.opacity = "0";
      el.style.transition = "opacity .2s ease";
      setTimeout(function(){ el.remove(); }, 200);
    };
    el.addEventListener("click", close);
    setTimeout(function(){ if(document.body.contains(el)) close(); }, 4200);

    if(s > 1){ setTimeout(rain, 180); buzz([12,60,12]); }
  }

  /* ==================================================================
     Anzeige
     ================================================================== */
  /* Der Kopf ist ein Stueck: Titelzeile, Lauf und Reiter.

     Sie standen einmal als drei Bloecke untereinander — die Titelzeile klebte
     oben, darunter kam die Heldenkarte, darunter die Vorsatzkarte (die es
     nicht mehr gibt; an ihrer Stelle stehen heute die Reiter). Drei
     Raender, drei Schatten, drei Abstaende fuer eine einzige Aussage: wo
     stehst du gerade. Jetzt ist es eine Flaeche mit drei Zeilen darin.

     Der Kopf klebt dafuer nicht mehr oben — dazu ist er zu hoch geworden.
     Beim Scrollen bleibt stattdessen die Ortsleiste stehen, und die ist auch
     das Einzige, was man unterwegs braucht. */

  function heroHtml(t){
    var done = doneCount(viewDate, me);
    var st = personStreak(me);
    /* Die id bleibt: der Blitz beim Meilenstein und die Punkte, die die Katze
       anstupst, suchen sie. */
    var h = ['<div class="hero" id="hero">'];
    var lauf = kettenLauf(me, t), fenster = lauf.fenster;
    var dabeiTage = dabeiIn(me, t, lauf.weit);
    h.push('<div class="streak' + (st ? " an" : "") + '">' +
      '<span class="n">' + st + '</span>' +
      '<span class="u">' + (st === 1 ? "Tag<br>dabei" : "Tage<br>dabei") + '</span></div>');
    // Zwei Angaben, kein Trennzeichen: der Mittelpunkt war nur da, um die
    // Luecke zu fuellen, und stand beim Umbruch als Rest am Zeilenende. Die
    // Luecke macht jetzt der Abstand — beim Umbruch stehen beide Angaben
    // sauber untereinander, ohne dass ein Zeichen uebrig bleibt.
    h.push('<div class="txt"><span class="line">' + tagLine(done, st, viewDate === t) + '</span>' +
      '<span class="sub"><span>' + tagSub(done, viewDate === t) + '</span></span>');

    // Die Tage des laufenden Laufs als Kette: dabei gewesen oder nicht. title
    // allein reicht nicht — auf dem Handy gibt es kein Hovern. Die Kette sagt
    // deshalb als Ganzes, was sie zeigt; die Punkte darin sind nur noch Farbe.
    //
    // Sie laeuft wie ein Balken: links Tag 1 des Laufs, nach rechts fuellt sie
    // sich, heute ist der letzte Tag mit Vergangenheit. Was dahinter kommt,
    // sind die Tage bis zur naechsten Stufe — sie stehen blass und heissen
    // "steht noch aus", damit kein leerer Punkt zwei Dinge bedeutet: ein
    // ausgelassener Tag im Lauf sieht anders aus als ein Tag, den es noch
    // nicht gibt. Vorher lief die Kette von heute rueckwaerts; dabei sahen
    // beide gleich aus und die Reihe las sich gegen die Leserichtung.
    var kette = [], ketteText = [];
    for(var ci=0; ci<fenster; ci++){
      var cd = shift(t, ci - (lauf.weit - 1));
      var kommt = ci >= lauf.weit, da = !kommt && dabei(cd,me);
      // Ein bewusst freier Tag ist kein leerer Tag und auch kein gewoehnlicher
      // voller: er bekommt seine eigene Farbe.
      var frei = !kommt && !!get(cd, me, FEIER.id);
      kette.push('<span class="dot' + (da ? " voll" : "") + (frei ? " frei" : "") +
        (kommt ? " kommt" : "") + (cd===t ? " heute" : "") +
        '" style="' + (da && !frei ? "background:" + colorOf(me) : "") + '" ' +
        'title="' + esc(longDate(cd) + (kommt ? ": steht noch aus" : frei ? ": frei" :
          da ? ": dabei" :
          cd===t ? ": heute, noch nichts" : ": nicht dabei")) + '" ' +
        'aria-hidden="true"></span>');
      // Heute ohne Eintrag ist nicht dasselbe wie ein vergangener Leertag: der
      // Tag laeuft noch.
      if(!kommt) ketteText.push(DOW[parse(cd).getDay()] + " " +
        (frei ? "frei" : da ? "dabei" : cd===t ? "noch offen" : "nicht"));
    }
    /* Hier standen zwei Chips: der gemeinsame Lauf und die Zahl des
       Selbst-Rads. Beide stehen anderswo vollstaendig — der eine im
       Rueckblick unter "Gemeinsam", der andere auf der Karte des Rads. Im
       Kopf waren sie zwei weitere Zahlen neben dreien, die schon da sind. */
    h.push('</div>');

    // Die Kette steht hinter dem Text und nicht mehr darin: sie braucht die
    // ganze Breite der Karte. Auf 34 Punkte gerechnet ist das der Unterschied
    // zwischen einer Zeile und zwei — siehe .hero .chain im Stylesheet.
    /* Die Kette bekommt ihre Bildunterschrift: "9 von 13 Tagen" erklaert
       genau das, was darueber zu sehen ist, und stand vorher im Textblock,
       wo es wie eine dritte Zahl neben zwei anderen aussah. */
    h.push('<div class="chain-zeile">' +
      '<div class="chain" role="img" aria-label="' +
        esc("Dein Lauf, Tag 1 bis heute: " + ketteText.join(", ") +
          (fenster > lauf.weit ? " — dann noch " + (fenster - lauf.weit) +
            " Tage bis " + fenster : "")) + '">' +
        kette.join("") + '</div>' +
      (viewDate === t ? '<span class="sieben">' + dabeiTage +
        ' von ' + fenster + ' Tagen</span>' : '') +
      '</div>');
    h.push('</div>');
    return h.join("");
  }

  function render(){
    if(!loaded) return;
    nachzuholen = false;
    var t = today();
    var h = [];

    var dn = dayNumber(t);
    h.push('<header class="top" id="top"><div class="top-in">');
    h.push('<div class="mark">Kur' +
      (dn >= 1 && dn <= 28 ? '<span class="day">Tag ' + dn + '/28</span>' : "") + '</div>');
    if(me){
      /* Die Flamme mit der Lauflaenge stand hier einmal. Sie sagte dieselbe
         Zahl, die zwei Zentimeter tiefer gross dasteht — die Zeile ist ohne
         sie ruhig, und die Zahl gewinnt, wenn sie nur einmal vorkommt. */
      h.push('<button class="avatar" data-act="sheet" aria-label="Person wechseln" ' +
        'style="background:' + colorOf(me) + ';--ring:' + colorOf(me) + '">' +
        esc(initials(personName(me))) + '</button>');
    }
    h.push('</div>');

    /* Lauf und Vorsatz gehoeren in den Kopf — aber erst, wenn jemand da ist
       und unterschrieben hat. Auf der Personenwahl und vor der Unterschrift
       bleibt der Kopf die Titelzeile. */
    var imKopf = me && (hasPledged(me) || hasAnything(me));
    var k = imKopf ? koerbe() : null;
    if(imKopf){
      h.push(heroHtml(t));
      h.push('<div class="top-vor">' + vorsatzHtml() + '</div>');
    }
    h.push('</header>');

    h.push('<div class="wrap">');

    if(!me){
      h.push('<div class="gate"><h2>Wer bist du?</h2>' +
        '<p>Alle mit diesem Link tracken gemeinsam. Wähl dich aus — das merkt sich dein Gerät.</p>' +
        '<div class="who-list">');
      state.people.forEach(function(p){
        h.push('<button class="who-btn" data-act="me" data-id="' + p.id + '" style="color:' + colorOf(p.id) + '">' +
          '<span class="avatar" style="background:' + colorOf(p.id) + ';box-shadow:none">' +
          esc(initials(p.name)) + '</span><span class="nm">' + esc(p.name) + '</span></button>');
      });
      h.push('<button class="who-add" data-act="add">+ Ich bin neu hier</button>');
      h.push('</div></div></div>');
      root.innerHTML = h.join("");
      return;
    }

    if(!hasPledged(me) && !hasAnything(me)){
      h.push(pledgeHtml());
      h.push('</div>');
      root.innerHTML = h.join("");
      var sig = root.querySelector("#sig");
      if(sig) sig.focus();
      return;
    }

    if(!catStarted){ catStarted = true; setTimeout(cat.start, 900); tracker.start(); }

    h.push(abschlussHtml());

    /* Ein Ort nach dem anderen. Der Kopf steht darüber: er gilt überall. */
    rbAutoOffen();
    h.push(ansichtHtml(k));
    var wo = ansicht();
    h.push(wo === "rueck" ? rueckAnsichtHtml(k) :
           wo === "vorrat" ? vorratHtml(k) : heuteHtml(k));

    if(wo === "heute")
      h.push('<p class="note">Alles freiwillig. Ein leerer Tag ist auch ein Tag.</p>');
    h.push('</div>');

    if(sheetOpen) h.push(sheetHtml());
    if(minOpen) h.push(minSheetHtml());
    if(planFor) h.push(planSheetHtml());
    if(vorSheet) h.push(vorSheetHtml());
    if(rueckFor) h.push(rueckSheetHtml());

    root.innerHTML = h.join("");
  }

  /* Es geht um Dranbleiben, nicht um Menge: ab der ersten Kleinigkeit
     zählt der Tag, alles weitere ist Zugabe. */
  function tagLine(done, st, heute){
    if(get(viewDate, me, FEIER.id))
      return heute ? "Heute ist frei." : "Der Tag war frei.";
    if(!heute) return done ? "Der Tag zählt." : "An dem Tag war nichts. Auch gut.";
    if(!done && gesternLeer(me) && st >= 1) return "Gestern war frei. Heute reicht wieder eine Kleinigkeit.";
    if(!done)  return st >= 1 ? "Eine Kleinigkeit hält die Kette." : "Eine Kleinigkeit, und der Tag zählt.";
    /* "Der Tag zaehlt. 9 am Stueck." stand neben einer 9, die schon gross
       danebensteht. Der Satz sagt jetzt, was der Tag ist; die Zahl sagt, wie
       lange das schon so geht. */
    return "Der Tag zählt.";
  }
  function tagSub(done, heute){
    if(get(viewDate, me, FEIER.id))
      return "Nicht vergessen, sondern genommen. Die Kette läuft weiter.";
    if(!done) return heute ? "Alles freiwillig. Nichts muss." : "Ein leerer Tag ist auch ein Tag.";
    var wort = done === 1 ? "eine Kleinigkeit" : done + " Kleinigkeiten";
    // Der Gedankenstrich haengt am Wort davor und faengt nie eine Zeile an.
    return heute ? "Heute " + wort + "\u00a0— alles weitere ist Zugabe."
                 : wort.charAt(0).toUpperCase() + wort.slice(1) + " an dem Tag.";
  }

  /* Wie steht dieses Ziel gerade? n = was im Fenster zusammenkam, ziel = was
     reichen soll, mass = wie das Fenster heisst. Ein Aufruf fuer beide Takte,
     damit die Anzeige nicht zweimal dasselbe entscheiden muss. */
  function taktStand(date, pid, hb){
    if(!hb || !hb.ziel) return null;
    var fn = fensterVon(hb);
    if(hb.takt === "mond"){
      return {n: mondDone(date, pid, hb.id, fn), ziel: hb.ziel,
              mass: "in " + fn + " 🌙", titel: fn + " Mondphasen, " + mondName(date) + " gerade"};
    }
    return {n: weeklyDone(date, pid, hb.id), ziel: hb.ziel,
            mass: "in " + fn + " T", titel: "in den letzten " + fn + " Tagen"};
  }

  /* Der Takt hinter einem Haekchen: ein Strich je Treffer im Fenster, daneben
     "2/2 in 3 T" bzw. "2/2 in 3 🌙". Das Mass steht dabei, weil 2/2 sonst
     ueberall gleich aussieht, obwohl zwei in drei Tagen etwas anderes
     verlangt als zwei in drei Mondphasen. Wer kein ziel hat, bekommt nichts —
     der Grossteil der Zeilen. */
  function fensterHtml(hb){
    var st = taktStand(viewDate, me, hb);
    if(!st) return "";
    var marks = [];
    for(var j=0;j<Math.max(st.ziel,st.n);j++) marks.push('<span class="mk' + (j<st.n?" on":"") + '"></span>');
    return '<span class="weekly' + (st.n>=st.ziel?" voll":"") + '" title="' + esc(st.titel) + '">' +
      '<span class="marks">' + marks.join("") + '</span>' +
      '<span class="wk">' + st.n + '/' + st.ziel +
      '<span class="fw">' + st.mass + '</span></span></span>';
  }

  function rowHtml(hb){
    var v = get(viewDate, me, hb.id);
    var pl = plan(hb.id);
    var name = '<span class="name"><span class="n">' + esc(hb.name) + '</span>' +
      (pl ? '<span class="hint plan">' + esc(pl) + '</span>'
          : hb.hint ? '<span class="hint">' + esc(hb.hint) + '</span>' : '') + '</span>';
    // Ein echter Knopf, kein span mit role. Er steht neben dem Haken, nicht
    // darin — vorher lag ein Bedienelement im anderen, was Screenreader
    // durcheinanderbringt.
    var griff = '<button class="planbtn" data-act="plan" data-h="' + hb.id +
      '" title="Wenn-dann-Plan" aria-label="' + esc("Wenn-dann-Plan für " + hb.name) + '">' +
      (pl ? "✎" : "+") + '</button>';

    if(hb.type === "count"){
      var n = v || 0, pips = [];
      for(var i=0;i<hb.target;i++) pips.push('<span class="pip' + (i<n?" on":"") + '"></span>');
      return '<div class="row' + (n>=hb.target?" done":"") + '" data-row="' + hb.id + '">' +
        '<span class="check ghost"></span>' + name + griff +
        '<span class="stepper"><span class="pips">' + pips.join("") + '</span>' +
        '<button class="step" data-act="dec" data-h="' + hb.id + '" aria-label="weniger">−</button>' +
        '<span class="count">' + n + '<span class="of">/' + hb.target + '</span></span>' +
        '<button class="step" data-act="inc" data-h="' + hb.id + '" data-max="' + hb.target + '" aria-label="mehr">+</button>' +
        '</span></div>';
    }
    return '<div class="row' + (v?" done":"") + '" data-row="' + hb.id + '">' +
      '<button class="row-main" data-act="bool" data-h="' + hb.id +
      '" aria-pressed="' + (!!v) + '">' +
      '<span class="check">' + CHECK + '</span>' + name + '</button>' + griff +
      fensterHtml(hb) + '</div>';
  }

  /* Ein Kästchen pro Tag, Farbe = wie voll der Tag bei allen zusammen war */
  function heatmap(t){
    var end = parse(t);
    var first = new Date(end);
    first.setDate(end.getDate() - (HEAT_DAYS-1));
    first.setDate(first.getDate() - ((first.getDay()+6)%7));

    var weeks = [], cur = new Date(first);
    while(cur <= end){
      var week = [];
      for(var i=0;i<7;i++){ week.push(iso(cur)); cur.setDate(cur.getDate()+1); }
      weeks.push(week);
    }

    var h = ['<div class="hm-scroll"><div class="hm-cal">'];

    // Ein Label steht ueber der ersten Woche seines Monats. Monate, die nur mit
    // ein paar Tagen am Rand haengen, bekommen keins — sonst klebt es am naechsten.
    var wm = weeks.map(function(w){ return parse(w[0]).getMonth(); });
    var span = {};
    wm.forEach(function(m){ span[m] = (span[m] || 0) + 1; });

    h.push('<div class="hm-months">');
    var lastMonth = -1, lastLabel = -9;
    wm.forEach(function(m, idx){
      var show = m !== lastMonth && span[m] >= 2 && idx - lastLabel >= 2;
      h.push('<span>' + (show ? MON[m].slice(0,3) : "") + '</span>');
      if(show) lastLabel = idx;
      lastMonth = m;
    });
    h.push('</div>');

    h.push('<div class="hm-dows">' + [1,2,3,4,5,6,0].map(function(d,i){
      return '<span>' + (i%2 ? DOW[d] : "") + '</span>';
    }).join("") + '</div>');

    h.push('<div class="hm-grid">');
    weeks.forEach(function(w){
      w.forEach(function(d){
        if(d > t){ h.push('<span class="hm-cell void"></span>'); return; }
        var wer = activePeople(d).map(function(p){
          return p.name + " " + doneCount(d,p.id);
        }).join(", ");
        var title = wer ? longDate(d) + " · " + wer : longDate(d);
        h.push('<button class="hm-cell' + (d===t?" today":"") + (d===viewDate?" pick":"") +
          '" data-act="goto" data-d="' + d + '" data-cell="' + d + '" ' +
          'style="background:' + tint(teamRatio(d)) + '" title="' + esc(title) + '" ' +
          'aria-label="' + esc(title) + '"></button>');
      });
    });
    h.push('</div></div></div>');

    h.push('<div class="hm-legend"><span>weniger</span>' +
      [0,0.2,0.45,0.7,0.95].map(function(r){
        return '<span class="hm-cell" style="background:' + tint(r) + '"></span>';
      }).join("") + '<span>mehr</span></div>');

    return h.join("");
  }

  function tint(r){
    if(!r) return "var(--surface-2)";
    var pct = r < 0.2 ? 24 : r < 0.4 ? 44 : r < 0.65 ? 66 : 92;
    return "color-mix(in oklab, var(--flame) " + pct + "%, var(--surface-2))";
  }



  /* Wenn-dann-Plan schreiben. */
  function planSheetHtml(){
    var hb = habitById(planFor);
    if(!hb) return "";
    var cur = plan(hb.id);
    return '<div class="sheet-bg" data-act="close-plan"></div><div class="sheet plansheet">' +
      '<h2>' + esc(hb.name) + '</h2>' +
      '<p class="min-lead">Wann genau? Ein Satz mit Ankerpunkt hilft mehr als ein guter ' +
      'Vorsatz: <i>„Nach dem Zähneputzen …“</i>, <i>„Sobald der Kaffee durch ist …“</i></p>' +
      '<textarea id="planText" maxlength="140" rows="3" placeholder="Nach dem Aufstehen …">' +
        esc(cur) + '</textarea>' +
      '<div class="plan-btns">' +
        (cur ? '<button class="plan-del" data-act="plan-del">Löschen</button>' : '') +
        '<button class="min-done" data-act="plan-save">Merken</button>' +
      '</div></div>';
  }

  function vorSheetHtml(){
    var w = vorSheet, akt = vorsatz(me), fav = minimum(me);
    var maxN = vorsatzMaxN(me);
    var h = ['<div class="sheet-bg" data-act="close-vor"></div><div class="sheet vorsheet">'];
    h.push('<h2>' + (w.n > 1 ? w.n + " Tage in Folge" : "Ein Vorsatz") + '</h2>');
    h.push('<p class="min-lead">Eine Sache. Klein halten — es geht ums Hinschauen, ' +
      'nicht ums Abhaken. Schaffst du sie nicht, reicht es, kurz aufzuschreiben, ' +
      'was dazwischenkam.</p>');

    h.push(wahlHtml("vor-wann", [{v:"heute", t:"Ab heute"}, {v:"morgen", t:"Ab morgen"}],
      w.wann, "leise", "Ab wann"));

    /* Die Laenge faengt immer bei einem Tag an. Sie fing einmal bei zwei an,
       wenn man ueber den Knopf "Mehrere Tage" hereinkam — den gibt es nicht
       mehr, und damit auch nicht den Fall, in dem "Ein Tag" fehlt. */
    if(maxN > 1 || w.n > 1){
      var tage = [];
      for(var i = 1; i <= Math.max(maxN, w.n); i++)
        tage.push({v:i, t:(i === 1 ? "Ein Tag" : i + " Tage")});
      h.push(wahlHtml("vor-tage", tage, w.n, "leise", "Wie viele Tage"));
    } else {
      /* Am Anfang gibt es nichts zu waehlen — und ohne die Zeile hier auch
         keinen Hinweis darauf, dass es laengere ueberhaupt gibt. Den trug
         vorher das Schloss am Knopf "Mehrere Tage"; der Knopf ist weg, die
         Auskunft bleibt. */
      h.push('<p class="min-lead">Ein Tag für den Anfang. Längere gehen auf, ' +
        'sobald einer wirklich gestanden hat — immer einer mehr als der ' +
        'längste, den du gehalten hast.</p>');
    }

    h.push('<div class="min-list">');
    function chip(hb){
      var an = akt && akt.hid === hb.id;
      h.push('<button class="min-chip' + (an ? " on" : "") + '" data-act="vor-pick" data-h="' +
        hb.id + '" aria-pressed="' + !!an + '">' + esc(hb.name) + '</button>');
    }
    if(fav.length){
      h.push('<div class="min-g">Favoriten</div>');
      fav.forEach(function(id){ var hb = habitById(id); if(hb) chip(hb); });
    }
    GROUPS.forEach(function(g){
      var passend = g.habits.filter(function(hb){
        return hb.type !== "weekly" && fav.indexOf(hb.id) < 0;
      });
      if(!passend.length) return;
      h.push('<div class="min-g">' + esc(g.title) + '</div>');
      passend.forEach(chip);
    });
    h.push('</div>');
    h.push('<button class="min-done" data-act="close-vor">Später</button>');
    h.push('</div>');
    return h.join("");
  }

  /* Der Rueckmeldebogen. Vier Fragen, keine davon Pflicht — die letzte schaut

  /* Der Rueckmeldebogen. Vier Fragen, keine davon Pflicht — die letzte schaut
     nach vorn und wird morgen wieder oben stehen. */
  function rueckSheetHtml(){
    var d = rueckFor, v = vorsatz(me);
    var h = ['<div class="sheet-bg" data-act="close-rueck"></div>' +
      '<div class="sheet rucksheet">'];
    h.push('<h2>Bereitschaft genügt.</h2>');
    h.push('<p class="min-lead">' + (v ? '<b>' + esc(v.hb.name) + '</b> — nicht geschafft. ' : '') +
      'Hinzuschauen ist genauso viel wert wie das Abhaken; der Tag zählt danach. ' +
      'Ein Satz reicht, und kein Feld muss.</p>');
    RUECK.forEach(function(f){
      var cur = get(d, me, f.id);
      h.push('<label class="v-feld"><span>' + esc(f.frage) + '</span>' +
        '<textarea id="' + f.id + '" maxlength="280" rows="2" placeholder="' +
        esc(f.platz) + '">' + esc(typeof cur === "string" ? cur : "") + '</textarea></label>');
    });
    h.push('<button class="min-done" data-act="rueck-save">Merken</button>');
    h.push('</div>');
    return h.join("");
  }

  /* Der Auswahlbogen für die Favoriten. Er steht wieder da, wo er hingehört:
     zwischen dem Rückmeldebogen und dem Abschluss. */
  function minSheetHtml(){
    var min = minimum(me);
    var h = ['<div class="sheet-bg" data-act="close-min"></div><div class="sheet minsheet">'];
    h.push('<h2>Deine Favoriten</h2>');
    h.push('<p class="min-lead">Bis zu drei. Sie stehen dann oben im Kopf — ' +
      'zählen tut ohnehin jedes Häkchen.</p>');
    h.push('<div class="min-list">');
    GROUPS.forEach(function(g){
      var passend = g.habits.filter(function(hb){ return hb.type !== "weekly"; });
      if(!passend.length) return;
      h.push('<div class="min-g">' + esc(g.title) + '</div>');
      passend.forEach(function(hb){
        var an = min.indexOf(hb.id) >= 0;
        h.push('<button class="min-chip' + (an ? " on" : "") + '" data-act="min-pick" data-h="' +
          hb.id + '" aria-pressed="' + an + '">' + esc(hb.name) + '</button>');
      });
    });
    eigeneHabits().forEach(function(hb){
      var an = min.indexOf(hb.id) >= 0;
      h.push('<button class="min-chip' + (an ? " on" : "") + '" data-act="min-pick" data-h="' +
        hb.id + '" aria-pressed="' + an + '">' + esc(hb.name) + '</button>');
    });
    h.push('</div>');
    h.push('<button class="min-done" data-act="close-min">' +
      (min.length ? "Passt" : "Später") + '</button>');
    h.push('</div>');
    return h.join("");
  }

  /* Tag 28: das Versprechen von Tag eins gegen das halten, was war. */
  function abschlussHtml(){
    var t = today(), tag = dayNumber(t);
    if(tag < 28) return "";
    if(hol("kur.ende." + startDatum()) === "weg") return "";

    var start = startDatum(), da = 0, premieren = 0, gesehen = {};
    for(var i=0;i<28;i++){
      var d = shift(start, i);
      if(d > t) break;
      if(dabei(d, me)) da++;
      dailyHabits().forEach(function(hb){
        if(get(d, me, hb.id) && !gesehen[hb.id]){ gesehen[hb.id] = true; premieren++; }
      });
    }
    var best = bestStreak(me);

    return '<section class="group"><div class="card ende">' +
      '<div class="pl-eyebrow">Vier Wochen · Tag ' + tag + '</div>' +
      '<h2>Das war die Kur.</h2>' +
      '<p>Du hast an Tag eins unterschrieben: nicht perfekt, aber täglich. ' +
      'Geworden sind daraus <b>' + da + ' von 28 Tagen</b>, an denen du da warst — ' +
      'der längste Lauf ' + best + ' Tage, ' + premieren + ' verschiedene Kleinigkeiten ausprobiert.</p>' +
      saetzeZahl() +
      '<p class="ende-sub">Nichts davon musste groß sein. War es auch nicht.</p>' +
      '<div class="ende-btns">' +
        '<button class="min-done" data-act="nochmal">Nochmal vier Wochen</button>' +
        '<button class="plan-del" data-act="ende-weg">Erstmal so lassen</button>' +
      '</div></div></section>';
  }

  /* Die anderen Leute. Frueher eine Klappkarte ganz unten im Tag mit eigener
     Mechanik (othersOpen) — jetzt ein Reiter wie die anderen, mit den
     Gesichtern in der Kopfzeile. Eine Klappmechanik im Haus reicht. */
  /* Die anderen Leute, offen im Tag. Sie hatten einmal eine Klappkarte und
     danach einen Reiter; beides war Mechanik fuer drei Zeilen. Wer mit zwei
     Leuten trackt, sieht sie einfach. */
  function andereHtml(){
    var rest = state.people.filter(function(p){ return p.id !== me; });
    if(!rest.length) return "";
    var t = today();
    var h = ['<section class="group"><h2>Die anderen<span class="of">' +
      rest.filter(function(p){ return dabei(viewDate, p.id); }).length + '/' + rest.length +
      '</span></h2><div class="card others-box"><div class="others-body">'];
    rest.forEach(function(p){
      var e = entry(viewDate, p.id);
      var da = dabei(viewDate, p.id);
      var keys = Object.keys(e).filter(function(k){
        return k !== "app" && k !== "notiz" && k !== "pledge" && k !== "stups" &&
               k.indexOf("plan-") !== 0 && k !== "minimum" && k !== "eigene" &&
               k.indexOf("v-") !== 0;
      });
      h.push('<div class="other"><div class="hd">' +
        '<span class="dot" style="background:' + colorOf(p.id) + '" aria-hidden="true"></span>' +
        '<span class="nm">' + esc(p.name) + '</span>' +
        '<span class="cnt' + (da ? " da" : "") + '">' +
          (da ? "war da" : "noch nicht") + '</span></div>');
      if(keys.length){
        h.push('<div class="tags">' + keys.map(function(k){
          var hb = habitById(k);
          var label = hb ? hb.name : k;
          if(k === "selbst") label = "Selbst-Rad (" + e[k].length + ")";
          else if(hb && hb.type === "count") label += " " + e[k] + "/" + hb.target;
          return '<span class="tag">' + esc(label) + '</span>';
        }).join("") + '</div>');
      }
      // Zuwinken statt vergleichen: einmal am Tag, nur wenn noch nichts steht.
      if(viewDate === t && !da){
        var schon = get(t, p.id, "stups");
        h.push('<button class="stups" data-act="stups" data-id="' + p.id + '"' +
          (schon ? ' disabled' : '') + '>' +
          (schon ? "schon zugewinkt" : "👋 Zuwinken") + '</button>');
      }
      h.push('</div>');
    });
    h.push('</div></div></section>');
    return h.join("");
  }

  function gemeinsamHtml(){
    var t = today(), ts = teamStreak();
    return '<section class="group"><h2>Gemeinsam</h2><div class="card heat">' +
      '<div class="top-line"><div class="streak-big">' +
        (ts > 0 ? "🔥 " : "") + ts + ' <span>' +
        (ts === 1 ? "Tag gemeinsam" : "Tage gemeinsam") + '</span></div>' +
      '<div class="best">Bester Lauf: ' + bestTeamStreak() + '</div></div>' +
      heatmap(t) + '</div></section>';
  }

  /* Am letzten Tag ist die Frage vom ersten Tag etwas wert: dann stehen die
     Antworten da. Der Abschluss sagt, wie viele es sind, und schickt hin. */
  function saetzeZahl(){
    var t = today(), start = startDatum(), n = 0;
    for(var d = start; d <= t; d = shift(d, 1)){
      var x = get(d, me, "notiz");
      if(typeof x === "string" && x.trim()) n++;
    }
    if(!n) return "";
    return '<p>Dazu <b>' + n + (n === 1 ? ' Satz' : ' Sätze') +
      '</b>, die du dir aufgeschrieben hast — sie stehen im Rückblick ' +
      'unter „Deine Sätze“.</p>';
  }

  /* Was war die Woche? Zaehlen ohne zu bewerten.

     Die Karte nannte drei Saetze und eine Zahl. Was fehlte, war die Form der
     Woche: sieben volle Tage lesen sich im Text wie sieben gleiche Tage,
     obwohl der Mittwoch neun Kleinigkeiten hatte und der Sonntag eine. Dazu
     kommt, was nur die Woche weiss und der einzelne Tag nicht — was zum
     ersten Mal ueberhaupt dastand, wie die Woche davor aussah, und die
     eigenen Saetze, die sonst im Log verschwinden.

     Bewertet wird davon nichts. Kein Ziel, kein Soll, kein Pfeil nach oben:
     die Vorwoche steht daneben, nicht als Vergleich, sondern als zweite
     Zahl. Jede Zeile faellt weg, wenn es sie nicht gibt — eine leise Woche
     bekommt eine kurze Karte, keine Karte voller Nullen. */
  function bogenHtml(t){
    if(dayNumber(t) < 3) return "";

    var tage = 0, zahl = {}, erste = {}, form = [];
    var naechte = 0, nsumme = 0, nkurz = 0, nlang = 0;
    var notizen = [], bereitTage = 0, freiTage = 0;

    for(var i=6;i>=0;i--){                      // alt nach neu, damit erste[] stimmt
      var d = shift(t,-i), n = doneCount(d, me);
      if(n) tage++;
      form.push({d:d, n:n});
      dailyHabits().forEach(function(hb){
        // Nichts-muss, Bereitschaft und der Feiertag sind keine
        // Kleinigkeiten: sie haben ihre eigenen Zeilen und haetten sonst
        // "am haeufigsten" und "zum ersten Mal dabei" besetzt.
        if(hb.id === NICHTS.id || hb.id === BEREIT.id || hb.id === FEIER.id) return;
        if(!get(d, me, hb.id)) return;
        zahl[hb.id] = (zahl[hb.id]||0) + 1;
        if(!erste[hb.id]) erste[hb.id] = d;
      });
      if(get(d, me, BEREIT.id)) bereitTage++;
      if(get(d, me, FEIER.id)) freiTage++;
      var no = get(d, me, "notiz");
      if(typeof no === "string" && no.trim()) notizen.push({d:d, txt:no.trim()});
      var nn = nacht(d);
      if(nn){
        naechte++; nsumme += nn.min;
        if(!nkurz || nn.min < nkurz) nkurz = nn.min;
        if(nn.min > nlang) nlang = nn.min;
      }
    }

    var top = null, topN = 0;
    for(var id in zahl) if(zahl[id] > topN){ topN = zahl[id]; top = id; }

    // Was in dieser Woche zum ersten Mal ueberhaupt dastand. In der ersten
    // Kurwoche ist alles neu — dann sagt die Zeile nichts und faellt weg.
    var neu = [];
    for(var nid in erste) if(daysSince(me, nid, erste[nid]) === -1) neu.push(nid);

    // Was nach langer Pause zurueckkam.
    var zurueck = null;
    dailyHabits().forEach(function(hb){
      if(zurueck) return;
      for(var j=0;j<7;j++){
        var d2 = shift(t,-j);
        if(get(d2, me, hb.id) && daysSince(me, hb.id, d2) >= 10){ zurueck = hb; return; }
      }
    });

    // Die Woche davor — nur, wenn es sie ueberhaupt gab.
    var vorwoche = null;
    if(dayNumber(t) >= 14){
      vorwoche = 0;
      for(var k=7;k<14;k++) if(dabei(shift(t,-k), me)) vorwoche++;
    }

    // Ein eigener Satz aus der Woche. Der laengste ist der, in dem am
    // meisten steckt.
    var wort = null;
    notizen.forEach(function(x){ if(!wort || x.txt.length > wort.txt.length) wort = x; });

    /* Wo du stehst: erst die ganze Kur in ihren vier Vierteln, dann die
       Woche darin. Zwei Massstaebe in einer Karte — der grosse gibt die
       Richtung, der kleine den Takt. Vor Tag 12 gibt es nur den kleinen. */
    var ph = kurPhase(t), weit = rbSichtbar();
    var h = ['<section class="group"><h2>Der Bogen<span class="of">' +
      esc(weit ? phaseName(ph) + " · " + phaseSpanne(ph) : "sieben Tage") +
      '</span></h2><div class="card rueck">'];

    if(weit){
      var stands = [], da = 0, gesamt = 0;
      for(var q=1; q<=PHASEN; q++){
        var st = phaseStand(q, me, t);
        stands.push(st);
        da += st.da;
        gesamt += st.tage;
      }
      h.push(rbPhasenHtml(stands, ph));
      h.push('<p class="tr-sub gross">' + da + ' von ' + gesamt + ' Tagen dabei · ' +
        'längster Lauf ' + bestStreak(me) + ' Tage · ' + arten(stands) +
        ' verschiedene Kleinigkeiten.</p>');
    }

    h.push('<div class="tr-row"><span class="tr-k">Diese Woche dabei</span>' +
      '<span class="tr-v">' + tage + ' von 7' +
      (vorwoche !== null ? '<small>davor ' + vorwoche + '</small>' : '') +
      '</span></div>');

    h.push(wochenformHtml(form, t));

    if(top) h.push('<p class="tr-sub">Am häufigsten: ' + esc(kurzName(habitById(top))) +
      ' (' + topN + '×).</p>');
    if(neu.length && neu.length <= 3)
      h.push('<p class="tr-sub">Zum ersten Mal dabei: ' + esc(neu.map(function(nid){
        return kurzName(habitById(nid));
      }).join(", ")) + '.</p>');
    if(zurueck) h.push('<p class="tr-sub">Zurückgekommen nach langer Pause: ' +
      esc(kurzName(zurueck)) + '.</p>');
    if(freiTage) h.push('<p class="tr-sub">Frei genommen: an ' +
      (freiTage === 1 ? "einem Tag" : freiTage + " Tagen") + ' — nicht vergessen, sondern genommen.</p>');
    if(naechte >= 3){
      var spanne = naechte >= 4 && nlang - nkurz >= 30
        ? ' — kürzeste ' + span(nkurz) + ', längste ' + span(nlang) : '';
      h.push('<p class="tr-sub">Nächte im Schnitt: ' +
        span(Math.round(nsumme/naechte)) + spanne + '.</p>');
    }
    if(wort) h.push('<figure class="tr-zitat"><blockquote>„' + esc(wort.txt) + '“</blockquote>' +
      '<figcaption>' + esc(longDate(wort.d)) + '</figcaption></figure>');
    h.push('<p class="tr-sub ruhig">Keine Wertung. Nur, was war.</p>');
    h.push('</div></section>');
    return h.join("");
  }

  /* Die Form der Woche: ein Balken je Tag, hoch wie die Zahl der
     Kleinigkeiten. Der hoechste Tag gibt den Massstab — die Karte vergleicht
     die Woche mit sich selbst, nicht mit einem Soll. Ein leerer Tag bleibt
     als flacher Strich stehen: er gehoert dazu, er war nur still.

     Dieselben Klassen wie die Naechte-Balken weiter unten. Zwei Balkenreihen
     auf einer Seite duerfen nicht zwei Sprachen sprechen; nur die Farbe ist
     die eigene, wie bei der Kette. */
  function wochenformHtml(form, t){
    var max = 1;
    form.forEach(function(x){ if(x.n > max) max = x.n; });
    var text = form.map(function(x){ return DOW[parse(x.d).getDay()] + " " + x.n; });

    var h = ['<div class="tr-bars wform" role="img" aria-label="' +
      esc("Kleinigkeiten je Tag: " + text.join(", ")) + '">'];
    form.forEach(function(x){
      var hoch = x.n ? Math.max(7, Math.round(x.n / max * 40)) : 3;
      var btext = longDate(x.d) + ": " +
        (x.n === 0 ? "nichts" : x.n === 1 ? "eine Kleinigkeit" : x.n + " Kleinigkeiten");
      h.push('<span class="tr-bar' + (x.d === t ? " heute" : "") + '" title="' + esc(btext) + '">' +
        '<span class="tr-stab" style="height:' + hoch + 'px' +
        (x.n ? ";background:" + colorOf(me) : "") + '"></span>' +
        '<span class="tr-tag">' + DOW[parse(x.d).getDay()] + '</span></span>');
    });
    h.push('</div>');
    return h.join("");
  }

  /* ==================================================================
     Die Koerbe

     Die Kur hatte ihre Kleinigkeiten nach der Tageszeit sortiert: Morgens,
     Tagsueber, Abends. Das ist die Ordnung eines Kochbuchs — richtig, wenn
     man etwas nachschlagen will, nutzlos, wenn man wissen will, wo man
     steht. Fuenfundzwanzig Zeilen in drei Kaesten sehen alle gleich wichtig
     aus, und keine sagt, ob sie laeuft.

     Sortiert wird deshalb nach der Rolle, die etwas im Leben gerade spielt.
     Vier Koerbe — links, wie `koerbe()` sie nennt, rechts, wo sie stehen:

       fokus     vorgenommen                        Kopf, unter "Favoriten"
       taeglich  an drei der letzten vierzehn Tage   Kopf, unter "Favoriten"
       waere     angefangen, noch nicht eingespielt  Kopf, unter "Gern"
       nie       nie dagewesen                       Tag, "Noch nie dran"

     Jede Kleinigkeit liegt in genau einem Korb, und sie wandern von allein:
     was man dreimal tut, rutscht nach oben. Die Oberflaeche erzaehlt damit
     denselben Weg, den die Kur meint.

     Vierzehn Tage sind die Schwelle, weil kuerzere Fenster die Liste von Tag
     zu Tag flackern lassen — und eine Oberflaeche, die jeden Morgen anders
     aussieht, ist das Gegenteil von Routine.

     Am ersten Tag liegt alles in "nie". Das ist kein Mangel, das ist der
     Vorrat: man faengt darin an. Deshalb braucht der Anfang auch keine
     zweite Oberflaeche. */
  var ROUTINE_TAGE = 14, ROUTINE_MAL = 3;

  /* Wer wohin gehoert. Einmal je Render gerechnet — jede Frage kostet
     vierzehn Tage mal fuenfundzwanzig Kleinigkeiten, und der Tag fragt
     viermal. */
  function koerbe(){
    var t = today(), start = startDatum();
    var alle = dailyHabits().filter(function(hb){
      return hb.id !== NICHTS.id && hb.id !== BEREIT.id && hb.id !== FEIER.id;
    });

    var fokus = {}, neulich = {}, jemals = {};
    minimum(me).forEach(function(id){ fokus[id] = 1; });

    for(var i=0; i<ROUTINE_TAGE; i++){
      var d = shift(t, -i);
      alle.forEach(function(hb){ if(get(d, me, hb.id)) neulich[hb.id] = (neulich[hb.id] || 0) + 1; });
    }
    for(var d2 = start > t ? t : start; d2 <= t; d2 = shift(d2, 1)){
      alle.forEach(function(hb){ if(get(d2, me, hb.id)) jemals[hb.id] = 1; });
    }

    var out = {fokus:[], taeglich:[], waere:[], nie:[], neulich:neulich};
    alle.forEach(function(hb){
      if(fokus[hb.id]) out.fokus.push(hb);
      else if((neulich[hb.id] || 0) >= ROUTINE_MAL) out.taeglich.push(hb);
      else if(jemals[hb.id]) out.waere.push(hb);
      else out.nie.push(hb);
    });
    return out;
  }

  /* Steht die Kleinigkeit am gezeigten Tag? Bei Zaehlern erst, wenn das Ziel
     erreicht ist — dieselbe Regel wie in doneCount. */
  function getanHeute(hb){
    var val = get(viewDate, me, hb.id);
    return hb.type === "count" ? val >= hb.target : !!val;
  }

  /* ==================================================================
     Die Wahlzeile

     Eine Reihe Knoepfe, einer ist an. Es gab davon drei Bauarten, die
     dasselbe taten und sich in nichts einig waren: die Orte oben, der
     Stufenregler im Vorsatz und die Segmente beim Anlegen. Wer zwei davon
     untereinander sah, sah zweimal dasselbe Ding und musste raten, welches
     wofuer zustaendig ist.

     Jetzt ist es ein Bauteil mit zwei Gewichten:

       haupt   die Navigation — eine gefuellte Schiene, breit und klebend.
               Davon gibt es genau eine auf der Seite.
       leise   eine Entscheidung innerhalb einer Karte — Umrissknoepfe, die
               umbrechen duerfen. Davon gibt es beliebig viele.

     Die beiden sehen bewusst nicht gleich aus: gleiche Bauart, anderes
     Gewicht. Eine Schiene heisst "hier wechselst du den Ort", Umrisse
     heissen "hier stellst du etwas ein". */
  function wahlHtml(act, opts, aktiv, art, label){
    var h = ['<div class="wahl ' + (art === "haupt" ? "haupt" : "fein") +
      '" role="group"' + (label ? ' aria-label="' + esc(label) + '"' : "") + '>'];
    opts.forEach(function(o){
      var an = String(o.v) === String(aktiv);
      /* Ein verschlossener Zustand war hier einmal vorgesehen — das Schloss
         am Knopf "Mehrere Tage". Den Knopf gibt es nicht mehr, und die
         Leiter greift jetzt an genau einer Stelle, im Bogen. Eine Option,
         die niemand mehr setzt, laesst den naechsten Leser raten, wofuer
         sie da ist. */
      h.push('<button class="wahl-b' + (an ? " on" : "") +
        '" data-act="' + act + '" data-v="' + esc(String(o.v)) + '"' +
        ' aria-pressed="' + an + '"' +
        (o.titel ? ' title="' + esc(o.titel) + '"' : "") + '>' +
        esc(o.t) +
        (o.n ? '<span class="wahl-n">' + esc(String(o.n)) + '</span>' : "") +
        '</button>');
    });
    h.push('</div>');
    return h.join("");
  }

  /* ==================================================================
     Reiter

     Eine Wahlzeile, die sich merkt, worauf sie stand. Es gab davon drei —
     die Orte, die Reiter im Kopf, die Markierungen — und jede brachte ihr
     eigenes Paar aus Lesen und Schreiben mit, ihren eigenen Standardwert und
     ihre eigene Schleife ueber die Liste. Dreimal dasselbe, dreimal anders
     geschrieben.

     Es ist jetzt eins. `reiter` liest und nimmt den Wert nur, wenn er zu den
     angebotenen passt — was sonst im Speicher steht, kann die App nicht in
     einen Zustand bringen, den es nicht gibt. `reiterHtml` zeichnet dieselbe
     Liste, aus der auch gelesen wird: eine Ansicht kann nicht mehr
     verschwinden, ohne dass ihr Speicherwert mitverschwindet.
     ================================================================== */
  function reiter(key, liste){
    var v = hol(key), i;
    for(i=0; i<liste.length; i++) if(liste[i].v === v) return v;
    return liste[0].v;
  }
  function reiterHtml(act, liste, aktiv, zahl, art, label){
    return wahlHtml(act, liste.map(function(a){
      return {v:a.v, t:a.t, n:(zahl && zahl[a.v]) || ""};
    }), aktiv, art, label);
  }

  /* ==================================================================
     Drei Orte, eine Leiste

     Die Koerbe, "Immer wieder", das Selbst-Rad, "Etwas Neues", die anderen
     Leute und der Rueckblick waren neun Klappbereiche untereinander. Jeder
     einzelne war richtig; zusammen waren sie eine Ziehharmonika, in der man
     erst aufmachen muss, um zu sehen, ob etwas drin ist.

     Danach gab es zwei Umschaltleisten: die Orte hier und die Reiter im
     Kopf, zwoelf Pixel darueber. Beide sahen gleich aus, beide schalteten um,
     und keine sagte, wofuer sie zustaendig ist. Schlimmer noch: die obere war
     die unwichtigere — "Gern" fuehrte an den meisten Tagen zu dem Satz
     "Nichts angefangen, was noch wartet. Im Tag liegt alles, was es gibt."
     Ein Menuepunkt, dessen Inhalt darin bestand, woanders hinzuschicken.

     Der Fehler war nicht die Leiste, es war der Kopf. "Ich bin da" ist kein
     Ort wie "Favoriten" und "Gern" — es ist das, was man taeglich tut. Es
     steht deshalb fest im Kopf, hinter keinem Knopf, und die Listen sind
     nach unten zu den anderen Listen gezogen. Damit gibt es wieder genau
     eine Umschaltleiste auf der Seite:

       Der Tag    was laeuft: die Favoriten, der Takt, die anderen
       Vorrat     was noch nicht laeuft: angefangenes, nie Angefasstes,
                  und der Ort, an dem Neues entsteht
       Der Bogen  was war

     Der Vorrat war schon einmal ein Ort und wurde eingezogen, als die
     laufenden Kleinigkeiten in den Kopf wanderten. Jetzt kommen sie von dort
     zurueck in den Tag — und der Vorrat ist wieder das, was er immer war:
     die 23 Zeilen, die man nicht jeden Tag sehen will, aber jederzeit finden
     koennen muss.

     Innerhalb eines Ortes klappt nichts. Welcher Ort zuletzt offen war,
     merkt sich das Geraet. */
  var ANSICHTEN = [
    {v:"heute",  t:"Der Tag"},
    {v:"vorrat", t:"Vorrat"},
    {v:"rueck",  t:"Der Bogen"}
  ];
  function ansicht(){ return reiter("kur.ansicht", ANSICHTEN); }
  function ansichtSetzen(v){ merk("kur.ansicht", v); }
  function ansichtHtml(k){
    var wartet = k.waere.length + k.nie.length;
    return reiterHtml("ort", ANSICHTEN, ansicht(),
      {vorrat:(wartet ? String(wartet) : "")}, "haupt", "Wo du hinschaust");
  }

  /* Eine Karte voller Zeilen. Dieselbe Form wie ueberall sonst in der App —
     Ueberschrift, Zaehler rechts, Zeilen darunter. */
  function kartenHtml(titel, liste, fuss, klasse){
    if(!liste.length && !fuss) return "";
    var getan = liste.filter(getanHeute).length;
    var h = ['<section class="group"><h2>' + esc(titel) +
      (liste.length ? '<span class="of">' + getan + '/' + liste.length + '</span>' : '') +
      '</h2><div class="card' + (klasse ? " " + klasse : "") + '">'];
    liste.forEach(function(hb){ h.push(rowHtml(hb)); });
    if(fuss) h.push(fuss);
    h.push('</div></section>');
    return h.join("");
  }

  /* Der Rueckblick auf die ganze Kur gibt es ab der Mitte — davor liegt zu
     wenig hinter einem, als dass sich ein Muster zeigte. Die Karten der
     Woche, der gemeinsame Lauf und das Gemessene stehen unabhaengig davon
     im Rueckblick, vom ersten Tag an. */
  var RB_AB = 12;
  function rbSichtbar(){
    if(!me) return false;
    var n = dayNumber(today());
    return n >= RB_AB && n <= PHASEN * PHASE_TAGE;
  }
  /* Ein neues Viertel zeigt sich einmal von selbst: die App steht dann beim
     ersten Aufmachen im Rueckblick statt bei Heute. Einmal, gemerkt im
     Geraet, nicht im Log. Der Schluessel haengt am Startdatum, damit
     "Nochmal vier Wochen" wieder von vorn anfaengt. */
  function rbAutoOffen(){
    if(!rbSichtbar()) return;
    var key = "kur.rb." + startDatum() + "." + kurPhase(today());
    if(hol(key)) return;
    merk(key, "1");
    ansichtSetzen("rueck");
  }

  /* ==================================================================
     Der Vorsatz in der Oberflaeche

     Eine Karte, zwei Stufen, ein Regler darunter.

       0  Nichts muss   ein Haekchen, irgendeins, und der Tag zaehlt
       1  Vorsatz       eine Sache, fuer so viele Tage, wie du waehlst

     Es waren drei: "Ein Tag" und "Mehrere Tage" standen nebeneinander und
     entschieden dasselbe — ob ich mir etwas vornehme. Sie unterschieden sich
     nur in einer Zahl, und die wurde zwei Zeilen tiefer im Bogen ohnehin noch
     einmal gewaehlt. Ein Vorsatz ueber drei Tage ist kein anderes Verfahren
     als einer ueber einen; er ist laenger. Also ein Knopf, und die Laenge
     steht da, wo alle anderen Einzelheiten stehen: im Bogen.

     Damit gibt es auch nur noch eine Stelle, an der die Leiter greift. Vorher
     waren es zwei — ein verschlossener Knopf *und* eine gekappte Liste im
     Bogen, die dasselbe sagten.

     Der Regler steht immer da, in jeder Tageszeit und ab dem ersten Tag. Er
     ist keine Aufforderung: ein Regler auf Stufe 0 fragt nichts.

     Die Farbe folgt der Stufe. Stufe 0 ist beerenfarben — sie ist das Herz
     dieser App, nicht ihre Vorstufe. Auf Stufe 1 wird es salbeigruen.

     Zwischendurch war das hier eine Reiterleiste "Ich bin da · Favoriten ·
     Gern", die zwischen drei Listen umschaltete — und damit eine zweite
     Navigation zwoelf Pixel ueber der einen. Die ist weg und kommt nicht
     wieder: der Regler hier waehlt keinen Ort, er stellt etwas ein. Das ist
     der Unterschied zwischen "fein" und "haupt", und er ist der Grund, warum
     hier wieder eine Knopfreihe stehen darf.

     Was ausserdem geblieben ist: der Satz zum Tag und die Markierungen
     stehen unter der Karte, auf jeder Stufe. Sie gehoeren zum Tag, nicht
     zum Vorsatz. */
  function vorsatzStufe(pid){ return vorsatz(pid) ? 1 : 0; }
  /* Die hoechste je geschaffte Laenge. Sie schaltet die naechste frei — man
     kommt immer genau einen Schritt weiter als das, was schon stand. */
  function vorsatzBest(pid){
    var b = setting(pid || me, "vorsatz-best");
    return (typeof b === "number" && b > 0) ? Math.min(7, b) : 0;
  }
  function vorsatzMaxN(pid){ return Math.min(7, vorsatzBest(pid) + 1); }

  function vorsatzHtml(){
    var heute = viewDate === today();
    var s = heute ? vorsatzStand(me) : null;
    var stufe = heute ? vorsatzStufe(me) : 0;
    var h = ['<section class="vorsatz stufe-' + stufe + (heute ? '' : ' alt') + '">'];

    /* Der Kopf sagt, was gerade gilt — und steht nur da, wenn es etwas zu
       sagen gibt. Auf Stufe 0 stand dort jeden Tag das Wort "Vorsatz" ueber
       drei Knoepfen, die schon selbst sagen, worum es geht: ein Etikett auf
       einem beschrifteten Ding, und eine Zeile Hoehe im wichtigsten Teil der
       Seite. */
    if(s){
      var rechts = "";
      if(s.zustand === "laeuft" && s.v.n > 1)
        rechts = '<span class="v-von">Tag ' + Math.min(s.v.n, s.getan + 1) + ' von ' + s.v.n + '</span>';
      else if(s.zustand === "morgen") rechts = '<span class="v-von">ab morgen</span>';
      else if(s.zustand === "erfuellt") rechts = '<span class="v-von">gehalten</span>';
      /* Hier stand "Vorsatz" und rechts daneben der Stand. Seit der Knopf
         darunter "Vorsatz" heisst und an ist, sagt das Wort nichts mehr, was
         nicht schon dasteht — die Zeile traegt nur noch den Stand. */
      if(rechts) h.push('<div class="v-eyebrow">' + rechts + '</div>');
    }

    /* Der Regler steht direkt unter der Kopfzeile, nicht am Fuss: unten
       stiess er an die Ortsleiste und las sich als zweite Navigation. Oben
       gehoert er auch hin — er sagt, was die Karte darunter ueberhaupt
       zeigt. */
    if(heute) h.push(vorsatzWahlHtml(stufe));
    h.push(vorsatzKoerper(s, heute));
    h.push('</section>');
    return h.join("");
  }


  /* Auf jeder Stufe steht eine Sache, die man antippen kann.

     Auf Stufe 0 ist das "Ich bin da". Auf Stufe 1 war es lange nur ein Name
     in fetter Schrift — ausser im Zustand "laeuft", wo eine richtige Zeile
     stand. In den anderen drei Zustaenden sah man den Vorsatz, konnte ihn
     aber nicht abhaken; man musste erst in den Tag hinunterscrollen und ihn
     dort suchen. Eine Karte, die eine Sache nennt und sie nicht anfassen
     laesst, ist ein Aushang, kein Eintrag.

     Es ist deshalb ueberall dieselbe Zeile wie im Rest der App — mit Haken,
     Zaehler, Takt und dem Wenn-dann-Satz darunter. Ein Vorsatz, der ab
     morgen gilt, laesst sich heute trotzdem antippen: er ist eine ganz
     gewoehnliche Kleinigkeit, und der Tag zaehlt sie wie jede andere. Nur
     fuer den Vorsatz zaehlt sie eben erst ab morgen. */
  function vorsatzKoerper(s, heute){
    /* Stufe 0, und alte Tage: das Haekchen, das sagt, dass nichts muss. Es
       bleibt ein ganz gewoehnlicher Eintrag mit der id "kein-druck" — der
       Name hat sich geaendert, die Daten nicht. */
    if(!s) return checkinHtml();
    var v = s.v, h;

    if(s.zustand === "morgen"){
      /* Der Wenn-dann-Satz stand hier noch einmal als eigene Zeile. Er steht
         schon in der Zeile selbst, unter dem Namen — wie bei jeder anderen
         Kleinigkeit auch. */
      return rowHtml(v.hb) +
        '<div class="v-btns">' +
          '<button class="v-lnk" data-act="plan" data-h="' + v.hid + '">' +
            (plan(v.hid) ? "Satz ändern" : "Wenn-dann-Satz") + '</button>' +
          '<button class="v-lnk" data-act="vor-open" data-n="' + v.n + '">etwas anderes</button>' +
        '</div>';
    }

    if(s.zustand === "erfuellt"){
      var wort = v.n === 1 ? "Geschafft." : v.n + " Tage in Folge. Geschafft.";
      h = [rowHtml(v.hb),
        '<p class="v-sub">' + wort + ' Wie soll es weitergehen?</p>',
        '<div class="v-btns weiter">'];
      h.push('<button class="v-go" data-act="vor-nochmal" data-n="' + v.n + '">' +
        (v.n === 1 ? "Nochmal einen Tag" : "Nochmal " + v.n + " Tage") + '</button>');
      if(v.n < vorsatzMaxN(me)) h.push('<button class="v-go mehr" data-act="vor-nochmal" data-n="' +
        (v.n + 1) + '">' + (v.n + 1) + ' Tage in Folge</button>');
      h.push('<button class="v-lnk" data-act="vor-open" data-n="' + v.n + '">etwas anderes</button>');
      h.push('</div>');
      return h.join("");
    }

    if(s.zustand === "verfallen"){
      h = [rowHtml(v.hb),
        '<p class="v-sub">Am ' + esc(longDate(s.offen)) + ' ist er offen geblieben — ' +
          'ohne Haken und ohne Zeile. Das ist in Ordnung.</p>',
        '<div class="v-btns weiter">'];
      if(s.offen === shift(today(), -1))
        h.push('<button class="v-go" data-act="rueck-open" data-d="' + s.offen +
          '">Noch kurz aufschreiben</button>');
      h.push('<button class="v-lnk" data-act="vor-nochmal" data-n="' + v.n +
        '">nochmal morgen</button>');
      h.push('</div>');
      return h.join("");
    }

    // laeuft: heute ist er dran.
    h = [];
    var anlauf = vorsatzAnlauf(me);
    if(anlauf && !s.heuteGetan)
      h.push('<div class="v-anlauf">Gestern notiert: „' + esc(anlauf) + '“</div>');
    h.push(rowHtml(v.hb));

    if(s.heuteGetan){
      h.push('<p class="v-sub">Eingelöst.</p>');
    } else if(s.heuteGeschrieben){
      var zeilen = RUECK.map(function(f){ return get(viewDate, me, f.id); })
        .filter(function(x){ return typeof x === "string" && x; });
      h.push('<div class="v-notiz">' + esc(zeilen[0] || "Aufgeschrieben.") + '</div>');
      h.push('<div class="v-btns"><button class="v-lnk" data-act="rueck-open">ändern</button></div>');
    } else {
      h.push('<div class="v-frag"><b>Bereitschaft genügt.</b> Wenn es heute nicht ' +
        'geht, schreib kurz auf, was dazwischenkam — der Tag zählt genauso.</div>');
      h.push('<div class="v-btns"><button class="v-go" data-act="rueck-open">' +
        'Aufschreiben</button></div>');
    }
    return h.join("");
  }

  /* Der Waehler: nehme ich mir etwas vor, ja oder nein. Wie lang, steht im
     Bogen — und wie lang hoechstens, entscheidet die Leiter dort. */
  function vorsatzWahlHtml(stufe){
    return wahlHtml("vor-stufe", [
      {v:0, t:"Nichts muss"},
      {v:1, t:"Vorsatz"}
    ], stufe, "leise", "Ob du dir etwas vornimmst");
  }

  /* Aussuchen: wann, wie lang, und welche Sache. Favoriten zuerst. */

  /* Stufe 0: der kleinste vollstaendige Eintrag des Tages — da gewesen. */
  function checkinHtml(){
    var an = !!get(viewDate, me, NICHTS.id);
    var frei = !!get(viewDate, me, FEIER.id);
    return '<div class="v-da">' +
      '<button class="v-nichts' + (an ? " done" : "") + '" data-row="' + NICHTS.id +
        '" data-act="bool" data-h="' + NICHTS.id + '" aria-pressed="' + an + '">' +
        '<span class="check">' + CHECK + '</span>' +
        '<span class="t"><b>' + (an ? "Du bist da." : "Ich bin da") + '</b>' +
        (an ? "" : '<span>' + esc(NICHTS.name) + '</span>') + '</span></button>' +
      '<button class="v-frei' + (frei ? " on" : "") + '" data-act="bool" data-h="' +
        FEIER.id + '" aria-pressed="' + frei + '" title="Bewusst frei">' +
        '🕯<span>' + (frei ? "frei" : "Feiertag") + '</span></button>' +
      '</div>';
  }

  /* ---- Die Selbst-Markierungen -------------------------------------
     Elf Knoepfe standen als eigene Karte im Tag und fragten jeden Abend
     "Was hast du heute beruehrt?". Elf Fragen taeglich beantwortet niemand.

     Sie sind jetzt die Einordnung des Tagessatzes: hoechstens zwei Felder,
     direkt unter der Zeile, in der steht, was getragen hat. Zugeklappt ist
     das ein stilles Wort ("einordnen"), aufgeklappt die Liste. Und im Bogen
     steht am Ende, was die Kur wirklich genaehrt hat.

     Gespeichert wird weiter unter "selbst" — dieselben Daten, ein anderer
     Ort und eine andere Frage. */
  var SELBST_MAX = 2;
  function markenOffen(){
    return hol("kur.marken") === "auf";
  }
  function markenSchalten(){
    merk("kur.marken", markenOffen() ? "zu" : "auf");
  }
  function markenHtml(){
    var picked = get(viewDate, me, "selbst") || [];
    var offen = markenOffen();
    function chip(i, an){
      return '<button class="chip' + (an ? " on" : "") + '" data-act="selbst" data-i="' + i +
        '" aria-pressed="' + an + '">' + esc(SELBST[i]) + '</button>';
    }
    var h = ['<div class="marken">'];
    picked.forEach(function(i){ h.push(chip(i, true)); });
    if(offen) SELBST.forEach(function(x, i){
      if(picked.indexOf(i) < 0) h.push(chip(i, false));
    });
    h.push('<button class="mark-auf" data-act="marken" aria-expanded="' + offen + '">' +
      (offen ? "fertig" : picked.length ? "ändern" : "einordnen") + '</button>');
    h.push('</div>');
    return h.join("");
  }

  /* ---- Der Tag ----------------------------------------------------- */
  /* Was laeuft, dann was einen eigenen Takt hat, dann die anderen. Was nicht
     laeuft, steht im Vorrat; der Tag bleibt dadurch kurz genug, um ihn am
     Stueck zu sehen.

     "Was laeuft" sind zwei Listen, und sie standen eine Weile als eine da,
     unter der Ueberschrift "Favoriten". Das war falsch: wer nie Favoriten
     ausgesucht hatte, las dort trotzdem zwoelf Zeilen unter einem Wort, das
     eine Auswahl behauptet, die er nie getroffen hat. Die Karte log ueber
     ihren eigenen Inhalt.

     Es sind deshalb zwei Karten mit zwei Namen:

       Favoriten          was du ausgesucht hast. Steht auch leer da — dann
                          ist sie die Einladung, drei auszusuchen.
       Läuft von allein   was an drei der letzten vierzehn Tage dastand.
                          Hier waehlt niemand; hierher wandert man.

     Der Unterschied ist der Kern der Koerbe: das eine hast du entschieden,
     das andere hat sich ergeben. Ein Name fuer beides macht aus dem
     Ergebnis eine Behauptung. */
  /* Der Satz zum Tag und die Markierungen standen unter dem Vorsatz im Kopf.
     Dort waren sie die beiden untersten von acht Bloecken — und die beiden
     lautesten: ein grosses Eingabefeld und zwei gefuellte Chips, ganz unten,
     wo der Blick ohnehin schon muede ist. Sie sind auch keine Kopfsache: man
     schreibt abends, nicht beim Aufmachen.

     Sie stehen deshalb am Fuss des Tages, wo der Tag zu Ende geht. Der Kopf
     verliert damit zwei Bloecke und seine schwersten. */
  function tagesSatzHtml(){
    return '<section class="group"><h2>Wie war der Tag?</h2>' +
      '<div class="card satz-karte">' + befindenHtml() + markenHtml() + '</div></section>';
  }

  function heuteHtml(k){
    var h = [kartenHtml("Favoriten", k.fokus,
      (k.fokus.length ? "" :
        /* Drei Zeilen Kursivschrift waren das erste, was im Tag stand — ein
           Platzhalter, der mehr Raum nahm als die Karten mit Inhalt. Der
           Knopf darunter sagt den Rest. */
        '<p class="leise">Noch keine ausgesucht — bis zu drei.</p>') +
      '<button class="mehr" data-act="min-open">' +
      (k.fokus.length ? "Favoriten ändern" : "Favoriten aussuchen") + '</button>')];
    h.push(kartenHtml("Läuft von allein", k.taeglich));
    h.push(kartenHtml("Immer wieder", wochenZiele()));
    h.push(tagesSatzHtml());
    h.push(andereHtml());
    return h.join("");
  }

  /* ---- Der Vorrat -------------------------------------------------- */
  /* Was noch nicht laeuft, in zwei Abstufungen: schon einmal dagewesen, und
     nie dagewesen. Dazwischen liegt der ganze Unterschied — das eine hat man
     angefangen, das andere noch nie angefasst —, und beide wandern von
     allein weiter: was an drei der letzten vierzehn Tage dasteht, steht
     morgen im Tag. Der Ort fuer Neues gehoert hierher und nicht in den Tag:
     etwas anlegen heisst, den Vorrat zu fuellen, nicht den Tag. */
  function vorratHtml(k){
    var h = ['<p class="leise vorrat-lead">Was noch nicht läuft. Ein Häkchen ' +
      'hier zählt genau wie im Tag — und was dreimal dasteht, zieht um.</p>'];
    h.push(kartenHtml("Gern", k.waere));
    h.push(kartenHtml("Noch nie dran", k.nie));
    h.push(neuHtml());
    return h.join("");
  }

  /* Der Ort, an dem etwas Neues entsteht. Zwei Angaben genuegen: wie es
     heisst, und wann am Tag es dran ist. Alles andere — Zaehler, Takt,
     Fenster — waere eine Einstellung zu viel fuer etwas, das man in zehn
     Sekunden anlegen koennen soll.

     Der getippte Name ueberlebt einen Render: er steht in `neuName`, nicht
     nur im Feld. Sonst waere er weg, sobald jemand die Tageszeit antippt. */
  var neuName = "", neuWann = "tag";
  var WANN = [{id:"morgen", t:"Morgens"}, {id:"tag", t:"Tagsüber"}, {id:"abend", t:"Abends"}];

  function neuHtml(){
    var eigene = eigeneHabits();
    var h = ['<section class="group"><h2>Etwas Neues' +
      (eigene.length ? '<span class="of">' + eigene.length + '</span>' : '') +
      '</h2><div class="card"><div class="neu">'];
    h.push('<input id="neuName" maxlength="60" value="' + esc(neuName) +
      '" placeholder="Was möchtest du dir vornehmen?">');
    h.push(wahlHtml("neu-wann", WANN.map(function(w){ return {v:w.id, t:w.t}; }),
      neuWann, "leise", "Wann am Tag"));
    h.push('<button class="min-done" data-act="neu-save">Anlegen</button>');
    h.push('</div>');
    eigene.forEach(function(hb){
      h.push('<div class="rb-rz eigen"><span class="k">' + esc(hb.name) + '</span>' +
        '<button class="v-lnk" data-act="eigen-weg" data-h="' + hb.id +
        '">löschen</button></div>');
    });
    h.push('</div></section>');
    return h.join("");
  }

  /* ---- Rückblick ---------------------------------------------------
     Eine Seite, kein Menue. Es standen hier erst vier Karten untereinander,
     dann eine Wahlzeile mit fuenf Stuecken — und damit die dritte waagrechte
     Menuezeile auf derselben Seite. Ein drittes Menue ist kein Ordnungsmittel
     mehr, es ist das Eingestaendnis, dass die Seite nicht sortiert, sondern
     verwaltet wird.

     Sortiert ist sie jetzt nach dem, worum es in dieser Phase der Kur geht:
     sich der Ernte bewusst werden, Abstriche machen bei dem, was am Anfang
     geholfen hat, und die Kraft in das stecken, was schon traegt.

       Der Bogen        wo du stehst — die vier Viertel, die Woche, die Zahlen
       Was trägt        die Ernte, nach Haeufigkeit, mit dem Takt daneben
       Abstriche & Kraft was gehen darf und was einen Schubs braucht
       Deine Sätze      der Verlauf in eigenen Worten
       Gemeinsam        die anderen, ganz unten und ruhig

     Von oben nach unten wird es leiser. Was gemessen wird und niemanden zu
     einer Entscheidung bringt — die Zeit in der App — steht gar nicht mehr
     hier; die Naechte stehen als eine Zeile im Bogen. */
  function rueckAnsichtHtml(k){
    var t = today();
    var ph = kurPhase(t), stand = rbSichtbar() ? phaseStand(ph, me, t) : null;
    var h = [bogenHtml(t)];
    if(stand){
      h.push(traegtHtml(stand, ph, t));
      h.push(kommtHtml(stand, k, ph, t));
    }
    h.push(saetzeHtml());
    h.push(beruehrtHtml(t));
    h.push(gemeinsamHtml());
    return h.join("");
  }

  /* Was traegt: die Kleinigkeiten des laufenden Viertels nach Haeufigkeit,
     mit einem Balken, der sich am haeufigsten misst. Eine Rangliste, keine
     Bewertung — es gibt kein Soll, nur ein Verhaeltnis. Darunter der Takt
     der wiederkehrenden Ziele, die ihr eigenes Fenster mitbringen. */
  function traegtHtml(stand, ph, t){
    var liste = [];
    for(var id in stand.zahl) liste.push({id:id, n:stand.zahl[id]});
    liste.sort(function(a, b){ return b.n - a.n || (a.id < b.id ? -1 : 1); });

    var h = ['<section class="group"><h2>Was trägt<span class="of">' +
      esc(phaseSpanne(ph)) + '</span></h2><div class="card traegt">'];
    if(!liste.length){
      h.push('<p class="leise">Diese Woche hat noch nichts getragen. ' +
        'Auch das ist ein Stand.</p>');
    } else {
      var max = liste[0].n;
      liste.slice(0, 6).forEach(function(x){
        var hb = habitById(x.id);
        h.push('<div class="tw"><span class="k">' + esc(kurzName(hb)) + '</span>' +
          '<span class="tw-bar"><i style="width:' + Math.round(x.n / max * 100) +
            '%;background:' + colorOf(me) + '"></i></span>' +
          '<span class="tw-n">' + x.n + '×</span></div>');
      });
    }

    var ende = phaseBis(ph);
    var rest = Math.max(0, Math.round((parse(ende) - parse(t)) / 86400000));
    h.push('<p class="tr-sub takt">' + esc(wochenZiele().map(function(hb){
      return kurzName(hb) + " " + (stand.zahl[hb.id] || 0) + "/" + (hb.ziel || 1);
    }).join(" · ")) + ' — ' +
      (rest ? "noch " + rest + (rest === 1 ? " Tag" : " Tage") : "letzter Tag") +
      ' in diesem Viertel.</p>');
    h.push('</div></section>');
    return h.join("");
  }

  /* Abstriche und Kraft: die beiden Entscheidungen dieser Phase, in einer
     Karte, weil sie zusammengehoeren — man macht Platz, um ihn woanders zu
     haben. Jede Zeile hat hoechstens einen Knopf, und beide Seiten hoechstens
     eine Zeile: drei Vorschlaege sind eine Maengelliste, einer ist eine
     Einladung. */
  function kommtHtml(stand, k, ph, t){
    var ein = minimum(me).length ? rbEinladung(stand, t) : null;
    var schub = (k.waere || []).filter(function(hb){
      return (k.neulich[hb.id] || 0) >= ROUTINE_MAL - 1;
    }).slice(0, 2);

    var h = ['<section class="group"><h2>Was kommt' +
      (ph < PHASEN ? '<span class="of">' + esc(phaseSpanne(ph + 1)) + '</span>' : '') +
      '</h2><div class="card rot">'];
    if(ph < PHASEN) h.push('<p class="tr-sub">Mitnehmen: ' +
      esc(wochenZiele().map(function(hb){
        return kurzName(hb) + " " + (hb.ziel || 1) + "×";
      }).join(", ")) + '.</p>');
    else h.push('<p class="tr-sub">Die letzte Woche läuft. Was danach weiterträgt, ' +
      'entscheidest du am Ende.</p>');
    h.push('<p class="tr-sub">Was am Anfang geholfen hat, darf jetzt gehen. ' +
      'Die Kraft gehört dem, was schon trägt.</p>');

    /* Hier stand ein "Aussuchen"-Link — und zwei Zeilen tiefer am Kartenfuss
       derselbe Knopf, der denselben Bogen aufmacht. Der Fuss genuegt; er sagt
       jetzt bloss, was zu tun ist. */
    if(!minimum(me).length){
      h.push('<div class="rb-rz"><span class="k">Noch keine Favoriten gewählt — ' +
        'drei Kleinigkeiten, die oben stehen sollen.</span></div>');
    } else if(ein && ein.art === "ab"){
      h.push('<div class="rb-rz"><span class="k"><b>Eine Sache darf fallen:</b> „' +
        esc(kurzName(ein.hb)) + '“ hat dieses Viertel nicht getragen.</span>' +
        '<button class="v-lnk" data-act="rb-ab" data-h="' + ein.hb.id + '">abwerfen</button></div>');
    } else {
      h.push('<div class="rb-rz"><span class="k">Nichts drängt auf Abstriche. ' +
        'Was oben steht, steht zu Recht.</span></div>');
    }

    schub.forEach(function(hb){
      h.push('<div class="rb-rz kraft"><span class="k"><b>Fast Routine:</b> „' +
        esc(kurzName(hb)) + '“ stand an ' + (k.neulich[hb.id] || 0) +
        ' der letzten vierzehn Tage. Einmal mehr, und es läuft.</span></div>');
    });

    if(ein && ein.art === "auf"){
      h.push('<div class="rb-rz kraft"><span class="k"><b>Noch nie dagewesen:</b> „' +
        esc(kurzName(ein.hb)) + '“. Platz ist.</span>' +
        '<button class="v-lnk" data-act="rb-auf" data-h="' + ein.hb.id + '">aufnehmen</button></div>');
    } else if(ein && ein.art === "voll" && !schub.length){
      h.push('<div class="rb-rz kraft"><span class="k">Drei Favoriten sind gewählt — ' +
        'für etwas Neues müsste erst eine fallen.</span></div>');
    }

    h.push('<button class="mehr" data-act="min-open">' +
      (minimum(me).length ? "Favoriten ändern" : "Favoriten aussuchen") + '</button>');
    h.push('</div></section>');
    return h.join("");
  }

  /* Wie viele verschiedene Kleinigkeiten die Kur bisher gesehen hat. */
  function arten(stands){
    var gesehen = {}, n = 0;
    stands.forEach(function(st){
      for(var id in st.zahl) if(!gesehen[id]){ gesehen[id] = 1; n++; }
    });
    return n;
  }

  /* Die vier Viertel als Balken: hoch wie die Tage, an denen jemand dabei
     war. Der Massstab sind die sieben Tage eines Viertels, nicht der beste
     Block — hier vergleicht sich die Kur mit sich selbst, aber die Skala
     steht fest, sonst wuechse ein schwaches Viertel neben einem noch
     schwaecheren zur vollen Hoehe. Ein Viertel, das noch nicht angefangen
     hat, steht gestrichelt da und heisst "steht noch aus" — dieselbe
     Unterscheidung wie bei der Kette oben. */
  function rbPhasenHtml(stands, ph){
    var text = stands.map(function(st){
      if(!st.tage) return phaseName(st.n) + ": steht noch aus";
      // Ein laufendes Viertel misst sich an seinen sieben Tagen, nicht an den
      // bisherigen — "4 von 4" klaenge nach voll, wo noch drei Tage kommen.
      return phaseName(st.n) + ": " + st.da + " von " + PHASE_TAGE +
        (st.tage < PHASE_TAGE ? " Tagen, " + st.tage + " davon herum" : "");
    });
    var h = ['<div class="rb-phasen" role="img" aria-label="' +
      esc("Die Kur in vier Vierteln. " + text.join(", ")) + '">'];
    stands.forEach(function(st){
      var kommt = !st.tage;
      var hoch = kommt ? 6 : Math.max(4, Math.round(st.da / PHASE_TAGE * 46));
      h.push('<span class="rb-ph' + (st.n === ph ? " jetzt" : "") + (kommt ? " kommt" : "") +
        '" title="' + esc(text[st.n - 1]) + '">' +
        '<span class="rb-wert">' + (kommt ? "" : st.da) + '</span>' +
        '<span class="rb-stab" style="height:' + hoch + 'px' +
          (!kommt && st.da ? ";background:" + colorOf(me) : "") + '"></span>' +
        '<span class="rb-lbl">' + st.n + '</span></span>');
    });
    h.push('</div>');
    return h.join("");
  }

  /* Genau eine Einladung, oder keine:

       ab    ein Favorit hat dieses Viertel nicht getragen — er darf fallen
       auf   etwas stand in der ganzen Kur noch nie da und es ist Platz
       voll  dasselbe, aber drei Favoriten sind schon gewaehlt

     "ab" geht vor: erst Platz machen, dann saeen. Liegt mehr als ein Favorit
     still, kommt der dran, der am laengsten aus dem Blick ist. */
  function rbEinladung(stand, t){
    var still = rotStill(stand);
    if(still.length){
      var weit = still.slice().sort(function(a, b){
        var da = daysSince(me, a.id, shift(t, 1)), db = daysSince(me, b.id, shift(t, 1));
        return (db < 0 ? 999 : db) - (da < 0 ? 999 : da);
      });
      return {art:"ab", hb:weit[0]};
    }
    var frisch = rotFrisch(t);
    if(!frisch.length) return null;
    return {art:(minimum(me).length < 3 ? "auf" : "voll"), hb:frisch[0]};
  }

  /* Favoriten, die in diesem Viertel kein einziges Mal dastanden. Erst ab
     dem dritten Tag des Viertels — an Tag eins liegt alles still. */
  function rotStill(stand){
    if(stand.tage < 3) return [];
    return minimum(me).filter(function(id){ return !stand.zahl[id]; })
      .map(habitById).filter(Boolean);
  }
  /* Tageskleinigkeiten, die es in der ganzen Kur noch nie gab und die keine
     Favoriten sind. Es sind oft mehrere; genommen werden zwei, und welche
     zwei, haengt am Viertel — so kommen ueber die Kur verschiedene zur
     Sprache statt immer dieselben. */
  function rotFrisch(t){
    var fav = minimum(me), alle = [];
    dailyHabits().forEach(function(hb){
      if(hb.id === NICHTS.id || hb.id === BEREIT.id || hb.id === FEIER.id) return;
      if(fav.indexOf(hb.id) >= 0) return;
      if(daysSince(me, hb.id, shift(t, 1)) !== -1) return;
      alle.push(hb);
    });
    if(alle.length <= 2) return alle;
    var ab = (kurPhase(t) * 2) % alle.length;
    return alle.slice(ab, ab + 2).concat(alle.slice(0, Math.max(0, ab + 2 - alle.length)));
  }

  /* Namen sind Saetze, wenn sie im Tagesbogen stehen muessen ("Kein
     Anspruch. Kein Erwartungsdruck. Nichts erreichen muessen."). In einer
     Rueckblickzeile mitten im Satz sprengen sie die Zeile — dort steht der
     kurze Name, falls es einen gibt. */
  function kurzName(hb){
    return hb ? (hb.kurz || hb.name) : "";
  }

  /* Eine Zeile zum Tag — dort, wo man ohnehin ankommt.

     Sie stand einmal als eigene Karte weit unten zwischen dem Selbst-Rad und
     den anderen Leuten und wurde entsprechend selten geschrieben. Jetzt
     haengt sie direkt am Check-in: erst der Knopf "Ich bin da", darunter,
     freiwillig, ein Satz. Beides zusammen ist der kleinste vollstaendige
     Eintrag des Tages — und beides einzeln genuegt auch.

     Die Frage stand erst auf "Wie geht es dir gerade?". Das ist an Tag eins
     beliebig und an Tag 28 immer noch beliebig: die Antwort gilt fuer eine
     Stunde und ist am naechsten Morgen nichts mehr wert. Eine Frage, die an
     beiden Enden etwas taugt, muss sich sammeln lassen — 28 Antworten
     muessen zusammen etwas ergeben, das man am Ende lesen will.

     "Was hat dich heute getragen?" tut das. Sie ist am ersten Tag zu
     beantworten, ohne dass irgendetwas vorher passiert sein muesste — es
     traegt immer etwas, und sei es der Kaffee. Und am letzten Tag stehen
     achtundzwanzig Antworten untereinander, die zusammen sagen, was in
     diesen vier Wochen wirklich zaehlte: das ist kein Stimmungsprotokoll,
     das ist die Ernte in eigenen Worten. Dieselbe Sprache wie im Rueckblick,
     wo gezaehlt wird, was getragen hat — hier steht es ungezaehlt daneben.

     Kein Pflichtfeld, kein Zaehler; gespeichert wird beim Verlassen. */
  function befindenHtml(){
    var n = get(viewDate, me, "notiz");
    var heute = viewDate === today();
    return '<div class="befinden">' +
      '<textarea id="notiz" maxlength="280" rows="1" aria-label="' +
        esc(heute ? "Was hat dich heute getragen?" : "Was hat dich an dem Tag getragen?") +
        '" placeholder="' +
        (heute ? "Was hat dich heute getragen?" : "Was hat dich an dem Tag getragen?") +
        '">' + esc(typeof n === "string" ? n : "") + '</textarea></div>';
  }

  /* Was die Kur genaehrt hat: die Selbst-Markierungen, ueber die ganze Kur
     gezaehlt. Das ist die Gegenleistung fuer die zwei Knoepfe unter dem
     Tagessatz — einer allein ist eine Laune, sechzig ergeben ein Bild. */
  function beruehrtHtml(t){
    var start = startDatum(), zahl = {}, gesamt = 0;
    for(var d = start > t ? t : start; d <= t; d = shift(d, 1)){
      (get(d, me, "selbst") || []).forEach(function(i){
        if(SELBST[i]){ zahl[i] = (zahl[i] || 0) + 1; gesamt++; }
      });
    }
    var liste = [];
    for(var i in zahl) liste.push({i:+i, n:zahl[i]});
    liste.sort(function(a, b){ return b.n - a.n || a.i - b.i; });

    var h = ['<section class="group"><h2>Berührt<span class="of">' +
      (gesamt || "") + '</span></h2><div class="card traegt">'];
    if(!liste.length){
      h.push('<p class="leise">Noch nichts eingeordnet. Unter „Wie war der Tag?" ' +
        'stehen elf Felder — höchstens zwei am Tag, und hier wächst daraus ein Bild.</p>');
    } else {
      var max = liste[0].n;
      liste.slice(0, 6).forEach(function(x){
        h.push('<div class="tw"><span class="k">' + esc(SELBST[x.i]) + '</span>' +
          '<span class="tw-bar"><i style="width:' + Math.round(x.n / max * 100) +
            '%;background:' + colorOf(me) + '"></i></span>' +
          '<span class="tw-n">' + x.n + '×</span></div>');
      });
    }
    h.push('</div></section>');
    return h.join("");
  }

  /* Alle Saetze der Kur, neu nach alt. Das ist die Gegenleistung fuer die
     Frage: eine Antwort allein ist eine Notiz, achtundzwanzig sind ein
     Verlauf. Ohne diese Seite waere die Frage an Tag 28 dasselbe wie an Tag
     eins — man haette geschrieben und nie gelesen. */
  function saetzeHtml(){
    var t = today(), start = startDatum(), raus = [];
    for(var d = t; d >= start; d = shift(d, -1)){
      var n = get(d, me, "notiz");
      if(typeof n === "string" && n.trim())
        raus.push({d:d, txt:n.trim(), frei:!!get(d, me, FEIER.id)});
      if(raus.length > 40) break;
    }

    var h = ['<section class="group"><h2>Deine Sätze<span class="of">' +
      (raus.length || "") + '</span></h2><div class="card saetze">'];
    if(!raus.length){
      h.push('<p class="leise">Noch nichts aufgeschrieben. Ein Satz im Tag, ' +
        'und ab morgen steht hier ein Verlauf.</p>');
    } else {
      raus.forEach(function(x){
        h.push('<figure class="satz' + (x.frei ? " frei" : "") + '">' +
          '<blockquote>' + esc(x.txt) + '</blockquote>' +
          '<figcaption>' + esc(longDate(x.d)) +
          (x.frei ? " · frei" : "") + '</figcaption></figure>');
      });
    }
    h.push('</div></section>');
    return h.join("");
  }

  /* Die Zeit in der App wurde einmal als eigene Karte gezeigt ("Automatisch
     · gemessen"). Gemessen wird sie weiter (siehe tracker), gezeigt nicht
     mehr: sie hat nie zu einer Entscheidung gefuehrt. Die Naechte stehen
     als eine Zeile im Bogen, weil sie das tun. */

  /* Beim allerersten Mal: worum es geht, und eine Unterschrift darunter. */
  function pledgeHtml(){
    var name = personName(me);
    return '<div class="pledge">' +
      '<div class="pl-eyebrow">Vier Wochen &middot; 28 Tage</div>' +
      '<h2>Jeden Tag ein bisschen.<br>Vier Wochen lang.</h2>' +
      '<p class="pl-lead">Etwa drei&szlig;ig kleine Sachen &mdash; warmes Wasser, ein Spaziergang, ' +
      'zwei Minuten an nichts denken. Nichts davon ist gro&szlig;. Zusammen sind sie es.</p>' +
      '<ul class="pl-list">' +
        '<li><b>Es z&auml;hlt das Antippen, nicht die Leistung.</b> Ein leerer Tag ist auch ein Tag.</li>' +
        '<li><b>Ihr macht das gemeinsam.</b> Alle mit diesem Link sehen, wie es den anderen geht.</li>' +
        '<li><b>Kein Anspruch, kein Erwartungsdruck.</b> Das ist keine Regel, das ist der Punkt.</li>' +
      '</ul>' +
      '<div class="pl-vow">' +
        '<p>Ich, <b>' + esc(name) + '</b>, nehme mir vor, mich diese vier Wochen ' +
        'jeden Tag daf&uuml;r hinzusetzen. Nicht perfekt. Aber t&auml;glich.</p>' +
        '<label class="pl-sign">' +
          '<input id="sig" type="text" autocomplete="off" spellcheck="false" ' +
            'maxlength="24" placeholder="' + esc(name) + '" aria-label="Mit deinem Namen unterschreiben">' +
          '<span class="pl-line"></span>' +
          '<span class="pl-hint">Unterschrift</span>' +
        '</label>' +
      '</div>' +
      '<button class="pl-go" data-act="pledge" disabled>Ich bin dabei</button>' +
      '<button class="pl-back" data-act="unme">Doch nicht ich</button>' +
    '</div>';
  }

  function sheetHtml(){
    var h = ['<div class="sheet-bg" data-act="close-sheet"></div><div class="sheet">'];
    h.push('<h2>Wer bist du?</h2><div class="who-list">');
    state.people.forEach(function(p){
      h.push('<button class="who-btn" data-act="me" data-id="' + p.id + '" ' +
        'aria-pressed="' + (p.id===me) + '" style="color:' + colorOf(p.id) + '">' +
        '<span class="avatar" style="background:' + colorOf(p.id) + ';box-shadow:none">' +
        esc(initials(p.name)) + '</span><span class="nm">' + esc(p.name) + '</span>' +
        '<span class="tick">✓</span></button>');
    });
    h.push('<button class="who-add" data-act="add">+ Person hinzufügen</button>');
    h.push('</div></div>');
    return h.join("");
  }

  /* ==================================================================
     Klicks
     ================================================================== */
  root.addEventListener("click", function(ev){
    var el = ev.target.closest("[data-act]");
    if(!el) return;
    var act = el.getAttribute("data-act"), hid = el.getAttribute("data-h");

    if(act === "goto"){
      tagWaehlen(el.getAttribute("data-d"));
      var cellDate = el.getAttribute("data-cell");
      render();
      if(cellDate){
        var again = root.querySelector('[data-cell="' + cellDate + '"]');
        if(again) again.classList.add("spark");
      }
      return;
    }
    if(act === "sheet"){ sheetOpen = true; render(); return; }
    if(act === "stups"){
      var wem = el.getAttribute("data-id");
      var wer = personName(me);
      applyLocal(today(), wem, "stups", wer);
      // Der Stups ist der einzige Schreibvorgang auf eine fremde Person.
      save(today(), wem, "stups", wer);
      render();
      burstAt(el, {count:10, power:5, scale:.9});
      flash("Zugewinkt.", false, 2200);
      return;
    }
    if(act === "nochmal"){
      setSetting("start", today());
      render();
      rain();
      flash("Von vorn. Tag 1.", false, 4000);
      cat.say("Wieder von vorn. Ich bin dabei.", 5000);
      return;
    }
    if(act === "ende-weg"){
      merk("kur.ende." + startDatum(), "weg");
      render();
      return;
    }
    if(act === "plan"){
      planFor = el.getAttribute("data-h");
      render();
      var ta = root.querySelector("#planText");
      if(ta){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      return;
    }
    if(act === "close-plan"){ planFor = null; render(); return; }
    if(act === "plan-save"){
      var ta2 = root.querySelector("#planText");
      var txt = ta2 ? ta2.value.trim().slice(0,140) : "";
      var hid2 = planFor;
      planFor = null;
      if(txt){ setSetting("plan-" + hid2, txt); flash("Gemerkt.", false, 1800); }
      else setSetting("plan-" + hid2, undefined);
      render();
      return;
    }
    if(act === "plan-del"){
      var hid3 = planFor;
      planFor = null;
      setSetting("plan-" + hid3, undefined);
      render();
      return;
    }
    if(act === "min-open"){ minOpen = true; render(); return; }
    if(act === "ort"){ ansichtSetzen(el.getAttribute("data-v")); render(); return; }
    if(act === "marken"){ markenSchalten(); render(); return; }
    /* Etwas Neues anlegen. Der getippte Name wird bei jedem Klick im Reiter
       mitgenommen, nicht erst beim Speichern — sonst waere er weg, sobald
       jemand die Tageszeit antippt und neu gerendert wird. */
    if(act === "neu-wann" || act === "neu-save"){
      var feld = root.querySelector("#neuName");
      if(feld && typeof feld.value === "string") neuName = feld.value.slice(0, 60);
    }
    if(act === "neu-wann"){ neuWann = el.getAttribute("data-v"); render(); return; }
    if(act === "neu-save"){
      var wie = neuName.trim();
      if(!wie){ flash("Ein Name fehlt noch.", false, 2000); return; }
      var angelegt = eigeneAnlegen(wie, neuWann);
      if(!angelegt){ flash("Zwölf eigene reichen erst mal.", false, 2600); return; }
      neuName = "";
      render();
      flash("„" + wie + "“ steht jetzt unter „Noch nie dran“.", false, 3200);
      return;
    }
    if(act === "eigen-weg"){
      eigeneLoeschen(hid);
      render();
      flash("Gelöscht. Alte Häkchen bleiben stehen.", false, 2600);
      return;
    }
    /* Rotation. Sie fasst nur die Favoriten an — die Kleinigkeit selbst
       bleibt in ihrer Gruppe stehen und ist jederzeit wieder anzuhaken. */
    if(act === "rb-ab"){
      var ohne = minimum(me).filter(function(x){ return x !== hid; });
      setSetting("minimum", ohne.length ? ohne.join(",") : undefined);
      render();
      flash("Abgeworfen. Steht weiter in der Liste.", false, 2600);
      return;
    }
    if(act === "rb-auf"){
      var dazu = minimum(me);
      if(dazu.length >= 3){ flash("Drei reichen. Nimm erst eine weg.", false, 2600); return; }
      setSetting("minimum", dazu.concat([hid]).join(","));
      render();
      flash("Aufgenommen.", false, 1800);
      return;
    }
    if(act === "close-min"){ minOpen = false; render(); return; }
    if(act === "min-pick"){
      var mid = el.getAttribute("data-h");
      var cur = minimum(me), at = cur.indexOf(mid);
      if(at >= 0) cur.splice(at,1);
      else if(cur.length < 3) cur.push(mid);
      else { flash("Drei reichen. Nimm erst eine weg.", false, 2600); return; }
      setSetting("minimum", cur.length ? cur.join(",") : undefined);
      render();
      if(at < 0){
        var chip = root.querySelector('[data-h="' + mid + '"].min-chip');
        if(chip) burstAt(chip, {count:8, power:4, scale:.8});
      }
      return;
    }
    if(act === "close-sheet"){ sheetOpen = false; render(); return; }

    if(act === "me"){
      me = el.getAttribute("data-id");
      merk("kur.me", me);
      sheetOpen = false;
      render();
      maybeGreet();
      maybeStups();
      return;
    }
    if(act === "add"){
      var name = prompt("Wie heißt du?");
      if(!name || !name.trim()) return;
      addPerson(name.trim().slice(0,24));
      return;
    }
    if(act === "unme"){
      me = null;
      vergiss("kur.me");
      render();
      return;
    }
    if(act === "pledge"){
      var sig = root.querySelector("#sig");
      if(!sig || !sig.value.trim()) return;
      var d = today();
      applyEinstellung(me, "pledge", true, d);
      saveSetting(me, "pledge", true, d);
      render();
      rain();
      flash("Unterschrieben. Los geht's, " + personName(me) + ".", false, 4000);
      return;
    }
    if(!me) return;

    /* Der Waehler. Stufe 0 heisst: den Vorsatz weglegen — das ist kein
       Scheitern und wird deshalb weder gefeiert noch vermerkt. */
    if(act === "vor-stufe"){
      if(+el.getAttribute("data-v") === 0){
        if(vorsatz(me)) loescheVorsatz();
        render();
        return;
      }
      /* Steht schon einer, kommt der Bogen mit seiner Laenge hoch — sonst
         setzte ein Tipp auf den Knopf, auf dem man ohnehin steht, die
         gewaehlten Tage stillschweigend auf eins zurueck. */
      var lv = vorsatz(me);
      vorSheet = {n: lv ? lv.n : 1, wann: vorsatzWannVor()};
      render();
      return;
    }
    if(act === "vor-open"){
      vorSheet = {n: +el.getAttribute("data-n") || 1, wann: vorsatzWannVor()};
      render();
      return;
    }
    if(act === "close-vor"){ vorSheet = null; render(); return; }
    if(act === "vor-wann"){
      if(vorSheet) vorSheet.wann = el.getAttribute("data-v");
      render();
      return;
    }
    if(act === "vor-tage"){
      if(vorSheet) vorSheet.n = +el.getAttribute("data-v") || 1;
      render();
      return;
    }
    if(act === "vor-pick"){
      var wann = (vorSheet && vorSheet.wann) === "heute" ? today() : shift(today(), 1);
      setzeVorsatz(el.getAttribute("data-h"), (vorSheet && vorSheet.n) || 1, wann);
      vorSheet = null;
      render();
      flash(wann === today() ? "Für heute vorgemerkt." : "Für morgen vorgemerkt.", false, 2600);
      return;
    }
    if(act === "vor-nochmal"){
      var vn = vorsatz(me);
      if(!vn) return;
      setzeVorsatz(vn.hid, +el.getAttribute("data-n") || 1, shift(today(), 1));
      render();
      flash("Für morgen vorgemerkt.", false, 2600);
      return;
    }
    if(act === "rueck-open"){
      rueckFor = el.getAttribute("data-d") || today();
      render();
      var rf = root.querySelector("#v-was");
      if(rf) rf.focus();
      return;
    }
    /* Auch das Tippen neben den Bogen speichert. Beim Wenn-dann-Plan ist ein
       verworfenes Feld zu verschmerzen; hier waeren es vier, und wer gerade
       aufgeschrieben hat, warum es nicht ging, soll das nicht ein zweites Mal
       tun muessen. */
    if(act === "close-rueck"){ rueckSpeichern(false); return; }
    if(act === "rueck-save"){ rueckSpeichern(true); return; }

    if(act === "bool"){
      var was = !!get(viewDate,me,hid);
      change(hid, was ? undefined : true, !was);
      return;
    }
    if(act === "inc"){
      var max = +el.getAttribute("data-max");
      var n = Math.min(max, (get(viewDate,me,hid)||0) + 1);
      change(hid, n, n >= max);
      return;
    }
    if(act === "dec"){
      change(hid, Math.max(0, (get(viewDate,me,hid)||0) - 1), false);
      return;
    }
    if(act === "selbst"){
      var i = +el.getAttribute("data-i");
      var cur = (get(viewDate,me,"selbst")||[]).slice();
      var at = cur.indexOf(i);
      var adding = at < 0;
      /* Hoechstens zwei: die Markierung ordnet den Satz ein, sie
         inventarisiert nicht den Tag. Wer mehr will, nimmt erst eine weg. */
      if(adding && cur.length >= SELBST_MAX){
        flash("Zwei genügen. Nimm erst eine weg.", false, 2600);
        return;
      }
      if(adding) cur.push(i); else cur.splice(at,1);
      cur.sort(function(a,b){ return a-b; });

      applyLocal(viewDate, me, "selbst", cur);
      render();
      save(viewDate, me, "selbst", cur);

      var chip = root.querySelector('[data-i="' + i + '"]');
      if(adding && chip){
        chip.classList.add("pop");
        var dn = doneCount(viewDate, me);
        zing(chip, dn, cur.length === 1 ? bonus("selbst", dn) : 0);
        zeremonie(chip, dn === 1);
        cat.cheer(dn, chip);
        dayMilestone(dn);
      }
      return;
    }
  });

  /* Feld verlassen: nachholen, was der Poll waehrenddessen ausgelassen hat.
     Erst im naechsten Tick, sonst faengt es den Sprung ins naechste Feld ab. */
  /* Ein Klick ist kein Augenblick. Zwischen dem Druck auf den Knopf und dem
     Klick liegt der focusout des Feldes, aus dem der Finger kommt. Wer dort
     nachrendert, reisst den Knopf weg, bevor er gedrueckt ist: der Klick
     verfaellt, der Bogen baut sich neu auf, und das Getippte ist fort, weil
     es nie jemand gelesen hat. Der nachgeholte Render wartet deshalb, bis
     der Klick durch ist. */
  var klickLaeuft = false;
  root.addEventListener("pointerdown", function(){ klickLaeuft = true; });
  root.addEventListener("focusout", function(){
    if(!nachzuholen) return;
    setTimeout(function(){ if(nachzuholen && !klickLaeuft) renderBg(); }, 0);
  });
  /* Nach dem Klick — und auch dann, wenn gar keiner kommt, weil der Finger
     neben dem Knopf losliess. */
  document.addEventListener("pointerup", function(){
    setTimeout(function(){
      klickLaeuft = false;
      if(nachzuholen) renderBg();
    }, 0);
  });
  document.addEventListener("pointercancel", function(){ klickLaeuft = false; });

  root.addEventListener("focusout", function(ev){
    if(ev.target.id !== "notiz") return;
    var txt = ev.target.value.trim().slice(0,280);
    var alt = get(viewDate, me, "notiz") || "";
    if(txt === alt) return;
    applyLocal(viewDate, me, "notiz", txt || undefined);
    save(viewDate, me, "notiz", txt || undefined);
    if(txt) flash("Notiert.", false, 1600);
  });

  root.addEventListener("input", function(ev){
    if(ev.target.id !== "sig") return;
    var go = root.querySelector(".pl-go");
    if(go) go.disabled = !ev.target.value.trim();
  });

  root.addEventListener("keydown", function(ev){
    // Enter und Leertaste braucht hier niemand mehr nachzubauen: alles
    // Bedienbare ist ein echtes <button> und macht das selbst.
    if(ev.target.id === "sig" && ev.key === "Enter"){
      ev.preventDefault();
      var go = root.querySelector(".pl-go");
      if(go && !go.disabled) go.click();
    }
  });

  /* Ein Haken: erst eintragen, dann feiern. */
  function change(hid, val, positive){
    tagPruefen();
    applyLocal(viewDate, me, hid, val);
    render();
    save(viewDate, me, hid, val);

    if(positive){
      var n = doneCount(viewDate, me);
      var extra = bonus(hid, n);
      var row = root.querySelector('[data-row="' + hid + '"]');
      if(row){
        row.classList.add("pop");
        zing(row.querySelector(".check") || row, n, extra);
        zeremonie(row, n === 1);
      }
      cat.cheer(n, row);
      dayMilestone(n);
      vorsatzFreispielen();
    }
  }

  /* Freigespielt wird am Haken, nicht am Kalender: erst wenn ein Vorsatz
     wirklich steht, geht die naechste Laenge auf. Deshalb haengt das hier und
     nicht am Rendern — ein Blick auf die Karte schaltet nichts frei. */
  function vorsatzFreispielen(){
    var s = vorsatzStand(me);
    if(!s || s.zustand !== "erfuellt" || s.v.n <= vorsatzBest(me)) return;
    setSetting("vorsatz-best", s.v.n);
    render();
    flash("Geschafft. " + (s.v.n + 1) + " Tage sind jetzt möglich.", false, 4200);
  }

  /* Meilensteine: einmal pro Tag und Schwelle, nicht bei jedem Klick. */
  function rueckSpeichern(gefeiert){
    var rd = rueckFor || today(), etwas = false;
    RUECK.forEach(function(f){
      var feld = root.querySelector("#" + f.id);
      if(!feld) return;
      var txt = String(feld.value || "").trim().slice(0,280);
      if(txt) etwas = true;
      if(txt === (get(rd, me, f.id) || "")) return;
      applyLocal(rd, me, f.id, txt || undefined);
      save(rd, me, f.id, txt || undefined);
    });
    /* Ein Haekchen, nicht vier: der Tag zaehlt einmal, egal wie viele Felder
       stehen — sonst meldete die Anzeige vier Kleinigkeiten fuer eine einzige
       Rueckmeldung. Bleibt alles leer, bleibt auch das Haekchen weg; ein bloss
       geoeffneter Bogen ist noch keine Antwort. */
    var vorher = !!get(rd, me, BEREIT.id);
    if(etwas !== vorher){
      applyLocal(rd, me, BEREIT.id, etwas ? true : undefined);
      save(rd, me, BEREIT.id, etwas ? true : undefined);
    }
    rueckFor = null;
    render();
    if(etwas && gefeiert && !vorher){
      flash("Notiert. Der Tag zählt.", false, 3000);
      cat.cheer(doneCount(rd, me), root.querySelector(".vorsatz"));
    }
  }

  /* ==================================================================
     Statusleiste
     ================================================================== */
  var flashTimer = null;
  function flash(msg, warn, ms){
    var el = document.getElementById("bar");
    if(!el) return;
    el.textContent = msg;
    el.className = "bar show" + (warn ? " warn" : "");
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function(){ el.className = "bar"; }, ms || 2500);
  }

  /* Nachts wird die Seite ruhiger: waermer, dunkler, weniger Kontrast.
     Wird beim Laden gesetzt und danach alle fuenf Minuten geprueft. */
  function nachtModus(){
    var wurzel = document.documentElement;
    var an = istNacht();
    wurzel.classList.toggle("nachtmodus", an);
    wurzel.style.setProperty("--nachttiefe", an ? nachtTiefe().toFixed(2) : "0");
  }
  nachtModus();
  setInterval(nachtModus, 300000);

  /* Der Service Worker macht die App vom Homescreen aus startfaehig, auch
     ohne Netz. Er ist Beiwerk: geht die Anmeldung schief, laeuft alles
     genauso weiter — nur eben online. */
  if(navigator.serviceWorker && location.protocol !== "file:"){
    addEventListener("load", function(){
      navigator.serviceWorker.register("/sw.js").catch(function(e){
        if(window.console) window.console.warn("Service Worker nicht angemeldet", e);
      });
    });
  }

  load();
})();
