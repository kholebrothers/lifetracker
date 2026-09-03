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
    if(Date.now() - zuletztGemessen > 1200 || Math.abs(scrollY - letzterScroll) > 4) messen();
  }

  function aufKante(l, x){ return Math.max(l.x1 + RAND, Math.min(l.x2 - RAND, x)); }
  function mitte(l){ return (l.x1 + l.x2) / 2; }
  function kanteVon(el){
    for(var i=0;i<kanten.length;i++) if(kanten[i].el === el) return kanten[i];
    return null;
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
    fx: 60, fy: 0, kante: null, dir: 1, theta: 0,
    plan: [], t: 0, manuell: false,
    blickX: 0, blickBis: 0
  };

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

    /* Eine Wand hochklettern, wenn eine in Reichweite ist. */
    if(r < 0.16){
      var wand = null, best = 1e9;
      for(var i=0;i<waende.length;i++){
        var w = waende[i];
        if(w.y2 - w.y1 < 90) continue;
        var von = Math.abs(w.y1 - Z.fy) < Math.abs(w.y2 - Z.fy) ? w.y1 : w.y2;
        if(Math.abs(von - Z.fy) > 80) continue;
        var d = Math.abs(w.x - Z.fx);
        if(d < best && d < 340){ best = d; wand = {w: w, von: von, nach: von === w.y1 ? w.y2 : w.y1}; }
      }
      if(wand){
        var oben = kanteVon(wand.w.el);
        Z.plan = [{t:"geh", x: wand.w.x}, {t:"kante", wand: wand.w, ziel: wand.nach}];
        if(oben) Z.plan.push({t:"ziel", kante: oben});
        Z.plan.push({t:"ruhe", dauer: 2 + Math.random() * 3});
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
              {t:"ruhe", dauer: 3 + Math.random() * 6}];
  }

  /* Erst an die naechstgelegene Stelle laufen, dann sammeln und springen. */
  function planeSprung(ziel, dann){
    var zx = aufKante(ziel, Z.fx);
    var vonX = Z.kante ? aufKante(Z.kante, zx) : Z.fx;
    var strecke = Math.abs(zx - vonX) + Math.abs(ziel.y - Z.fy) * 0.8;
    Z.plan = [{t:"geh", x: vonX},
              {t:"sammeln", dauer: Math.min(1.0, 0.22 + strecke / 620)},
              {t:"sprung", kante: ziel, x: zx}];
    if(dann) Z.plan.push(dann);
  }

  function zoomies(){
    frisch();
    Z.plan = [];
    for(var i=0;i<3;i++){
      var l = kanten[(Math.random() * kanten.length) | 0];
      Z.plan.push({t:"sammeln", dauer: 0.16}, {t:"sprung", kante: l, x: aufKante(l, mitte(l))});
    }
    Z.plan.push({t:"ruhe", dauer: 2});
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
    if(Z.manuell) return null;
    frisch();

    if(!Z.kante){ Z.kante = kanteNah(Z.fx, Z.fy); if(!Z.kante) return null; }

    var schritt = Z.plan[0];
    if(!schritt){
      /* Auf der Kante bleiben, auch wenn die Seite scrollt. */
      Z.fy = Z.kante.y;
      Z.fx = Math.max(Z.kante.x1 + RAND, Math.min(Z.kante.x2 - RAND, Z.fx));
      return {pose: null, fx: Z.fx, fy: Z.fy, dir: Z.dir};
    }

    if(schritt.t === "ruhe"){
      Z.fy = Z.kante.y;
      if(!schritt.bis) schritt.bis = Z.t + schritt.dauer;
      if(Z.t > schritt.bis) Z.plan.shift();
      return {pose: null, fx: Z.fx, fy: Z.fy, dir: Z.dir};
    }

    if(schritt.t === "ziel"){ Z.kante = schritt.kante; Z.plan.shift(); return tick(0); }

    if(schritt.t === "geh"){
      Z.fy = Z.kante.y;
      var v = 62, d = schritt.x - Z.fx;
      Z.dir = d < 0 ? -1 : 1;
      if(Math.abs(d) < v * dt + 0.5){ Z.fx = schritt.x; Z.plan.shift(); }
      else {
        Z.fx += (d < 0 ? -1 : 1) * v * dt;
        Z.theta += dt * 2 * Math.PI * (v / 24);
      }
      return {pose:"walk", fx: Z.fx, fy: Z.fy, dir: Z.dir, theta: Z.theta};
    }

    if(schritt.t === "sammeln"){
      /* Ducken, Hinterteil wackeln, Ziel anvisieren. */
      Z.fy = Z.kante.y;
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
          dauer: Math.max(0.28, Math.min(0.85, 0.26 + weit / 460 + Math.max(0, hoch) / 420)),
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
      var vk = 64, dk = schritt.ziel - Z.fy;
      Z.fx = schritt.wand.x;
      Z.dir = schritt.wand.flip ? -1 : 1;
      if(Math.abs(dk) < vk * dt + 0.5){ Z.fy = schritt.ziel; Z.plan.shift(); }
      else Z.fy += (dk < 0 ? -1 : 1) * vk * dt;
      return {pose:"kante", fx: Z.fx, fy: Z.fy, dir: Z.dir,
              kante: Math.floor(Z.t * 5.4)};
    }

    Z.plan.shift();
    return null;
  }

  /* ---- Aussenwelt ----------------------------------------------- */
  function setzen(fx, fy){ Z.fx = fx; Z.fy = fy; Z.plan = []; }
  /* Uebergabe zurueck an die Welt. Wer von draussen kommt, darf nicht auf die
     Kante springen: bisher zog die erste Bildberechnung sie von x=-46 auf die
     naechste Kartenkante, und sie stand ploetzlich mitten auf der Seite. Sie
     betritt das Bild jetzt am Rand und geht den Rest zu Fuss. Die Hoehe wird
     dabei still zurechtgerueckt — das passiert, solange sie draussen ist. */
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
  function anhalten(){ Z.plan = []; }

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

  return {
    messen: messen, tick: tick, streunen: streunen, zoomies: zoomies,
    gehZu: gehZu, schau: schau, blick: blick, setzen: setzen,
    manuell: manuell, beschaeftigt: beschaeftigt, position: position,
    anhalten: anhalten, breite: BREIT, hoehe: HOCH
  };
})();
