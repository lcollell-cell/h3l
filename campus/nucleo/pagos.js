"use strict";
/* Campus Virtual H3L · núcleo de cobros y reparto: partes, reglas por producto, medios de pago, cálculo y ventas simuladas.
   Autor: Leandro Collell. Solo el administrador puede leer o cambiar esta configuración.
   Versión de prueba sin servidor: no cobra, no transfiere ni factura. Se guarda con la configuración del campus (cfg().money).
   Importes en centavos enteros y porcentajes en puntos básicos (100 % = 10000), para que el reparto cierre al centavo. */
(function (w) {
  const L = () => w.H3LA;
  const fail = m => { throw new Error(m) };
  const clone = o => JSON.parse(JSON.stringify(o));
  const H3L = "h3l", GROUP = "g-socios", CHOOSE = "?";
  const KINDS = { empresa: "Empresa", socio: "Socio/a", partner: "Partner estratégico", tercero: "Tercero" };
  const ROUTES = { split: "Reparto en la pasarela", dispersion: "H3L cobra y transfiere", externa: "Plataforma o cobro externo" };
  const CURS = ["ARS", "USD", "EUR"];

  /* valores iniciales: propuesta de partida, todo editable */
  const line = (party, bps, role) => ({ party, bps, role });
  function defaults() {
    return {
      v: 1, seq: 0,
      parties: [
        { id: H3L, name: "H3L Global Energy", kind: "empresa", active: true, contract: "", signed: true, tax: true, account: true },
        { id: "s1", name: "Socio/a 1", kind: "socio", active: true },
        { id: "s2", name: "Socio/a 2", kind: "socio", active: true },
        { id: "s3", name: "Socio/a 3", kind: "socio", active: true },
        { id: "p1", name: "Partner estratégico 1", kind: "partner", active: true },
        { id: "p2", name: "Partner estratégico 2", kind: "partner", active: true }
      ],
      templates: [
        { id: "propio", name: "Propio de H3L", lines: [line(H3L, 10000, "Titular")] },
        { id: "cocreado", name: "Co-creado con un partner (60/40)", lines: [line(H3L, 6000, "Plataforma y venta"), line(CHOOSE, 4000, "Autor")] },
        { id: "partner", name: "Creado por el partner (35/65)", lines: [line(H3L, 3500, "Publicación"), line(CHOOSE, 6500, "Autor")] },
        { id: "referido", name: "Venta referida (50/40/10)", lines: [line(H3L, 5000, "Plataforma"), line(CHOOSE, 4000, "Autor"), line(CHOOSE, 1000, "Trae el cliente")] },
        { id: "conjunto", name: "Producto conjunto (fee H3L 20 %)", lines: [line(H3L, 2000, "Gestión"), line(CHOOSE, 8000, "Ejecución")] }
      ],
      base: { lines: [line(H3L, 10000, "Titular")] },
      products: [],
      rules: {},
      methods: [
        { id: "transf", name: "Transferencia con CVU por orden", pct: 100, fixed: 0, cur: "ARS", route: "dispersion", active: true, note: "Acredita al instante. Referencia publicada 0,8 a 1 %." },
        { id: "qr", name: "Tarjeta o QR con split (Mobbex)", pct: 399, fixed: 0, cur: "ARS", route: "split", active: true, note: "Referencia desde 3,99 %. Falta confirmar plazo dentro del split." },
        { id: "mp0", name: "Mercado Pago al instante", pct: 629, fixed: 0, cur: "ARS", route: "split", active: true, note: "Referencia publicada. Split 1 a 1 en autoservicio." },
        { id: "mp35", name: "Mercado Pago a 35 días", pct: 149, fixed: 0, cur: "ARS", route: "split", active: false, note: "Más barato, no es inmediato." },
        { id: "hot", name: "Hotmart (exterior)", pct: 990, fixed: 50, cur: "USD", route: "externa", active: true, note: "9,9 % + USD 0,50 en ventas mayores a USD 15." }
      ],
      params: { iva: 2100, included: true, other: 0, reserve: 1000, days: 30, maxDisc: 3000 },
      sales: [], payouts: []
    };
  }
  const admin = () => L().requireAdmin();
  function money() {
    admin(); const c = L().cfg(), m = c.money;
    if (!m || m.v !== 1 || !Array.isArray(m.parties) || !Array.isArray(m.methods) || !Array.isArray(m.sales) || !Array.isArray(m.payouts) || !m.rules || !m.base || !m.params) c.money = defaults();
    return c.money;
  }
  const commit = (what, detail) => { L().save(); L().log(what, detail) };
  const newId = p => { const m = money(); m.seq += 1; return p + Date.now().toString(36) + m.seq };

  /* ---------- números ---------- */
  function num(v) { const s = String(v == null ? "" : v).trim().replace(/\s/g, ""); if (!s) return null; const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s); return isFinite(n) ? n : null }
  function bps(v, what) { const n = num(v); if (n == null || n < 0 || n > 100) fail((what || "El porcentaje") + " debe estar entre 0 y 100."); const b = Math.round(n * 100); if (Math.abs(b - n * 100) > 1e-6) fail("Use hasta 2 decimales en los porcentajes."); return b }
  function cents(v, what) { const n = num(v); if (n == null || n < 0 || n > 1e12) fail("Revise " + (what || "el importe") + "."); return Math.round(n * 100) }
  const intIn = (v, a, b, what) => { const n = num(v); if (n == null || !Number.isInteger(n) || n < a || n > b) fail("Revise " + what + " (" + a + " a " + b + ")."); return n };
  /* reparte un total entero según pesos; el resto va a los mayores restos, así la suma es exacta */
  function apportion(total, weights) {
    const sum = weights.reduce((a, b) => a + b, 0), big = BigInt(total), bs = BigInt(sum);
    const parts = weights.map((x, i) => { const p = big * BigInt(x); return { i, q: Number(p / bs), r: Number(p % bs) } });
    let left = total - parts.reduce((a, p) => a + p.q, 0);
    parts.slice().sort((a, b) => b.r - a.r || a.i - b.i).forEach(p => { if (left > 0) { p.q++; left-- } });
    return parts.map(p => p.q);
  }

  /* ---------- partes ---------- */
  const party = (m, id) => m.parties.find(p => p.id === id) || null;
  const partners = m => m.parties.filter(p => p.kind === "socio" && p.active);
  const partyName = (m, id) => id === GROUP ? "Socios/as en partes iguales" : (party(m, id) || { name: "(parte eliminada)" }).name;
  /* una parte solo puede recibir pagos con acuerdo firmado, datos fiscales y cuenta verificados */
  const missing = p => !p ? ["parte inexistente"] : p.id === H3L ? [] : [[p.signed, "acuerdo firmado"], [p.tax, "datos fiscales"], [p.account, "cuenta de cobro"]].filter(x => !x[0]).map(x => x[1]);
  const checks = d => ({ contract: String(d.contract || "").trim().slice(0, 80), signed: !!d.signed, tax: !!d.tax, account: !!d.account });
  function inUse(m, id) {
    const sets = [m.base, ...Object.values(m.rules)];
    return sets.some(r => r.lines.some(l => l.party === id));
  }
  function saveParty(d) {
    const m = money(), name = String(d.name || "").trim().slice(0, 80);
    if (!name) fail("Falta el nombre.");
    if (m.parties.some(p => p.id !== d.id && p.name.toLowerCase() === name.toLowerCase())) fail("Ya existe una parte con ese nombre.");
    if (d.id) {
      const p = party(m, d.id); if (!p) fail("Parte inexistente.");
      p.name = name; if (p.id !== H3L) { if (!KINDS[d.kind] || d.kind === "empresa") fail("Elija el tipo."); p.kind = d.kind; Object.assign(p, checks(d)) }
      commit("Cobros: parte editada", name);
    } else {
      if (!KINDS[d.kind] || d.kind === "empresa") fail("Elija el tipo.");
      m.parties.push(Object.assign({ id: newId("b"), name, kind: d.kind, active: true }, checks(d))); commit("Cobros: parte agregada", name);
    }
  }
  function setPartyActive(id, on) {
    const m = money(), p = party(m, id); if (!p || id === H3L) fail("H3L Global Energy no se puede desactivar.");
    if (!on && inUse(m, id)) fail("Está en una regla de reparto: cambie esa regla antes de desactivarla.");
    if (!on && p.kind === "socio" && partners(m).length === 1 && inUse(m, GROUP)) fail("Es la última parte del grupo de socios usado en una regla.");
    p.active = !!on; commit(on ? "Cobros: parte activada" : "Cobros: parte desactivada", p.name);
  }

  /* ---------- reglas ---------- */
  function cleanLines(m, list) {
    const out = (list || []).filter(l => l && (l.party || String(l.pct || "").trim())).map(l => {
      if (l.party !== GROUP) { const p = party(m, l.party); if (!p) fail("Elija quién cobra en cada línea."); if (!p.active) fail(p.name + " está desactivada.") }
      else if (!partners(m).length) fail("No hay socios activos.");
      const b = bps(l.pct); if (!b) fail("Cada línea debe tener un porcentaje mayor que 0.");
      return line(l.party, b, String(l.role || "").trim().slice(0, 60));
    });
    if (!out.length) fail("Agregue al menos una línea de reparto.");
    const total = out.reduce((a, l) => a + l.bps, 0);
    if (total !== 10000) fail("Los porcentajes deben sumar 100 %. Ahora suman " + (total / 100).toLocaleString("es-AR") + " %.");
    return out;
  }
  const ruleOf = (m, pid) => m.rules[pid] || null;
  const effective = (m, pid) => m.rules[pid] || { lines: m.base.lines, ver: m.base.ver || 1, base: true };
  /* condiciones propias de cada curso o producto; vacío = usa el valor general */
  function termsOf(m, d) {
    const blank = v => !String(v == null ? "" : v).trim();
    let price = null;
    if (!blank(d.price)) { const c = cents(d.price, "el precio"); if (!CURS.includes(d.cur)) fail("Elija la moneda."); price = { amount: c, cur: d.cur } }
    const methods = (d.methods || []).filter(id => m.methods.some(x => x.id === id));
    return { price, methods, reserve: blank(d.reserve) ? null : bps(d.reserve, "La reserva"), days: blank(d.days) ? null : intIn(d.days, 0, 365, "el plazo de la reserva"),
      maxDisc: blank(d.maxDisc) ? null : bps(d.maxDisc, "El descuento máximo"), agreement: String(d.agreement || "").trim().slice(0, 80) };
  }
  const NOTERMS = () => ({ price: null, methods: [], reserve: null, days: null, maxDisc: null, agreement: "" });
  function setBase(lines) { const m = money(); m.base = { lines: cleanLines(m, lines), ver: (m.base.ver || 1) + 1 }; commit("Cobros: reparto general", describe(m, m.base.lines)) }
  /* asigna el mismo reparto a uno o varios productos; sin "d" conserva las condiciones de cada uno. Las versiones anteriores quedan en el historial. */
  function setRule(pids, lines, d) {
    const m = money(), ids = [...new Set(pids)]; if (!ids.length) fail("Elija al menos un curso o producto.");
    const l = cleanLines(m, lines), terms = d ? termsOf(m, d) : null;
    ids.forEach(id => {
      const old = m.rules[id], history = old ? [...(old.history || []), { ver: old.ver, date: old.updated, lines: old.lines, agreement: old.agreement }].slice(-20) : [];
      const keep = NOTERMS(); if (old) Object.keys(keep).forEach(k => { keep[k] = old[k] });
      m.rules[id] = Object.assign(keep, terms || {}, { lines: clone(l), ver: old ? old.ver + 1 : 1 + ((m.retired || {})[id] || 0), updated: L().today(), history });
    });
    commit("Cobros: regla de reparto", (ids.length === 1 ? ids[0] : ids.length + " productos") + " · " + describe(m, l));
  }
  /* condiciones efectivas de un curso o producto */
  function terms(m, pid) {
    const r = m.rules[pid] || NOTERMS(), p = m.params;
    return { price: r.price, methods: m.methods.filter(x => x.active && (!r.methods.length || r.methods.includes(x.id))), reserve: r.reserve == null ? p.reserve : r.reserve, days: r.days == null ? p.days : r.days, maxDisc: r.maxDisc == null ? p.maxDisc : r.maxDisc, agreement: r.agreement };
  }
  /* controles de buenas prácticas por curso o producto */
  function warnings(m, pid) {
    const r = m.rules[pid], e = effective(m, pid), t = terms(m, pid), out = [];
    const ids = [...new Set(e.lines.flatMap(l => l.party === GROUP ? partners(m).map(p => p.id) : [l.party]))];
    ids.forEach(id => { const p = party(m, id), x = missing(p); if (x.length) out.push((p ? p.name : id) + ": falta " + x.join(", ")) });
    if (r && !t.agreement && ids.some(id => id !== H3L)) out.push("Sin referencia del acuerdo");
    if (r && !t.price) out.push("Sin precio de lista");
    if (!t.methods.length) out.push("Sin medios de pago disponibles");
    return out;
  }
  function clearRule(pid) { const m = money(); if (m.rules[pid]) (m.retired = m.retired || {})[pid] = m.rules[pid].ver; delete m.rules[pid]; commit("Cobros: regla quitada", pid) }
  const describe = (m, lines) => lines.map(l => partyName(m, l.party) + " " + (l.bps / 100).toLocaleString("es-AR") + "\u00a0%").join(" · ");
  function addProduct(name) {
    const m = money(), n = String(name || "").trim().slice(0, 100); if (!n) fail("Falta el nombre del producto.");
    if (m.products.some(p => p.name.toLowerCase() === n.toLowerCase())) fail("Ya existe ese producto.");
    const id = newId("prod-"); m.products.push({ id, name: n }); commit("Cobros: producto agregado", n); return id;
  }
  function delProduct(id) { const m = money(), p = m.products.find(x => x.id === id); if (!p) return; m.products = m.products.filter(x => x !== p); delete m.rules[id]; commit("Cobros: producto quitado", p.name) }

  /* ---------- medios y parámetros ---------- */
  function saveMethod(d) {
    const m = money(), name = String(d.name || "").trim().slice(0, 80); if (!name) fail("Falta el nombre del medio de pago.");
    if (!ROUTES[d.route]) fail("Elija cómo se reparte."); if (!CURS.includes(d.cur)) fail("Elija la moneda del cargo fijo.");
    const x = { name, pct: bps(d.pct, "La comisión"), fixed: cents(d.fixed || 0, "el cargo fijo"), cur: d.cur, route: d.route, active: !!d.active, note: String(d.note || "").trim().slice(0, 200) };
    if (d.id) { const o = m.methods.find(y => y.id === d.id); if (!o) fail("Medio inexistente."); Object.assign(o, x) } else m.methods.push(Object.assign({ id: newId("m") }, x));
    commit("Cobros: medio de pago", name);
  }
  function setParams(d) {
    const m = money();
    m.params = { maxDisc: bps(d.maxDisc || 0, "El descuento máximo"), iva: bps(d.iva, "El IVA"), included: d.included === "1", other: bps(d.other || 0, "Otras retenciones"), reserve: bps(d.reserve, "La reserva"), days: intIn(d.days, 0, 365, "el plazo de la reserva") };
    commit("Cobros: parámetros", "IVA " + m.params.iva / 100 + " % · reserva " + m.params.reserve / 100 + " % a " + m.params.days + " días");
  }

  /* ---------- cálculo (función pura) ---------- */
  function calc(m, o) {
    const method = m.methods.find(x => x.id === o.method); if (!method) fail("Elija el medio de pago.");
    if (!CURS.includes(o.cur)) fail("Elija la moneda.");
    const list = cents(o.price, "el precio"); if (!list) fail("El precio debe ser mayor que 0.");
    const t = terms(m, o.product);
    if (!t.methods.some(x => x.id === method.id)) fail("Ese medio de pago no está habilitado para este curso o producto.");
    const disc = bps(o.discount || 0, "El descuento"); if (disc > t.maxDisc) fail("El descuento supera el máximo permitido (" + (t.maxDisc / 100).toLocaleString("es-AR") + " %).");
    const price = list - Math.round(list * disc / 10000); if (!price) fail("El precio final debe ser mayor que 0.");
    const p = m.params, rate = o.export ? 0 : p.iva;
    const gross = p.included ? price : price + Math.round(price * rate / 10000);
    const net = p.included ? Math.round(price * 10000 / (10000 + rate)) : price;
    const iva = gross - net;
    if (method.fixed && method.cur !== o.cur) fail("Ese medio tiene un cargo fijo en " + method.cur + ": use esa moneda.");
    const fee = Math.round(gross * method.pct / 10000) + method.fixed;
    const other = Math.round(gross * p.other / 10000);
    const base = net - fee - other;
    if (base <= 0) fail("Las comisiones y retenciones superan el importe neto.");
    const rule = effective(m, o.product);
    const amounts = apportion(base, rule.lines.map(l => l.bps));
    const shares = [];
    rule.lines.forEach((l, i) => {
      if (l.party === GROUP) {
        const g = partners(m); if (!g.length) fail("No hay socios activos.");
        apportion(amounts[i], g.map(() => 1)).forEach((a, k) => shares.push({ party: g[k].id, name: g[k].name, kind: g[k].kind, role: l.role || "Grupo de socios", pct: l.bps / g.length, amount: a }));
      } else {
        const x = party(m, l.party); if (!x || !x.active) fail("La regla incluye una parte inexistente o desactivada.");
        shares.push({ party: x.id, name: x.name, kind: x.kind, role: l.role, pct: l.bps, amount: amounts[i] });
      }
    });
    shares.forEach(s => { s.reserve = Math.round(s.amount * t.reserve / 10000); s.now = s.amount - s.reserve });
    return { cur: o.cur, discount: disc, agreement: t.agreement, gross, net, iva, fee, other, base, shares, ruleVer: rule.ver, general: !!rule.base, method: method.name, route: method.route, reservePct: t.reserve, days: t.days, export: !!o.export };
  }
  const addDays = (iso, n) => { const [y, m, d] = iso.split("-").map(Number), t = new Date(y, m - 1, d + n); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0") };

  /* ---------- ventas simuladas: cada una guarda una copia fija del cálculo ---------- */
  function sell(o, productName) {
    const m = money(), r = calc(m, o), today = L().today();
    m.seq += 1;
    const sale = Object.assign({ id: "VS-" + String(m.sales.length + 1).padStart(4, "0"), date: today, release: addDays(today, r.days), product: o.product, productName: String(productName || o.product).slice(0, 140), client: String(o.client || "").trim().slice(0, 80), reversed: null }, r);
    m.sales.push(sale); commit("Cobros: venta simulada", sale.id + " · " + sale.cur + " " + sale.gross / 100); return sale;
  }
  function reverse(id, why) {
    const m = money(), s = m.sales.find(x => x.id === id); if (!s || s.reversed) fail("Esa venta no se puede devolver.");
    s.reversed = { date: L().today(), why: String(why || "").trim().slice(0, 200) }; commit("Cobros: devolución simulada", id);
  }
  /* una parte en una venta: liberado a su favor, retenido en reserva y entregado por la pasarela al cobrar */
  function state(s, sh, today) {
    const free = today >= s.release;
    return { avail: s.reversed ? 0 : free ? sh.amount : sh.now, held: s.reversed || free ? 0 : sh.reserve, auto: s.route === "split" ? sh.now : 0 };
  }
  /* saldo por parte y moneda. "pending" positivo: falta pagarle; negativo: cobró de más (devoluciones) y se compensa */
  function balances(m, today) {
    const out = {};
    const row = (cur, id, name) => out[cur + "|" + id] || (out[cur + "|" + id] = { cur, party: id, name: party(m, id) ? party(m, id).name : name, total: 0, avail: 0, held: 0, auto: 0, paid: 0, pending: 0 });
    m.sales.forEach(s => s.shares.forEach(sh => {
      const r = row(s.cur, sh.party, sh.name), x = state(s, sh, today); if (!s.reversed) r.total += sh.amount; r.avail += x.avail; r.held += x.held; r.auto += x.auto;
    }));
    m.payouts.forEach(p => { row(p.cur, p.party, p.name).paid += p.amount });
    Object.values(out).forEach(r => { r.pending = r.avail - r.auto - r.paid });
    return Object.values(out).sort((a, b) => a.cur.localeCompare(b.cur) || b.total - a.total);
  }
  /* constancia de un pago hecho por fuera del campus */
  function payout(d) {
    const m = money(), p = party(m, d.party); if (!p) fail("Parte inexistente.");
    const x = missing(p); if (x.length) fail("No se puede pagar a " + p.name + ": falta " + x.join(", ") + ".");
    const b = balances(m, L().today()).find(r => r.party === d.party && r.cur === d.cur), amount = cents(d.amount, "el importe"), ref = String(d.ref || "").trim().slice(0, 60);
    if (!b || b.pending <= 0) fail("No hay saldo pendiente de pago.");
    if (!amount || amount > b.pending) fail("El importe debe ser mayor que 0 y no superar el saldo pendiente.");
    if (!ref) fail("Indique la referencia del comprobante.");
    if (m.payouts.some(y => y.party === p.id && y.ref.toLowerCase() === ref.toLowerCase())) fail("Esa referencia ya está registrada para esta parte.");
    m.payouts.push({ id: "PG-" + String(m.payouts.length + 1).padStart(4, "0"), date: L().today(), party: p.id, name: p.name, cur: d.cur, amount, ref });
    commit("Cobros: pago registrado", p.name + " · " + d.cur + " " + amount / 100 + " · " + ref);
  }
  function clearSales() { const m = money(); m.sales = []; m.payouts = []; commit("Cobros: ventas y pagos simulados borrados", "") }
  function restore() { admin(); L().cfg().money = defaults(); commit("Cobros: valores iniciales restablecidos", "") }

  w.H3LPay = { H3L, GROUP, CHOOSE, KINDS, ROUTES, CURS, defaults, money, num, apportion, partyName, partners, missing, terms, warnings, ruleOf, effective, describe, calc, state, balances,
    saveParty, setPartyActive, setBase, setRule, clearRule, addProduct, delProduct, saveMethod, setParams, sell, reverse, payout, clearSales, restore };
})(window);
