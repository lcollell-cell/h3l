"use strict";
/* Campus Virtual H3L · panel "Tienda y promociones" (solo administrador). Autor: Leandro Collell.
   Edita un borrador en este navegador; se publica reemplazando nucleo/oferta.js por el archivo descargado. */
const VENTAS = (() => {
  const SH = () => window.H3LShop, P = () => window.H3LPay;
  const S = { tab: "pre", edit: null, armed: null, code: "", order: null, method: "" };
  const TABS = [["pre", "Precios y condiciones"], ["pack", "Paquetes"], ["des", "Descuentos"], ["ped", "Pedidos"], ["pub", "Publicar"]];
  const PAYS = { transfer: "Transferencia bancaria", card: "Tarjeta o QR", wallet: "Billetera virtual", intl: "Pago desde el exterior", invoice: "Factura a la organización" };
  const PLANS = { "st-ini": "Campus Inicial", "st-ins": "Campus Institucional", "st-med": "Campus a medida" };
  const dmy = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "—";
  const fmt = (c, cur) => cur + " " + (c / 100).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const per = n => (n / 100).toLocaleString("es-AR") + " %";
  const name = id => meta(id) ? meta(id).title : id;
  const inp = (label, n, v, extra) => `<label>${label}<input name="${n}" value="${esc(v ?? "")}" ${extra || ""}></label>`;
  const ck = (n, v, text, on) => `<label class="ckl in"><input type="checkbox" name="${n}" value="${esc(v)}" ${on ? "checked" : ""}> ${esc(text)}</label>`;
  const pill = (t, k) => `<span class="pill ${k}">${esc(t)}</span>`;
  const state = x => { const d = H3LA.today(); return x.active === false ? pill("Pausada", "p-off") : x.to && d > x.to ? pill("Vencida", "p-off") : x.from && d < x.from ? pill("Programada", "p-sch") : pill("Vigente", "p-ok") };
  const btn = (act, v, text, cls) => `<button type="button" class="btn ${cls ?? "g"}" data-sh="${act}" data-v="${esc(v ?? "")}">${text}</button>`;
  const armed = (act, v, text) => btn(act, v, S.armed === act + v ? "Confirmar" : text);

  function pre(o) {
    return `<form class="card frm" data-shf="prices"><h3>Precios y condiciones generales</h3>
    <div class="f3">${inp("Precio por curso", "price", o.price, 'inputmode="decimal" required')}${inp("Moneda (3 letras)", "cur", o.cur, 'maxlength="3" required')}${inp("Cursos sin cargo por compra", "free", o.free, 'type="number" min="0" max="100" required')}${inp("IVA incluido en el precio (%)", "tax", o.tax / 100, 'inputmode="decimal" required')}${inp("Validez de las propuestas (días)", "quoteDays", o.quoteDays, 'type="number" min="1" max="365" required')}</div>
    <p class="mu sm">Formas de pago que puede preferir el cliente</p>${SH().PAY.map(p => ck("pay", p, PAYS[p], o.pay.includes(p))).join("")}
    <h3>Productos especiales y campus a medida</h3>${ck("special", "1", "Ofrecer productos especiales (cotización)", o.special.active)}${ck("sites", "1", "Ofrecer campus a medida para universidades, empresas y fundaciones", o.sites.active)}
    <div class="f3">${o.sites.plans.map(p => `<div>${inp(PLANS[p.id] + ": precio «desde» (vacío = a cotizar)", "plan-" + p.id, p.price, 'inputmode="decimal"')}${ck("on", p.id, "Mostrar", p.active)}</div>`).join("")}</div>
    ${ck("confirmed", "1", "Precios y promociones aprobados por los socios (quita la leyenda «de ejemplo»)", !o.example)}
    <p><button class="btn" type="submit">Guardar</button></p></form>
    <h2>Precio por curso</h2><p class="mu sm">Vacío: usa el precio general. Se guarda al salir del campo.</p><div class="tw"><table><tr><th>Curso</th><th>Precio propio (${esc(o.cur)})</th></tr>${CAT.courses.map(c => `<tr><td class="wrap">${esc(c.title)}</td><td><input class="in" data-shp="${c.id}" aria-label="Precio de ${esc(c.title)}" value="${o.prices[c.id] ?? ""}" inputmode="decimal" placeholder="${o.price}"></td></tr>`).join("")}</table></div>`;
  }
  function packForm(o) {
    const p = S.edit === "new" ? { name: {}, courses: [], disc: 1500, from: H3LA.today(), to: "", active: true } : o.packs.find(x => x.id === S.edit);
    if (!p) return "";
    return `<form class="card frm" data-shf="pack"><h3>${S.edit === "new" ? "Nuevo paquete" : "Editar paquete"}</h3>
    <div class="f2">${[["es", "español"], ["en", "inglés"], ["fr", "francés"], ["pt", "portugués"]].map(([k, n]) => inp("Nombre en " + n, "name-" + k, p.name[k], 'maxlength="80" required')).join("")}</div>
    <div class="f3">${inp("Descuento (%)", "disc", p.disc / 100, 'inputmode="decimal" required')}${inp("Desde", "from", p.from, 'type="date"')}${inp("Hasta", "to", p.to, 'type="date" required')}</div>
    <details open><summary>Cursos del paquete</summary><div class="cks">${CAT.courses.map(c => ck("course", c.id, c.title, p.courses.includes(c.id))).join("")}</div></details>
    ${ck("active", "1", "Activo", p.active)}<p><button class="btn" type="submit">Guardar paquete</button> ${btn("cancel", "", "Cancelar")}</p></form>`;
  }
  function pack(o) {
    return `${S.edit ? packForm(o) : `<p>${btn("edit", "new", "Nuevo paquete", "")}</p>`}<div class="tw"><table><tr><th>Paquete</th><th>Descuento</th><th>Vigencia</th><th>Estado</th><th></th></tr>${o.packs.map(p => `<tr><td class="wrap"><b>${esc(p.name.es)}</b><small>${p.courses.map(c => esc(name(c))).join(" · ")}</small></td><td>${per(p.disc)}</td><td>${dmy(p.from)} a ${dmy(p.to)}</td><td>${state(p)}</td><td class="acts">${btn("edit", p.id, "Editar")} ${armed("delpack", p.id, "Quitar")}</td></tr>`).join("")}</table></div>`;
  }
  function des(o) {
    const rows = o.volume.concat([{ min: "", disc: "" }, { min: "", disc: "" }]);
    return `<p class="mu sm">Las promociones no se acumulan: el cliente recibe sola la más conveniente. Máximo 50 %. Revise que no supere el descuento máximo fijado en Cobros y reparto.</p>
    <form class="card frm" data-shf="volume"><h3>Por cantidad de cursos</h3>${rows.map(r => `<div class="f2">${inp("Desde (cursos)", "min", r.min, 'inputmode="numeric"')}${inp("Descuento (%)", "disc", r.disc === "" ? "" : r.disc / 100, 'inputmode="decimal"')}</div>`).join("")}<p><button class="btn" type="submit">Guardar escalones</button></p></form>
    <form class="card frm" data-shf="coupon"><h3>Nuevo cupón</h3><div class="f2">${inp("Código", "code", "", 'maxlength="30" required')}${inp("Descuento (%)", "disc", "", 'inputmode="decimal" required')}${inp("Desde", "from", H3LA.today(), 'type="date"')}${inp("Hasta", "to", "", 'type="date" required')}</div><p class="mu sm">Sin servidor, un cupón publicado puede leerse en el código del sitio: no lo use como beneficio reservado.</p><p><button class="btn" type="submit">Crear cupón</button></p></form>
    ${o.coupons.length ? `<div class="tw"><table><tr><th>Cupón</th><th>Descuento</th><th>Vigencia</th><th>Estado</th><th></th></tr>${o.coupons.map(c => `<tr><td><b>${esc(c.code)}</b></td><td>${per(c.disc)}</td><td>${dmy(c.from)} a ${dmy(c.to)}</td><td>${state(c)}</td><td>${armed("delcoupon", c.code, "Quitar")}</td></tr>`).join("")}</table></div>` : ""}`;
  }
  /* reconstruye el importe del pedido con la oferta vigente a su fecha */
  const requote = () => SH().quote({ courses: S.order.courses.filter(meta), coupon: S.order.coupon, date: S.order.date });
  function saleArgs(x) { return x.lines.filter(l => l.final > 0).map(l => ({ product: l.id, method: S.method, price: (l.final / 100).toFixed(2).replace(".", ","), cur: x.cur, client: S.order.ref })) }
  function orderView() {
    const x = requote(), m = P().money(), same = x.total === S.order.total && S.order.courses.every(meta);
    if (!m.methods.some(y => y.id === S.method && y.active)) S.method = m.methods.find(y => y.active)?.id || "";
    let check = "", rows = "", ok = true;
    const done = m.sales.some(s => s.client === S.order.ref);
    try { const tot = {}; saleArgs(x).forEach(a => P().calc(m, a).shares.forEach(s => { tot[s.party] = tot[s.party] || { name: s.name, v: 0 }; tot[s.party].v += s.amount })); rows = Object.values(tot).map(r => `<tr><td>${esc(r.name)}</td><td>${fmt(r.v, x.cur)}</td></tr>`).join("") } catch (e) { ok = false; check = e.message }
    return `<div class="card frm"><h3>Pedido ${esc(S.order.ref)} · ${dmy(S.order.date)}</h3>
    <p>${same ? pill("Importe verificado", "p-ok") : pill("No coincide", "p-off")} El cliente vio ${fmt(S.order.total, x.cur)}; con la oferta actual (versión ${x.ver}${x.ver !== S.order.ver ? ", el pedido usó la " + esc(S.order.ver) : ""}) son ${fmt(x.total, x.cur)}.</p>
    <div class="tw"><table><tr><th>Curso</th><th>Lista</th><th>A cobrar</th></tr>${x.lines.map(l => `<tr><td class="wrap">${esc(name(l.id))}</td><td>${fmt(l.list, x.cur)}</td><td>${l.free ? "Sin cargo" : fmt(l.final, x.cur)}</td></tr>`).join("")}</table></div>
    <p class="mu sm">Forma preferida: ${PAYS[S.order.pay]}.</p>
    <label>Medio de cobro utilizado<select class="in" data-shm="1">${m.methods.filter(y => y.active).map(y => `<option value="${y.id}" ${y.id === S.method ? "selected" : ""}>${esc(y.name)}</option>`).join("")}</select></label>
    ${ok ? `<h3>Reparto de este pedido</h3><div class="tw"><table><tr><th>Quién cobra</th><th>Le corresponde</th></tr>${rows}</table></div><p class="mu sm">Si el medio tiene un cargo fijo, aquí se calcula una vez por curso.</p>` : `<p>${pill("Revisar", "p-sch")} ${esc(check)}</p>`}
    <p>${done ? pill("Ya registrado en Cobros", "p-ok") : same && ok && x.total > 0 ? btn("register", "", S.armed === "register" ? "Confirmar: el pago está acreditado" : "Registrar venta simulada en Cobros", "") : ""} ${btn("closeorder", "", "Cerrar")}</p></div>`;
  }
  function ped() {
    let l = []; try { l = JSON.parse(localStorage.getItem("h3l_tienda_pedidos")) || [] } catch (e) { }
    return `<form class="card frm" data-shf="code"><h3>Verificar un pedido recibido por mail</h3><label>Pegue el mail o el código (empieza con H3L1.)<textarea name="code" rows="3" required>${esc(S.code)}</textarea></label><p><button class="btn" type="submit">Verificar</button></p></form>
    ${S.order ? orderView() : ""}
    <h2>Pedidos y solicitudes cargados en este navegador</h2>${l.length ? `<div class="tw"><table><tr><th>N.º</th><th>Fecha</th><th>Cliente</th><th>Detalle</th><th></th></tr>${l.slice().reverse().map(r => `<tr><td>${esc(r.ref)}</td><td>${dmy(r.date)}</td><td class="wrap">${esc(r.name)}<small>${esc(r.email)}${r.org ? " · " + esc(r.org) : ""}</small></td><td class="wrap">${r.code ? fmt(r.total, r.cur) : esc(r.detail)}</td><td>${r.code ? btn("open", r.code, "Verificar") : ""}</td></tr>`).join("")}</table></div>` : `<div class="empty">No hay pedidos en este navegador. Los de los clientes llegan por mail.</div>`}`;
  }
  function pub(o) {
    return `<div class="card"><h3>Publicar la oferta</h3><p>${SH().isDraft() ? `Hay un borrador (versión ${o.ver}, ${dmy(o.updated)}) que solo se ve en este navegador.` : `La tienda muestra la oferta publicada (versión ${o.ver}, ${dmy(o.updated)}).`}</p>
    <p class="mu sm">1. Revise la tienda (vista previa). 2. Descargue oferta.js. 3. Reemplace <b>campus/nucleo/oferta.js</b> en la rama develop y pruebe. 4. Pasa a producción solo con aprobación del dueño.</p>
    <p><a class="btn g lk" href="tienda/" target="_blank">Ver la tienda</a> ${btn("publish", "", "Descargar oferta.js", "")} ${SH().isDraft() ? armed("discard", "", "Descartar borrador") : ""}</p></div>`;
  }
  function page() {
    if (!isAdm() || !CAT) return "";
    const o = SH().offer();
    return `<h1>Tienda y promociones</h1><p class="sub">Lo que ve el cliente antes de comprar. Solo el administrador ve esta sección.</p>
    <div class="card warn"><b>No cobra ni factura</b><p class="mu sm">${o.example ? "Los precios y promociones figuran como ejemplo hasta que usted los apruebe. " : ""}Los cambios quedan en este navegador hasta publicarlos.</p></div>
    <div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" aria-selected="${S.tab === k}" data-sh="tab" data-v="${k}">${n}</button>`).join("")}</div>${({ pre, pack, des, ped, pub })[S.tab](o)}`;
  }
  function download() {
    const u = URL.createObjectURL(new Blob([SH().publishText()], { type: "text/javascript;charset=utf-8" })), a = document.createElement("a");
    a.href = u; a.download = "oferta.js"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10e3);
  }
  const redraw = () => { const y = window.scrollY; render(); window.scrollTo(0, y) };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-sh]"); if (!b || !isAdm()) return;
    const a = b.dataset.sh, v = b.dataset.v, was = S.armed; S.armed = null;
    try {
      if (a === "tab") { S.tab = v; S.edit = null }
      else if (a === "edit") S.edit = v;
      else if (a === "cancel") S.edit = null;
      else if (a === "delpack" || a === "delcoupon" || a === "discard") { if (was !== a + v) S.armed = a + v; else { a === "delpack" ? SH().delPack(v) : a === "delcoupon" ? SH().delCoupon(v) : SH().discard(); toast("Listo") } }
      else if (a === "publish") download();
      else if (a === "open") { S.code = v; S.order = SH().parse(v); window.scrollTo(0, 0); render(); return }
      else if (a === "closeorder") { S.order = null; S.code = "" }
      else if (a === "register") {
        if (was !== "register") S.armed = "register";
        else { const m = P().money(), x = requote(), args = saleArgs(x); if (m.sales.some(s => s.client === S.order.ref)) throw new Error("Ese pedido ya fue registrado."); args.forEach(z => P().calc(m, z)); args.forEach(z => P().sell(z, name(z.product))); toast("Venta registrada en Cobros") }
      }
    } catch (err) { toast(err.message) }
    redraw();
  });
  document.addEventListener("change", e => {
    const t = e.target; if (!isAdm() || !t.dataset) return;
    if (t.dataset.shm) { S.method = t.value; S.armed = null; redraw() }
    if (t.dataset.shp) { try { SH().setCoursePrice(t.dataset.shp, t.value); toast("Guardado") } catch (err) { toast(err.message) } }
  });
  document.addEventListener("submit", e => {
    const f = e.target, k = f.dataset && f.dataset.shf; if (!k) return; e.preventDefault(); if (!isAdm()) return;
    const d = new FormData(f), g = n => d.get(n) || "", all = n => d.getAll(n);
    try {
      if (k === "prices") { SH().setPrices({ price: g("price"), cur: g("cur").toUpperCase(), free: g("free"), tax: g("tax"), quoteDays: g("quoteDays"), pay: all("pay"), special: g("special"), sites: g("sites"), confirmed: g("confirmed"), plan: Object.fromEntries(SH().PLANS.map(p => [p, g("plan-" + p)])), planOn: Object.fromEntries(all("on").map(p => [p, true])) }); toast("Guardado") }
      if (k === "pack") { SH().savePack({ id: S.edit, name: { es: g("name-es"), en: g("name-en"), fr: g("name-fr"), pt: g("name-pt") }, courses: all("course"), disc: g("disc"), from: g("from"), to: g("to"), active: g("active") }); S.edit = null; toast("Paquete guardado") }
      if (k === "volume") { const m = all("min"), c = all("disc"); SH().setVolume(m.map((v, i) => ({ min: v, disc: c[i] }))); toast("Guardado") }
      if (k === "coupon") { SH().saveCoupon({ code: g("code"), disc: g("disc"), from: g("from"), to: g("to") }); toast("Cupón creado") }
      if (k === "code") { S.code = g("code"); S.order = null; S.order = SH().parse(S.code) }
    } catch (err) { toast(err.message); if (k !== "code") return }
    redraw();
  });
  return { page, reset() { S.edit = S.armed = null } };
})();
