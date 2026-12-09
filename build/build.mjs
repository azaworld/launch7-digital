/* =====================================================================
   Shuru page builder
   Reads the data (services, solutions, prices, Bangla text) straight from
   index.html and generates one page per service, category and solution,
   plus the dropdown menu, sitemap and robots.txt.

   Run after changing anything in index.html:
       node build/build.mjs
   For the live site, pass your domain so share links and the sitemap are absolute:
       SITE=https://yourdomain.com node build/build.mjs
   ===================================================================== */
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = (process.env.SITE || "").replace(/\/$/, "");
const INDEX = path.join(ROOT, "index.html");
let html = fs.readFileSync(INDEX, "utf8");

/* ---------- 1. pull the data out of index.html ---------- */
const between = (src, start, endMarker) => {
  const a = src.indexOf(start); if(a < 0) throw new Error("Not found: " + start);
  const b = src.indexOf(endMarker, a); if(b < 0) throw new Error("End not found for: " + start);
  return src.slice(a, b + (endMarker === "\n};" ? 3 : 0));
};
const bnSrc = between(html, "const BN = {", "\n};");
const dataStart = html.indexOf("const WHATSAPP");
const dataEnd = html.lastIndexOf("/* =====", html.indexOf("STATE & HELPERS"));
const dataSrc = html.slice(dataStart, dataEnd);
const empSrc = between(html, "const EMPATHY = {", "\n};");
const ctx = {};
vm.runInNewContext(`${bnSrc}\n${dataSrc}\n${empSrc}\nthis.D = {BN, WHATSAPP, EMAIL, socialLinks, USD_RATE, PRODUCTS, IMPACT, CAT_INFO, SOLUTIONS, BUNDLES, PORTFOLIO, EMPATHY};`, ctx);
const D = ctx.D;
const trackSrc = (() => { const a = html.indexOf("/* ===== MARKETING TRACKING"); const b = html.indexOf("</script>", a); return a > 0 ? html.slice(a, b) : ""; })();

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug = s => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const tk = n => "৳" + Math.round(n).toLocaleString("en-IN");
const DIG = "০১২৩৪৫৬৭৮৯", bnNum = s => String(s).replace(/[0-9]/g, d => DIG[d]);
const PER = {one:"", mo:"/mo", yr:"/yr"}, PER_LONG = {one:"one-time", mo:"per month", yr:"per year"};
const prod = id => D.PRODUCTS.find(p => p.id === id);
const CATS = [...new Set(D.PRODUCTS.map(p => p.c))];
const bi = (pair, tag = "span", cls = "") => `<${tag}${cls ? ` class="${cls}"` : ""} data-bn="${esc(pair[1])}">${esc(pair[0])}</${tag}>`;
const priceEl = (bdt, per = "") => `<span data-bdt="${bdt}"${per ? ` data-per="${per}"` : ""}>${tk(bdt)}${per}</span>`;
const itemJSON = (p, ti) => esc(JSON.stringify({key:`${p.id}:${ti}`, id:p.id, ic:p.ic, name:p.n, tier:p.tiers[ti][0], price:p.tiers[ti][1], t:p.t}));
const totals = items => items.reduce((a, [id, ti]) => { const p = prod(id), v = p.tiers[ti][1]; p.t === "mo" ? a.mo += v : a.one += v; return a; }, {one:0, mo:0});
const timeline = items => items.some(([id, ti]) => id === "app" || (id === "crm" && ti >= 1) || (id === "webapp" && ti >= 1)) ? ["3–8 weeks","৩–৮ সপ্তাহ"] : ["First version in 1–7 days","১–৭ দিনে প্রথম ভার্সন"];
const waLink = text => `https://wa.me/${D.WHATSAPP}?text=${encodeURIComponent(text)}`;

/* ---------- 2. extra Bangla for the new pages ---------- */
const EXTRA = {
  "Services":"সার্ভিস","All services →":"সব সার্ভিস →","All services":"সব সার্ভিস","All solutions →":"সব সমাধান →","All solutions":"সব সমাধান","Contact":"যোগাযোগ","Home":"হোম",
  "Choose your level":"আপনার লেভেল বেছে নিন","Most chosen":"সবচেয়ে জনপ্রিয়","Add to cart":"কার্টে যোগ করুন","How we deliver":"আমরা কীভাবে ডেলিভার করি","We build":"আমরা বানাই","Live":"লাইভ",
  "Order online or on WhatsApp.":"অনলাইনে বা WhatsApp-এ অর্ডার করুন।","We call you within 2 hours and confirm a written plan.":"২ ঘণ্টার মধ্যে ফোন করে লিখিত প্ল্যান কনফার্ম করি।",
  "Our team builds it and sends you previews.":"আমাদের টিম বানায় আর প্রিভিউ পাঠায়।","You approve, we launch and keep improving.":"আপনি অনুমোদন দিলে আমরা লঞ্চ করি ও উন্নত করতে থাকি।",
  "Part of these solutions":"এই সমাধানগুলোর অংশ","Related services":"সম্পর্কিত সার্ভিস","Not sure which level?":"কোন লেভেল নেবেন বুঝতে পারছেন না?",
  "Tell our advisor what you need and get a full plan in seconds, free.":"আমাদের অ্যাডভাইজারকে বলুন কী দরকার, কয়েক সেকেন্ডে ফ্রি পূর্ণ প্ল্যান পান।",
  "Ask the advisor →":"অ্যাডভাইজারকে জিজ্ঞেস করুন →","Ask the advisor":"অ্যাডভাইজারকে জিজ্ঞেস করুন","Ask on WhatsApp":"WhatsApp-এ জিজ্ঞেস করুন","See levels & prices ↓":"লেভেল ও দাম দেখুন ↓",
  "Delivery":"ডেলিভারি","View details →":"বিস্তারিত দেখুন →","View category →":"ক্যাটাগরি দেখুন →","Solution":"সমাধান","Add the whole plan to cart →":"পুরো প্ল্যান কার্টে যোগ করুন →",
  "See a live demo ↗":"লাইভ ডেমো দেখুন ↗","Other solutions":"অন্যান্য সমাধান","Every service, one team":"সব সার্ভিস, এক টিম",
  "Pick a category, open any service to see what it does, the result you get and the price.":"একটি ক্যাটাগরি বেছে নিন, যেকোনো সার্ভিস খুলে দেখুন এটা কী করে, আপনি কী ফল পাবেন আর দাম কত।",
  "Ready-made plans for your industry or goal. Open one to see exactly what our team does, the timeline and the price.":"আপনার ইন্ডাস্ট্রি বা লক্ষ্যের জন্য রেডিমেড প্ল্যান। খুলে দেখুন আমাদের টিম ঠিক কী করবে, কত দিন লাগবে আর দাম কত।",
  "Solutions for every business":"সব ব্যবসার জন্য সমাধান","The problem":"সমস্যা","What we build":"আমরা যা বানাব","Impact":"প্রভাব","Timeline":"সময়সীমা",
  "Starting price":"শুরুর দাম","starting price · final quote after a free call":"শুরুর দাম · ফ্রি কলের পর চূড়ান্ত কোট","What the Shuru team does":"Shuru টিম যা করবে",
  "Let's build it together":"চলুন একসাথে বানাই","Tell us what you need. We'll do the rest.":"আপনার কী দরকার বলুন। বাকিটা আমরা করব।","Get my solution →":"আমার সমাধান নিন →",
  "First version in 1–7 days":"১–৭ দিনে প্রথম ভার্সন","Why it matters":"কেন দরকার","Services in this category":"এই ক্যাটাগরির সার্ভিস","Live demos":"লাইভ ডেমো",
  "✨ Ask the advisor":"✨ অ্যাডভাইজারকে জিজ্ঞেস করুন","Theme":"থিম","Most chosen solution":"সবচেয়ে জনপ্রিয় সমাধান",
};
D.SOLUTIONS.forEach(s => { EXTRA[s.n[0]] = s.n[1]; EXTRA[s.p[0]] = s.p[1]; EXTRA[s.i[0]] = s.i[1]; });
Object.values(D.EMPATHY).forEach(e => EXTRA[e[0]] = e[1]);
Object.values(D.IMPACT).forEach(e => EXTRA[e[0]] = e[1]);
Object.values(D.CAT_INFO).forEach(c => { EXTRA[c.p[0]] = c.p[1]; EXTRA[c.i[0]] = c.i[1]; });
// tier features are shown as separate bullets, so map each English bullet to its Bangla bullet
const splitInc = s => String(s).split(/,\s*|\s\+\s/).map(x => x.replace(/^\+\s*/, "").trim()).filter(Boolean);
D.PRODUCTS.forEach(p => p.tiers.forEach(([, , inc]) => {
  const en = splitInc(inc), bn = D.BN[inc] ? splitInc(D.BN[inc]) : [];
  if(en.length === bn.length) en.forEach((e, i) => { if(!EXTRA[e]) EXTRA[e] = bn[i]; });
}));
const BN_ALL = Object.assign({}, D.BN, EXTRA);
fs.mkdirSync(path.join(ROOT, "assets"), {recursive:true});
fs.writeFileSync(path.join(ROOT, "assets/i18n.js"), "/* generated by build/build.mjs — edit Bangla text in index.html (BN) or build.mjs (EXTRA) */\nwindow.L7_BN = " + JSON.stringify(BN_ALL) + ";\nwindow.L7_USD_RATE = " + D.USD_RATE + ";\n");
fs.writeFileSync(path.join(ROOT, "assets/track.js"), "/* generated from the MARKETING TRACKING block in index.html */\n" + trackSrc + "\n");

/* ---------- 3. dropdown menu (used on every page) ---------- */
function NAV(base, home){
  const h = a => home ? a : `${base}index.html${a}`;
  const services = CATS.map(c => `<div class="mcol"><a class="mcat" href="${base}category/${slug(c)}.html">${D.CAT_INFO[c] ? D.CAT_INFO[c].ic : ""} ${esc(c)}</a>${D.PRODUCTS.filter(p => p.c === c).map(p => `<a href="${base}services/${p.id}.html"><i>${p.ic}</i>${esc(p.n)}</a>`).join("")}</div>`).join("");
  const sol = t => D.SOLUTIONS.filter(s => s.t === t).map(s => `<a href="${base}solutions/${s.id}.html"><i>${s.ic}</i>${bi(s.n)}</a>`).join("");
  return `<!--NAV--><nav class="nav-links mnav" id="navLinks" aria-label="Main">
      <div class="dd"><button class="dd-t" aria-expanded="false">Services</button><div class="dd-m mega">${services}<a class="mall" href="${base}services/index.html">All services →</a></div></div>
      <div class="dd"><button class="dd-t" aria-expanded="false">Solutions</button><div class="dd-m mega two"><div class="mcol"><span class="mh">By industry</span>${sol("industry")}</div><div class="mcol"><span class="mh">By goal</span>${sol("goal")}</div><a class="mall" href="${base}solutions/index.html">All solutions →</a></div></div>
      <a href="${h("#bundles")}">Packages</a>
      <div class="dd"><button class="dd-t" aria-expanded="false">Live demos</button><div class="dd-m">${D.PORTFOLIO.filter(p => p.demo).map(p => `<a href="${base}${p.live}" target="_blank" rel="noopener"><i>▶</i>${esc(p.n)}</a>`).join("")}<a class="mall" href="${h("#work")}">Sites we built →</a></div></div>
      <div class="dd"><button class="dd-t" aria-expanded="false">Company</button><div class="dd-m">
        <a href="${h("#why")}"><i>🏆</i>Why Shuru</a><a href="${h("#founder")}"><i>👤</i>Founder</a><a href="${h("#process")}"><i>🧭</i>How it works</a><a href="${h("#faq")}"><i>❓</i>FAQ</a><a href="${h("#contact")}"><i>💬</i>Contact</a>
        <a href="${base}privacy.html"><i>🔒</i>Privacy</a><a href="${base}terms.html"><i>📄</i>Terms</a><a href="${base}refund.html"><i>↩️</i>Refund policy</a></div></div>
    </nav><!--/NAV-->`;
}
// put the same menu into index.html
html = html.replace(/<!--NAV-->[\s\S]*?<!--\/NAV-->|<nav class="nav-links" id="navLinks">[\s\S]*?<\/nav>/, NAV("", true));

/* ---------- 4. page shell ---------- */
function page({base, title, titleBn, desc, body}){
  const url = p => SITE ? `${SITE}/${p}` : `${base}${p}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<script>document.documentElement.dataset.theme = localStorage.getItem("shTheme") || "bangla";</script>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)} — Shuru</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Shuru">
<meta property="og:title" content="${esc(title)} — Shuru"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${url("og-image.png")}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${base}favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${base}assets/page.css"><link rel="stylesheet" href="${base}assets/shared.css">
<script src="${base}assets/track.js"></script>
</head>
<body data-home="${base}index.html"${titleBn ? ` data-title-bn="${esc(titleBn)} — Shuru"` : ""}>
<header><div class="nav">
  <a class="logo" href="${base}index.html"><span class="logo-mark"><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 47 C24 53 40 53 42 45 C44 37 22 36 22 26 C22 18 32 15 40 17"/><path d="M36 10 L47 17 L38 26"/></svg></span>Shuru</a>
  ${NAV(base, false)}
  <div class="nav-r">
    <div class="seg" role="group" aria-label="Language"><button data-lang="en">EN</button><button data-lang="bn">বাং</button></div>
    <button class="icon-btn" id="themeBtn" aria-label="Theme"><span class="theme-dot"></span></button>
    <a class="icon-btn" href="${base}index.html?cart=1" aria-label="Cart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg><span class="cc" id="cc">0</span></a>
    <button class="menu-btn" id="menuBtn" aria-label="Menu">☰</button>
  </div>
  <div class="theme-menu" id="themeMenu">
    <button data-theme-set="bangla"><span style="background:linear-gradient(135deg,#e8364f 0 45%,#14d98a 55%)"></span>Bangla Pride 🇧🇩</button>
    <button data-theme-set="midnight"><span style="background:linear-gradient(135deg,#6d5dfc,#19e3b1)"></span>Midnight AI</button>
    <button data-theme-set="sunset"><span style="background:linear-gradient(135deg,#ff6a3d,#ffd23f)"></span>Sunset Gold</button>
    <button data-theme-set="ocean"><span style="background:linear-gradient(135deg,#2f7cff,#22e4ff)"></span>Ocean Blue</button>
  </div>
</div></header>
<main><div class="wrap">
${body}
<section class="cta-band glass reveal">
  <span class="eyebrow">Let's build it together</span>
  <h2>Tell us what you need. We'll do the rest.</h2>
  <p>Tell our advisor what you need and get a full plan in seconds, free.</p>
  <div class="row"><a class="btn btn-mint" href="${base}index.html#top">Get my solution →</a><a class="btn btn-glass" href="https://wa.me/${D.WHATSAPP}" target="_blank" rel="noopener">💬 WhatsApp</a></div>
</section>
</div></main>
<footer><div class="wrap row">
  <div><span>© <span id="yr"></span> Shuru. All rights reserved.</span><div class="socials">${D.socialLinks()}</div></div>
  <nav><a href="${base}index.html">Home</a><a href="${base}services/index.html">All services</a><a href="${base}solutions/index.html">All solutions</a><a href="${base}privacy.html">Privacy</a><a href="${base}terms.html">Terms</a><a href="${base}refund.html">Refund policy</a></nav>
</div></footer>
<div class="wa-tip" id="waTip" role="status"><a href="https://wa.me/${D.WHATSAPP}" target="_blank" rel="noopener">👋 <span>Questions? Ask us on WhatsApp</span></a><button type="button" aria-label="Close">✕</button></div>
<a class="wa" href="https://wa.me/${D.WHATSAPP}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><svg viewBox="0 0 32 32"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.7 1.9 6.7L3 29l6.9-2.1c1.9 1 4 1.6 6.1 1.6 7 0 12.7-5.7 12.7-12.7S23 3 16 3zm0 23.2c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.200 1.2-4-.3-.4c-1.1-1.700-1.7-3.600-1.7-5.600C5.3 9.8 10.1 5 16 5s10.7 4.8 10.7 10.6S21.9 26.2 16 26.2zm5.9-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.400-.5-2.600-1.600-1-.9-1.600-1.900-1.800-2.200-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.400c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.200 1.100-1.200 2.800s1.200 3.200 1.400 3.500c.2.2 2.400 3.600 5.700 5 .8.3 1.400.5 1.900.7.8.3 1.500.2 2.100.1.6-.1 1.900-.8 2.200-1.500.3-.7.3-1.400.2-1.500-.1-.2-.3-.3-.6-.4z"/></svg></a>
<div class="m-cta"><a class="btn btn-glass" href="https://wa.me/${D.WHATSAPP}" target="_blank" rel="noopener">💬 WhatsApp</a><a class="btn btn-mint" href="${base}index.html#top">✨ Ask the advisor</a></div>
<div class="toast" id="toast"><span></span><a href="${base}index.html?cart=1">View cart</a></div>
<script src="${base}assets/i18n.js"></script>
<script src="${base}assets/nav.js"></script>
<script src="${base}assets/page.js"></script>
</body>
</html>
`;
}

/* ---------- 5. building blocks ---------- */
const crumbs = (base, list) => `<nav class="crumbs" aria-label="Breadcrumb"><a href="${base}index.html">Home</a>${list.map(([t, h]) => `<span>›</span>${h ? `<a href="${h}">${t}</a>` : `<b>${t}</b>`}`).join("")}</nav>`;
const cube = ic => `<div class="cube-wrap" aria-hidden="true"><div class="cube">${`<div>${ic}</div>`.repeat(6)}</div></div>`;
const serviceCard = (p, base) => `<a class="card glass tilt reveal" href="${base}services/${p.id}.html">
  <div class="ic">${p.ic}</div><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p>
  ${D.IMPACT[p.id] ? `<div class="imp">📈 ${esc(D.IMPACT[p.id][0])}</div>` : ""}
  <div class="foot"><span>from <b>${priceEl(p.tiers[0][1], PER[p.t])}</b></span><span class="go">View details →</span></div></a>`;
const solutionCard = (s, base) => { const t = totals(s.items); return `<a class="card glass tilt reveal" href="${base}solutions/${s.id}.html">
  <div class="ic">${s.ic}</div><h3>${bi(s.n)}</h3><p>${bi(s.p)}</p>
  <div class="foot"><span>from <b>${t.one ? priceEl(t.one) : ""}${t.one && t.mo ? " + " : ""}${t.mo ? priceEl(t.mo, "/mo") : ""}</b></span><span class="go">View details →</span></div></a>`; };
const deliverSteps = (time) => `<div class="steps4">
  <div class="glass reveal"><b>01</b><h4>Order</h4><p>Order online or on WhatsApp.</p></div>
  <div class="glass reveal"><b>02</b><h4>Kickoff</h4><p>We call you within 2 hours and confirm a written plan.</p></div>
  <div class="glass reveal"><b>03</b><h4>We build</h4><p>Our team builds it and sends you previews.</p></div>
  <div class="glass reveal"><b>04</b><h4>Live</h4><p>You approve, we launch and keep improving.</p></div></div>
  ${time ? `<p style="margin-top:14px;color:var(--muted)">⏱️ <span>Delivery</span>: <b style="color:#fff">${esc(time)}</b></p>` : ""}`;

/* ---------- 6. generate pages ---------- */
const written = [];
const out = (rel, content) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), {recursive:true}); fs.writeFileSync(f, content); written.push(rel); };

// 6a. one page per service
D.PRODUCTS.forEach(p => {
  const base = "../", cat = D.CAT_INFO[p.c] || {ic:"", p:["",""], i:["",""]};
  const inSol = D.SOLUTIONS.filter(s => s.items.some(([id]) => id === p.id));
  const related = D.PRODUCTS.filter(x => x.c === p.c && x.id !== p.id);
  const body = `${crumbs(base, [["All services", `${base}services/index.html`], [esc(p.c), `${base}category/${slug(p.c)}.html`], [esc(p.n)]])}
<section class="p-hero">
  <div>
    <span class="eyebrow">${esc(p.c)}</span>
    <h1>${esc(p.n)}</h1>
    <p class="lead">${esc(p.d)}</p>
    <div class="meta"><span class="badge">⏱️ ${esc(p.time)}</span>${p.hot ? `<span class="badge hot">Popular</span>` : ""}<span class="badge">${PER_LONG[p.t]}</span></div>
    ${D.IMPACT[p.id] ? `<div class="impact-line">📈 ${bi(D.IMPACT[p.id])}</div>` : ""}
    <div class="hooks l"><span><i class="live-dot"></i>No hidden fees</span><span><i class="live-dot sun"></i>Free audit in 24 hours</span><span><i class="live-dot"></i>Pay just 50% to start</span></div><div class="ctas"><a class="btn btn-mint" href="#levels">See levels & prices ↓</a><a class="btn btn-glass" href="${waLink(`Hi Shuru! I'm interested in: ${p.n}. Can you help?`)}" target="_blank" rel="noopener">Ask on WhatsApp</a></div>
  </div>
  ${cube(p.ic)}
</section>
<section class="sec"><div class="two">
  <div class="glass reveal"><h4>What it's for</h4><p>${bi(cat.p)}</p></div>
  <div class="glass reveal"><h4>What changes for you</h4><p>${bi(cat.i)}</p></div>
</div></section>
<section class="sec" id="levels"><span class="eyebrow">Choose your level</span><h2>${esc(p.n)}</h2>
  <div class="tiers3">${p.tiers.map(([tn, tp, inc], ti) => `<div class="tier glass tilt reveal${ti === 1 ? " feat" : ""}">
    ${ti === 1 ? `<span class="badge hot rib">Most chosen</span>` : ""}
    <h3>${tn}</h3><div class="amt">${priceEl(tp)}<small>${PER[p.t] ? `<span>${PER[p.t]}</span>` : ""}</small></div><div class="per">${PER_LONG[p.t]}</div>
    <ul>${splitInc(inc).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    <button class="btn ${ti === 1 ? "btn-mint" : "btn-glass"}" data-add="${itemJSON(p, ti)}">＋ Add to cart</button></div>`).join("")}</div>
</section>
<section class="sec"><span class="eyebrow">How we deliver</span><h2>How it works</h2>${deliverSteps(p.time)}</section>
${inSol.length ? `<section class="sec"><span class="eyebrow">Part of these solutions</span><h2>Part of these solutions</h2><div class="cards">${inSol.slice(0, 6).map(s => solutionCard(s, base)).join("")}</div></section>` : ""}
${related.length ? `<section class="sec"><span class="eyebrow">Related services</span><h2>Related services</h2><div class="cards">${related.map(x => serviceCard(x, base)).join("")}</div></section>` : ""}`;
  out(`services/${p.id}.html`, page({base, title:p.n, titleBn:D.BN[p.n], desc:`${p.d} From ${tk(p.tiers[0][1])}${PER[p.t]}. Done for you by Shuru.`, body}));
});

// 6b. one page per category
CATS.forEach(c => {
  const base = "../", info = D.CAT_INFO[c] || {ic:"", p:["",""], i:["",""]}, list = D.PRODUCTS.filter(p => p.c === c);
  const body = `${crumbs(base, [["All services", `${base}services/index.html`], [esc(c)]])}
<section class="p-hero"><div><span class="eyebrow">Services</span><h1>${esc(c)}</h1><p class="lead">${bi(info.p)}</p>
  <div class="impact-line">📈 ${bi(info.i)}</div>
  <div class="hooks l"><span><i class="live-dot"></i>No hidden fees</span><span><i class="live-dot sun"></i>Free audit in 24 hours</span><span><i class="live-dot"></i>Pay just 50% to start</span></div><div class="ctas"><a class="btn btn-mint" href="#list">Services in this category</a></div></div>${cube(info.ic)}</section>
<section class="sec" id="list"><span class="eyebrow">Services in this category</span><h2>${esc(c)}</h2><div class="cards">${list.map(p => serviceCard(p, base)).join("")}</div></section>`;
  out(`category/${slug(c)}.html`, page({base, title:c, titleBn:D.BN[c], desc:`${info.p[0]} ${list.length} services, clear prices, done for you.`, body}));
});

// 6c. all services
{
  const base = "../";
  const body = `${crumbs(base, [["All services"]])}
<section class="p-hero"><div><span class="eyebrow">Services</span><h1>Every service, one team</h1><p class="lead">Pick a category, open any service to see what it does, the result you get and the price.</p>
  <div class="meta">${CATS.map(c => `<a class="badge" href="#${slug(c)}">${D.CAT_INFO[c] ? D.CAT_INFO[c].ic : ""} ${esc(c)}</a>`).join("")}</div></div>${cube("🧭")}</section>
${CATS.map(c => { const info = D.CAT_INFO[c] || {ic:"", p:["",""]}, list = D.PRODUCTS.filter(p => p.c === c); return `<section class="cat-block" id="${slug(c)}">
  <div class="cat-head"><div><h2><span>${info.ic}</span> ${esc(c)} <span class="badge" data-bn="${bnNum(list.length)}টি সার্ভিস">${list.length} services</span></h2><p>${bi(info.p)}</p></div><a class="btn btn-glass" href="${base}category/${slug(c)}.html">View category →</a></div>
  <div class="cards">${list.map(p => serviceCard(p, base)).join("")}</div></section>`; }).join("")}`;
  out("services/index.html", page({base, title:"All services", titleBn:"সব সার্ভিস", desc:`${D.PRODUCTS.length} services in ${CATS.length} categories: websites, online shops, ads, content, video, apps and Bangla AI. Clear prices, done for you.`, body}));
}

// 6d. one page per solution
D.SOLUTIONS.forEach(s => {
  const base = "../", t = totals(s.items), tl = timeline(s.items), emp = D.EMPATHY[s.id];
  const planJSON = esc(JSON.stringify(s.items.map(([id, ti]) => { const p = prod(id); return {key:`${id}:${ti}`, id, ic:p.ic, name:p.n, tier:p.tiers[ti][0], price:p.tiers[ti][1], t:p.t}; })));
  const msg = [`Hi Shuru! I'm interested in the "${s.n[0]}" solution:`, ...s.items.map(([id, ti]) => `• ${prod(id).n} (${prod(id).tiers[ti][0]})`), `Estimate: ${[t.one ? tk(t.one) : "", t.mo ? tk(t.mo) + "/mo" : ""].filter(Boolean).join(" + ")}`].join("\n");
  const demo = D.PORTFOLIO.find(p => p.live === s.demo);
  const body = `${crumbs(base, [["All solutions", `${base}solutions/index.html`], [bi(s.n)]])}
<section class="p-hero"><div>
  <span class="eyebrow">${s.t === "industry" ? "By industry" : "By goal"}</span>
  <h1>${bi(s.n)}</h1>
  <p class="quote">“${bi(s.p)}”</p>
  ${emp ? `<p class="empathy">${bi(emp)}</p>` : ""}
  <div class="impact-line">📈 ${bi(s.i)}</div>
  <div class="hooks l"><span><i class="live-dot"></i>No hidden fees</span><span><i class="live-dot sun"></i>Free audit in 24 hours</span><span><i class="live-dot"></i>Pay just 50% to start</span></div><div class="ctas"><button class="btn btn-mint" data-addplan="${planJSON}">Add the whole plan to cart →</button>${demo ? `<a class="btn btn-glass" href="${base}${demo.live}" target="_blank" rel="noopener">See a live demo ↗</a>` : ""}</div>
</div>${cube(s.ic)}</section>
<section class="sec"><span class="eyebrow">What the Shuru team does</span><h2>What we build</h2>
  <div class="plan-list">${s.items.map(([id, ti]) => { const p = prod(id); return `<a class="plan-row glass tilt reveal" href="${base}services/${id}.html"><div class="ic">${p.ic}</div><div><b>${esc(p.n)}</b> <span class="badge">${p.tiers[ti][0]}</span><small>${esc(p.tiers[ti][2])}</small></div><div class="pr">${priceEl(p.tiers[ti][1], PER[p.t])}</div></a>`; }).join("")}</div>
  <div class="total glass reveal"><div><small>Starting price</small><div class="amt">${t.one ? priceEl(t.one) : ""}${t.one && t.mo ? " + " : ""}${t.mo ? priceEl(t.mo, "/mo") : ""}</div><small>starting price · final quote after a free call</small></div>
  <div><small>Timeline</small><b style="font-size:18px">${bi(tl)}</b></div>
  <div class="row" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-mint" data-addplan="${planJSON}">Add the whole plan to cart →</button><a class="btn btn-glass" href="${waLink(msg)}" target="_blank" rel="noopener">💬 WhatsApp</a></div></div>
</section>
<section class="sec"><span class="eyebrow">How we deliver</span><h2>How it works</h2>${deliverSteps("")}</section>
<section class="sec"><span class="eyebrow">Other solutions</span><h2>Other solutions</h2><div class="cards">${D.SOLUTIONS.filter(x => x.t === s.t && x.id !== s.id).slice(0, 6).map(x => solutionCard(x, base)).join("")}</div></section>`;
  out(`solutions/${s.id}.html`, page({base, title:s.n[0], titleBn:s.n[1], desc:`${s.p[0]} ${s.i[0]}`, body}));
});

// 6e. all solutions
{
  const base = "../";
  const body = `${crumbs(base, [["All solutions"]])}
<section class="p-hero"><div><span class="eyebrow">Solutions</span><h1>Solutions for every business</h1><p class="lead">Ready-made plans for your industry or goal. Open one to see exactly what our team does, the timeline and the price.</p></div>${cube("✨")}</section>
<section class="cat-block"><div class="cat-head"><h2>🏢 <span>By industry</span></h2></div><div class="cards">${D.SOLUTIONS.filter(s => s.t === "industry").map(s => solutionCard(s, base)).join("")}</div></section>
<section class="cat-block"><div class="cat-head"><h2>🎯 <span>By goal</span></h2></div><div class="cards">${D.SOLUTIONS.filter(s => s.t === "goal").map(s => solutionCard(s, base)).join("")}</div></section>`;
  out("solutions/index.html", page({base, title:"All solutions", titleBn:"সব সমাধান", desc:`${D.SOLUTIONS.length} ready-made solutions for hospitals, doctors, shops, restaurants, academies and more. See what we build, the timeline and the price.`, body}));
}

/* ---------- 7. index.html, sitemap, robots ---------- */
if(SITE){
  html = html.replace(/(property="og:image" content=")[^"]*(")/, `$1${SITE}/og-image.png$2`).replace(/(name="twitter:image" content=")[^"]*(")/, `$1${SITE}/og-image.png$2`);
  if(!html.includes('rel="canonical"')) html = html.replace("</title>", `</title>\n<link rel="canonical" href="${SITE}/">`);
}
fs.writeFileSync(INDEX, html);
const host = SITE || "https://YOUR-DOMAIN.com";
const urls = ["", ...written, "samples/hospital.html", "samples/doctor.html", "samples/pharmacy.html", "samples/restaurant.html", "samples/shop.html", "privacy.html", "terms.html", "refund.html"];
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${host}/${u}</loc></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`);
console.log(`Built ${written.length} pages, menu, i18n.js, track.js, sitemap (${urls.length} URLs)${SITE ? " for " + SITE : ""}.`);
