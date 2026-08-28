(function(){
  "use strict";

  /* ==================================================================
     Das Programm
     ================================================================== */
  var VERBOT = {id:"kein-druck", name:"Kein Anspruch. Kein Erwartungsdruck. Nichts erreichen müssen."};

  var GROUPS = [
    {id:"bauch", title:"Bauch & Start in den Tag", habits:[
      {id:"wasser",  name:"Warmes Wasser nach dem Aufstehen"},
      {id:"eier",    name:"Zwei Eier", type:"count", target:2},
      {id:"chia",    name:"Chia + Flohsamen + Ballaststoffe", hint:"am Abend vorher einlegen"},
      {id:"aepfel",  name:"Geköchelte Äpfel mit Zimt", hint:"weckt den Verdauungstrakt"},
      {id:"pause",   name:"10–12 Stunden Verdauungspause"},
      {id:"furz",    name:"Ab und zu furzen"}
    ]},
    {id:"teller", title:"Auf den Teller", habits:[
      {id:"walnuesse",  name:"Walnüsse", hint:"eine Handvoll"},
      {id:"sprossen",   name:"Brokkoli-Sprossen"},
      {id:"beeren",     name:"Beeren"},
      {id:"fermentiert",name:"Fermentiertes", hint:"Sauerkraut, Kimchi, Kefir, Joghurt"},
      {id:"schoko",     name:"Dunkle Schokolade", hint:"ein, zwei Stücke"}
    ]},
    {id:"bewegung", title:"Bewegung", habits:[
      {id:"spaz-m",  name:"Morgens spazieren"},
      {id:"spaz-a",  name:"Abends spazieren"},
      {id:"bewegen", name:"Etwas Bewegung"},
      {id:"sport",   name:"Sport", type:"weekly", target:2},
      {id:"hiit",    name:"HIIT-Training", type:"weekly", target:2, hint:"kurz und knackig"}
    ]},
    {id:"kopf", title:"Kopf & Ruhe", habits:[
      {id:"meditation",  name:"Meditation"},
      {id:"leere",       name:"An nichts denken", type:"count", target:4, hint:"2–3 Minuten, alle 2–3 Stunden"},
      {id:"revue",       name:"Den Tag Revue passieren lassen"},
      {id:"emotionen",   name:"Emotionen verarbeiten"},
      {id:"erinnerung",  name:"Positive Erinnerungen erinnern"},
      {id:"outlook",     name:"Positiver Outlook", hint:"eine kleine Sache für morgen, auf die du dich freust"}
    ]},
    {id:"grenzen", title:"Grenzen", habits:[
      {id:"kein-yt",     name:"Kein YouTube"},
      {id:"kein-screen", name:"Ab 22 Uhr kein Bildschirm"}
    ]},
    {id:"wachstum", title:"Wachstum", habits:[
      {id:"lesen",     name:"Lesen"},
      {id:"finanzen",  name:"Finanzberater sprechen & Ziel klarmachen"},
      {id:"kreativ",   name:"Etwas Kreatives, 1+ Stunde", type:"weekly", target:2},
      {id:"verrueckt", name:"Etwas machen, „das man nicht macht“", hint:"ruhig ein bisschen peinlich"}
    ]},
    {id:"naehe", title:"Nähe", habits:[
      {id:"kuscheln", name:"Kuscheln und umarmen"},
      {id:"liebe",    name:"Liebe rein- und rauslassen"}
    ]}
  ];

  var SELBST = ["Selbstvertrauen","Selbstwirksamkeit","Selbstwertgefühl","Selbstwahrnehmung",
    "Selbstregulation","Selbstberuhigung","Selbstfürsorge","Selbstakzeptanz","Selbstmitgefühl",
    "Selbstbehauptung","Selbstbestimmung"];

  var COLORS = ["#B9761A","#43724D","#8E4A63","#3E6E86","#7A5CA8","#8A6D3B"];
  var DOW  = ["So","Mo","Di","Mi","Do","Fr","Sa"];
  var DOW1 = ["S","M","D","M","D","F","S"];
  var MON = ["Januar","Februar","März","April","Mai","Juni","Juli","August",
             "September","Oktober","November","Dezember"];
  var START = "2026-08-28";
  var HEAT_DAYS = 90;

  var FLAME = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 2s1.2 3.2-1.4 5.9C8 10.6 6 12.4 6 15a6 6 0 0 0 12 0c0-2.2-1.1-3.7-2-5-.5 1-1.2 1.6-2 1.6 1-3.6-1-8-2-9.6z"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="4 12.5 9.5 18 20 6.5"/></svg>';

  /* ==================================================================
     Zustand
     ================================================================== */
  var state = {people:[], log:{}};
  var me = null, loaded = false, pending = 0;
  var viewDate = iso(new Date());
  var othersOpen = false, sheetOpen = false, stripScroll = null;
  var flashOnce = {};

  try { me = localStorage.getItem("kur.me"); } catch(e){}

  var root = document.getElementById("root");

  /* ==================================================================
     Datum
     ================================================================== */
  function iso(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
  function pad(n){ return n<10 ? "0"+n : ""+n; }
  function parse(s){ var a=s.split("-"); return new Date(+a[0], +a[1]-1, +a[2]); }
  function shift(s, days){ var d=parse(s); d.setDate(d.getDate()+days); return iso(d); }
  function today(){ return iso(new Date()); }
  function weekDates(s){
    var d = parse(s), off = (d.getDay()+6)%7;
    d.setDate(d.getDate()-off);
    var out=[]; for(var i=0;i<7;i++){ out.push(iso(d)); d.setDate(d.getDate()+1); }
    return out;
  }
  function longDate(s){ var d = parse(s); return d.getDate()+". "+MON[d.getMonth()]; }
  function dayNumber(s){ return Math.floor((parse(s) - parse(START))/86400000) + 1; }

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
  }

  function dailyHabits(){
    var out = [VERBOT];
    GROUPS.forEach(function(g){
      g.habits.forEach(function(h){ if(h.type !== "weekly") out.push(h); });
    });
    return out;
  }
  function habitById(hid){
    if(hid === VERBOT.id) return VERBOT;
    var found = null;
    GROUPS.forEach(function(g){
      g.habits.forEach(function(h){ if(h.id === hid) found = h; });
    });
    return found;
  }
  function doneCount(date, pid){
    var n = 0;
    dailyHabits().forEach(function(h){
      var v = get(date,pid,h.id);
      if(h.type === "count"){ if(v >= h.target) n++; }
      else if(v) n++;
    });
    if((get(date,pid,"selbst")||[]).length) n++;
    return n;
  }
  function totalDaily(){ return dailyHabits().length + 1; }
  function ratio(date, pid){ return doneCount(date,pid) / totalDaily(); }
  function weeklyDone(date, pid, hid){
    return weekDates(date).filter(function(d){ return !!get(d,pid,hid); }).length;
  }
  function groupDone(g, date, pid){
    var n = 0;
    g.habits.forEach(function(h){
      var v = get(date,pid,h.id);
      if(h.type === "count"){ if(v >= h.target) n++; }
      else if(v) n++;
    });
    return n;
  }

  /* ---- Serien ------------------------------------------------------
     Der laufende Tag zählt erst, wenn etwas drin steht — sonst stünde
     die Serie jeden Morgen um 0 Uhr auf null. */
  function streakFrom(date, ok){
    var d = date;
    if(!ok(d)) d = shift(d,-1);
    var n = 0;
    while(ok(d) && n < 400){ n++; d = shift(d,-1); }
    return n;
  }
  function personStreak(pid){
    return streakFrom(today(), function(d){ return doneCount(d,pid) > 0; });
  }
  /* Gemeinsam heißt: alle, die an dem Tag schon dabei waren, haben etwas. */
  function activePeople(date){
    var t = parse(date).getTime() + 86399000;
    var list = state.people.filter(function(p){ return !p.created_at || p.created_at <= t; });
    return list.length ? list : state.people;
  }
  function teamDay(date){
    var list = activePeople(date);
    if(!list.length) return false;
    return list.every(function(p){ return doneCount(date,p.id) > 0; });
  }
  function teamStreak(){ return streakFrom(today(), teamDay); }
  function bestTeamStreak(){
    var best = 0, run = 0, d = shift(today(), -(HEAT_DAYS-1));
    for(var i=0;i<HEAT_DAYS;i++){
      run = teamDay(d) ? run+1 : 0;
      if(run > best) best = run;
      d = shift(d,1);
    }
    return best;
  }
  function teamRatio(date){
    var list = activePeople(date);
    if(!list.length) return 0;
    var sum = 0;
    list.forEach(function(p){ sum += ratio(date,p.id); });
    return sum / list.length;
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
  function calm(){
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function buzz(ms){
    try { if(navigator.vibrate && !calm()) navigator.vibrate(ms); } catch(e){}
  }

  /* ==================================================================
     Server
     ================================================================== */
  function load(quiet){
    return fetch("/api/state", {headers:{accept:"application/json"}})
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(data){
        state.people = data.people || [];
        state.log = data.log || {};
        loaded = true;
        if(me && !state.people.some(function(p){ return p.id===me; })) me = null;
        render();
        maybeGreet();
      })
      .catch(function(){
        if(!quiet) flash(loaded ? "Keine Verbindung — Stand kann veraltet sein"
                                : "Laden hat nicht geklappt", true, 6000);
      });
  }

  function save(date, pid, hid, val){
    pending++;
    fetch("/api/entry", {
      method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({date:date, person:pid, habit:hid, value:(val === undefined ? null : val)})
    }).then(function(r){
      if(!r.ok) throw new Error(r.status);
    }).catch(function(){
      flash("Nicht gespeichert — Verbindung weg", true, 6000);
    }).then(function(){ pending--; });
  }

  function addPerson(name){
    pending++;
    return fetch("/api/person", {
      method:"POST",
      headers:{"content-type":"application/json"},
      body:JSON.stringify({name:name})
    }).then(function(r){
      if(!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function(p){
      state.people.push(p);
      me = p.id;
      try { localStorage.setItem("kur.me", me); } catch(e){}
      sheetOpen = false;
      render();
      flash("Willkommen, " + p.name + " 👋", false, 3000);
    }).catch(function(){
      flash("Person konnte nicht angelegt werden", true, 5000);
    }).then(function(){ pending--; });
  }

  setInterval(function(){
    if(pending || document.hidden) return;
    load(true);
  }, 15000);
  document.addEventListener("visibilitychange", function(){
    if(!document.hidden && !pending) load(true);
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
    if(calm()) return;
    opts = opts || {};
    var count = opts.count || 18;
    var power = opts.power || 7;
    var colors = opts.colors || [css("--yolk"), css("--sage"), css("--flame"), css("--berry")];
    for(var i=0;i<count;i++){
      var a = opts.spread === "all"
        ? Math.random()*Math.PI*2
        : -Math.PI/2 + (Math.random()-0.5)*2.0;
      var v = power * (0.55 + Math.random()*0.75);
      parts.push({
        x:x, y:y,
        vx:Math.cos(a)*v, vy:Math.sin(a)*v,
        g:0.24 + Math.random()*0.12,
        w:4 + Math.random()*5, h:3 + Math.random()*5,
        rot:Math.random()*Math.PI, vr:(Math.random()-0.5)*0.4,
        life:1, fade:0.012 + Math.random()*0.012,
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
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      ctx.restore();
    }
    if(parts.length){
      raf = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0,0,innerWidth,innerHeight);
      raf = null;
    }
  }

  function burstAt(el, opts){
    if(!el) return;
    var r = el.getBoundingClientRect();
    burst(r.left + r.width/2, r.top + r.height/2, opts);
  }

  function rain(){
    if(calm()) return;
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
     Begrüßung an einem neuen Tag
     ================================================================== */
  function maybeGreet(){
    if(!me || !loaded) return;
    var t = today(), key = "kur.seen." + me;
    var last = null;
    try { last = localStorage.getItem(key); } catch(e){}
    if(last === t) return;
    try { localStorage.setItem(key, t); } catch(e){}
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
  function render(){
    if(!loaded) return;
    var t = today();
    var h = [];

    var dn = dayNumber(t);
    h.push('<header class="top" id="top"><div class="top-in">');
    h.push('<div class="mark">Kur' +
      (dn >= 1 && dn <= 28 ? '<span class="day">Tag ' + dn + '/28</span>' : "") + '</div>');
    if(me){
      var ps = personStreak(me);
      if(ps > 0) h.push('<div class="flame">' + FLAME + ps + '</div>');
      h.push('<button class="avatar" data-act="sheet" aria-label="Person wechseln" ' +
        'style="background:' + colorOf(me) + ';color:' + colorOf(me) + '">' +
        esc(initials(personName(me))) + '</button>');
    }
    h.push('</div></header>');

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

    h.push('<div class="strip" id="strip">');
    for(var i=13;i>=0;i--){
      var d = shift(t,-i), dd = parse(d), r = ratio(d, me);
      var col = r ? "color-mix(in oklab," + colorOf(me) + " " + Math.round(30+r*70) + "%, var(--line))"
                  : "var(--line)";
      h.push('<button class="day-pill' + (d===t?" is-today":"") + '" data-act="goto" data-d="' + d + '" ' +
        'aria-pressed="' + (d===viewDate) + '">' +
        '<span class="dw">' + (d===t ? "Heute" : DOW[dd.getDay()]) + '</span>' +
        '<span class="dd">' + dd.getDate() + '</span>' +
        '<span class="bar" style="background:' + col + '"></span></button>');
    }
    h.push('</div>');

    var done = doneCount(viewDate, me), total = totalDaily();
    var pct = Math.round(done/total*100);
    var C = 2*Math.PI*27;
    h.push('<section class="hero" id="hero">');
    h.push('<div class="ring"><svg width="76" height="76" viewBox="0 0 76 76">' +
      '<circle cx="38" cy="38" r="27" fill="none" stroke="var(--surface-3)" stroke-width="8"/>' +
      '<circle cx="38" cy="38" r="27" fill="none" stroke="' + colorOf(me) + '" stroke-width="8" ' +
        'stroke-linecap="round" stroke-dasharray="' + (C*pct/100).toFixed(1) + ' ' + C.toFixed(1) + '"/>' +
      '</svg><div class="lbl">' + pct + '</div></div>');
    h.push('<div class="txt"><span class="line">' + summaryLine(pct) + '</span>' +
      '<span class="sub">' + done + ' von ' + total +
      (viewDate === t ? " heute" : " am " + longDate(viewDate)) + '</span>');
    h.push('<div class="chips">');
    var ts = teamStreak();
    if(ts > 0) h.push('<span class="chip-s">🤝 <b>' + ts + '</b> gemeinsam</span>');
    var sel = (get(viewDate,me,"selbst")||[]).length;
    if(sel) h.push('<span class="chip-s">✨ <b>' + sel + '</b> Selbst</span>');
    h.push('</div></div></section>');

    var vd = !!get(viewDate, me, VERBOT.id);
    h.push('<button class="verbot' + (vd?" done":"") + '" data-row="' + VERBOT.id +
      '" data-act="bool" data-h="' + VERBOT.id + '">' +
      '<span class="check">' + CHECK + '</span>' +
      '<span class="body"><span class="eyebrow">Zwangsverbot</span>' +
      '<span class="t">' + esc(VERBOT.name) + '</span></span></button>');

    GROUPS.forEach(function(g){
      var gd = groupDone(g, viewDate, me);
      h.push('<section class="group"><h2>' + esc(g.title) +
        '<span class="of">' + gd + '/' + g.habits.length + '</span></h2><div class="card">');
      g.habits.forEach(function(hb){ h.push(rowHtml(hb)); });
      h.push('</div></section>');
    });

    var picked = get(viewDate, me, "selbst") || [];
    h.push('<section class="group"><h2>Das Selbst-Rad<span class="of">' +
      picked.length + '/' + SELBST.length + '</span></h2><div class="card selbst">');
    h.push('<div class="lead"><span class="t">Was hast du heute berührt?</span>' +
      '<span class="c">' + picked.length + '</span></div><div class="chips">');
    SELBST.forEach(function(s,i){
      h.push('<button class="chip' + (picked.indexOf(i)>=0?" on":"") + '" data-act="selbst" data-i="' + i + '">' +
        esc(s) + '</button>');
    });
    h.push('</div></div></section>');

    h.push('<section class="group"><h2>Gemeinsam</h2><div class="card heat">');
    h.push('<div class="top-line"><div class="streak-big">' +
      (ts > 0 ? "🔥 " : "") + ts + ' <span>' + (ts === 1 ? "Tag gemeinsam" : "Tage gemeinsam") + '</span></div>' +
      '<div class="best">Bester Lauf: ' + bestTeamStreak() + '</div></div>');
    h.push(heatmap(t));
    h.push('</div></section>');

    var rest = state.people.filter(function(p){ return p.id !== me; });
    if(rest.length){
      h.push('<section class="group"><div class="card others-box">');
      h.push('<button class="others-head" data-act="others" aria-expanded="' + othersOpen + '">' +
        '<span class="faces">' + rest.map(function(p){
          return '<span class="face" style="background:' + colorOf(p.id) + '">' +
            esc(initials(p.name)) + '</span>';
        }).join("") + '</span>' +
        '<span class="lbl">Was die anderen ' + (viewDate === t ? "heute" : "an dem Tag") + ' geschafft haben</span>' +
        '<span class="caret">⌄</span></button>');
      if(othersOpen){
        h.push('<div class="others-body">');
        rest.forEach(function(p){
          var e = entry(viewDate, p.id);
          var keys = Object.keys(e);
          h.push('<div class="other"><div class="hd">' +
            '<span class="dot" style="background:' + colorOf(p.id) + '"></span>' +
            '<span class="nm">' + esc(p.name) + '</span>' +
            '<span class="cnt">' + doneCount(viewDate,p.id) + '/' + total + '</span></div>');
          if(!keys.length){
            h.push('<span class="none">noch nichts</span>');
          } else {
            h.push('<div class="tags">' + keys.map(function(k){
              var hb = habitById(k);
              var label = hb ? hb.name : k;
              if(k === "selbst") label = "Selbst-Rad (" + e[k].length + ")";
              else if(hb && hb.type === "count") label += " " + e[k] + "/" + hb.target;
              return '<span class="tag">' + esc(label) + '</span>';
            }).join("") + '</div>');
          }
          h.push('</div>');
        });
        h.push('</div>');
      }
      h.push('</div></section>');
    }

    h.push('<p class="note">Alles freiwillig. Ein leerer Tag ist auch ein Tag.</p>');
    h.push('</div>');

    if(sheetOpen) h.push(sheetHtml());

    root.innerHTML = h.join("");

    var strip = document.getElementById("strip");
    if(strip){
      strip.scrollLeft = stripScroll === null ? strip.scrollWidth : stripScroll;
      strip.addEventListener("scroll", function(){ stripScroll = strip.scrollLeft; }, {passive:true});
    }
  }

  function summaryLine(pct){
    if(pct === 0)   return "Noch nichts. Auch gut.";
    if(pct < 20)    return "Angefangen ist angefangen.";
    if(pct < 45)    return "Läuft.";
    if(pct < 70)    return "Das ist schon ein Tag.";
    if(pct < 90)    return "Starker Tag.";
    if(pct < 100)   return "Fast alles. Reicht dicke.";
    return "Alles. Und jetzt nichts mehr müssen.";
  }

  function rowHtml(hb){
    var v = get(viewDate, me, hb.id);
    var name = '<span class="name"><span class="n">' + esc(hb.name) + '</span>' +
      (hb.hint ? '<span class="hint">' + esc(hb.hint) + '</span>' : '') + '</span>';

    if(hb.type === "count"){
      var n = v || 0, pips = [];
      for(var i=0;i<hb.target;i++) pips.push('<span class="pip' + (i<n?" on":"") + '"></span>');
      return '<div class="row' + (n>=hb.target?" done":"") + '" data-row="' + hb.id + '">' +
        '<span class="check ghost"></span>' + name +
        '<span class="stepper"><span class="pips">' + pips.join("") + '</span>' +
        '<button class="step" data-act="dec" data-h="' + hb.id + '" aria-label="weniger">−</button>' +
        '<span class="count">' + n + '<span class="of">/' + hb.target + '</span></span>' +
        '<button class="step" data-act="inc" data-h="' + hb.id + '" data-max="' + hb.target + '" aria-label="mehr">+</button>' +
        '</span></div>';
    }
    if(hb.type === "weekly"){
      var w = weeklyDone(viewDate, me, hb.id), marks = [];
      for(var j=0;j<Math.max(hb.target,w);j++) marks.push('<span class="mk' + (j<w?" on":"") + '"></span>');
      return '<button class="row' + (v?" done":"") + '" data-row="' + hb.id + '" data-act="bool" data-h="' + hb.id + '">' +
        '<span class="check">' + CHECK + '</span>' + name +
        '<span class="weekly"><span class="marks">' + marks.join("") + '</span>' +
        '<span class="wk">' + w + '/' + hb.target + '</span></span></button>';
    }
    return '<button class="row' + (v?" done":"") + '" data-row="' + hb.id + '" data-act="bool" data-h="' + hb.id + '">' +
      '<span class="check">' + CHECK + '</span>' + name + '</button>';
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

    h.push('<div class="hm-months">');
    var lastMonth = -1;
    weeks.forEach(function(w){
      var m = parse(w[0]).getMonth();
      h.push('<span>' + (m !== lastMonth ? MON[m].slice(0,3) : "") + '</span>');
      lastMonth = m;
    });
    h.push('</div>');

    h.push('<div class="hm-dows">' + [1,2,3,4,5,6,0].map(function(d,i){
      return '<span>' + (i%2 ? DOW1[d] : "") + '</span>';
    }).join("") + '</div>');

    h.push('<div class="hm-grid">');
    weeks.forEach(function(w){
      w.forEach(function(d){
        if(d > t){ h.push('<span class="hm-cell void"></span>'); return; }
        var title = longDate(d) + " · " + activePeople(d).map(function(p){
          return p.name + " " + doneCount(d,p.id);
        }).join(", ");
        h.push('<button class="hm-cell' + (d===t?" today":"") + (d===viewDate?" pick":"") +
          '" data-act="goto" data-d="' + d + '" data-cell="' + d + '" ' +
          'style="background:' + tint(teamRatio(d)) + '" title="' + esc(title) + '"></button>');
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
      viewDate = el.getAttribute("data-d");
      var cellDate = el.getAttribute("data-cell");
      render();
      if(cellDate){
        var again = root.querySelector('[data-cell="' + cellDate + '"]');
        if(again) again.classList.add("spark");
      }
      return;
    }
    if(act === "sheet"){ sheetOpen = true; render(); return; }
    if(act === "close-sheet"){ sheetOpen = false; render(); return; }
    if(act === "others"){ othersOpen = !othersOpen; render(); return; }

    if(act === "me"){
      me = el.getAttribute("data-id");
      try { localStorage.setItem("kur.me", me); } catch(e){}
      sheetOpen = false;
      stripScroll = null;
      render();
      maybeGreet();
      return;
    }
    if(act === "add"){
      var name = prompt("Wie heißt du?");
      if(!name || !name.trim()) return;
      addPerson(name.trim().slice(0,24));
      return;
    }
    if(!me) return;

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
      if(adding) cur.push(i); else cur.splice(at,1);
      cur.sort(function(a,b){ return a-b; });

      var before = ratio(viewDate, me);
      applyLocal(viewDate, me, "selbst", cur);
      render();
      save(viewDate, me, "selbst", cur);

      var chip = root.querySelector('[data-i="' + i + '"]');
      if(adding && chip){
        chip.classList.add("pop");
        burstAt(chip, {count:10, power:5, colors:[css("--yolk"), css("--sage")]});
        buzz(8);
      }
      celebrate(before, ratio(viewDate, me));
      return;
    }
  });

  /* Ein Haken: erst eintragen, dann feiern. */
  function change(hid, val, positive){
    var before = ratio(viewDate, me);
    applyLocal(viewDate, me, hid, val);
    render();
    save(viewDate, me, hid, val);

    if(positive){
      var row = root.querySelector('[data-row="' + hid + '"]');
      if(row){
        row.classList.add("pop");
        burstAt(row.querySelector(".check") || row, {count:16, power:7});
      }
      buzz(10);
    }
    celebrate(before, ratio(viewDate, me));
  }

  /* Meilensteine: einmal pro Tag und Schwelle, nicht bei jedem Klick. */
  function celebrate(before, after){
    if(after <= before) return;
    var marks = [
      {at:1,    msg:"Alles erledigt. Und jetzt nichts mehr müssen. 🎉", big:true},
      {at:0.75, msg:"Drei Viertel. Stark. 💪"},
      {at:0.5,  msg:"Die Hälfte steht. ✨"},
      {at:0.25, msg:"Ein Viertel. Läuft. 🌱"}
    ];
    for(var i=0;i<marks.length;i++){
      var m = marks[i];
      if(before < m.at && after >= m.at){
        var key = viewDate + ":" + m.at;
        if(flashOnce[key]) return;
        flashOnce[key] = true;
        flash(m.msg, false, 3600);
        var hero = document.getElementById("hero");
        if(hero) hero.classList.add("blitz");
        if(m.big){ rain(); buzz([15,70,15,70,25]); }
        else { buzz([10,50,10]); }
        return;
      }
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

  addEventListener("scroll", function(){
    var top = document.getElementById("top");
    if(top) top.classList.toggle("stuck", scrollY > 6);
  }, {passive:true});

  load();
})();
