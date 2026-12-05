"use strict";
/* Campus Virtual H3L · núcleo de la tienda: precios, paquetes, promociones y pedidos. Autor: Leandro Collell.
   Importes en centavos y descuentos en puntos básicos (100 % = 10000). Versión de prueba sin servidor: no cobra. */
(function (w) {
  const PAY = ["transfer", "card", "wallet", "intl", "invoice"], PLANS = ["st-ini", "st-ins", "st-med"], LANGS = ["es", "en", "fr", "pt"];
  const MAXDISC = 5000;
  const A = () => w.H3LA, clone = o => JSON.parse(JSON.stringify(o)), fail = m => { throw new Error(m) };
  const isDraft = () => !!A().cfg().shop;
  const offer = () => A().cfg().shop || w.H3L_OFERTA;
  const live = (x, day) => x.active !== false && (!x.from || day >= x.from) && (!x.to || day <= x.to);
  const priceOf = (o, id) => Math.round((o.prices[id] != null ? o.prices[id] : o.price) * 100);

  /* presupuesto transparente: precio de lista, cursos sin cargo y UNA sola promoción (la más conveniente) */
  function quote(d, o) {
    o = o || offer(); const day = d.date || A().today(), ids = [...new Set(d.courses || [])];
    const lines = ids.map(id => ({ id, list: priceOf(o, id), free: false, disc: 0, final: 0 }));
    lines.map((l, i) => [l, i]).sort((a, b) => a[0].list - b[0].list || a[1] - b[1]).slice(0, o.free).forEach(([l]) => { l.free = true });
    const pay = lines.filter(l => !l.free), cands = [];
    const add = (type, ref, bps, over, to) => { const d = over.map(l => Math.round(l.list * bps / 10000)), total = d.reduce((a, b) => a + b, 0); if (total > 0) cands.push({ type, ref, bps, over, d, total, to: to || null }) };
    o.packs.filter(p => live(p, day) && p.courses.every(c => ids.includes(c))).forEach(p => add("pack", p.id, p.disc, pay.filter(l => p.courses.includes(l.id)), p.to));
    const vol = o.volume.filter(v => ids.length >= v.min).sort((a, b) => b.disc - a.disc)[0];
    if (vol) add("volume", vol.min, vol.disc, pay);
    const code = String(d.coupon || "").trim().toUpperCase(); let coupon = "";
    if (code) { const c = o.coupons.find(x => x.code === code); if (!c) coupon = "unknown"; else if (!live(c, day)) coupon = "expired"; else { coupon = "other"; add("coupon", c.code, c.disc, pay, c.to) } }
    const best = cands.reduce((a, b) => !a || b.total > a.total ? b : a, null);
    if (best) { best.over.forEach((l, i) => { l.disc = best.d[i] }); if (best.type === "coupon") coupon = "applied" }
    lines.forEach(l => { l.final = l.free ? 0 : l.list - l.disc });
    const sum = f => lines.reduce((a, l) => a + f(l), 0), total = sum(l => l.final), noTax = Math.round(total * 10000 / (10000 + o.tax));
    return { cur: o.cur, ver: o.ver, date: day, example: !!o.example, lines, list: sum(l => l.list), freeAmt: sum(l => l.free ? l.list : 0), disc: sum(l => l.disc), total, noTax, tax: total - noTax,
      promo: best ? { type: best.type, ref: best.ref, bps: best.bps, to: best.to } : null, coupon };
  }
  /* código del pedido: solo lo elegido; los importes se recalculan siempre con la oferta, no se confía en el mail */
  const code = d => "H3L1." + btoa(JSON.stringify({ r: d.ref, i: d.courses, k: d.coupon || "", v: d.ver, d: d.date, m: d.pay, t: d.total })).replace(/=+$/, "");
  function parse(s) {
    let j; try { const m = String(s || "").match(/H3L1\.([A-Za-z0-9+/]+)/); j = JSON.parse(atob(m[1])) } catch (e) { fail("No se reconoce el código del pedido.") }
    if (!j || !/^PD-[A-Z0-9-]{4,30}$/.test(j.r) || !Array.isArray(j.i) || !j.i.length || j.i.length > 200 || !j.i.every(x => typeof x === "string" && /^[a-z0-9-]{1,20}$/.test(x)) || !/^\d{4}-\d\d-\d\d$/.test(j.d) || !PAY.includes(j.m)) fail("No se reconoce el código del pedido.");
    return { ref: j.r, courses: j.i, coupon: String(j.k || "").slice(0, 30), ver: Number(j.v), date: j.d, pay: j.m, total: Number(j.t) };
  }

  /* ---------- edición (solo administrador) ---------- */
  function draft() { A().requireAdmin(); const c = A().cfg(); if (!c.shop) c.shop = clone(w.H3L_OFERTA); return c.shop }
  function commit(o, what, det) { o.ver += 1; o.updated = A().today(); A().save(); A().log(what, det) }
  const num = (v, what, max) => { const n = Number(String(v).trim().replace(",", ".")); if (String(v).trim() === "" || !(n >= 0) || n > max) fail("Revise " + what + "."); return Math.round(n * 100) / 100 };
  const pct = v => { const b = Math.round(num(v, "el descuento (máximo " + MAXDISC / 100 + " %)", MAXDISC / 100) * 100); if (!b) fail("El descuento debe ser mayor que 0."); return b };
  const date = v => { const s = String(v || ""); if (s && !/^\d{4}-\d\d-\d\d$/.test(s)) fail("Revise las fechas."); return s };
  const period = d => { const from = date(d.from), to = date(d.to); if (!to) fail("Toda promoción necesita fecha de finalización."); if (from > to) fail("La vigencia termina antes de empezar."); return { from, to } };
  function setPrices(d) {
    const next = clone(draft());
    next.price = num(d.price, "el precio por curso", 1e9); next.free = Math.floor(num(d.free, "la cantidad de cursos sin cargo", 100));
    if (!/^[A-Z]{3}$/.test(d.cur)) fail("Moneda de 3 letras."); next.cur = d.cur; next.tax = Math.round(num(d.tax, "el IVA", 100) * 100);
    next.quoteDays = Math.floor(num(d.quoteDays, "la validez de las propuestas", 365)); next.example = !d.confirmed;
    next.pay = PAY.filter(p => (d.pay || []).includes(p)); if (!next.pay.length) fail("Deje al menos una forma de pago.");
    next.special.active = !!d.special; next.sites.active = !!d.sites;
    next.sites.plans.forEach(p => { const v = String((d.plan || {})[p.id] || "").trim(); p.price = v ? num(v, "el precio del plan", 1e9) : null; p.active = !!(d.planOn || {})[p.id] });
    const o = draft(); Object.assign(o, next); commit(o, "Tienda: precios y condiciones", o.cur + " " + o.price);
  }
  function setCoursePrice(id, v) { const o = draft(); if (String(v).trim() === "") delete o.prices[id]; else o.prices[id] = num(v, "el precio", 1e9); commit(o, "Tienda: precio de curso", id + " " + (o.prices[id] ?? "general")) }
  function savePack(d) {
    const o = draft(), name = {}; LANGS.forEach(l => { name[l] = String((d.name || {})[l] || "").trim().slice(0, 80); if (!name[l]) fail("Complete el nombre en los 4 idiomas.") });
    const courses = [...new Set(d.courses || [])]; if (courses.length < 2) fail("Un paquete necesita al menos 2 cursos.");
    const data = Object.assign({ name, courses, disc: pct(d.disc), active: !!d.active }, period(d));
    const p = o.packs.find(x => x.id === d.id); if (p) Object.assign(p, data); else o.packs.push(Object.assign({ id: "pk-" + Date.now().toString(36) }, data));
    commit(o, "Tienda: paquete", name.es + " · " + data.disc / 100 + " %");
  }
  function delPack(id) { const o = draft(); o.packs = o.packs.filter(p => p.id !== id); commit(o, "Tienda: paquete quitado", id) }
  function setVolume(rows) {
    const o = draft(), v = rows.filter(r => String(r.min).trim() || String(r.disc).trim()).map(r => { const min = Math.floor(num(r.min, "la cantidad mínima", 500)); if (min < 2) fail("La cantidad mínima es 2."); return { min, disc: pct(r.disc) } }).sort((a, b) => a.min - b.min);
    if (new Set(v.map(x => x.min)).size !== v.length) fail("Hay cantidades repetidas."); o.volume = v; commit(o, "Tienda: descuento por cantidad", v.length + " escalones");
  }
  function saveCoupon(d) {
    const o = draft(), c = String(d.code || "").trim().toUpperCase(); if (!/^[A-Z0-9-]{3,30}$/.test(c)) fail("Código: de 3 a 30 letras, números o guiones.");
    if (o.coupons.some(x => x.code === c)) fail("Ese código ya existe.");
    o.coupons.push(Object.assign({ code: c, disc: pct(d.disc), active: true }, period(d))); commit(o, "Tienda: cupón", c);
  }
  function delCoupon(c) { const o = draft(); o.coupons = o.coupons.filter(x => x.code !== c); commit(o, "Tienda: cupón quitado", c) }
  function discard() { A().requireAdmin(); delete A().cfg().shop; A().save(); A().log("Tienda: borrador descartado", "") }
  const publishText = () => { A().requireAdmin(); return '"use strict";\n/* Campus Virtual H3L · oferta publicada de la tienda. Autor: Leandro Collell. Generado desde el panel del administrador. */\nwindow.H3L_OFERTA = ' + JSON.stringify(offer()) + ";\n" };

  w.H3LShop = { PAY, PLANS, LANGS, offer, isDraft, live, priceOf, quote, code, parse, draft, setPrices, setCoursePrice, savePack, delPack, setVolume, saveCoupon, delCoupon, discard, publishText };
})(window);
