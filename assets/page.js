/* ===== Shuru inner pages: language, theme, currency, cart (shared with the home page via localStorage) ===== */
(function(){
  var $ = function(s){ return document.querySelector(s); }, $$ = function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var BN = window.L7_BN || {}, USD_RATE = window.L7_USD_RATE || 120, HOME = document.body.dataset.home || "../index.html";
  var IS_BD = (function(){ try { return Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Dhaka" || /^bn/i.test(navigator.language); } catch(e){ return false; } })();
  var lang = localStorage.getItem("l7lang") || (IS_BD ? "bn" : "en");
  var cur = localStorage.getItem("l7cur") || (IS_BD ? "BDT" : "USD");
  var DIG = "০১২৩৪৫৬৭৮৯";
  var bnNum = function(s){ return String(s).replace(/[0-9]/g, function(d){ return DIG[d]; }); };
  function money(bdt){ var s = cur === "BDT" ? "৳" + Math.round(bdt).toLocaleString("en-IN") : "$" + Math.round(bdt / USD_RATE).toLocaleString("en-US"); return lang === "bn" ? bnNum(s) : s; }
  function tr(t){ if(lang !== "bn") return t; if(BN[t]) return BN[t]; var px = t.match(/^([^\p{L}\p{N}"(]+)\s(.+)$/u); if(px){ var r = tr(px[2]); if(r !== px[2]) return px[1] + " " + r; } var du = t.match(/^(\d+)(?:–(\d+))? (days?|weeks?)$/); if(du) return (du[1] + (du[2] ? "–" + du[2] : "")).replace(/[0-9]/g, function(d){ return "০১২৩৪৫৬৭৮৯"[d]; }) + (du[3][0] === "d" ? " দিন" : " সপ্তাহ"); if(t.indexOf(" · ") > -1){ var p = t.split(" · "); if(p.some(function(x){ return BN[x]; })) return p.map(function(x){ return BN[x] || x; }).join(" · "); } return t; }
  function translate(){
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {acceptNode:function(n){ return n.parentElement && !n.parentElement.closest("script,style,[data-bn],[data-bdt]") ? 1 : 2; }}), n;
    while((n = w.nextNode())){ if(n.__en === undefined){ if(!n.nodeValue.trim()) continue; n.__en = n.nodeValue; } var t = n.__en.trim(); n.nodeValue = n.__en.replace(t, tr(t)); }
    $$("[data-bn]").forEach(function(el){ if(el.dataset.en === undefined) el.dataset.en = el.textContent; el.textContent = lang === "bn" ? el.dataset.bn : el.dataset.en; });
    $$("[placeholder]").forEach(function(el){ if(el.dataset.phEn === undefined) el.dataset.phEn = el.placeholder; el.placeholder = tr(el.dataset.phEn); });
    document.documentElement.lang = lang;
    if(document.body.dataset.titleBn){ if(!document.body.dataset.titleEn) document.body.dataset.titleEn = document.title; document.title = lang === "bn" ? document.body.dataset.titleBn : document.body.dataset.titleEn; }
    $$("[data-lang]").forEach(function(b){ b.classList.toggle("on", b.dataset.lang === lang); });
  }
  function prices(){
    $$("[data-bdt]").forEach(function(el){ el.textContent = money(+el.dataset.bdt) + (el.dataset.per ? tr(el.dataset.per) : ""); });
    $$("[data-cur]").forEach(function(b){ b.classList.toggle("on", b.dataset.cur === cur); });
  }
  function setTheme(t){ document.documentElement.dataset.theme = t; localStorage.setItem("shTheme", t); $$("[data-theme-set]").forEach(function(b){ b.classList.toggle("on", b.dataset.themeSet === t); }); }
  function cart(){ try { return JSON.parse(localStorage.getItem("l7cart") || "[]"); } catch(e){ return []; } }
  function count(){ var n = cart().reduce(function(a, i){ return a + i.qty; }, 0), c = $("#cc"); if(c){ c.textContent = lang === "bn" ? bnNum(n) : n; c.classList.toggle("show", n > 0); } }
  var tt;
  function toast(msg){ var t = $("#toast"); t.querySelector("span").textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function(){ t.classList.remove("show"); }, 3200); }
  function addItems(items){
    var c = cart();
    items.forEach(function(it){ var ex = c.find(function(x){ return x.key === it.key; }); if(ex) ex.qty++; else { it.qty = 1; c.push(it); } });
    localStorage.setItem("l7cart", JSON.stringify(c)); count();
    if(window.track) items.forEach(function(it){ track("AddToCart", {value:it.price, currency:"BDT", content_name:it.name}); });
  }
  document.addEventListener("click", function(e){
    var t = e.target.closest("[data-add],[data-addplan],[data-lang],[data-cur],[data-theme-set],#themeBtn,#menuBtn");
    if(!t) { if(!e.target.closest("#themeMenu")) { var m = $("#themeMenu"); if(m) m.classList.remove("open"); } return; }
    var d = t.dataset;
    if(d.add){ var it = JSON.parse(d.add); addItems([it]); toast(it.ic + " " + tr(it.name) + " · " + tr(it.tier) + " " + tr("added")); }
    else if(d.addplan){ var list = JSON.parse(d.addplan); addItems(list); toast("✓ " + tr("plan added to cart")); }
    else if(d.lang){ lang = d.lang; localStorage.setItem("l7lang", lang); translate(); prices(); count(); }
    else if(d.cur){ cur = d.cur; localStorage.setItem("l7cur", cur); prices(); }
    else if(d.themeSet){ setTheme(d.themeSet); $("#themeMenu").classList.remove("open"); }
    else if(t.id === "themeBtn"){ e.stopPropagation(); $("#themeMenu").classList.toggle("open"); }
    else if(t.id === "menuBtn"){ $("#navLinks").classList.toggle("open"); }
  });
  document.addEventListener("click", function(e){ if(e.target.closest('a[href*="wa.me"]') && window.track) track("Contact", {method:"WhatsApp"}); });
  // 3D tilt + reveal
  if(matchMedia("(hover:hover)").matches && !matchMedia("(prefers-reduced-motion:reduce)").matches){
    $$(".tilt").forEach(function(el){
      el.addEventListener("mousemove", function(e){ var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; el.style.transform = "perspective(900px) rotateY(" + (x - .5) * 9 + "deg) rotateX(" + (.5 - y) * 9 + "deg) translateZ(6px)"; });
      el.addEventListener("mouseleave", function(){ el.style.transform = ""; });
    });
  }
  var io = new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting){ x.target.classList.add("in"); io.unobserve(x.target); } }); }, {threshold:.08});
  $$(".reveal").forEach(function(el){ io.observe(el); });
  setTheme(document.documentElement.dataset.theme || "bangla");
  translate(); prices(); count();
  var y = $("#yr"); if(y) y.textContent = new Date().getFullYear();
})();

/* ===== WhatsApp hook bubble ===== */
(function(){ var t = document.getElementById("waTip"); if(!t || sessionStorage.getItem("waTipX")) return;
  setTimeout(function(){ t.classList.add("on"); }, 7000);
  t.querySelector("button").addEventListener("click", function(){ t.classList.remove("on"); sessionStorage.setItem("waTipX", "1"); }); })();
