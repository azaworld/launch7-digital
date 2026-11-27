/* generated from the MARKETING TRACKING block in index.html */
/* ===== MARKETING TRACKING — paste your IDs here to switch them on =====
   metaPixel: from Meta Events Manager (e.g. "123456789012345")
   ga4:       from Google Analytics (e.g. "G-ABC123XYZ")
   Events sent automatically: PageView, ViewContent (plan shown), AddToCart,
   InitiateCheckout, Lead (order placed), Contact (WhatsApp click). */
window.L7_TRACK = { metaPixel: "", ga4: "" };
(function(t){
  if(t.metaPixel){
    !function(f,b,e,v,n,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];s=b.createElement(e);s.async=!0;s.src=v;b.head.appendChild(s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", t.metaPixel); fbq("track", "PageView");
  }
  if(t.ga4){
    const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + t.ga4; document.head.appendChild(s);
    window.dataLayer = window.dataLayer || []; window.gtag = function(){ dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", t.ga4);
  }
})(window.L7_TRACK);
function track(ev, p){ try{ if(window.fbq) fbq("track", ev, p || {}); if(window.gtag) gtag("event", ev, p || {}); }catch(e){} }

