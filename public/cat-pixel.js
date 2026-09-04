/* =====================================================================
   Die Katze als Pixelbild

   Sie stammt aus einem Lade-GIF und wird nicht als Bild ausgeliefert,
   sondern jedes Einzelbild neu gerechnet. Der Trick dahinter ist eine
   Regel: aus einer reinen Silhouette ('X' = Fell) entsteht die Kontur
   von allein — ein Pixel Rand, dunkler auf der Schattenseite links und
   unten, ein Streifen Mittelgrau innen an der Kante, sonst Fell. Deshalb
   muessen fuer eine neue Pose nur Umrisse gezeichnet werden.

   Schwanz und Kopf sind keine festen Bilder: der Schwanz waechst als
   Kurve aus dem Rumpf (Winkel, Kruemmung, Verjuengung), der Kopf dreht,
   indem das Gesicht im Schaedel wandert. Sonst sieht die Bewegung
   zerhackt aus.

   Nach aussen gibt es nur KatzeBild.zeichne(canvas, zustand, t).
   ===================================================================== */
window.KatzeBild = (function(){
  "use strict";

  /* Sprite-Daten, im Werkstattskript aus dem Original-GIF erzeugt. */
  var KOPF = ["..D....D...", ".DgD..DgD..", ".DggDDmggD.", "DmgggggggD.", "KmgDgggggDD", "KggDggDggDD", "KggggDgDggD", "KgggggggggD"];
  var SITZ = ["..................", "..................", "..................", "..................", "..................", "..................", "..................", "..................", ".......XXXXXXXXX..", "......XXXXXXXXXX..", ".....XXXXXXXXXXX..", "....XXXXXXXXXXXX..", "...XXXXXXXXXXXXX..", "..XXXXXXXXXXXXXX..", "..XXXXXXXXXXXXXX..", "..XXXXXXXXXXXXXX..", "..XXXXXXXXXXXXXXXX", "..XXXXXXXXXXXXXXXX"];
  var SITZ_KOPF = [6, 0];
  var FELD = [22, 19];
  var OHREN = {"auf": ["..D....D...", ".DgD..DgD..", ".DggDDmggD."], "zucken": ["..D.....D..", ".DgD..DggD.", ".DggDDmggD."], "gespitzt": [".D.....D...", "DDgD..DgDD.", ".DggDDmggD."], "angelegt": ["...........", "...DDDDD...", ".DDgggggDD."], "haengend": ["...........", "DDD...DDD..", "DggDDmggDD."]};
  var AUGEN = {"offen": ["gDggggg", "gDggDgg", "gggDgDg"], "weit": ["gDggDgg", "gDggDgg", "gggDgDg"], "halb": ["ggggggg", "gDggDgg", "gggDgDg"], "zu": ["ggggggg", "DDggDDg", "gggDgDg"], "schlitz": ["ggggggg", "gDDgDDg", "gggDgDg"], "boese": ["DggggDg", "gDggDgg", "gggDgDg"], "traurig": ["gDggDgg", "DggggDg", "gggDgDg"]};
  var MAUL = {"zu": ["gDgDg", "ggggg"], "offen": ["gDgDg", "gDDDg"], "gaehn": ["gDgDg", "DKKKD", ".DDD."], "fauch": ["gDgDg", "DKDKD", ".DDD."]};
  var SCHWANZ_WINKEL = {"steil": 100, "hoch": 116, "schraeg": 140, "halb": 165, "tief": 191};
  var SCHWANZ_SITZ = {"ax": 5, "ay": 13, "len": 11, "curl": -3.5, "thick": 2.0};
  /* Der liegende Schwanz, drei Fassungen. Vorher gab es nur eine, und weil
     "gelegt" auch den gewedelten Schwanz abschaltet, war loaf die einzige
     Ruhepose ohne jede Bewegung — gemessen drei verschiedene Einzelbilder in
     zwoelf Sekunden, gegen 21 bei roll und purr. Jetzt zuckt die Spitze. */
  var LEER14 = ["....................", "....................", "....................", "....................", "....................", "....................", "....................", "....................", "....................", "....................", "....................", "....................", "....................", "...................."];
  var SCHWANZ_GELEGT = [
    LEER14.concat(["..................XX", "................XXXX", "....XXXXXXXXXXXXXXXX", "....XXXXXXXXXXXXXX.."]),
    LEER14.concat(["..................XX", "....XXX.........XXXX", ".......XXXXXXXXXXXXX", ".......XXXXXXXXXXX.."]),
    LEER14.concat(["..................XX", "................XXXX", "...XXXXXXXXXXXXXXXXX", "...XXXXXXXXXXXXXXX.."])
  ];
  var RUMPF = ["......................", "......................", "......................", "......................", "......................", "......................", "......................", "......................", "......................", "....XXXXXXXXX.........", "...XXXXXXXXXXX........", "...XXXXXXXXXXXXX......", "..XXXXXXXXXXXXXX......", "..XXXXXXXXXXXXXX......", "...XXXXXXXXXXXX.......", "......................", "......................", "......................", "......................"];
  var RUMPF_KOPF = [9, 3];
  var SCHWANZ_STEH = {"ax": 4, "ay": 11, "len": 10, "curl": -4.0, "thick": 1.8};
  var LUFT = ["......................", "......................", "......................", "...........D....D.....", "..........DgD..Dg.....", "..........DggDDmg.....", ".........Dmgggggg.....", ".........KmgDgggg.....", ".........KggDggDg.....", "....KDDDDKggggDgD.....", "KKKDgggggKggggggg.....", "..KmgggmmmgggmmKD.....", "...KmmmKKKmmmKD.......", "....KKD...KKD.........", "......................", "......................", "......................", "......................", "......................"];

  var KANTE = {"w": 16, "h": 25, "x": 12, "kopf": [2, 0], "rumpf": ["................", "................", "................", "................", "................", "................", "................", "................", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", "....XXXXXXXX....", ".....XXXXXX.....", ".....XXXXX......", "................", "................", "................", "................"], "griff": [[9, 17], [9, 16], [10, 15], [11, 15], [11, 16], [10, 17]]};

  var BREIT = 24, HOCH = 19, LINKS = 1;      /* Rasterfeld der Leinwand */
  var ZZZ = ["DDD", "..D", ".D.", "D..", "DDD"];
  var SCHLEIFE = ["B.B", ".B.", "B.B"];      /* nach zehn Streicheleinheiten */
  /* Der Schmuck kommt mit der Kur dazu: Halsband ab Stufe 1, Wangen ab 2,
     Anhaenger ab 3. Das Band steht weiter unten bei bauHalsband(). */

  /* ---- Werkzeug ------------------------------------------------- */
  function norm(rows){
    var w = 0, i;
    for(i=0;i<rows.length;i++) if(rows[i].length > w) w = rows[i].length;
    var out = [];
    for(i=0;i<rows.length;i++){
      var r = rows[i].replace(/ /g, ".");
      while(r.length < w) r += ".";
      out.push(r);
    }
    return out;
  }
  function leer(w, h){
    var out = [], z = "", i;
    for(i=0;i<w;i++) z += ".";
    for(i=0;i<h;i++) out.push(z);
    return out;
  }
  function maske(sp){
    var out = [], i;
    for(i=0;i<sp.length;i++) out.push(sp[i].replace(/[^.]/g, "X"));
    return out;
  }
  function stempel(basis, flicken, ox, oy){
    var b = [], i;
    for(i=0;i<basis.length;i++) b.push(basis[i].split(""));
    var h = b.length, w = b[0].length;
    var p = norm(flicken);
    for(var y=0;y<p.length;y++){
      for(var x=0;x<p[y].length;x++){
        if(p[y][x] === ".") continue;
        var Y = oy + y, X = ox + x;
        if(Y >= 0 && Y < h && X >= 0 && X < w) b[Y][X] = p[y][x];
      }
    }
    var res = [];
    for(i=0;i<b.length;i++) res.push(b[i].join(""));
    return res;
  }

  /* Aus der Silhouette die Kontur rechnen. Das ist die ganze Regel. */
  function kontur(rows){
    var m = norm(rows), h = m.length, w = m[0].length;
    function fest(x, y){
      return x >= 0 && x < w && y >= 0 && y < h && m[y][x] !== ".";
    }
    var out = [];
    for(var y=0;y<h;y++){
      var zeile = "";
      for(var x=0;x<w;x++){
        if(!fest(x, y)){ zeile += "."; continue; }
        var l = fest(x-1, y), r = fest(x+1, y), o = fest(x, y-1), u = fest(x, y+1);
        if(!(l && r && o && u)) zeile += (!l || (!u && r)) ? "K" : "D";
        else zeile += (!fest(x-2, y) || !fest(x, y+2)) ? "m" : "g";
      }
      out.push(zeile);
    }
    return out;
  }

  /* ---- Schwanz als Kurve ---------------------------------------- */
  function schwanzMaske(w, h, t, gradWinkel){
    var gitter = [], y, x;
    for(y=0;y<h;y++){ gitter.push([]); for(x=0;x<w;x++) gitter[y].push(false); }
    var a = gradWinkel * Math.PI / 180, px = t.ax, py = t.ay;
    var schritte = Math.max(2, Math.round(t.len));
    for(var i=0;i<=schritte;i++){
      var r = t.thick * (1 - 0.45 * i / schritte), ri = Math.ceil(r);
      for(var dy=-ri;dy<=ri;dy++) for(var dx=-ri;dx<=ri;dx++){
        if(dx*dx + dy*dy > r*r) continue;
        var qx = Math.round(px) + dx, qy = Math.round(py) + dy;
        if(qx >= 0 && qx < w && qy >= 0 && qy < h) gitter[qy][qx] = true;
      }
      a += t.curl * Math.PI / 180;
      px += Math.cos(a) * (t.len / schritte);
      py -= Math.sin(a) * (t.len / schritte);
    }
    var out = [];
    for(y=0;y<h;y++){
      var z = "";
      for(x=0;x<w;x++) z += gitter[y][x] ? "X" : ".";
      out.push(z);
    }
    return out;
  }

  /* ---- Kopf drehen ---------------------------------------------- */
  /* Das Gesicht darf nur auf Fell liegen, nie auf der Kontur — sonst
     reisst beim Drehen der Schaedelrand auf. Und weil Augen selbst
     Kontur-Zeichen sind, muss das alte Gesicht erst weg. */
  var GESICHT_X0 = 1, GESICHT_X1 = 8;
  var WISCH = ["ggggggg", "ggggggg", "ggggggg", "ggggggg", "ggggggg"];

  function innen(sp){
    var m = norm(sp), h = m.length, w = m[0].length;
    function fest(x, y){
      return x >= 0 && x < w && y >= 0 && y < h && m[y][x] !== ".";
    }
    var out = [];
    for(var y=0;y<h;y++){
      var zeile = [];
      for(var x=0;x<w;x++)
        zeile.push(fest(x,y) && fest(x-1,y) && fest(x+1,y) && fest(x,y-1));
      out.push(zeile);
    }
    return out;
  }
  function gesichtStempel(basis, flicken, ox, oy, drin){
    var b = [], i;
    for(i=0;i<basis.length;i++) b.push(basis[i].split(""));
    var h = b.length, w = b[0].length, p = norm(flicken);
    for(var y=0;y<p.length;y++){
      for(var x=0;x<p[y].length;x++){
        if(p[y][x] === ".") continue;
        var Y = oy + y, X = ox + x;
        if(Y < 0 || Y >= h || X < 0 || X >= w) continue;
        /* Unter dem Schaedel (aufgerissenes Maul) gilt keine Sperre. */
        if(Y < drin.length && (!drin[Y][X] || X < GESICHT_X0 || X > GESICHT_X1)) continue;
        b[Y][X] = p[y][x];
      }
    }
    var res = [];
    for(i=0;i<b.length;i++) res.push(b[i].join(""));
    return res;
  }

  function bauKopf(ohren, augen, maul, dreh, nick){
    dreh = Math.max(-2, Math.min(2, dreh | 0));
    nick = Math.max(-1, Math.min(1, nick | 0));
    var k = norm(KOPF), m = MAUL[maul];
    if(m.length > 2) k = k.concat(leer(k[0].length, m.length - 2));
    k = stempel(k, OHREN[ohren], Math.round(dreh / 2), 0);
    var drin = innen(k).slice(0, KOPF.length);
    if(dreh || nick) k = gesichtStempel(k, WISCH, 2, 3, drin);
    k = gesichtStempel(k, AUGEN[augen], 2 + dreh, 4 + nick, drin);
    k = gesichtStempel(k, m, 4 + Math.round(dreh * 0.5), 6 + nick, drin);
    return k;
  }

  /* ---- Beine als Schwingung ------------------------------------- */
  var BEIN_X = [3, 6, 10, 13];
  var BEIN_PH = [0, Math.PI, Math.PI/2, Math.PI*1.5];
  function beinMaske(w, h, theta){
    var rows = [], y, x;
    for(y=0;y<h;y++){ rows.push([]); for(x=0;x<w;x++) rows[y].push("."); }
    for(var i=0;i<4;i++){
      var ph = theta + BEIN_PH[i];
      var bx = BEIN_X[i] + Math.round(Math.sin(ph) * 1.0);
      var hoch = Math.cos(ph) > 0.45 ? 1 : 0;
      for(y=15;y<18-hoch;y++) for(var dx=0;dx<2;dx++)
        if(bx+dx >= 0 && bx+dx < w && y < h) rows[y][bx+dx] = "X";
    }
    var out = [];
    for(y=0;y<h;y++) out.push(rows[y].join(""));
    return out;
  }

  /* ---- Ganze Katze ---------------------------------------------- */
  function bauSitz(o){
    var kopf = bauKopf(o.ohren, o.augen, o.maul, o.dreh, o.nick);
    var hx = SITZ_KOPF[0] + (o.dx|0), hy = SITZ_KOPF[1] + (o.dy|0);
    var m = stempel(leer(FELD[0], FELD[1]), SITZ, 0, 0);
    var kern = stempel(kontur(stempel(m, maske(kopf), hx, hy)), kopf, hx, hy);
    var unten;
    if(o.gelegt) unten = leer(FELD[0], FELD[1]);
    else unten = kontur(schwanzMaske(FELD[0], FELD[1], SCHWANZ_SITZ, o.winkel));
    var bild = stempel(unten, kern, 0, 0);
    if(o.gelegt) bild = stempel(bild, kontur(SCHWANZ_GELEGT[(o.zuck|0) % 3]), 0, 0);
    return bild;
  }
  function bauLauf(o){
    var H = RUMPF.length, W = RUMPF[0].length;
    var kopf = bauKopf("auf", "offen", "zu", o.dreh, 0);
    var hx = RUMPF_KOPF[0], hy = RUMPF_KOPF[1];
    var m = stempel(leer(W, H), RUMPF, 0, 0);
    m = stempel(m, beinMaske(W, H, o.theta), 0, 0);
    m = stempel(m, maske(kopf), hx, hy);
    var kern = stempel(kontur(m), kopf, hx, hy);
    return stempel(kontur(schwanzMaske(W, H, SCHWANZ_STEH, o.winkel)), kern, 0, 0);
  }
  /* An einer glatten Blockkante haengen: Seitenansicht, die Pfoten
     greifen abwechselnd darueber, der Schwanz haengt weg. Fuer die
     andere Blockseite wird die Leinwand per CSS gespiegelt. */
  function bauKante(phase, winkel, augen){
    var m = norm(KANTE.rumpf), griffe = KANTE.griff[((phase % 6) + 6) % 6], i;
    for(i=0;i<griffe.length;i++){
      var pfote = [], j;
      for(j=0;j<griffe[i];j++) pfote.push("");
      var z = "";
      for(j=0;j<KANTE.x-1;j++) z += ".";
      pfote.push(z + "XXX"); pfote.push(z + "XXX");
      m = stempel(m, maske(norm(pfote)), 0, 0);
    }
    var kopf = bauKopf("auf", augen || "offen", "zu", 0, -1);   /* Blick nach oben */
    m = stempel(m, maske(kopf), KANTE.kopf[0], KANTE.kopf[1]);
    var kern = stempel(kontur(m), kopf, KANTE.kopf[0], KANTE.kopf[1]);
    var schwanz = schwanzMaske(KANTE.w, KANTE.h,
                    {ax:6, ay:20, len:7, curl:7, thick:1.5}, winkel);
    return stempel(kontur(schwanz), kern, 0, 0);
  }

  function nurSchwanz(winkel){
    return kontur(schwanzMaske(FELD[0], FELD[1], SCHWANZ_SITZ, winkel));
  }

  /* Gebaute Bilder merken — sonst rechnet der Browser jedes Bild neu. */
  var lager = {}, lagerZahl = 0;
  function gemerkt(schluessel, bauen){
    if(!(schluessel in lager)){
      if(lagerZahl > 700){ lager = {}; lagerZahl = 0; }
      lager[schluessel] = bauen();
      lagerZahl++;
    }
    return lager[schluessel];
  }

  /* ---- Posen ----------------------------------------------------- */
  /* app.js setzt weiter Klassen wie is-hop; hier steht, was die im
     Pixelbild bedeuten. Das CSS drumherum (Huepfen, Drehen, Aufploppen)
     bleibt wie es war und liegt jetzt auf der Leinwand. */
  var POSEN = {
    sit:        {art:"sitz"},
    roll:       {art:"sitz", augen:"schlitz"},
    belly:      {art:"sitz", augen:"schlitz", schwanz:"tief"},
    purr:       {art:"sitz", augen:"schlitz"},
    knead:      {art:"sitz", augen:"schlitz"},
    loaf:       {art:"sitz", augen:"schlitz", gelegt:true, atmung:2},
    sleep:      {art:"sitz", augen:"zu", ohren:"haengend", gelegt:true, zzz:true, atmung:3},
    tailplay:   {art:"sitz", augen:"weit", ohren:"gespitzt", wedeln:0.9, weite:34},
    pounce:     {art:"luft"},
    hop:        {art:"luft"},
    walk:       {art:"lauf"},
    chase:      {art:"lauf", schnell:2.4},   /* wedeln gilt nur beim Sitzen */
    luft:       {art:"luft"},
    duck:       {art:"duck"},
    kante:      {art:"kante"},
    abgang:     {art:"lauf"},          /* unterwegs nach draussen */
    tailonly:   {art:"schwanz"},
    "peek-l":   {art:"sitz", dreh:-2},
    "peek-r":   {art:"sitz", dreh:2}
  };

  /* Wo der Kopf gerade sitzt — bild() rechnet es aus, zeichne() haengt den
     Schmuck daran. */
  var hals = null;

  function bild(zu, t){
    var p = POSEN[zu.pose] || POSEN.sit;
    var spiel = zu.spiel || 0;
    hals = null;
    var schwung = Math.max(0, Math.min(1, zu.schwung || 0));
    if(p.art === "nichts") return null;
    if(p.art === "schwanz"){
      var w0 = 150 + Math.sin(t * 5.0) * 30;
      return gemerkt("s|" + Math.round(w0), function(){ return nurSchwanz(w0); });
    }
    if(p.art === "luft") return LUFT;
    if(p.art === "duck"){
      /* Vor dem Sprung sammelt sie sich: geduckt, und das Hinterteil
         wackelt — je weiter die Strecke, desto laenger dauert das. */
      var wa = zu.wackel || 0;
      return gemerkt("d|" + wa, function(){
        var kopf = bauKopf("auf", "weit", "zu", 0, 0);
        var H = RUMPF.length, W = RUMPF[0].length;
        var tief = leer(W, 2).concat(RUMPF.slice(0, H - 2));
        var m = stempel(leer(W, H), tief, 0, 0);
        m = stempel(m, beinMaske(W, H, 0), 0, 0);
        var hx = RUMPF_KOPF[0] + wa, hy = RUMPF_KOPF[1] + 2;
        m = stempel(m, maske(kopf), hx, hy);
        var kern = stempel(kontur(m), kopf, hx, hy);
        var sw = {ax:SCHWANZ_STEH.ax, ay:SCHWANZ_STEH.ay + 2, len:SCHWANZ_STEH.len,
                  curl:SCHWANZ_STEH.curl, thick:SCHWANZ_STEH.thick};
        return stempel(kontur(schwanzMaske(W, H, sw, 176 - wa * 6)), kern, 0, 0);
      });
    }
    if(p.art === "kante"){
      /* Sechs Griffe statt vier: die alte Reihe hatte [10,16] zweimal drin und
         lieferte darum nur drei verschiedene Bilder. Dazu blinzelt sie jetzt
         auch an der Wand — Klettern dauert gemessen gut vier Sekunden, das
         war die laengste Bewegung mit dem starrsten Bild. */
      var kp = ((zu.kante || 0) % 6 + 6) % 6;
      var kw = 255 + Math.sin(t * 2.2) * 22;
      var kb = t % (4.6 - schwung * 1.4);
      var ka = kb < 0.15 ? "zu" : kb < 0.28 ? "halb" : "offen";
      return gemerkt(["k", kp, Math.round(kw), ka].join("|"), function(){
        return bauKante(kp, kw, ka);
      });
    }
    if(p.art === "lauf"){
      var tempo = p.schnell || 1;
      var th = (zu.theta !== undefined && zu.theta !== null) ? zu.theta : t * 7.4 * tempo;
      var wl = 134 + Math.sin(th * 0.5) * 18;
      var dr = Math.round(Math.sin(th * 0.17) * 1.4);
      return gemerkt(["l", Math.round(th*12), Math.round(wl), dr].join("|"), function(){
        return bauLauf({theta: th, winkel: wl, dreh: dr});
      });
    }

    /* Sitzen: atmen, blinzeln, wedeln.
       Zwei Regler zugleich. Die Stufe ist der lange Bogen ueber die vier
       Wochen; der Schwung ist der Tag — wie viele Haekchen heute schon
       stehen. Beides zieht in dieselbe Richtung: schneller wedeln, oefter
       blinzeln, tiefer atmen, mehr Ohrenzucken. */
    var takt = p.wedeln || ((spiel >= 3 ? 1.7 : spiel >= 2 ? 2.1 : 2.6) - schwung * 0.7);
    var weite = p.weite || (14 + spiel * 5 + schwung * 9);
    var winkel = (SCHWANZ_WINKEL[p.schwanz || "hoch"]) + Math.sin(t * 2 * Math.PI / takt) * weite;
    var atmung = p.atmung || 1;
    var dy = Math.round((Math.sin(t * 2 * Math.PI / ((p.atmung ? 5 : 3.2) - schwung * 0.8)) * 0.5 + 0.5) * atmung);
    var augen = p.augen || "offen";
    var ohren = p.ohren || "auf";
    if(augen === "offen" || augen === "weit"){
      var ph = t % ((spiel >= 2 ? 4.2 : 5.4) - schwung * 1.4);
      if(ph < 0.10) augen = "halb";
      else if(ph < 0.22) augen = "zu";
      else if(ph < 0.32) augen = "halb";
    }
    if(ohren === "auf" && (t + 1.7) % (7.5 - schwung * 3) < 0.16) ohren = "zucken";
    /* Der liegende Schwanz kennt kein Wedeln — er zuckt nur ab und zu. */
    var zuck = 0;
    if(p.gelegt){
      var zp = (t + 0.9) % (5.2 - schwung * 2.2 - spiel * 0.3);
      zuck = zp < 0.34 ? 1 : zp < 0.60 ? 2 : 0;
    }
    var dreh = p.dreh !== undefined ? p.dreh : (zu.blick | 0);
    hals = {dy: dy, dreh: dreh};
    return gemerkt(["z", ohren, augen, p.gelegt ? 1 : 0, Math.round(winkel), dreh, dy, zuck].join("|"),
      function(){
        return bauSitz({ohren:ohren, augen:augen, maul:"zu", gelegt:p.gelegt,
                        winkel:winkel, dreh:dreh, nick:0, dy:dy, zuck:zuck});
      });
  }

  /* ---- Halsband -------------------------------------------------- */
  /* Es war ein Strich: sieben Pixel in einer Zeile, immer an derselben
     Stelle. Damit lag es quer ueber der Kinnzeile, und wenn die Katze beim
     Atmen den Kopf senkte, verschwand die Bewegung darunter — der Kopf ging
     runter, das Band blieb stehen und deckte genau die Zeile zu, die sich
     bewegt hatte.
     Jetzt liegt es um einen runden Hals: die Kehle haengt tiefer als die
     Enden, und dieser tiefste Punkt wandert mit dem Blick. Der linke Rand
     und die Kehle stehen im Schatten (Ton c) — dieselbe Regel wie beim Fell,
     dunkler nach links und unten. Gezeichnet wird es unter dem Kopf, mit
     demselben Versatz wie er, damit beide zusammen atmen. */
  /* Sieben breit, nicht neun: die Halszeile ist x7..15, und ihre beiden
     Randpixel sind Kontur. Wer die ueberpinselt, schneidet die Silhouette
     durch — das Band sah dann aus wie ein Strich quer durch die Katze. */
  function bauHalsband(dreh, anhaenger){
    var kehle = 3 + (dreh > 1 ? 1 : dreh < -1 ? -1 : 0);
    var rows = [], y, x;
    for(y=0;y<3;y++){ var z = []; for(x=0;x<7;x++) z.push("."); rows.push(z); }
    for(x=0;x<7;x++){
      var tief = x === kehle;
      rows[tief ? 1 : 0][x] = (tief || x === 0) ? "c" : "C";
    }
    if(anhaenger) rows[2][kehle] = "C";
    var out = [];
    for(y=0;y<3;y++) out.push(rows[y].join(""));
    return out;
  }

  /* ---- Farben ---------------------------------------------------- */
  var FARBSCHLUESSEL = {D:"--cat-o", m:"--cat-s", g:"--cat-f", K:"--cat-k",
                        B:"--cat-b", C:"--cat-c", c:"--cat-c2"};
  var farben = null;
  function farbenLesen(){
    var cs = getComputedStyle(document.documentElement);
    farben = {};
    for(var k in FARBSCHLUESSEL) farben[k] = cs.getPropertyValue(FARBSCHLUESSEL[k]).trim();
  }
  function farbenNeu(){ farben = null; }

  /* ---- Zeichnen -------------------------------------------------- */
  function malen(ctx, sp, ox, oy, s){
    for(var y=0;y<sp.length;y++){
      var zeile = sp[y];
      for(var x=0;x<zeile.length;x++){
        var c = farben[zeile[x]];
        if(!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect((ox + x) * s, (oy + y) * s, s, s);
      }
    }
  }

  /* Zum Streicheln: nur die gemalten Pixel zaehlen als Treffer, nicht das
     Rechteck drumherum — sonst blockiert die Katze die Kaestchen darunter. */
  var zuletzt = null;
  function treffer(canvas, cx, cy){
    if(!zuletzt) return false;
    var r = canvas.getBoundingClientRect();
    /* Die Pixelgroesse aus dem gemessenen Rechteck, nicht aus zuletzt.s:
       seit die Katze mit der Kurstufe waechst, sitzt eine scale() am #cat,
       und das Rechteck ist groesser als das, womit gezeichnet wurde. */
    var ps = r.width / BREIT;
    var gx = Math.floor((cx - r.left) / ps);
    var gy = Math.floor((cy - r.top) / ps);
    for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){
      var y = gy - zuletzt.oy + dy, x = gx - zuletzt.ox + dx;
      if(y >= 0 && y < zuletzt.sp.length && x >= 0 && x < zuletzt.sp[y].length
         && zuletzt.sp[y][x] !== ".") return true;
    }
    return false;
  }

  function zeichne(canvas, zu, t){
    if(!farben) farbenLesen();
    var s = zu.pixel || 3;
    var pp = POSEN[zu.pose] || POSEN.sit;
    var hoch = pp.art === "kante" ? KANTE.h : HOCH;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if(canvas.width !== BREIT * s * dpr || canvas.height !== hoch * s * dpr){
      canvas.width = BREIT * s * dpr;
      canvas.height = hoch * s * dpr;
      canvas.style.width = BREIT * s + "px";
      canvas.style.height = hoch * s + "px";
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, BREIT * s, hoch * s);

    var sp = bild(zu, t);
    if(!sp){ zuletzt = null; return; }
    var oy = hoch - sp.length;
    zuletzt = {sp: sp, ox: LINKS, oy: oy, s: s};
    malen(ctx, sp, LINKS, oy, s);

    /* Schmuck sitzt an Kopf und Hals, also nur bei den Sitzposen.
       Er waechst mit der Kur: erst das Halsband, dann die Wangen, zuletzt
       der Anhaenger. Die Schleife haengt nicht an der Stufe, sondern am
       Streicheln — sie ist verdient, nicht abgesessen. */
    if(pp.art === "sitz"){
      var stufe = zu.spiel | 0;
      /* Aller Schmuck haengt am Kopf, also muss er mitgehen, wenn der Kopf
         beim Atmen sinkt — sonst malt er die Bewegung wieder zu. */
      var h = hals || {dy: 0, dreh: 0};
      if(stufe >= 1)
        malen(ctx, bauHalsband(h.dreh, stufe >= 3), LINKS + 8, oy + 8 + h.dy, s);
      if(zu.schleife) malen(ctx, SCHLEIFE, LINKS + 6, oy + 1 + h.dy, s);
      if(stufe >= 2) malen(ctx, ["B..B"], LINKS + 8, oy + 7 + h.dy, s);
    }
    if(pp.zzz){
      for(var i=0;i<2;i++){
        var ph = (t * 0.35 + i * 0.5) % 1;
        if(ph < 0.06) continue;
        malen(ctx, ZZZ, LINKS + 18 + Math.round(ph * 2), Math.round(3 - ph * 3), s);
      }
    }
  }

  return {zeichne: zeichne, treffer: treffer, farbenNeu: farbenNeu,
          breite: BREIT, hoehe: HOCH};
})();
