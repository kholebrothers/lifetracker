/* =====================================================================
   Die Welt der Katze

   Vorher sprang sie an zufaellige x-Positionen und blendete sich dorthin
   — das sah nach Teleportieren aus. Hier liest sie stattdessen die Seite
   als Landschaft: die Oberkanten von Karten, Zeilen und Chips sind Wege,
   die senkrechten Kanten hoher Karten sind Kletterwaende. Bewegt wird
   Bild fuer Bild, nicht per CSS-Uebergang.

   Der Sprung hat die drei Teile, die eine Katze auch hat: sie duckt sich
   und wackelt mit dem Hinterteil, sie springt, sie faengt sich. Wie lange
   das Sammeln dauert, haengt an der Strecke — kurze Saetze macht sie aus
   dem Stand, fuer weite nimmt sie sich Zeit.

   Alle Koordinaten sind Fensterkoordinaten (die Katze liegt fixed), und
   gerechnet wird mit dem Fusspunkt: Mitte unten.
   ===================================================================== */
window.KatzeWelt = (function(){
  "use strict";

  var BLOCK_SEL = ".card, .row, .chip, .minbox, .min-chip, .others-box, " +
                  ".hero, .heat, .streak, .plan, .stups";
  var BREIT = 72, HOCH = 56;           /* Groesse des Katzenkastens */
  var RAND = 8;                        /* so nah geht sie an eine Kante */

  var kanten = [], waende = [], zuletztGemessen = -1, letzterScroll = -1;

  /* Wie viel heute schon abgehakt ist, 0..1. Setzt app.js. Je mehr steht,
     desto zuegiger laeuft sie und desto kuerzer sitzt sie herum. */
  var schwung = 0;
  function setSchwung(w){ schwung = Math.max(0, Math.min(1, +w || 0)); }
  function ruheDauer(d){ return d * (1 - schwung * 0.45); }

  /* ---- Die Seite vermessen ------------------------------------- */
  function messen(){
    var k = [], w = [];
    var alle = document.querySelectorAll(BLOCK_SEL);
    for(var i=0;i<alle.length;i++){
      var el = alle[i];
      if(el.closest && el.closest("#cat")) continue;
      var r = el.getBoundingClientRect();
      if(r.width < 60 || r.height < 14) continue;
      if(r.bottom < 0 || r.top > innerHeight) continue;
      /* Nicht ganz oben und nicht unter dem Rand — sonst steht sie im Nichts. */
      if(r.top < 64 || r.top > innerHeight - 24) continue;
      k.push({x1: r.left, x2: r.right, y: r.top, el: el});
      if(r.height >= 84 && r.top > 70 && r.bottom < innerHeight - 10){
        w.push({x: r.left, y1: r.top, y2: r.bottom, flip: false, el: el});
        w.push({x: r.right, y1: r.top, y2: r.bottom, flip: true, el: el});
      }
    }
    /* Der Fensterboden ist immer da, damit sie nie ohne Weg dasteht. */
    k.push({x1: 10, x2: innerWidth - 10, y: innerHeight - 76, el: null});
    kanten = k; waende = w;
    zuletztGemessen = Date.now();
    letzterScroll = window.scrollY;
    /* Jede Messung baut neue Objekte. Wer noch auf eine alte Kante zeigt —
       die Katze selbst und jeder Schritt im Plan — bekommt hier die neue
       zugewiesen. Sonst waere der Plan nach einer Sekunde wieder weg. */
    Z.kante = neuBinden(Z.kante);
    for(var j=0;j<Z.plan.length;j++){
      var st = Z.plan[j];
      if(st.kante) st.kante = neuBinden(st.kante) || st.kante;
    }
  }
  function neuBinden(alt){
    if(!alt) return null;
    for(var i=0;i<kanten.length;i++) if(kanten[i].el === alt.el) return kanten[i];
    return kanteNah((alt.x1 + alt.x2) / 2, alt.y);
  }
  function frisch(){
    if(Date.now() - zuletztGemessen > 1200 || Math.abs(window.scrollY - letzterScroll) > 4) messen();
  }

  function aufKante(l, x){ return Math.max(l.x1 + RAND, Math.min(l.x2 - RAND, x)); }
  function mitte(l){ return (l.x1 + l.x2) / 2; }
  function kanteVon(el){
    for(var i=0;i<kanten.length;i++) if(kanten[i].el === el) return kanten[i];
    return null;
  }
  /* Anders als kanteNah() liefert sie nichts, wenn an der Stelle nichts ist.
     Wer herunterklettert, soll lieber oben bleiben als ins Leere steigen. */
  function kanteBei(x, y, toleranz){
    var best = null, s = 1e9;
    for(var i=0;i<kanten.length;i++){
      var l = kanten[i];
      var d = Math.abs(l.y - y);
      if(d > toleranz) continue;
      if(x < l.x1 - RAND || x > l.x2 + RAND) continue;
      if(d < s){ s = d; best = l; }
    }
    return best;
  }
  function kanteNah(x, y){
    var best = null, s = 1e9;
    for(var i=0;i<kanten.length;i++){
      var l = kanten[i];
      var d = Math.abs(aufKante(l, x) - x) * 0.6 + Math.abs(l.y - y);
      if(d < s){ s = d; best = l; }
    }
    return best;
  }

  /* ---- Zustand -------------------------------------------------- */
  var Z = {
    fx: 60, fy: 0, kante: null, kanteEl: null, dir: 1, theta: 0,
    plan: [], t: 0, manuell: false,
    blickX: 0, blickBis: 0
  };

  /* Wie weit sie einem Bild folgen darf, ohne dass es nach Versetzen aussieht.
     Hier standen einmal 24 px je Bild — bei 60 Bildern 1441 px in der Sekunde.
     Das war als Scroll-Nachfuehrung gedacht, wurde aber auf jede Hoehendifferenz
     angewandt: im Browser gemessen ein senkrechter Schuss von y=251 auf y=155
     in vier Bildern, in Duckpose, lange nachdem das Scrollen aufgehoert hatte.
     Genau das sah aus, als wuerde sie sich viel zu schnell bewegen.

     Das Scrollen ist jetzt anderswo geloest (scrollMitnehmen), und was hier
     bleibt, sind kleine Korrekturen nach einem Umbau der Seite. Sechs Pixel
     je Bild sind 360 px/s — sichtbar als Bewegung, nicht als Ruck. */
  var FOLGE = 6;
  function folgeY(zy){
    var d = zy - Z.fy;
    Z.fy += Math.abs(d) <= FOLGE ? d : (d < 0 ? -FOLGE : FOLGE);
  }

  /* Scrollt die Seite, wandert die Kante unter ihr weg — um genau die
     Scrollstrecke. Diese Strecke geht deshalb direkt auf ihren Fusspunkt:
     relativ zur Karte steht sie still, und genau so soll es aussehen.

     Vorher blieb sie beim Scrollen liegen und wurde hinterher von folgeY
     eingeholt, mit voller Kappung. Der Rueckstand entstand bei jedem Wisch
     neu, weil frisch() erst ab 4 px Scrollweg neu vermisst.

     Ein Satz ueber mehr als eine Bildschirmhoehe ist kein Scrollen, sondern
     eine Sprungmarke oder ein Tab, der lange geschlafen hat. Da wird nicht
     mitgenommen, sondern nur neu angesetzt — den Rest macht die Wache in
     tick(), die sie zu Fuss oder im Sprung heimschickt. */
  var scrollVorher = null;
  function scrollMitnehmen(){
    var s = window.scrollY;
    if(scrollVorher === null){ scrollVorher = s; return; }
    var d = s - scrollVorher;
    scrollVorher = s;
    if(!d || Math.abs(d) > innerHeight) return;
    /* Mitgenommen wird beides — die Katze und der Boden unter ihr. Die Seite
       scrollt starr, alles wandert um dieselbe Strecke; das laesst sich
       rechnen, und messen() waere ein Layout je Bild.

       Nur die Katze zu verschieben genuegte nicht: die Kanten blieben bis zur
       naechsten Messung liegen (frisch() misst erst ab 4 px Scrollweg), und
       folgeY zog sie im selben Bild wieder zurueck. Gemessen blieben davon
       100 px/s Eigenbewegung — ein Zappeln gegen die Seite.

       Der Fensterboden bleibt, wo er ist: er haengt am Fenster, nicht an der
       Seite. */
    for(var i=0;i<kanten.length;i++) if(kanten[i].el) kanten[i].y -= d;
    for(var j=0;j<waende.length;j++){ waende[j].y1 -= d; waende[j].y2 -= d; }
    /* Sie selbst wandert nur mit, wenn sie auf der Seite steht. Auf dem
       Fensterboden bleibt sie, wo sie ist — der haengt am Fenster und scrollt
       nicht weg. Wer das uebersieht, schiebt sie beim Scrollen vom Boden und
       laesst sie von folgeY zurueckrutschen: gemessen 360 px/s Zappeln
       gegen die Seite. */
    if(!Z.kante || !Z.kante.el) return;
    /* Und nur so weit, wie sie im Bild bleibt. Ihre Karte darf hinausscrollen
       — sie nicht: mitgetragen stand sie bei y=-141, also oberhalb des
       Fensters, und tauchte Sekunden spaeter irgendwo wieder auf.
       Gefunden mit public/katze.html.

       Am Rand laesst sie die Karte deshalb los. Nur festhalten waere falsch:
       dann bliebe sie an ihrer alten Kante haengen und folgeY zerrte sie
       Bild fuer Bild hinterher — gemessen 360 px/s Gleiten in Gehpose. Ohne
       Kante sucht tick() ihr im selben Bild eine neue und schickt sie
       sichtbar dorthin. */
    var neu = Z.fy - d;
    if(neu < MIT_OBEN || neu > innerHeight - MIT_UNTEN){
      Z.kante = null;
      Z.plan = [];
      Z.fy = Math.max(MIT_OBEN, Math.min(innerHeight - MIT_UNTEN, neu));
      return;
    }
    Z.fy = neu;
  }
  /* So nah kommt sie den Fensterraendern beim Mitfahren: oben muss der Kopf
     hineinpassen, unten der Fusspunkt sichtbar bleiben. */
  var MIT_OBEN = 70, MIT_UNTEN = 20;

  /* ---- Nummern -------------------------------------------------- */
  function schrittWeite(l){ return Math.max(0, l.x2 - l.x1 - RAND * 2); }

  function nachbarn(maxDx, maxDy){
    var out = [];
    for(var i=0;i<kanten.length;i++){
      var l = kanten[i];
      if(l === Z.kante) continue;
      if(Math.abs(aufKante(l, Z.fx) - Z.fx) > maxDx) continue;
      if(Math.abs(l.y - Z.fy) > maxDy) continue;
      out.push(l);
    }
    return out;
  }

  function streunen(){
    frisch();
    if(!Z.kante) Z.kante = kanteNah(Z.fx, Z.fy);
    if(!Z.kante) return;
    var r = Math.random();

    /* Eine Wand hoch- oder herunterklettern, wenn eine in Reichweite ist.
       In Reichweite heisst: die Wand steht auf ihrer eigenen Kante. Sonst lief
       sie waagerecht dorthin, auch wenn dazwischen nichts war — gemessen ein
       Marsch von x=141 bis x=400 auf einer Kante, die bei x=200 endete. */
    if(r < 0.16){
      var wand = null, best = 1e9;
      for(var i=0;i<waende.length;i++){
        var w = waende[i];
        if(w.y2 - w.y1 < 90) continue;
        if(w.x < Z.kante.x1 - RAND || w.x > Z.kante.x2 + RAND) continue;
        var von = Math.abs(w.y1 - Z.fy) < Math.abs(w.y2 - Z.fy) ? w.y1 : w.y2;
        if(Math.abs(von - Z.fy) > 80) continue;
        /* Oben wartet die Kante der Karte selbst; unten muss eine andere dort
           liegen. Findet sich keine, klettert sie nicht. Vorher bekam sie in
           beiden Faellen die Oberkante zugewiesen: nach dem Abstieg stand sie
           unten im Nichts und wurde im naechsten Bild hinaufgerissen —
           gemessen ein Satz von y=420 auf y=120, in einem einzigen Bild. */
        var hinauf = von === w.y2;
        var landung = hinauf ? kanteVon(w.el) : kanteBei(w.x, w.y2, 26);
        if(!landung) continue;
        var d = Math.abs(w.x - Z.fx);
        if(d < best && d < 340){ best = d; wand = {w: w, ziel: landung}; }
      }
      if(wand){
        /* Bis an die Wand, nicht nur bis RAND davor: die Waende einer Karte
           liegen genau auf ihren Raendern, und aufKante() haelt dort 8 px
           Abstand — sie waere beim Aufsetzen an der Wand geruckt. */
        Z.plan = [{t:"geh", x: Math.max(Z.kante.x1, Math.min(Z.kante.x2, wand.w.x))},
                  {t:"kante", wand: wand.w, kante: wand.ziel},
                  {t:"ziel", kante: wand.ziel},
                  {t:"ruhe", dauer: ruheDauer(2 + Math.random() * 3)}];
        return;
      }
    }

    /* Auf eine andere Karte springen. */
    if(r < 0.62){
      var nah = nachbarn(300, 190);
      if(nah.length){
        var ziel = nah[(Math.random() * nah.length) | 0];
        planeSprung(ziel);
        return;
      }
    }

    /* Sonst: ein Stueck auf der eigenen Kante entlang und hinsetzen. */
    var w2 = schrittWeite(Z.kante);
    Z.plan = [{t:"geh", x: Z.kante.x1 + RAND + Math.random() * w2},
              {t:"ruhe", dauer: ruheDauer(3 + Math.random() * 6)}];
  }

  /* Erst an die naechstgelegene Stelle laufen, dann sammeln und springen. */
  function planeSprung(ziel, dann){
    var zx = aufKante(ziel, Z.fx);
    var vonX = Z.kante ? aufKante(Z.kante, zx) : Z.fx;
    /* Hinauf kostet Anlauf, hinunter nicht: vorher duckte sie sich vor einem
       Fall genauso lange wie vor einem Satz nach oben. */
    var hoch = Z.fy - ziel.y;
    var strecke = Math.abs(zx - vonX) + (hoch > 0 ? hoch * 1.1 : -hoch * 0.35);
    Z.plan = [{t:"geh", x: vonX},
              {t:"sammeln", dauer: Math.min(1.0, 0.22 + strecke / 620)},
              {t:"sprung", kante: ziel, x: zx}];
    if(dann) Z.plan.push(dann);
  }

  /* Zoomies sind Rennen, kein Teleportieren. Vorher zog sie drei beliebige
     Kanten aus dem ganzen Fenster und sprang hin — Saetze ueber die halbe
     Seite, also genau das, was diese Datei abschaffen sollte. Jetzt: schnelle
     Bahnen von Kantenende zu Kantenende, dazwischen kurze Huepfer auf
     Nachbarkanten.

     Beide Schrittarten entscheiden erst beim Ausfuehren, wohin es geht. Ein
     im Voraus ausgerechnetes x waere nach dem ersten Huepfer falsch — sie
     stuende auf einer anderen Kante und liefe deren Ende hinterher. */
  function zoomies(){
    frisch();
    if(!Z.kante) Z.kante = kanteNah(Z.fx, Z.fy);
    if(!Z.kante) return;
    Z.plan = [];
    for(var i=0;i<3;i++){
      Z.plan.push({t:"rennen", ende: i % 2 ? -1 : 1});
      if(Math.random() < 0.6) Z.plan.push({t:"huepf"});
    }
    Z.plan.push({t:"ruhe", dauer: ruheDauer(2)});
  }

  /* Zu einem Element hinlaufen — und wenn es passt, obendrauf. */
  function gehZu(el){
    frisch();
    var l = el ? kanteVon(el) : null;
    if(!l && el){
      var r = el.getBoundingClientRect();
      l = kanteNah(r.left + r.width / 2, r.top);
    }
    if(!l) return false;
    if(l === Z.kante) Z.plan = [{t:"geh", x: aufKante(l, mitte(l))}, {t:"ruhe", dauer: 3}];
    else planeSprung(l, {t:"ruhe", dauer: 3});
    return true;
  }

  /* ---- Schritt fuer Schritt ------------------------------------- */
  function tick(dt){
    Z.t += dt;
    if(Z.manuell){ scrollVorher = window.scrollY; return null; }
    scrollMitnehmen();
    frisch();

    if(!Z.kante){ Z.kante = kanteNah(Z.fx, Z.fy); if(!Z.kante) return null; }

    /* Nie versetzt werden, immer selbst hingehen.
       Steht sie woanders als ihre Kante — weil die Seite neu vermessen wurde,
       weil eine Ruhepose ihren Heimweg weggeraeumt hat, weil sie eben noch
       draussen war —, dann springt oder geht sie hin. Waehrend Sprung und
       Klettern fuehrt der Schritt selbst, da gilt die Wache nicht.
       Ist es dieselbe Kante wie im Bild davor, ist es die Seite, die scrollt:
       dann folgt sie ihr (folgeY), statt jedes Mal neu zu springen. */
    var wache = Z.plan[0];
    var zx0 = aufKante(Z.kante, Z.fx);
    /* Auch mitten in einem Gehschritt: steht sie in der Hoehe ganz woanders
       als ihre Kante, gehoert dorthin ein Sprung. Vorher galt die Wache nur
       bei leerem Plan oder in Ruhe — waehrend eines "geh" glitt sie die
       Differenz mit folgeY ab, senkrecht und in Laufpose. */
    if(!wache || wache.t === "ruhe" || wache.t === "geh"){
      if(Z.kante.el !== Z.kanteEl && Math.abs(Z.kante.y - Z.fy) > 60){
        Z.kanteEl = Z.kante.el;
        Z.plan.unshift({t:"sammeln", dauer: 0.18, halten: true},
                       {t:"sprung", kante: Z.kante, x: zx0});
        return tick(0);
      }
    }
    /* Die Korrektur zur Seite dagegen nur, wenn nichts laeuft: ein "geh"
       traegt sein eigenes Ziel und wuerde sich hier endlos selbst voranstellen. */
    if(!wache || wache.t === "ruhe"){
      if(Math.abs(zx0 - Z.fx) > FOLGE){
        Z.kanteEl = Z.kante.el;
        Z.plan.unshift({t:"geh", x: zx0});
        return tick(0);
      }
    }
    Z.kanteEl = Z.kante.el;

    var schritt = Z.plan[0];
    if(!schritt){
      /* Auf der Kante bleiben, auch wenn die Seite scrollt. */
      folgeY(Z.kante.y);
      Z.fx = Math.max(Z.kante.x1 + RAND, Math.min(Z.kante.x2 - RAND, Z.fx));
      return {pose: null, fx: Z.fx, fy: Z.fy, dir: Z.dir};
    }

    if(schritt.t === "ruhe"){
      folgeY(Z.kante.y);
      if(!schritt.bis) schritt.bis = Z.t + schritt.dauer;
      if(Z.t > schritt.bis) Z.plan.shift();
      return {pose: null, fx: Z.fx, fy: Z.fy, dir: Z.dir};
    }

    if(schritt.t === "ziel"){ Z.kante = schritt.kante; Z.plan.shift(); return tick(0); }

    if(schritt.t === "geh"){
      folgeY(Z.kante.y);
      var v = 62 * (1 + schwung * 0.45), d = schritt.x - Z.fx;
      Z.dir = d < 0 ? -1 : 1;
      if(Math.abs(d) < v * dt + 0.5){ Z.fx = schritt.x; Z.plan.shift(); }
      else {
        Z.fx += (d < 0 ? -1 : 1) * v * dt;
        Z.theta += dt * 2 * Math.PI * (v / 24);
      }
      return {pose:"walk", fx: Z.fx, fy: Z.fy, dir: Z.dir, theta: Z.theta};
    }

    if(schritt.t === "rennen"){
      /* Wie "geh", nur schneller und mit der Rennpose, die cat-pixel.js schon
         kennt. Das Ziel ist das Ende der Kante, auf der sie gerade steht —
         jedes Bild neu gelesen, damit ein Huepfer davor nichts verdirbt. */
      folgeY(Z.kante.y);
      var zr = schritt.ende < 0 ? Z.kante.x1 + RAND : Z.kante.x2 - RAND;
      var vr = 186, dr = zr - Z.fx;
      Z.dir = dr < 0 ? -1 : 1;
      if(Math.abs(dr) < vr * dt + 0.5){ Z.fx = zr; Z.plan.shift(); }
      else {
        Z.fx += (dr < 0 ? -1 : 1) * vr * dt;
        Z.theta += dt * 2 * Math.PI * (vr / 34);
      }
      return {pose:"chase", fx: Z.fx, fy: Z.fy, dir: Z.dir, theta: Z.theta};
    }

    if(schritt.t === "huepf"){
      /* Erst jetzt wird ausgesucht, wohin. Ist keine Nachbarkante in der
         Naehe, faellt der Huepfer ersatzlos aus und sie rennt weiter. */
      Z.plan.shift();
      var nahe = nachbarn(260, 150);
      if(nahe.length){
        var zk = nahe[(Math.random() * nahe.length) | 0];
        Z.plan.unshift({t:"sammeln", dauer: 0.12},
                       {t:"sprung", kante: zk, x: aufKante(zk, Z.fx)});
      }
      return tick(0);
    }

    if(schritt.t === "sammeln"){
      /* Ducken, Hinterteil wackeln, Ziel anvisieren. Wer sich fuer den Weg
         zurueck auf seine Kante sammelt, bleibt dabei stehen — hinbringen
         soll sie der Sprung, nicht das Ducken davor. */
      if(!schritt.halten) folgeY(Z.kante.y);
      if(!schritt.bis) schritt.bis = Z.t + schritt.dauer;
      var naechst = Z.plan[1];
      if(naechst && naechst.x !== undefined) Z.dir = naechst.x < Z.fx ? -1 : 1;
      if(Z.t > schritt.bis) Z.plan.shift();
      return {pose:"duck", fx: Z.fx, fy: Z.fy, dir: Z.dir,
              wackel: Math.round(Math.sin(Z.t * 34) * 1.4)};
    }

    if(schritt.t === "sprung"){
      if(!schritt.flug){
        var weit = Math.abs(schritt.x - Z.fx), hoch = Z.fy - schritt.kante.y;
        schritt.flug = {
          x0: Z.fx, y0: Z.fy, x1: schritt.x, y1: schritt.kante.y, k: 0,
          /* Auch der Fall braucht Zeit: ein Satz ueber eine halbe Seite nach
             unten dauerte 0.28 s — das war ein Strich, kein Sprung. */
          /* Die Obergrenze stand auf 0.85 s. Ein Satz ueber die volle
             Bildschirmhoehe — der kommt vor, wenn ihre Karte unter ihr
             weggescrollt ist — wurde damit zu 1090 px/s und sah aus wie ein
             Strich. Wer weit springt, darf laenger fliegen. */
          dauer: Math.max(0.28, Math.min(1.15, 0.26 + weit / 460
                          + Math.max(0, hoch) / 420 + Math.max(0, -hoch) / 700)),
          bogen: 16 + weit * 0.13 + Math.max(0, hoch) * 0.5
        };
        Z.dir = schritt.flug.x1 < schritt.flug.x0 ? -1 : 1;
      }
      var f = schritt.flug;
      f.k += dt / f.dauer;
      var k = Math.min(1, f.k);
      Z.fx = f.x0 + (f.x1 - f.x0) * k;
      Z.fy = f.y0 + (f.y1 - f.y0) * k - Math.sin(k * Math.PI) * f.bogen;
      if(k >= 1){
        Z.fy = f.y1; Z.kante = schritt.kante; Z.plan.shift();
        /* Kurz abfedern, statt hart zu stehen. */
        Z.plan.unshift({t:"sammeln", dauer: 0.13});
      }
      return {pose:"luft", fx: Z.fx, fy: Z.fy, dir: Z.dir};
    }

    if(schritt.t === "kante"){
      /* Das Ziel steht nicht als Zahl im Schritt, sondern wird jedes Bild aus
         der Zielkante gelesen: messen() bindet die Kanten beim Scrollen neu,
         eine gemerkte Hoehe waere danach die von vorhin. */
      var zk2 = schritt.kante.y, dk = zk2 - Z.fy;
      /* Hinauf muehsam, hinunter zuegig — so klettert eine Katze. */
      var vk = dk < 0 ? 44 : 66;
      Z.fx = schritt.wand.x;
      Z.dir = schritt.wand.flip ? -1 : 1;
      if(Math.abs(dk) < vk * dt + 0.5){ Z.fy = zk2; Z.plan.shift(); }
      else Z.fy += (dk < 0 ? -1 : 1) * vk * dt;
      return {pose:"kante", fx: Z.fx, fy: Z.fy, dir: Z.dir,
              kante: Math.floor(Z.t * 5.4)};
    }

    Z.plan.shift();
    return null;
  }

  /* ---- Aussenwelt ----------------------------------------------- */
  function setzen(fx, fy){ Z.fx = fx; Z.fy = fy; Z.plan = []; scrollVorher = window.scrollY; }
  /* Uebergabe zurueck an die Welt. Sie darf dabei nirgendwohin versetzt
     werden: bisher zog das erste Bild sie auf die naechste Kartenkante — von
     draussen (gemessen: -33 auf 584) und in der Hoehe genauso, weil "geh" und
     "sammeln" fy hart auf die Kante setzen. Wer draussen steht, kommt am Rand
     herein; wer drinnen neben der Kante steht, springt hin. */
  function manuell(an){
    Z.manuell = !!an;
    if(an) return;
    messen();
    if(Z.plan.length) return;                  // sie ist unterwegs, nicht stoeren
    var l = kanteNah(Z.fx, Z.fy);
    if(!l) return;
    Z.kante = l;
    if(Z.fx < 0 || Z.fx > innerWidth){
      var vonLinks = Z.fx < 0;
      Z.fy = l.y;                              // still gerichtet, sie ist draussen
      Z.fx = vonLinks ? -BREIT : innerWidth + BREIT;
      Z.dir = vonLinks ? 1 : -1;
      Z.plan = [{t:"geh", x: aufKante(l, vonLinks ? l.x1 : l.x2)},
                {t:"ruhe", dauer: 1.2}];
      return;
    }
    var zx = aufKante(l, Z.fx);
    if(Math.abs(Z.fy - l.y) > 6) Z.plan = [{t:"sprung", kante: l, x: zx}];
    else if(Math.abs(zx - Z.fx) > 4) Z.plan = [{t:"geh", x: zx}];
  }

  function beschaeftigt(){ return Z.plan.length > 0; }
  function position(){ return {fx: Z.fx, fy: Z.fy, dir: Z.dir}; }
  /* Der Plan darf nicht mitten im Sprung oder an der Wand weggenommen werden:
     sie stuende in der Luft, und das naechste Bild risse sie auf die Kante —
     genau der Ruck, den diese Datei abschaffen soll. Der laufende Schritt
     kommt zu Ende, samt der "ziel"-Schritte dahinter, die ihr die Kante
     zuweisen, auf der sie landet. Der Rest faellt weg. */
  function anhalten(){
    var s = Z.plan[0];
    if(!s || (s.t !== "sprung" && s.t !== "kante")){ Z.plan = []; return; }
    var rest = [s];
    for(var i = 1; i < Z.plan.length && Z.plan[i].t === "ziel"; i++) rest.push(Z.plan[i]);
    Z.plan = rest;
  }

  /* Hinschauen. Wer laenger auf sich aufmerksam macht, wird besucht. */
  function schau(x, y, dringend){
    Z.blickX = x;
    Z.blickBis = Date.now() + 2800;
    if(!dringend || Z.plan.length) return;
    frisch();
    var l = kanteNah(x, y);
    if(!l) return;
    if(l === Z.kante) Z.plan = [{t:"geh", x: aufKante(l, x)}, {t:"ruhe", dauer: 2.5}];
    else planeSprung(l, {t:"ruhe", dauer: 2.5});
  }
  function blick(){
    if(Date.now() > Z.blickBis) return 0;
    var d = Z.blickX - Z.fx;
    var b = Math.max(-2, Math.min(2, Math.round(d / 110)));
    return Z.dir < 0 ? -b : b;
  }

  /* Nur zum Zusehen: die Landschaft und der Plan, wie sie gerade sind. Das
     Werkzeug in public/katze.html zeichnet daraus die Kanten und die naechsten
     Schritte — ohne das ist von aussen nicht zu erkennen, warum sie tut, was
     sie tut. Niemand aus der App ruft das auf, und geschrieben wird hier
     nichts. */
  function landschaft(){ return {kanten: kanten, waende: waende}; }
  function schau_zustand(){
    return {fx: Z.fx, fy: Z.fy, dir: Z.dir, manuell: Z.manuell, t: Z.t,
            kante: Z.kante, plan: Z.plan.map(function(s){
              return {t: s.t, x: s.x, dauer: s.dauer, y: s.kante ? s.kante.y : null};
            })};
  }

  return {
    messen: messen, tick: tick, streunen: streunen, zoomies: zoomies,
    gehZu: gehZu, schau: schau, blick: blick, setzen: setzen,
    manuell: manuell, beschaeftigt: beschaeftigt, position: position,
    anhalten: anhalten, setSchwung: setSchwung,
    landschaft: landschaft, zustand: schau_zustand,
    breite: BREIT, hoehe: HOCH
  };
})();
