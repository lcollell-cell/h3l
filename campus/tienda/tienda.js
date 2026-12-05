"use strict";
/* Campus Virtual H3L · tienda pública: compra de cursos y paquetes, productos especiales y campus a medida. Autor: Leandro Collell.
   No cobra ni pide datos de pago: prepara el pedido, que la persona envía por mail. */
(function () {
  const LKEY = "h3l_campus_lang", OKEY = "h3l_tienda_pedidos", MAIL = "info@h3lglobalenergy.com", T = window.H3L_TIENDA_TXT, SH = window.H3LShop;
  const q = new URLSearchParams(location.search), $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let lang; try { lang = localStorage.getItem(LKEY) } catch (e) { }
  if (T[q.get("lang")]) lang = q.get("lang"); if (!T[lang]) lang = "es";
  const S = { tab: ["special", "site"].includes(q.get("ver")) ? q.get("ver") : "buy", step: 0, courses: [], coupon: "", d: {}, plan: "st-ins", done: null, law: null, err: "", open: {} };
  let CAT = null, EN = {};
  const t = (k, v) => String(T[lang][k]).replace(/\{(\w+)\}/g, (m, n) => v && v[n] != null ? v[n] : m);
  const O = () => SH.offer();
  const money = (c, cur) => (cur || O().cur) + " " + (c / 100).toLocaleString(T[lang].loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const day = s => s ? new Date(s + "T12:00:00").toLocaleDateString(T[lang].loc) : "";
  const pname = p => p.name[lang] || p.name.es;
  const title = id => { const m = CAT.courses.find(c => c.id === id); return (lang === "en" && EN.courses && EN.courses[id] && EN.courses[id].title) || (m ? m.title : id) };
  const known = id => CAT.courses.some(c => c.id === id);
  const Q = () => SH.quote({ courses: S.courses, coupon: S.coupon });
  const packs = () => O().packs.filter(p => SH.live(p, H3LA.today()) && p.courses.every(known));
  const promoName = p => { const x = T[lang].pr[p.type] + (p.type === "pack" ? " " + pname(O().packs.find(k => k.id === p.ref)) : p.type === "coupon" ? " " + p.ref : ""); return x + " (" + (p.bps / 100).toLocaleString(T[lang].loc) + " %)" };
  const field = (k, label, type, extra, full) => `<label class="f${full ? " full" : ""}">${label}${type === "area" ? `<textarea class="in" data-k="${k}" rows="4" maxlength="800">${esc(S.d[k] || "")}</textarea>` : `<input class="in" type="${type || "text"}" data-k="${k}" value="${esc(S.d[k] || "")}" maxlength="120" ${extra || ""}>`}</label>`;
  const select = (k, label, opts) => { if (!opts.some(o => o[0] === S.d[k])) S.d[k] = opts[0][0]; return `<label class="f">${label}<select class="in" data-k="${k}">${opts.map(([v, n]) => `<option value="${v}" ${S.d[k] === v ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>` };
  const terms = () => `<label class="sx-terms"><input type="checkbox" data-k="terms" ${S.d.terms ? "checked" : ""}><span>${t("terms")} <a href="../../privacidad.html" target="_blank" rel="noopener">${t("privacy")}</a></span></label>`;

  function breakdown(x, detail) {
    if (!x.lines.length) return `<p>${t("none")}</p>`;
    const row = (a, b, c) => `<tr class="${c || ""}"><td>${a}</td><td class="n">${b}</td></tr>`;
    return `<table class="td-sum">${detail ? x.lines.map(l => row(esc(title(l.id)), l.free ? t("free") : (l.disc ? `<s>${money(l.list)}</s> ` : "") + money(l.final))).join("") : row(t("n", { n: x.lines.length }), "")}
    ${row(t("list"), money(x.list))}${x.freeAmt ? row(t("freeL"), "− " + money(x.freeAmt)) : ""}${x.promo ? row(esc(promoName(x.promo)) + (x.promo.to ? `<br><small>${t("until", { d: day(x.promo.to) })}</small>` : ""), "− " + money(x.disc)) : ""}
    ${row(t("total"), money(x.total), "tot")}${row(t("net"), money(x.noTax), "net")}${row(t("tax"), money(x.tax), "net")}</table>
    ${x.list > x.total ? `<p><b>${t("save", { v: money(x.list - x.total) })}</b></p>` : ""}${x.coupon ? `<p role="status">${T[lang].cp[x.coupon]}</p>` : ""}`;
  }
  function catalog() {
    const o = O(), list = packs();
    return `${list.length ? `<h2>${t("packs")}</h2><div class="td-grid">${list.map(p => {
      const x = SH.quote({ courses: p.courses }), on = p.courses.every(c => S.courses.includes(c)), full = p.courses.reduce((a, c) => a + SH.priceOf(o, c), 0), net = full - p.courses.reduce((a, c) => a + Math.round(SH.priceOf(o, c) * p.disc / 10000), 0);
      return `<article class="td-card"><span class="td-tag">− ${(p.disc / 100).toLocaleString(T[lang].loc)} %</span><h3>${esc(pname(p))}</h3><ul>${p.courses.map(c => `<li>${esc(title(c))}</li>`).join("")}</ul><p class="td-price"><s>${money(full)}</s><b>${money(net)}</b><small>${t("net")}: ${money(Math.round(net * 10000 / (10000 + o.tax)))} · ${t("until", { d: day(p.to) })}</small></p><button type="button" class="sx-sec" data-pack="${p.id}" ${on ? "disabled" : ""}>${t(on ? "added" : "add")}</button></article>` }).join("")}</div>` : ""}
    <h2>${t("courses")}</h2><p class="sx-sub">${o.free ? t("freeN", { n: o.free }) + " " : ""}${o.volume.length ? t("vol", { l: o.volume.map(v => t("volI", { n: v.min, p: (v.disc / 100).toLocaleString(T[lang].loc) })).join("; ") }) + " " : ""}${t("one")}</p>
    ${CAT.sections.map((s, i) => { const l = s.courses.filter(known), n = l.filter(c => S.courses.includes(c)).length, open = S.open[s.id] ?? (i === 0 || n > 0);
      return `<details data-s="${s.id}" ${open ? "open" : ""}><summary>${esc((lang === "en" && EN.sections && EN.sections[s.id] && EN.sections[s.id].title) || s.title)}<span>${n || l.length}</span></summary>${l.map(c => `<label class="sx-ck"><input type="checkbox" data-c="${c}" ${S.courses.includes(c) ? "checked" : ""}><span>${esc(title(c))}</span><span class="p">${money(SH.priceOf(o, c))}</span></label>`).join("")}</details>` }).join("")}`;
  }
  function checkout() {
    const o = O();
    return `<h2>${t("yours")}</h2><div class="sx-grid">${field("name", t("name"), "text", 'autocomplete="name"')}${field("email", t("email"), "email", 'autocomplete="email"')}${field("country", t("country"), "text", 'autocomplete="country-name"')}${field("org", t("org"), "text", 'autocomplete="organization"')}
    ${select("pay", t("pay"), o.pay.map(p => [p, T[lang].pays[p][0]]))}<label class="f">${t("coupon")}<input class="in" id="cp" value="${esc(S.coupon)}" maxlength="30" autocapitalize="characters"><button type="button" class="sx-sec" id="apply">${t("apply")}</button></label></div>
    <p class="sx-sub">${T[lang].pays[S.d.pay][1]}</p><div class="sx-box">${breakdown(Q(), true)}</div>${terms()}`;
  }
  const special = () => `<h2>${t("spT")}</h2><div class="sx-grid">${select("sp", t("spK"), Object.entries(T[lang].sp))}${field("when", t("when"), "date")}${field("desc", t("desc"), "area", "", true)}${field("name", t("name"))}${field("email", t("email"), "email")}${field("country", t("country"))}${field("org", t("org"))}</div><div class="sx-box"><p>${t("how", { n: O().quoteDays })}</p></div>${terms()}`;
  function site() {
    const plans = O().sites.plans.filter(p => p.active);
    return `<h2>${t("siteT")}</h2><p class="sx-sub">${t("siteS")} ${t("model")}</p><div class="td-grid">${plans.map(p => { const [n, f] = T[lang].plans[p.id], on = S.plan === p.id;
      return `<article class="td-card"><h3>${n}</h3><ul>${f.map(x => `<li>${x}</li>`).join("")}</ul><p class="td-price"><b>${p.price == null ? t("quote") : t("from") + " " + money(Math.round(p.price * 100))}</b>${p.price == null ? "" : `<small>${t("net")}: ${money(Math.round(p.price * 1000000 / (10000 + O().tax)))}</small>`}</p><button type="button" class="sx-sec" data-plan="${p.id}" aria-pressed="${on}">${t(on ? "chosen" : "choose")}</button></article>` }).join("")}</div>
    <div class="sx-grid">${select("kind", t("kind"), Object.entries(T[lang].kinds))}${field("org", t("orgR"))}${field("users", t("users"), "number", 'min="1" max="100000"')}${select("bill", t("bill"), [["yearly", t("yearly")], ["monthly", t("monthly")]])}${field("name", t("name"))}${field("email", t("email"), "email")}${field("country", t("country"))}${field("desc", t("desc"), "area", "", true)}</div><div class="sx-box"><p>${t("how", { n: O().quoteDays })}</p></div>${terms()}`;
  }
  const mailto = (subject, body) => "mailto:" + MAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  function done() {
    const x = S.done;
    return `<div class="sx-box sx-ok"><h2>${t(x.buy ? "done" : "doneR")}</h2><p>${t("ref")}</p><p class="sx-ref">${x.ref}</p><p><b>${t("send1")}</b></p><div class="td-acts"><a class="lg-go" href="${esc(x.link)}">${t(x.buy ? "send" : "sendR")}</a><button type="button" class="sx-sec" id="dl">${t("dl")}</button><button type="button" class="sx-sec" id="again">${t("again")}</button></div></div>
    ${x.buy ? `<ol>${T[lang].next.map(s => `<li>${s.replace("{m}", MAIL)}</li>`).join("")}</ol>` : `<p>${t("how", { n: O().quoteDays })}</p>`}<pre class="sx-box td-code">${esc(x.text)}</pre>`;
  }
  const law = () => `<form id="lw" class="sx-box" novalidate><h2>${t(S.law + "T")}</h2><p>${t("wdS")}</p><div class="sx-grid">${field("lname", t("name"))}${field("lmail", t("email"), "email")}${field("lorder", t("order"))}${field("lmsg", t("msg"))}</div><div class="td-acts"><button type="submit" class="sx-sec">${t("prep")}</button><button type="button" class="sx-sec" data-law="">${t("close")}</button></div><p class="lg-msg" role="alert">${S.lerr ? T[lang].err.fields : ""}</p>${S.llink ? `<div class="td-acts"><a class="lg-go" href="${esc(S.llink)}">${t("send")}</a></div>` : ""}</form>`;
  const lawButtons = () => `<p class="td-law"><button type="button" class="sx-sec" data-law="wd">${t("wd")}</button><button type="button" class="sx-sec" data-law="cancel">${t("cancel")}</button></p>`;
  function draw() {
    document.documentElement.lang = lang; document.title = t("page");
    const o = CAT && O(), tabs = o ? ["buy", o.special.active && "special", o.sites.active && "site"].filter(Boolean) : [];
    if (o && !tabs.includes(S.tab)) S.tab = "buy";
    const body = !o ? "<p>…</p>" : S.done ? done() : S.tab === "buy" ? (S.step ? checkout() : catalog()) : S.tab === "special" ? special() : site();
    const go = S.tab === "buy" ? t(S.step ? "confirm" : "cont") : t("req");
    $("#app").innerHTML = `<div class="lg"><header class="lg-top"><a href="../../" class="lg-logo"><img src="../../LOGO_H3L.png" alt="H3L Global Energy"></a><a href="../" class="lg-back">${t("back")}</a>
      <label class="lg-lang"><span class="vh">${t("lang")}</span><select id="lang">${[["es", "Español"], ["en", "English"], ["fr", "Français"], ["pt", "Português"]].map(([k, n]) => `<option value="${k}" ${k === lang ? "selected" : ""}>${n}</option>`).join("")}</select></label></header>
      <div class="sx"><main><h1>${t("title")}</h1><p class="sx-sub">${t("sub")}</p>${lawButtons()}${S.law ? law() : ""}
      ${o && o.example ? `<div class="sx-box sx-sim"><p>${t("example")}</p></div>` : ""}${o && SH.isDraft() ? `<div class="sx-box sx-sim"><p>${t("draft")}</p></div>` : ""}
      ${o && !S.done ? `<div class="sx-types t3" role="radiogroup">${tabs.map(k => `<label class="sx-type"><input type="radio" name="tab" value="${k}" ${S.tab === k ? "checked" : ""}><b>${T[lang].tabs[k][0]}</b><small>${T[lang].tabs[k][1]}</small></label>`).join("")}</div>` : ""}
      <form id="f" novalidate>${body}<p class="lg-msg" role="alert">${S.err ? T[lang].err[S.err] : ""}</p>
      ${!o || S.done ? "" : `<div class="sx-nav">${S.tab === "buy" && S.step ? `<button type="button" class="sx-sec" id="prev">${t("prev")}</button>` : ""}<button type="submit" class="lg-go">${go}</button></div>`}</form>
      <section class="td-trust"><h2>${t("trustT")}</h2><ul>${T[lang].trust.map(s => `<li>${s.replace("{m}", MAIL)}</li>`).join("")}</ul><p>${t("local")}</p></section></main>
      ${o && !S.done && S.tab === "buy" && !S.step ? `<aside id="side">${aside()}</aside>` : ""}</div><footer class="lg-foot">© 2026 H3L Global Energy S.R.L.</footer></div>`;
  }
  const aside = () => `<h2>${t("sum")}</h2>${breakdown(Q(), false)}`;
  const mailOk = m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(m || "").trim());
  const val = k => String(S.d[k] || "").trim();
  function newRef(p) { const a = crypto.getRandomValues(new Uint8Array(3)); return p + "-" + H3LA.today().replace(/-/g, "") + "-" + Array.from(a, x => x.toString(16).padStart(2, "0")).join("").toUpperCase() }
  function keep(r) { try { const l = JSON.parse(localStorage.getItem(OKEY)) || []; l.push(r); localStorage.setItem(OKEY, JSON.stringify(l.slice(-100))) } catch (e) { } }
  function submit() {
    S.err = "";
    if (S.tab === "buy") {
      if (!S.courses.length) S.err = "courses";
      else if (!S.step) { S.step = 1; draw(); window.scrollTo(0, 0); return }
      else if (!val("name") || !val("country") || !mailOk(S.d.email)) S.err = "fields";
      else if (!S.d.terms) S.err = "terms";
    } else if (!val("name") || !val("country") || !mailOk(S.d.email) || (S.tab === "site" && (!val("org") || !(Number(S.d.users) >= 1)))) S.err = "fields";
    else if (S.tab === "special" && !val("desc")) S.err = "desc";
    else if (!S.d.terms) S.err = "terms";
    if (S.err) { draw(); return }
    const buy = S.tab === "buy", ref = newRef(buy ? "PD" : S.tab === "site" ? "CM" : "PE"), who = [t("name") + ": " + val("name"), t("email") + ": " + val("email"), t("country") + ": " + val("country"), val("org") && t("org").replace(/ \(.*\)/, "") + ": " + val("org")];
    let lines, record = { ref, date: H3LA.today(), kind: S.tab, name: val("name"), email: val("email"), org: val("org") };
    if (buy) {
      const x = Q(), code = SH.code({ ref, courses: S.courses, coupon: x.coupon === "applied" ? S.coupon : "", ver: x.ver, date: x.date, pay: S.d.pay, total: x.total });
      lines = [...x.lines.map(l => "- " + title(l.id) + ": " + (l.free ? t("free") : money(l.final))), "", t("list") + ": " + money(x.list), x.freeAmt ? t("freeL") + ": - " + money(x.freeAmt) : null, x.promo ? promoName(x.promo) + ": - " + money(x.disc) : null, t("total") + ": " + money(x.total), t("net") + ": " + money(x.noTax), t("tax") + ": " + money(x.tax), x.example ? t("example") : null, "", t("pay") + ": " + T[lang].pays[S.d.pay][0], ...who, "", t("code") + ": " + code];
      Object.assign(record, { code, total: x.total, cur: x.cur });
    } else if (S.tab === "special") { lines = [t("spK") + ": " + T[lang].sp[S.d.sp], val("when") && t("when") + ": " + day(S.d.when), t("desc") + ": " + val("desc"), "", ...who]; record.detail = T[lang].sp[S.d.sp] + ": " + val("desc") }
    else { lines = [t("kind") + ": " + T[lang].kinds[S.d.kind], t("plan") + ": " + T[lang].plans[S.plan][0], t("users") + ": " + val("users"), t("bill") + ": " + t(S.d.bill), val("desc") && t("desc") + ": " + val("desc"), "", ...who]; record.detail = T[lang].kinds[S.d.kind] + " · " + T[lang].plans[S.plan][0] + " · " + val("users") }
    const head = [t("title") + " · " + ref + " · " + day(record.date)], text = [...head, "", ...lines.filter(s => s !== null && s !== false && s !== undefined)].join("\n");
    keep(record); S.done = { ref, buy, text, link: mailto(head[0], text) }; draw(); window.scrollTo(0, 0);
  }
  function download() {
    const u = URL.createObjectURL(new Blob(["﻿" + S.done.text], { type: "text/plain;charset=utf-8" })), a = document.createElement("a");
    a.href = u; a.download = "H3L_" + S.done.ref + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10e3);
  }
  document.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "f") return submit();
    S.lerr = !val("lname") || !mailOk(S.d.lmail); S.llink = "";
    if (!S.lerr) { const s = t(S.law + "T"); S.llink = mailto(s + " · " + (val("lorder") || val("lname")), [s, t("name") + ": " + val("lname"), t("email") + ": " + val("lmail"), t("order") + ": " + val("lorder"), val("lmsg"), H3LA.today()].join("\n")) }
    draw();
  });
  document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.k; if (k && e.target.type !== "checkbox") S.d[k] = e.target.value; if (e.target.id === "cp") S.coupon = e.target.value.trim() });
  document.addEventListener("change", e => {
    const x = e.target;
    if (x.id === "lang") { lang = x.value; try { localStorage.setItem(LKEY, lang) } catch (err) { } S.done = null; draw(); $("#lang").focus(); return }
    if (x.name === "tab") { S.tab = x.value; S.step = 0; S.err = ""; S.d.terms = false; draw(); $(`input[name=tab][value=${S.tab}]`).focus(); return }
    if (x.dataset.c) { S.courses = x.checked ? [...S.courses, x.dataset.c] : S.courses.filter(i => i !== x.dataset.c); const y = window.scrollY, c = x.dataset.c; S.err = ""; draw(); window.scrollTo(0, y); $(`[data-c="${c}"]`).focus({ preventScroll: true }); return }
    if (x.dataset.k === "terms") S.d.terms = x.checked;
    if (x.dataset.k === "pay") { S.d.pay = x.value; draw() }
  });
  document.addEventListener("toggle", e => { if (e.target.dataset && e.target.dataset.s) S.open[e.target.dataset.s] = e.target.open }, true);
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pack) { const p = O().packs.find(k => k.id === b.dataset.pack); S.courses = [...new Set([...S.courses, ...p.courses])]; const y = window.scrollY; draw(); window.scrollTo(0, y) }
    else if (b.dataset.plan) { S.plan = b.dataset.plan; const y = window.scrollY; draw(); window.scrollTo(0, y) }
    else if (b.dataset.law !== undefined) { S.law = b.dataset.law || null; S.llink = ""; S.lerr = false; draw() }
    else if (b.id === "apply") draw();
    else if (b.id === "prev") { S.step = 0; S.err = ""; draw() }
    else if (b.id === "dl") download();
    else if (b.id === "again") { S.done = null; S.step = 0; S.courses = []; S.coupon = ""; S.d = {}; draw() }
  });
  draw();
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json() });
  Promise.all([get("../../cursos/data/catalog.json"), get("../../cursos/data/en/catalog.json").catch(() => ({}))]).then(([c, en]) => { CAT = c; EN = en; if (q.get("c") && known(q.get("c"))) S.courses = [q.get("c")]; draw() }).catch(() => { $("#app").textContent = "No se pudo cargar el catálogo de cursos." });
})();
