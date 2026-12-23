/* 🫧 Liquid Glass + PWA installer setup.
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

  /* ---- PWA setup (manifest + PNG icon + service worker) ---- */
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

  /* ---- "Liquid Glass" card inside Settings ---- */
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
      '<p class="small">iPhone-style look. Saved only on this phone. Accent colors are in Appearance below.</p>';
    sec.addEventListener("click",function(e){
      var b=e.target.closest?e.target.closest("button[data-k]"):null;
      if(!b)return;
      prefs[b.getAttribute("data-k")]=b.getAttribute("data-v");
      save();apply();sync();
    });
    scroll.insertBefore(sec,scroll.firstChild);
    sync();
  }

  /* ---- Animated "typing…" dots + full-screen wallpaper flag ---- */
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
