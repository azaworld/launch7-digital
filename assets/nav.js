/* Shared by every page: dropdown menus (click/tap to open on mobile, hover on desktop) */
(function(){
  document.addEventListener("click", function(e){
    var t = e.target.closest(".dd-t");
    var all = document.querySelectorAll(".dd");
    if(t){
      var dd = t.parentElement, was = dd.classList.contains("open");
      all.forEach(function(d){ d.classList.remove("open"); d.querySelector(".dd-t").setAttribute("aria-expanded","false"); });
      if(!was){ dd.classList.add("open"); t.setAttribute("aria-expanded","true"); }
      return;
    }
    if(!e.target.closest(".dd")) all.forEach(function(d){ d.classList.remove("open"); });
    if(e.target.closest(".dd-m a, .mnav > a")){ var n = document.getElementById("navLinks"); if(n) n.classList.remove("open"); }
  });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") document.querySelectorAll(".dd.open").forEach(function(d){ d.classList.remove("open"); }); });
})();
