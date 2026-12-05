"use strict";
/* Campus Virtual H3L · panel "Cobros y reparto" (solo administrador). Autor: Leandro Collell.
   Usa las utilidades de campus.js y admin.js en tiempo de ejecución; todos los cambios pasan por H3LPay. */
const COBROS = (() => {
  const P = () => H3LPay;
  const S = { tab: "prod", edit: null, lines: [], pick: [], t: {}, pay: null, q: "", party: null, method: null, sim: { product: "", method: "transf", price: "121000", cur: "ARS", discount: "", export: false, client: "" }, armed: null };
  const TABS = [["prod", "Productos y reparto"], ["par", "Quién cobra"], ["med", "Medios e impuestos"], ["ven", "Simulador y ventas"], ["pag", "Pagos a cada parte"]];
  const fmt = (c, cur) => cur + " " + (c / 100).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pc = b => (b / 100).toLocaleString("es-AR", { maximumFractionDigits: 2 }) + " %";
  const plain = b => String(b / 100).replace(".", ",");
  const dmy = s => s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4);
  const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? "selected" : ""}>${esc(t)}</option>`;
  const pill = (t, k) => `<span class="pill ${k}">${esc(t)}</span>`;
  const inp = (label, name, value, extra) => `<label>${label}<input name="${name}" value="${esc(value == null ? "" : value)}" ${extra || ""}></label>`;
  const sel = (label, name, options, extra) => `<label>${label}<select class="in" name="${name}" ${extra || ""}>${options}</select></label>`;
  const items = m => [
    { id: H3LA.INTERNA, name: "Capacitación Interna H3L (CBAM)", type: "Curso" },
    ...CAT.courses.map(c => ({ id: c.id, name: c.title, type: "Curso" })),
    ...m.products.map(p => ({ id: p.id, name: p.name, type: "Producto" }))
  ];
  const itemName = (m, id) => (items(m).find(x => x.id === id) || { name: id }).name;

  /* ---------- editor de líneas de reparto ---------- */
  function partyOptions(m, v) {
    return opt("", "Elegir…", v) + m.parties.filter(p => p.active || p.id === v).map(p => opt(p.id, p.name + " · " + P().KINDS[p.kind], v)).join("") + (P().partners(m).length ? opt(P().GROUP, "Todos los socios/as, en partes iguales", v) : "");
  }
  const total = () => S.lines.reduce((a, l) => a + Math.round((P().num(l.pct) || 0) * 100), 0);
  const totalTxt = () => { const t = total(); return `<span class="pill ${t === 10000 ? "p-ok" : "p-off"}">Suma ${pc(t)}${t === 10000 ? "" : " · debe ser 100 %"}</span>` };
  function linesEditor(m) {
    return `<div class="lines">${S.lines.map((l, i) => `<div class="ln">
      <label>Quién cobra<select class="in" data-mnl="party" data-i="${i}">${partyOptions(m, l.party)}</select></label>
      <label>Porcentaje<input inputmode="decimal" data-mnl="pct" data-i="${i}" value="${esc(l.pct)}"></label>
      <label>Concepto<input maxlength="60" data-mnl="role" data-i="${i}" value="${esc(l.role)}"></label>
      <button type="button" class="btn g" data-mn="delline" data-v="${i}" aria-label="Quitar línea ${i + 1}">Quitar</button></div>`).join("")}</div>
    <p><button type="button" class="btn g" data-mn="addline">Agregar línea</button> <span id="mntotal">${totalTxt()}</span></p>`;
  }
  const toEdit = (m, lines) => lines.map(l => ({ party: l.party === P().CHOOSE ? "" : l.party, pct: plain(l.bps), role: l.role }));
  function termsForm(m) {
    const t = S.t, p = m.params;
    return `<fieldset><legend>Condiciones de cobro de este curso o producto</legend>
    <div class="f3">${inp("Precio de lista", "price", t.price, 'inputmode="decimal" data-mns="price"')}${sel("Moneda", "cur", P().CURS.map(c => opt(c, c, t.cur)).join(""), 'data-mns="cur"')}${inp("Descuento máximo (%)", "maxDisc", t.maxDisc, `inputmode="decimal" data-mns="maxDisc" placeholder="General: ${plain(p.maxDisc)}"`)}${inp("Reserva (%)", "reserve", t.reserve, `inputmode="decimal" data-mns="reserve" placeholder="General: ${plain(p.reserve)}"`)}${inp("Plazo de la reserva (días)", "days", t.days, `inputmode="numeric" data-mns="days" placeholder="General: ${p.days}"`)}${inp("Referencia del acuerdo", "agreement", t.agreement, 'maxlength="80" data-mns="agreement"')}</div>
    <p class="mu sm" style="margin:0 0 4px">Medios de pago habilitados (sin marcar ninguno: todos los activos)</p>${m.methods.filter(x => x.active).map(x => `<label class="ckl in"><input type="checkbox" data-mnm="${x.id}" ${t.methods.includes(x.id) ? "checked" : ""}> ${esc(x.name)}</label>`).join("")}</fieldset>`;
  }
  function history(m) {
    const r = P().ruleOf(m, S.edit); if (!r || !r.history.length) return "";
    return `<details><summary>Versiones anteriores (${r.history.length})</summary>${r.history.slice().reverse().map(h => `<p class="mu sm">Versión ${h.ver} · ${dmy(h.date)} · ${esc(P().describe(m, h.lines))}${h.agreement ? " · " + esc(h.agreement) : ""}</p>`).join("")}</details>`;
  }
  function editor(m) {
    if (!S.edit) return "";
    const base = S.edit === "base", bulk = S.edit === "bulk", one = !base && !bulk;
    const title = base ? "Reparto general (para todo lo que no tenga regla propia)" : bulk ? "Asignar el mismo reparto a " + S.pick.length + " elementos" : itemName(m, S.edit);
    return `<form class="card frm" data-mnf="rule" id="mnedit"><h3>${esc(title)}</h3>
    ${bulk ? `<p class="mu sm">${S.pick.map(id => esc(itemName(m, id))).join("; ")}</p>` : ""}
    ${sel("Partir de un modelo", "tpl", opt("", "Sin cambios", "") + m.templates.map(t => opt(t.id, t.name, "")).join(""), 'data-mnc="tpl"')}
    ${linesEditor(m)}
    ${one ? termsForm(m) : ""}
    ${S.lines.some(l => l.party === P().GROUP || (m.parties.find(p => p.id === l.party) || {}).kind === "socio") ? `<p class="mu sm">Hay socios/as cobrando directamente. Se recomienda confirmar con el contador cómo lo facturan o si conviene que cobren a través de la empresa.</p>` : ""}
    <p><button class="btn" type="submit">Guardar reparto</button> <button type="button" class="btn g" data-mn="cancel">Cancelar</button>
    ${one && P().ruleOf(m, S.edit) ? ` <button type="button" class="btn g danger" data-mn="clearrule" data-v="${esc(S.edit)}">Volver al reparto general</button>` : ""}</p>${one ? history(m) : ""}</form>`;
  }

  /* ---------- Productos ---------- */
  function rows(m) {
    const q = norm(S.q.trim());
    return items(m).filter(x => !q || norm(x.name + " " + P().describe(m, P().effective(m, x.id).lines)).includes(q)).map(x => {
      const r = P().ruleOf(m, x.id), e = P().effective(m, x.id), w = P().warnings(m, x.id);
      return `<tr><td><input type="checkbox" data-mnc="pick" value="${esc(x.id)}" ${S.pick.includes(x.id) ? "checked" : ""} aria-label="Elegir ${esc(x.name)}"></td>
      <td class="wrap"><b>${esc(x.name)}</b><small>${x.type}${r ? " · versión " + r.ver : ""}</small></td><td class="wrap">${r ? "" : pill("General", "p-i") + " "}${esc(P().describe(m, e.lines))}</td>
      <td>${r && r.price ? fmt(r.price.amount, r.price.cur) : "—"}</td><td class="wrap">${w.length ? pill(w.length === 1 ? "1 pendiente" : w.length + " pendientes", "p-sch") + `<small>${w.map(esc).join("<br>")}</small>` : pill("Completo", "p-ok")}</td><td class="acts"><button class="btn g" data-mn="edit" data-v="${esc(x.id)}">Configurar</button>${x.type === "Producto" ? `<button class="btn g danger" data-mn="delprod" data-v="${esc(x.id)}">${S.armed === "delprod" + x.id ? "Confirmar" : "Eliminar"}</button>` : ""}</td></tr>`;
    }).join("");
  }
  function prod(m) {
    return `<div class="card"><b>Reparto general</b><p class="mu sm" style="margin:4px 0 10px">${esc(P().describe(m, m.base.lines))}</p><button class="btn g" data-mn="edit" data-v="base">Cambiar reparto general</button></div>
    ${editor(m)}
    <div class="bar"><input type="search" id="mnq" placeholder="Buscar curso, producto o quién cobra" value="${esc(S.q)}" aria-label="Buscar"><button class="btn" data-mn="bulk" ${S.pick.length ? "" : "disabled"} id="mnbulk">Asignar a los elegidos (${S.pick.length})</button></div>
    <div class="tw"><table><thead><tr><th></th><th>Curso o producto</th><th>Quién cobra</th><th>Precio de lista</th><th>Control</th><th></th></tr></thead><tbody id="mnrows">${rows(m)}</tbody></table></div>
    <form class="card frm" data-mnf="product" style="margin-top:12px">${inp("Agregar un producto o servicio que no es un curso", "name", "", 'maxlength="100" required')}<p><button class="btn g" type="submit">Agregar</button></p></form>`;
  }

  /* ---------- Partes ---------- */
  function par(m) {
    const e = S.party ? (S.party === "new" ? { name: "", kind: "partner" } : m.parties.find(p => p.id === S.party)) : null;
    const ck = (n, t) => `<label class="ckl"><input type="checkbox" name="${n}" value="1" ${e[n] ? "checked" : ""}> ${t}</label>`;
    return `<p class="mu sm">La empresa, los socios/as, los partners y terceros que pueden cobrar. Un cambio de nombre no modifica las ventas ya registradas.</p>
    <p><button class="btn" data-mn="party" data-v="new">Agregar parte</button></p>
    ${e ? `<form class="card frm" data-mnf="party"><h3>${S.party === "new" ? "Nueva parte" : "Editar parte"}</h3><div class="f2">${inp("Nombre", "name", e.name, 'maxlength="80" required')}${e.id === P().H3L ? "" : sel("Tipo", "kind", Object.entries(P().KINDS).filter(([k]) => k !== "empresa").map(([k, v]) => opt(k, v, e.kind)).join(""))}</div>
      ${e.id === P().H3L ? "" : `<fieldset><legend>Habilitación para recibir pagos</legend>${inp("Referencia del contrato o acuerdo", "contract", e.contract || "", 'maxlength="80"')}${ck("signed", "Acuerdo firmado (porcentajes, propiedad intelectual, devoluciones y salida)")}${ck("tax", "Datos fiscales verificados")}${ck("account", "Cuenta de cobro verificada por un segundo canal")}</fieldset>`}
      <p><button class="btn" type="submit">Guardar</button> <button type="button" class="btn g" data-mn="cancel">Cancelar</button></p></form>` : ""}
    <div class="tw"><table><tr><th>Nombre</th><th>Tipo</th><th>Estado</th><th>Para recibir pagos</th><th class="n">Reglas propias</th><th></th></tr>${m.parties.map(p => `<tr class="${p.active ? "" : "dim"}"><td class="wrap"><b>${esc(p.name)}</b></td><td>${P().KINDS[p.kind]}</td><td>${p.active ? pill("Activa", "p-ok") : pill("Desactivada", "p-off")}</td><td class="wrap">${P().missing(p).length ? pill("Pendiente", "p-sch") + `<small>Falta ${P().missing(p).join(", ")}</small>` : pill("Habilitada", "p-ok")}</td>
      <td class="n">${Object.values(m.rules).filter(r => r.lines.some(l => l.party === p.id)).length}</td><td class="acts"><button class="btn g" data-mn="party" data-v="${p.id}">Editar</button>${p.id === P().H3L ? "" : `<button class="btn g" data-mn="pactive" data-v="${p.id}">${p.active ? "Desactivar" : "Activar"}</button>`}</td></tr>`).join("")}</table></div>`;
  }

  /* ---------- Medios e impuestos ---------- */
  function med(m) {
    const p = m.params, e = S.method ? (S.method === "new" ? { name: "", pct: 0, fixed: 0, cur: "ARS", route: "split", active: true, note: "" } : m.methods.find(x => x.id === S.method)) : null;
    return `<h2>Impuestos y reserva para devoluciones</h2>
    <form class="card frm" data-mnf="params"><div class="f3">${inp("IVA (%)", "iva", plain(p.iva), 'inputmode="decimal" required')}${sel("El precio de venta", "included", opt("1", "Ya incluye IVA", p.included ? "1" : "0") + opt("0", "No incluye IVA", p.included ? "1" : "0"))}${inp("Otras retenciones estimadas (%)", "other", plain(p.other), 'inputmode="decimal"')}${inp("Reserva retenida (%)", "reserve", plain(p.reserve), 'inputmode="decimal" required')}${inp("Plazo de la reserva (días)", "days", p.days, 'type="number" min="0" max="365" required')}${inp("Descuento máximo (%)", "maxDisc", plain(p.maxDisc), 'inputmode="decimal"')}</div>
    <p class="mu sm">Son los valores generales: cada curso o producto puede tener los suyos.</p>
    <p class="mu sm">Valores iniciales: 90 % disponible al aprobarse el cobro y 10 % a los 30 días, igual para todas las partes. Para repartir el 100 % al instante, ponga la reserva en 0. Ingresos Brutos y otras retenciones dependen de cada caso: confírmelos con el contador.</p>
    <p><button class="btn" type="submit">Guardar parámetros</button></p></form>
    <h2>Medios de pago</h2><p class="mu sm" style="margin-top:-6px">Comisiones sin IVA, de referencia a diciembre de 2026: confirme su tarifa con cada proveedor.</p>
    <p><button class="btn" data-mn="method" data-v="new">Agregar medio de pago</button></p>
    ${e ? `<form class="card frm" data-mnf="method"><h3>${S.method === "new" ? "Nuevo medio de pago" : "Editar medio de pago"}</h3><div class="f3">${inp("Nombre", "name", e.name, 'maxlength="80" required')}${inp("Comisión (%)", "pct", plain(e.pct), 'inputmode="decimal" required')}${inp("Cargo fijo por venta", "fixed", plain(e.fixed), 'inputmode="decimal"')}${sel("Moneda del cargo fijo", "cur", P().CURS.map(c => opt(c, c, e.cur)).join(""))}${sel("Cómo se reparte", "route", Object.entries(P().ROUTES).map(([k, v]) => opt(k, v, e.route)).join(""))}</div>
      ${inp("Nota", "note", e.note, 'maxlength="200"')}<label class="ckl"><input type="checkbox" name="active" value="1" ${e.active ? "checked" : ""}> Disponible para vender</label>
      <p><button class="btn" type="submit">Guardar medio</button> <button type="button" class="btn g" data-mn="cancel">Cancelar</button></p></form>` : ""}
    <div class="tw"><table><tr><th>Medio</th><th>Comisión</th><th>Reparto</th><th>Estado</th><th></th></tr>${m.methods.map(x => `<tr class="${x.active ? "" : "dim"}"><td class="wrap"><b>${esc(x.name)}</b><small>${esc(x.note)}</small></td><td>${pc(x.pct)}${x.fixed ? " + " + fmt(x.fixed, x.cur) : ""}</td><td>${P().ROUTES[x.route]}</td><td>${x.active ? pill("Activo", "p-ok") : pill("Inactivo", "p-off")}</td><td class="acts"><button class="btn g" data-mn="method" data-v="${x.id}">Editar</button></td></tr>`).join("")}</table></div>
    <h2>Precio de la suscripción particular</h2><div class="card"><p class="mu sm" style="margin-top:0">Se define en Configuración.</p><button class="btn g" data-act="go" data-v="a_cfg">Ir a Configuración</button></div>
    <h2>Valores iniciales</h2><div class="card"><p class="mu sm" style="margin-top:0">Restablece partes, reglas, medios, parámetros y borra las ventas simuladas.</p><button class="btn g danger" data-mn="restore">${S.armed === "restore" ? "Confirmar restablecimiento" : "Restablecer cobros y reparto"}</button></div>`;
  }

  /* ---------- Simulador y ventas ---------- */
  function result(m) {
    const o = S.sim; let r;
    try { r = P().calc(m, o) } catch (e) { return `<div class="card alert">${esc(e.message)}</div>` }
    const k = [["Cliente paga", r.gross], ["IVA", r.iva], ["Comisión del medio", r.fee], ...(r.other ? [["Otras retenciones", r.other]] : []), ["Base a repartir", r.base]];
    return `<div class="kpis">${k.map(([t, v]) => `<div class="kpi"><b class="amt">${fmt(v, r.cur)}</b><small>${t}</small></div>`).join("")}</div>
    <div class="tw"><table><tr><th>Quién cobra</th><th>Concepto</th><th>%</th><th>Le corresponde</th><th>Disponible al cobrar</th><th>En reserva (${r.days} días)</th></tr>${r.shares.map(s => `<tr><td class="wrap"><b>${esc(s.name)}</b></td><td>${esc(s.role || "—")}</td><td>${pc(s.pct)}</td><td><b>${fmt(s.amount, r.cur)}</b></td><td>${fmt(s.now, r.cur)}</td><td>${fmt(s.reserve, r.cur)}</td></tr>`).join("")}</table></div>
    <p class="mu sm">${r.general ? "Usa el reparto general." : "Usa la regla propia, versión " + r.ruleVer + "."} ${esc(P().ROUTES[r.route])}. “Disponible” depende además del plazo que fije el proveedor.</p>`;
  }
  function ven(m) {
    const o = S.sim, list = items(m);
    if (!list.some(x => x.id === o.product)) o.product = list[0].id;
    const meth = P().terms(m, o.product).methods;
    if (!meth.some(x => x.id === o.method)) o.method = meth.length ? meth[0].id : "";
    const today = H3LA.today(), sales = m.sales.slice().reverse();
    return `<form class="card frm" data-mnf="sale"><h3>Simular una venta</h3><div class="f3">
    ${sel("Curso o producto", "product", list.map(x => opt(x.id, x.name, o.product)).join(""), 'data-mnc="sim"')}
    ${sel("Medio de pago", "method", meth.map(x => opt(x.id, x.name, o.method)).join(""), 'data-mnc="sim"')}
    ${inp("Precio", "price", o.price, 'inputmode="decimal" data-mni="sim" required')}
    ${sel("Moneda", "cur", P().CURS.map(c => opt(c, c, o.cur)).join(""), 'data-mnc="sim"')}
    ${inp("Descuento o cupón (%)", "discount", o.discount, 'inputmode="decimal" data-mni="sim"')}${inp("Referencia del cliente (opcional)", "client", o.client, 'maxlength="80" data-mni="sim"')}</div>
    <label class="ckl"><input type="checkbox" name="export" data-mnc="sim" ${o.export ? "checked" : ""}> Venta al exterior (sin IVA)</label>
    <div id="mnres">${result(m)}</div><p><button class="btn" type="submit">Registrar venta simulada</button></p></form>
    ${sales.length ? "" : `<div class="empty">Todavía no hay ventas simuladas.</div>`}
    ${sales.length ? `<h2>Ventas simuladas</h2><div class="bar"><button class="btn g" data-mn="xlsx">Descargar Excel</button><button class="btn g danger" data-mn="clearsales">${S.armed === "clearsales" ? "Confirmar borrado" : "Borrar ventas y pagos simulados"}</button></div>
    <div class="tw"><table><tr><th>N.º</th><th>Fecha</th><th>Curso o producto</th><th>Total</th><th>Reparto</th><th>Estado</th><th></th></tr>${sales.map(s => `<tr><td>${s.id}</td><td>${dmy(s.date)}</td><td class="wrap">${esc(s.productName)}<small>${esc(s.method)}${s.client ? " · " + esc(s.client) : ""}</small></td><td>${fmt(s.gross, s.cur)}</td><td class="wrap">${s.shares.map(x => esc(x.name) + " " + fmt(x.amount, s.cur)).join("<br>")}</td>
      <td>${s.reversed ? pill("Devuelta " + dmy(s.reversed.date), "p-off") : today >= s.release ? pill("Liberada", "p-ok") : pill("Reserva hasta " + dmy(s.release), "p-sch")}</td><td class="acts">${s.reversed ? "" : `<button class="btn g" data-mn="reverse" data-v="${s.id}">${S.armed === "reverse" + s.id ? "Confirmar" : "Devolver"}</button>`}</td></tr>`).join("")}</table></div>` : ""}`;
  }
  /* ---------- Pagos a cada parte ---------- */
  function pag(m) {
    const bal = P().balances(m, H3LA.today()), f = S.pay ? bal.find(b => b.cur + "|" + b.party === S.pay) : null;
    return `<p class="mu sm">Con reparto en la pasarela, la parte disponible llega sola a cada cuenta. En los demás medios, y al liberarse la reserva, registre aquí cada pago con su comprobante. Las devoluciones se compensan con los próximos pagos.</p>
    ${f && f.pending > 0 ? `<form class="card frm" data-mnf="payout"><h3>Registrar pago a ${esc(f.name)}</h3><div class="f2">${inp("Importe (" + f.cur + ")", "amount", plain(f.pending), 'inputmode="decimal" required')}${inp("Referencia del comprobante", "ref", "", 'maxlength="60" required')}</div><p><button class="btn" type="submit">Registrar pago</button> <button type="button" class="btn g" data-mn="cancel">Cancelar</button></p></form>` : ""}
    ${bal.length ? `<div class="tw"><table><tr><th>Quién</th><th>Ventas vigentes</th><th>Entregado por la pasarela</th><th>Pagos registrados</th><th>En reserva</th><th>Saldo pendiente</th><th></th></tr>${bal.map(b => { const x = P().missing(m.parties.find(p => p.id === b.party));
      return `<tr><td class="wrap"><b>${esc(b.name)}</b>${x.length ? `<small>Falta ${x.join(", ")}</small>` : ""}</td><td>${fmt(b.total, b.cur)}</td><td>${fmt(b.auto, b.cur)}</td><td>${fmt(b.paid, b.cur)}</td><td>${fmt(b.held, b.cur)}</td><td>${b.pending < 0 ? pill("A compensar " + fmt(-b.pending, b.cur), "p-off") : `<b>${fmt(b.pending, b.cur)}</b>`}</td><td class="acts">${b.pending > 0 ? `<button class="btn g" data-mn="pay" data-v="${b.cur}|${b.party}" ${x.length ? "disabled" : ""}>Registrar pago</button>` : ""}</td></tr>` }).join("")}</table></div>` : `<div class="empty">Todavía no hay saldos: registre una venta simulada.</div>`}
    ${m.payouts.length ? `<h2>Pagos registrados</h2><div class="tw"><table><tr><th>N.º</th><th>Fecha</th><th>Quién</th><th>Importe</th><th>Referencia</th></tr>${m.payouts.slice().reverse().map(p => `<tr><td>${p.id}</td><td>${dmy(p.date)}</td><td class="wrap">${esc(p.name)}</td><td>${fmt(p.amount, p.cur)}</td><td class="wrap">${esc(p.ref)}</td></tr>`).join("")}</table></div>` : ""}
    ${bal.length ? `<p style="margin-top:12px"><button class="btn g" data-mn="xlsx">Descargar Excel</button></p>` : ""}`;
  }
  function xlsx() {
    const m = P().money(), St = XLSXW.ST, H = l => l.map(v => ({ v, s: St.head })), today = H3LA.today();
    const det = [H(["Venta", "Fecha", "Curso o producto", "Medio", "Moneda", "Total cliente", "IVA", "Comisión", "Retenciones", "Base", "Quién cobra", "Concepto", "%", "Le corresponde", "Liberado", "En reserva", "Entregado por pasarela", "Estado"])];
    m.sales.forEach(s => s.shares.forEach((x, i) => { const st = P().state(s, x, today);
      det.push([s.id, s.date, s.productName, s.method, s.cur, ...[s.gross, s.iva, s.fee, s.other, s.base].map(v => i ? "" : v / 100), x.name, x.role, x.pct / 100, x.amount / 100, st.avail / 100, st.held / 100, st.auto / 100, s.reversed ? "Devuelta" : "Vigente"]) }));
    const bal = [H(["Quién", "Moneda", "Ventas vigentes", "Entregado por pasarela", "Pagos registrados", "En reserva", "Saldo pendiente"]), ...P().balances(m, today).map(b => [b.name, b.cur, b.total / 100, b.auto / 100, b.paid / 100, b.held / 100, b.pending / 100])];
    const pays = [H(["Pago", "Fecha", "Quién", "Moneda", "Importe", "Referencia"]), ...m.payouts.map(p => [p.id, p.date, p.name, p.cur, p.amount / 100, p.ref])];
    const url = URL.createObjectURL(new Blob([XLSXW.build({ author: "Leandro Collell", title: "Cobros y reparto (ventas simuladas)", sheets: [{ name: "Saldos", cols: [32, 10, 18, 22, 18, 16, 16], rows: bal, freeze: 1 }, { name: "Pagos", cols: [11, 12, 32, 9, 14, 30], rows: pays, freeze: 1 }, { name: "Detalle", cols: [11, 12, 40, 30, 9, 14, 12, 12, 12, 14, 28, 22, 8, 14, 14, 14, 14, 11], rows: det, freeze: 1 }] })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const a = document.createElement("a"); a.href = url; a.download = "cobros_reparto_PRIVADO_" + today + ".xlsx"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10e3); toast("Descarga solicitada: " + a.download);
  }

  function page() {
    if (!isAdm()) return "";
    const m = P().money();
    return `<h1>Cobros y reparto</h1><p class="mu">Quién cobra cada venta y en qué proporción. Solo el administrador ve esta sección.</p>
    <div class="card alert"><b>Simulación: no cobra, no transfiere ni factura</b><p class="mu sm" style="margin:4px 0 0">La configuración se guarda en este navegador. Para llevarla a otro equipo use Configuración &gt; Descargar copia. No cargue CBU, alias, CUIT ni claves.</p></div>
    <div class="tabs" role="tablist">${TABS.map(([k, v]) => `<button role="tab" aria-selected="${S.tab === k}" data-mn="tab" data-v="${k}">${v}</button>`).join("")}</div>
    ${({ prod, par, med, ven, pag })[S.tab](m)}`;
  }
  const reset = () => { S.edit = S.party = S.method = S.pay = S.armed = null; S.pick = []; S.tab = "prod" };

  /* ---------- eventos ---------- */
  const run = fn => { try { fn() } catch (e) { console.warn(e); toast(e.message || "No se pudo completar la acción.") } };
  const show = () => { render(); const f = $("#mnedit"); if (f) f.scrollIntoView({ block: "start", behavior: "smooth" }) };
  function openRule(id) {
    const m = P().money(), r = id === "base" || id === "bulk" ? null : P().ruleOf(m, id);
    S.edit = id; S.lines = toEdit(m, id === "base" || id === "bulk" ? m.base.lines : P().effective(m, id).lines);
    const n = v => v == null ? "" : plain(v);
    S.t = { price: r && r.price ? plain(r.price.amount) : "", cur: r && r.price ? r.price.cur : "ARS", maxDisc: r ? n(r.maxDisc) : "", reserve: r ? n(r.reserve) : "", days: r && r.days != null ? String(r.days) : "", agreement: r ? r.agreement : "", methods: r ? r.methods.slice() : [] };
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-mn]"); if (!b || !isAdm()) return;
    const a = b.dataset.mn, v = b.dataset.v, armed = S.armed; S.armed = null;
    run(() => {
      switch (a) {
        case "tab": S.tab = v; S.edit = S.party = S.method = S.pay = null; break;
        case "pay": S.pay = v; break;
        case "edit": openRule(v); show(); return;
        case "bulk": openRule("bulk"); show(); return;
        case "cancel": S.edit = S.party = S.method = S.pay = null; break;
        case "addline": S.lines.push({ party: "", pct: "", role: "" }); break;
        case "delline": S.lines.splice(+v, 1); break;
        case "clearrule": P().clearRule(v); S.edit = null; toast("Usa el reparto general"); break;
        case "delprod": if (armed !== "delprod" + v) { S.armed = "delprod" + v; break } P().delProduct(v); S.pick = S.pick.filter(x => x !== v); S.edit = null; break;
        case "party": S.party = v; break;
        case "pactive": P().setPartyActive(v, !P().money().parties.find(p => p.id === v).active); break;
        case "method": S.method = v; break;
        case "restore": if (armed !== "restore") { S.armed = "restore"; break } P().restore(); reset(); toast("Valores iniciales restablecidos"); break;
        case "reverse": if (armed !== "reverse" + v) { S.armed = "reverse" + v; break } P().reverse(v); toast("Devolución simulada registrada"); break;
        case "clearsales": if (armed !== "clearsales") { S.armed = "clearsales"; break } P().clearSales(); break;
        case "xlsx": xlsx(); return;
      }
      render();
    });
  });
  const readSim = f => { const d = new FormData(f); S.sim = { product: d.get("product"), method: d.get("method"), price: d.get("price"), cur: d.get("cur"), discount: d.get("discount"), client: d.get("client"), export: d.has("export") } };
  document.addEventListener("change", e => {
    const t = e.target; if (!t.dataset || !isAdm()) return;
    if (t.dataset.mnl) { S.lines[+t.dataset.i][t.dataset.mnl] = t.value; if (t.dataset.mnl === "party") render(); return }
    if (t.dataset.mns) { S.t[t.dataset.mns] = t.value; return }
    if (t.dataset.mnm) { S.t.methods = S.t.methods.filter(x => x !== t.dataset.mnm).concat(t.checked ? [t.dataset.mnm] : []); return }
    const k = t.dataset.mnc; if (!k) return;
    run(() => {
      if (k === "pick") { S.pick = t.checked ? [...S.pick, t.value] : S.pick.filter(x => x !== t.value); if (S.edit === "bulk") S.edit = null }
      if (k === "tpl") { const m = P().money(), x = m.templates.find(y => y.id === t.value); if (x) S.lines = toEdit(m, x.lines) }
      if (k === "sim") {
        const f = t.form, was = S.sim.product; readSim(f);
        if (t.name === "product" && was !== t.value) { const r = P().ruleOf(P().money(), t.value); if (r && r.price) { S.sim.price = plain(r.price.amount); S.sim.cur = r.price.cur } }
        if (t.name === "method") { const x = P().money().methods.find(y => y.id === t.value); if (x && x.fixed) { S.sim.cur = x.cur; if (x.route === "externa") S.sim.export = true } }
      }
      render();
    });
  });
  document.addEventListener("input", e => {
    const t = e.target; if (!t.dataset || !isAdm()) return;
    if (t.id === "mnq") { S.q = t.value; $("#mnrows").innerHTML = rows(P().money()) }
    if (t.dataset.mnl) { S.lines[+t.dataset.i][t.dataset.mnl] = t.value; if (t.dataset.mnl === "pct") $("#mntotal").innerHTML = totalTxt() }
    if (t.dataset.mns) S.t[t.dataset.mns] = t.value;
    if (t.dataset.mni === "sim") { readSim(t.form); $("#mnres").innerHTML = result(P().money()) }
  });
  document.addEventListener("submit", e => {
    const f = e.target.closest("[data-mnf]"); if (!f) return; e.preventDefault(); if (!isAdm()) return;
    const k = f.dataset.mnf, d = {}; new FormData(f).forEach((v, n) => { d[n] = v });
    run(() => {
      if (k === "rule") {
        if (S.edit === "base") P().setBase(S.lines);
        else if (S.edit === "bulk") { P().setRule(S.pick, S.lines); S.pick = [] }
        else P().setRule([S.edit], S.lines, S.t);
        S.edit = null; toast("Reparto guardado");
      }
      if (k === "product") { openRule(P().addProduct(d.name)); toast("Producto agregado: asigne el reparto"); show(); return }
      if (k === "party") { P().saveParty(Object.assign(d, { id: S.party === "new" ? null : S.party })); S.party = null; toast("Guardado") }
      if (k === "method") { P().saveMethod(Object.assign(d, { id: S.method === "new" ? null : S.method })); S.method = null; toast("Medio guardado") }
      if (k === "params") { P().setParams(d); toast("Parámetros guardados") }
      if (k === "payout") { const [cur, party] = S.pay.split("|"); P().payout(Object.assign(d, { cur, party })); S.pay = null; toast("Pago registrado") }
      if (k === "sale") { readSim(f); const s = P().sell(S.sim, itemName(P().money(), S.sim.product)); toast("Venta " + s.id + " registrada") }
      render();
    });
  });
  return { page, reset };
})();
