
(function(){
  "use strict";

  var GAMES = [
    {
      id:"xtrix", drive:"01", node:"NODE A", name:"XTRIX", sub:"JACK IN",
      cls:"STEALTH / INFILTRATION", accent:"#6ee7ff", size:"2.4 PB", live:true,
      url:"https://arkive2025.github.io/Xtris/",
      desc:"Jack in from the ship chair, steal the manifest across four floors of a hostile tower, and reach the ringing pay phone before the Agent reaches you.",
      specs:[["FLOORS","04"],["THREAT","THE AGENT"],["ESCAPE","PAY PHONE"],["TRAINING","BOARD 2 — THE CHAIR"]],
      tags:["BROWSER","NO DOWNLOAD","LIVE NOW"]
    },
    {
      id:"night-vault", drive:"02", node:"NODE B", name:"NIGHT VAULT", sub:"THE SLEEPING TOWER",
      cls:"HEIST / VAULT RUN", accent:"#e0aa3e", size:"3.1 PB", live:false,
      desc:"A sleeping bank tower, one crew of ghosts, and a vault that rearranges itself every night. Plan the run in daylight — execute it in the dark, floor by floor.",
      specs:[["VAULTS","07"],["CREW","03 GHOSTS"],["ALARM","SILENT / LOUD"],["WINDOW","11 MIN"]],
      tags:["HEIST","PLANNING","CO-OP SOLO"]
    },
    {
      id:"dead-channel", drive:"03", node:"NODE C", name:"DEAD CHANNEL", sub:"GHOST FREQUENCY",
      cls:"SIGNAL / GHOST FREQUENCY", accent:"#b48cff", size:"1.8 PB", live:false,
      desc:"You are the night operator of a decommissioned relay station. Tune dead frequencies, log what answers back, and decide which voices were never meant to be heard.",
      specs:[["FREQUENCIES","88.0–108.0"],["SHIFTS","05 NIGHTS"],["VOICES","UNVERIFIED"],["STATIC","RISING"]],
      tags:["AUDIO","MYSTERY","SLOW DREAD"]
    },
    {
      id:"glass-city", drive:"04", node:"NODE D", name:"GLASS CITY", sub:"ROOFTOP RUN",
      cls:"PURSUIT / ROOFTOP RUN", accent:"#7dffcb", size:"4.0 PB", live:false,
      desc:"A courier with one sealed package crosses a city made of glass — every rooftop watched, every reflection a witness. Never touch the ground. Never stop moving.",
      specs:[["DISTRICTS","09"],["GROUND TIME","0 SEC ALLOWED"],["PACKAGE","SEALED"],["PURSUIT","CITYWIDE"]],
      tags:["PARKOUR","CHASE","ONE RUN"]
    },
    {
      id:"overclock", drive:"05", node:"NODE E", name:"OVERCLOCK", sub:"REDLINE LOOP",
      cls:"SPEED / CORE TRIALS", accent:"#ffb454", size:"2.9 PB", live:false,
      desc:"A reactor core is failing in ninety-second loops. Each loop you keep one upgrade and lose one certainty. Push the machine past redline — or be the reason it stops.",
      specs:[["LOOP","90 SEC"],["UPGRADES","KEPT: 01 / RUN"],["REDLINE","MOVING"],["FAILURE","PERMANENT"]],
      tags:["TIME TRIAL","ROGUE LOOP","SPEED"]
    },
    {
      id:"last-signal", drive:"06", node:"NODE F", name:"LAST SIGNAL", sub:"MERIDIAN DEEP",
      cls:"SURVIVAL / DEEP SPACE", accent:"#ff8fa3", size:"5.2 PB", live:false,
      desc:"The station went silent six years ago. Your signal is the first thing to reach it since. Keep the lights on, keep the air honest, and find out why the crew stopped answering.",
      specs:[["STATION","MERIDIAN DEEP"],["CREW FOUND","00"],["OXYGEN","MANAGED"],["SIGNAL","OUTBOUND ONLY"]],
      tags:["SURVIVAL","STATION","ISOLATION"]
    }
  ];

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function wait(ms){ return new Promise(function(r){ setTimeout(r, reduced ? Math.min(ms, 90) : ms); }); }

  var stage = document.getElementById("stage");
  var stageStatus = document.getElementById("stageStatus");
  var logEl = document.getElementById("log");
  var orb = document.getElementById("orb");
  var deployedBody = document.getElementById("deployedBody");
  var deployedActions = document.getElementById("deployedActions");
  var playSlot = document.getElementById("playSlot");
  var bayGrid = document.getElementById("bayGrid");
  var voiceOn = false;
  var busy = false;
  var current = null;

  function stamp(){
    var d = new Date();
    function p(n){ return (n<10?"0":"")+n; }
    return p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());
  }
  function log(text, cls, who){
    var li = document.createElement("li");
    if(cls) li.className = cls;
    var w = document.createElement("span");
    w.className = "who";
    w.textContent = (who || "BRUNO") + " " + stamp() + " // ";
    li.appendChild(w);
    li.appendChild(document.createTextNode(text));
    logEl.appendChild(li);
    while(logEl.children.length > 40) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  }
  function sysLog(text){ log(text, "sys", "NETWORK"); }

  function speak(text){
    if(!voiceOn || !("speechSynthesis" in window)) return;
    try{
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.rate = 1.02; u.pitch = 0.82;
      window.speechSynthesis.speak(u);
    }catch(e){}
  }

  /* machinery hum — synthesized, starts only on user action */
  var audioCtx = null;
  function hum(){
    try{
      if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if(audioCtx.state === "suspended") audioCtx.resume();
      var t = audioCtx.currentTime;
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = "sawtooth"; osc.frequency.setValueAtTime(46, t);
      osc.frequency.linearRampToValueAtTime(58, t + 1.4);
      osc.frequency.linearRampToValueAtTime(40, t + 3.4);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.05, t + 0.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 3.7);
    }catch(e){}
  }
  function chime(){
    try{
      if(!audioCtx) return;
      var t = audioCtx.currentTime;
      [880, 1318].forEach(function(f, i){
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i*0.14);
        g.gain.exponentialRampToValueAtTime(0.07, t + i*0.14 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i*0.14 + 0.5);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t + i*0.14); o.stop(t + i*0.14 + 0.55);
      });
    }catch(e){}
  }

  function setStage(state, label){
    stage.className = "stage " + state;
    stageStatus.textContent = label;
  }

  function renderBay(){
    GAMES.forEach(function(g){
      var card = document.createElement("article");
      card.className = "drive-card";
      card.id = "card-" + g.id;
      card.style.setProperty("--accent", g.accent);
      var tags = g.tags.map(function(t){ return "<span>"+t+"</span>"; }).join("");
      card.innerHTML =
        '<div class="top"><span class="dlabel">LARGE DATA DRIVE '+g.drive+'</span><span class="size">'+g.size+'</span></div>' +
        "<h3>"+g.name+"</h3>" +
        '<div class="cls">'+g.cls+'</div>' +
        "<p>"+g.desc+"</p>" +
        '<div class="meta">'+tags+"</div>" +
        '<div class="foot"><span class="dot '+(g.live?"live":"sim")+'" aria-hidden="true"></span>' +
        '<span style="font-family:var(--mono);font-size:11px;letter-spacing:.1em;color:var(--muted)">'+(g.live?"LIVE — PLAYABLE":"ON NETWORK — READY")+'</span></div>' +
        '<button class="call" type="button" data-call="'+g.id+'">CALL DRIVE '+g.drive+' — ASK BRUNO</button>';
      bayGrid.appendChild(card);
    });
    bayGrid.addEventListener("click", function(e){
      var b = e.target.closest("[data-call]");
      if(b) deploy(b.getAttribute("data-call"));
    });
  }

  function showDeployed(g){
    var specs = g.specs.map(function(s){
      return '<div class="spec"><div class="sk">'+s[0]+'</div><div class="sv">'+s[1]+'</div></div>';
    }).join("");
    deployedBody.innerHTML =
      "<h3>"+g.name+"</h3>" +
      '<div class="cls">DRIVE '+g.drive+' — '+g.cls+'</div>' +
      "<p>"+g.desc+"</p>" +
      '<div class="specs">'+specs+"</div>" +
      '<div class="status-line"><span class="dot '+(g.live?"live":"sim")+'"></span>' +
      (g.live ? "STATUS: LIVE — ASSEMBLED AND PLAYABLE" : "STATUS: GAME ASSEMBLED — LOAD SIMULATED (PROOF OF CONCEPT)") + "</div>";
    if(g.live){
      playSlot.innerHTML = '<a class="btn-play" href="'+g.url+'" target="_blank" rel="noopener">▶ &nbsp;JACK IN — PLAY XTRIX</a>';
    } else {
      playSlot.innerHTML = '<button class="btn-play sim-play" type="button" id="simBtn">ENTER — SIMULATION</button>';
      document.getElementById("simBtn").addEventListener("click", function(){
        log(g.name + " is assembled on the floor as a hologram — data fragments, panels and code locked together on screen. In this proof of concept the network runs the assembly, not the game itself — XTRIX is the live drive today.", "warn");
        speak(g.name + " assembly simulated.");
      });
    }
    deployedActions.hidden = false;
    document.querySelectorAll(".drive-card").forEach(function(c){ c.classList.remove("active"); });
    var card = document.getElementById("card-" + g.id);
    if(card) card.classList.add("active");
  }

  function clearDeployed(){
    deployedBody.innerHTML = '<p class="empty-note">NOTHING ON THE FLOOR.<br><br>Tap a game in Bruno&rsquo;s deck above, or hit CALL DRIVE on any Large Data Drive below. The network does the rest — descent, floor load, on-screen assembly, all projected as a hologram.</p>';
    deployedActions.hidden = true;
    playSlot.innerHTML = "";
    document.querySelectorAll(".drive-card").forEach(function(c){ c.classList.remove("active"); });
  }

  async function deploy(id){
    var g = GAMES.find(function(x){ return x.id === id; });
    if(!g || busy) return;
    if(current && current.id === g.id){
      log(g.name + " is already assembled on the floor. It\u2019s not going anywhere.");
      return;
    }
    busy = true;
    orb.classList.add("busy");
    document.getElementById("floor").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    document.querySelectorAll(".drive-card .call, [data-call-game]").forEach(function(b){ b.disabled = true; });

    log("Call received. Routing Drive " + g.drive + " — " + g.name + " — through the network.");
    speak("Calling " + g.name + ".");
    setStage("is-calling", "CALLING DRIVE " + g.drive + " — " + g.name);
    hum();
    await wait(1100);

    document.getElementById("driveMark").textContent = "LARGE DATA DRIVE " + g.drive;
    document.getElementById("driveName").textContent = g.name;
    sysLog("GANTRY LOCKED // CABLES LIVE // DRIVE DESCENDING AS PROJECTION");
    setStage("is-descending", "DRIVE " + g.drive + " DESCENDING THROUGH THE SYSTEM");
    await wait(2100);

    log("Drive docked. Opening the floor — stand clear of the hatch.");
    setStage("is-docking", "DOCKED — FLOOR HATCH OPENING");
    hum();
    await wait(1300);

    document.getElementById("holoMark").textContent = "DRIVE " + g.drive + " — " + g.node;
    document.getElementById("holoName").textContent = g.name;
    document.getElementById("holoClass").textContent = g.cls;
    document.getElementById("holoDesc").textContent = g.desc;
    sysLog("PLATFORM RISING // DATA FRAGMENTS ASSEMBLING ON SCREEN");
    setStage("is-assembling", "ASSEMBLING " + g.name + " ON SCREEN");
    await wait(1700);

    setStage("is-deployed", g.name + " ASSEMBLED — READY ON SCREEN");
    showDeployed(g);
    current = g;
    chime();
    log(g.live
      ? g.name + " is up — assembled from data and standing by as a hologram. This one is real — hit JACK IN and play it. Mind the Agent."
      : g.name + " is up — assembled from data fragments, floor-ready as a hologram. Assembly simulated for this proof of concept.", g.live ? "ok" : "warn");
    speak(g.name + " assembled.");
    document.getElementById("floor").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });

    busy = false;
    orb.classList.remove("busy");
    document.querySelectorAll(".drive-card .call, [data-call-game]").forEach(function(b){ b.disabled = false; });
  }

  async function returnDrive(){
    if(busy || !current) return;
    busy = true;
    log("Returning " + current.name + " to the network. Floor closing.");
    setStage("is-calling", "RETURNING DRIVE " + current.drive);
    hum();
    await wait(1000);
    setStage("is-idle", "IDLE — AWAITING CALL");
    sysLog("DRIVE " + current.drive + " SECURED // HATCH SEALED");
    current = null;
    clearDeployed();
    busy = false;
  }
  document.getElementById("returnBtn").addEventListener("click", returnDrive);

  /* tap-only quick calls — no typed commands */
  document.querySelectorAll("[data-call-game]").forEach(function(chip){
    chip.addEventListener("click", function(){ deploy(chip.getAttribute("data-call-game")); });
  });
  document.querySelectorAll("[data-action]").forEach(function(chip){
    chip.addEventListener("click", function(){
      var action = chip.getAttribute("data-action");
      if(action === "status"){
        log("All six drives online and holding. XTRIX is live and playable. The floor is " + (current ? "occupied by " + current.name + ", assembled and ready." : "clear and waiting."));
      } else if(action === "return"){
        if(current) returnDrive();
        else log("The floor is already clear. Nothing to send back.");
      }
    });
  });

  var voiceToggle = document.getElementById("voiceToggle");
  voiceToggle.addEventListener("click", function(){
    voiceOn = !voiceOn;
    voiceToggle.setAttribute("aria-pressed", String(voiceOn));
    voiceToggle.textContent = voiceOn ? "VOICE: ON" : "VOICE: OFF";
    if(voiceOn){ log("Voice channel open. You\u2019ll hear me from here on."); speak("Bruno online."); }
    else if("speechSynthesis" in window){ window.speechSynthesis.cancel(); }
  });

  renderBay();
  log("Bruno online. Network systems green — six Large Data Drives online, floor machinery warm.");
  log("One game is live today: XTRIX. Call it down and I\u2019ll run the full load — descent, floor rise, on-screen assembly.");
  sysLog("AWAITING FIRST CALL // TAP A GAME ABOVE TO CALL IT DOWN");
})();
