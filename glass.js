/* Liquid Glass + app install + Adult button
   File: glass.js */
(function(){
  "use strict";
  var root=document.documentElement,KEY="rp_glass_v1";
  var DEFAULTS={glass:"frosted",bubbles:"imessage",wall:"aurora",motion:"on"};
  var prefs={};
  try{prefs=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){prefs={};}
  prefs=Object.assign({},DEFAULTS,prefs);

  function apply(){
    root.setAttribute("data-glass",prefs.glass);
    root.setAttribute("data-bubbles",prefs.bubbles);
    root.setAttribute("data-wall",prefs.wall);
    root.setAttribute("data-motion",prefs.motion);
  }
  function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch(e){}}
  apply();

  /* ---- App install ---- */
  function setupPWA(){
    if(!document.querySelector('link[rel="manifest"]')){
      var m=document.createElement("link");
      m.rel="manifest";m.href="manifest.json";
      document.head.appendChild(m);
    }
    if(!document.querySelector('link[rel="apple-touch-icon"]')){
      var a=document.createElement("link");
      a.rel="apple-touch-icon";a.href="icon-192.png";
      document.head.appendChild(a);
    }
    if("serviceWorker" in navigator){
      window.addEventListener("load",function(){
        navigator.serviceWorker.register("./sw.js").catch(function(){});
      });
    }
  }
  setupPWA();

  /* ---- Liquid Glass settings ---- */
  function seg(title,key,opts){
    var h='<label>'+title+'</label><div class="seg">';
    for(var i=0;i<opts.length;i++){
      h+='<button type="button" data-k="'+key+'" data-v="'+opts[i][0]+'">'+opts[i][1]+'</button>';
    }
    return h+'</div>';
  }
  function sync(){
    var btns=document.querySelectorAll("#glass-card .seg button");
    for(var i=0;i<btns.length;i++){
      btns[i].classList.toggle("active",prefs[btns[i].getAttribute("data-k")]===btns[i].getAttribute("data-v"));
    }
  }
  function buildSettings(){
    var scroll=document.querySelector("#settings-screen .scroll");
    if(!scroll||document.getElementById("glass-card"))return;
    var sec=document.createElement("section");
    sec.className="card";sec.id="glass-card";
    sec.innerHTML='<h2>🫧 Liquid Glass</h2>'+
      seg("Glass","glass",[["frosted","Frosted"],["crystal","Crystal"],["solid","Solid"]])+
      seg("Message bubbles","bubbles",[["imessage","iMessage"],["glass","Glass"],["minimal","Minimal"]])+
      seg("Wallpaper","wall",[["aurora","Aurora"],["calm","Calm"]])+
      seg("Motion","motion",[["on","On"],["off","Off"]])+
      '<p class="small">iPhone-style look. Saved only on this phone.</p>';
    sec.addEventListener("click",function(e){
      var b=e.target.closest?e.target.closest("button[data-k]"):null;
      if(!b)return;
      prefs[b.getAttribute("data-k")]=b.getAttribute("data-v");
      save();apply();sync();
    });
    scroll.insertBefore(sec,scroll.firstChild);
    sync();
  }

  /* ---- Typing dots + wallpaper ---- */
  function fixTyping(el){
    if(el.children.length===0&&el.textContent.trim()==="Typing…"){
      el.classList.add("is-typing");
      el.innerHTML='<span class="typing"><span></span><span></span><span></span></span>';
    }
  }
  function watchChat(){
    var box=document.getElementById("chat-box");
    if(box&&window.MutationObserver){
      new MutationObserver(function(){
        var list=box.querySelectorAll(".msg-row.ai .msg");
        for(var i=0;i<list.length;i++)fixTyping(list[i]);
      }).observe(box,{childList:true,subtree:true,characterData:true});
    }
    var bg=document.getElementById("chat-bg"),dim=document.getElementById("chat-dim");
    if(bg&&window.MutationObserver){
      var syncBg=function(){
        var has=!!bg.style.backgroundImage&&bg.style.backgroundImage!=="none";
        bg.classList.toggle("has-photo",has);
        if(dim)dim.classList.toggle("has-photo",has);
      };
      new MutationObserver(syncBg).observe(bg,{attributes:true,attributeFilter:["style"]});
      syncBg();
    }
  }

  function start(){buildSettings();watchChat();}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();

/* ================= ADULT BUTTON ================= */
(function(){
  "use strict";
  var OK="rp_adult_ok";

  // Safety checks: stays locked if anyone seems to be under 18
  var MINOR=/\b(?:teen(?:s|age|ager)?|preteen|underage|schoolgirl|schoolboy|loli|shota|(?:elementary|grade|middle|high|junior high)[ -]?school(?:er)?|(?:a|little) (?:child|kid)|little (?:girl|boy))\b|\b(?:1[0-7]|[1-9]|ten|eleven|twelve|(?:thir|four|fif|six|seven)teen)[ -]?(?:years?|yrs?)[ -]?old\b|\bage[d:]?\s*(?:1[0-7]|[1-9])\b/i;
  var SAID_MINOR=/\b(?:i['’]?m|i am)\s+(?:(?:only|just)\s+)?(?:1[0-7]|[1-9]|ten|eleven|twelve|(?:thir|four|fif|six|seven)teen)(?=[\s-]*(?:$|\.(?!\d)|[,!?*")”]|(?:years?|yrs?)[ -]?old\b|yo\b|and\b|but\b|now\b))|\b(?:i['’]?m|i am) an? (?:1[0-7]|[1-9])[ -]?(?:years?|yrs?)[ -]?old/i;

  var CLEAN="CONTENT RATING: adult mode is OFF. Keep it suitable for a general audience. Sweet romance is fine, sexual content is not. If the user pushes for it, stay in character and gently steer the scene elsewhere.";
  var MATURE="CONTENT RATING: adult mode is ON and the user confirmed they are 18+. Mature content between consenting adults is welcome: passionate romance, sensual intimacy, sexual tension, strong language and intense emotion. Do not write graphic sexual detail; fade out or cut the scene there. Follow the user's lead, never pressure them, and stop at once if they hesitate or say stop. Keep your own personality (a shy character stays shy). Never involve anyone under 18.";
  var STRICT="CONTENT RATING: someone here may be under 18. No romantic or sexual content of any kind. Stay friendly and age-appropriate, even if asked otherwise.";

  function isMinor(c,t){
    var about=[c.name,c.personality,c.scenario,c.examples,c.memory,(c.greetings||[]).join(" "),(c.tags||[]).join(" "),settings.userBio,settings.userRel].join(" ");
    return parseInt(c.age,10)<18||MINOR.test(about)||SAID_MINOR.test(settings.userBio||"")||
      t.messages.some(function(m){return m.role==="user"&&SAID_MINOR.test(m.content);});
  }
  function blockReason(c,t){
    if(isMinor(c,t))return "🔒 Locked: someone here may be under 18";
    if(!(parseInt(c.age,10)>=18))return "🔒 Add this character's age (18+) in Edit first";
    return "";
  }
  function isOn(c,t){
    return !!(t.adult&&localStorage.getItem(OK)&&!blockReason(c,t));
  }
  function paint(){
    var b=document.getElementById("adult-btn");
    if(!b||!cur)return;
    var on=isOn(cur,curThread());
    b.classList.toggle("on",on);
    b.textContent=on?"🔞 ON":"🔞 OFF";
  }
  function toggle(e){
    e.stopPropagation();
    if(!cur)return;
    if(streamText!==null)return toast("Wait for the reply to finish");
    var t=curThread();
    if(isOn(cur,t)){t.adult=false;save();paint();return toast("Adult mode OFF");}
    var why=blockReason(cur,t);
    if(why)return toast(why);
    function turnOn(){
      localStorage.setItem(OK,"1");
      t.adult=true;save();paint();
      toast("🔞 Adult mode ON for this chat");
    }
    if(localStorage.getItem(OK))turnOn();
    else askConfirm("Adult mode is only for people 18 or older. Tap Confirm only if you are 18+.",turnOn);
  }

  function setup(){
    var bar=document.querySelector("#chat-screen .mood-bar");
    var scroll=document.querySelector("#settings-screen .scroll");
    if(!bar||!scroll||typeof window.buildSystem!=="function")return;

    var css=document.createElement("style");
    css.textContent="#adult-btn{flex-shrink:0;border:1.5px solid #ff3b30;border-radius:999px;padding:5px 10px;background:rgba(255,59,48,.14);color:#ff453a;font-size:12px;font-weight:800;white-space:nowrap}#adult-btn.on{background:#ff3b30;color:#fff;box-shadow:0 0 14px rgba(255,59,48,.8)}";
    document.head.appendChild(css);

    var btn=document.createElement("button");
    btn.type="button";btn.id="adult-btn";btn.textContent="🔞 OFF";
    btn.onclick=toggle;
    bar.appendChild(btn);

    // Send the content rating to the AI with every message
    var baseSystem=window.buildSystem;
    window.buildSystem=function(c,t){
      var rating=isMinor(c,t)?STRICT:(isOn(c,t)?MATURE:CLEAN);
      return baseSystem(c,t)+"\n\n"+rating;
    };
    var baseRender=window.renderChat;
    window.renderChat=function(){baseRender();paint();};

    var card=document.createElement("section");
    card.className="card";
    card.innerHTML='<h2>🔞 Adult Content</h2><p class="small">Off by default. Use the red button inside a chat.</p><button type="button" class="btn-danger">Turn OFF in all chats</button>';
    card.querySelector("button").onclick=function(){
      Object.keys(threads).forEach(function(k){
        threads[k].forEach(function(t){delete t.adult;});
      });
      localStorage.removeItem(OK);
      save();toast("Adult mode is off everywhere");
    };
    scroll.appendChild(card);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();
