"use strict";
/* Campus Virtual H3L · "Mi convenio" (In House) y "Mi suscripción". Autor: Leandro Collell. */
const PLAN = (() => {
  const sub = () => USER && USER.plan && !PREVIEW ? H3LA.subOf(USER.plan) : null;
  const dmy = s => s ? s.slice(8) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "—";
  const cur = (v, c) => c + " " + Number(v || 0).toLocaleString("es-AR", { maximumFractionDigits: 2 });
  const name = () => { const s = sub(); return s && s.type === "inhouse" ? "Mi convenio" : "Mi suscripción" };
  const inPool = id => { const s = sub(); return !!s && s.type === "inhouse" && ["convenio", "seleccion"].includes(s.status) && s.pool.includes(id) };
  let pick = null, armed = false;

  function next(s) {
    if (s.status === "convenio") return "Elija sus cursos y confirme el pago pactado para pedir la activación.";
    if (s.status === "seleccion") return "Falta registrar el pago pactado.";
    if (s.status === "pago") return "Recibimos el pago. El administrador debe activar el acceso.";
    if (s.status === "activa") return H3LA.live(s) ? "Su acceso está activo." : "La vigencia terminó el " + dmy(s.end) + ".";
    if (s.status === "suspendida") return "El acceso está suspendido. Consulte a su organización o escriba a info@h3lglobalenergy.com.";
    if (s.status === "cancelada") return "La suscripción fue cancelada.";
    return "La solicitud está en preparación.";
  }
  function banner() {
    const s = sub(); if (!s || (s.status === "activa" && H3LA.live(s))) return "";
    return `<div class="card next"><b>${name()}</b><p class="mu sm" style="margin:4px 0 10px">${next(s)}</p><button class="btn" data-act="go" data-v="plan">Abrir ${name().toLowerCase()}</button></div>`;
  }
  function page() {
    const s = sub(); if (!s) return `<div class="empty">Su usuario no tiene una suscripción asociada.</div>`;
    const mine = s.type === "individual" || s.type === "inhouse", choosing = s.type === "inhouse" && ["convenio", "seleccion"].includes(s.status);
    const k = H3LA.STEPS[s.type].findIndex(x => x[0] === (s.status === "suspendida" ? "activa" : s.status));
    if (!pick) pick = s.courses.slice();
    let h = `<h1>${name()}</h1><p class="mu">${esc(s.client.org || s.client.contact)} · ${s.id}</p>
    ${mine ? `<ol class="steps">${H3LA.STEPS[s.type].map(([, n], i) => `<li class="${s.status !== "cancelada" && i <= k ? "ok" : i === k + 1 ? "next" : ""}">${n}</li>`).join("")}</ol>` : ""}
    <div class="card"><b>${esc(H3LA.STATUS[s.status])}</b><p class="mu sm" style="margin:4px 0 0">${next(s)}${s.start ? " Vigencia: desde " + dmy(s.start) + (s.end ? " hasta " + dmy(s.end) : ", sin vencimiento") + "." : ""}</p></div>`;
    if (choosing) {
      h += `<h2>Elija hasta ${s.maxCourses} cursos</h2><div class="card">${s.pool.map(id => `<label class="ckl"><input type="checkbox" data-pl="pick" value="${id}" ${pick.includes(id) ? "checked" : ""}> ${esc(ADMIN.title(id))}</label>`).join("")}
      <p><button class="btn g" data-pl="save">Guardar selección</button> <span class="mu sm" id="plcount">${pick.length} de ${s.maxCourses} elegidos</span></p></div>`;
      if (s.status === "seleccion") h += `<h2>Pago pactado: ${cur(s.price.setup, s.price.cur)}</h2><div class="card"><p class="mu sm" style="margin-top:0"><b>Pago simulado.</b> No se piden datos de tarjeta ni se cobra nada. En la versión definitiva se paga en la plataforma de pago o por transferencia según el convenio.</p>
        ${s.courses.slice().sort().join() === pick.slice().sort().join() ? `<button class="btn" data-pl="pay">Registrar pago simulado</button>` : `<p class="mu sm">Guarde la selección antes de pagar.</p>`}</div>`;
    } else if (s.courses.length) h += `<h2>Cursos incluidos</h2><div class="card">${s.courses.map(id => `<div class="lf2">${H3LA.live(s) && meta(id) ? `<button class="lnk" data-act="curso" data-v="${id}">${esc(ADMIN.title(id))}</button>` : esc(ADMIN.title(id))}</div>`).join("")}</div>`;
    if (mine && s.payments.length) h += `<h2>Pagos</h2><div class="tw"><table><tr><th>Fecha</th><th>Concepto</th><th>Referencia</th><th class="n">Monto</th></tr>${s.payments.map(p => `<tr><td>${dmy(p.date)}</td><td>${esc(p.concept)} (${esc(p.method.toLowerCase())})</td><td>${esc(p.ref)}</td><td class="n">${cur(p.amount, s.price.cur)}</td></tr>`).join("")}</table></div>`;
    if (s.type === "individual" && s.status === "activa") {
      h += `<h2>Botón de arrepentimiento</h2><div class="card">`;
      if (s.withdraw) h += `<p style="margin:0">Su solicitud quedó registrada el ${dmy(s.withdraw.date)}.</p><p class="mu sm" style="margin:6px 0 0">Versión de prueba: queda guardada solo en este navegador. Para un pedido real escriba a info@h3lglobalenergy.com.</p>`;
      else if (!ACT.need(s.courses)) h += `<p class="mu sm">Calculando su avance…</p>`;
      else if (s.courses.some(id => ACT.pct(id) >= .5)) h += `<p class="mu sm" style="margin:0">Disponible solo mientras el avance de cada curso sea menor al 50 %. Para otras consultas escriba a info@h3lglobalenergy.com.</p>`;
      else h += `<p class="mu sm" style="margin-top:0">Puede pedir la baja y la devolución mientras el avance de cada curso sea menor al 50 %.</p><label class="mu sm">Motivo (opcional)<textarea id="plwhy" rows="2" style="width:100%"></textarea></label><p><button class="btn g danger" data-pl="withdraw">${armed ? "Confirmar solicitud" : "Solicitar arrepentimiento"}</button></p>`;
      h += `</div>`;
    }
    return h;
  }
  const reset = () => { pick = null; armed = false };
  document.addEventListener("change", e => {
    if (!e.target.dataset || e.target.dataset.pl !== "pick") return; const s = sub();
    const l = $$("input[data-pl=pick]:checked").map(x => x.value);
    if (l.length > s.maxCourses) { e.target.checked = false; toast("El convenio permite elegir hasta " + s.maxCourses + " cursos."); return }
    pick = l; render();
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("button[data-pl]"); if (!b) return; const s = sub(), a = b.dataset.pl;
    try {
      if (a === "save") { H3LA.choose(s.id, pick); toast("Selección guardada") }
      if (a === "pay") { H3LA.payAgreed(s.id); toast("Pago simulado registrado") }
      if (a === "withdraw") { const why = $("#plwhy").value; if (!armed) { armed = true; render(); $("#plwhy").value = why; return } H3LA.withdraw(why); armed = false; toast("Solicitud registrada") }
    } catch (err) { toast(err.message) }
    render();
  });
  return { sub, name, inPool, banner, page, reset };
})();
