"use strict";
/* Campus Virtual H3L · panel del administrador: usuarios, accesos, suscripciones, actividad y configuración.
   Autor: Leandro Collell. Usa las utilidades de campus.js solo en tiempo de ejecución y todos los cambios pasan por H3LA. */
const ADMIN = (() => {
  const L = () => H3LA, N = H3LA.NAMES;
  const S = { sub: null, edit: null, creds: null, q: "", type: "", lr: "", more: 100, armed: null };
  const PAGES = [["a_res", "Resumen"], ["a_usr", "Usuarios"], ["a_acc", "Accesos"], ["a_sub", "Suscripciones"], ["a_shop", "Tienda y promociones"], ["a_pay", "Cobros y reparto"], ["a_log", "Actividad"], ["a_cfg", "Configuración"]];
  const dmy = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "—";
  const when = t => { const d = new Date(t), p = n => String(n).padStart(2, "0"); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}` };
  const cur = (v, c) => c + " " + Number(v || 0).toLocaleString("es-AR", { maximumFractionDigits: 2 });
  const title = id => id === H3LA.INTERNA ? "Capacitación Interna H3L (CBAM)" : meta(id) ? meta(id).title : id;
  const pill = (txt, k) => `<span class="pill ${k}">${esc(txt)}</span>`;
  const spill = s => pill(H3LA.STATUS[s], s === "activa" ? "p-ok" : s === "cancelada" || s === "suspendida" ? "p-off" : s === "pago" ? "p-sch" : "p-i");
  const overdue = s => s.status === "activa" && s.nextFee && s.nextFee < H3LA.today();
  const users = () => L().cfg().users, subs = () => L().cfg().subs;
  const groups = ids => {
    const g = [];
    if (ids.includes(H3LA.INTERNA)) g.push({ g: "Capacitación Interna", c: [H3LA.INTERNA] });
    treeOf().forEach(t => { const c = t.sub.flatMap(x => x.c).filter(i => ids.includes(i)); if (c.length) g.push({ g: t.g, c }) });
    return g;
  };
  const allIds = () => [H3LA.INTERNA, ...CAT.courses.map(c => c.id)];
  const catIds = () => CAT.courses.map(c => c.id);
  function checks(name, selected, ids) {
    return `<div class="cks">${groups(ids || allIds()).map(g => { const n = g.c.filter(i => selected.includes(i)).length;
      return `<details ${n ? "open" : ""}><summary>${esc(g.g)} <span class="cnt">${n ? n + " de " : ""}${g.c.length}</span></summary>${g.c.map(i => `<label class="ckl"><input type="checkbox" name="${name}" value="${i}" ${selected.includes(i) ? "checked" : ""}> ${esc(title(i))}</label>`).join("")}</details>` }).join("")}</div>`;
  }
  const accessText = (u, role) => { const a = L().access(u, role); return a === "*" || a === "+" ? "Todos los cursos" : a.length === 1 ? "1 curso" : a.length + " cursos" };
  const lastLogin = u => { const l = L().logs(); for (let i = l.length - 1; i >= 0; i--)if (l[i].a === "Ingreso" && l[i].u === u.user) return when(l[i].t); return "—" };

  function pending() {
    const out = [];
    subs().forEach(s => {
      const who = s.client.org || s.client.contact, add = (t, k) => out.push({ id: s.id, who, t, k: k || "p-sch" });
      if (s.status === "cancelada") return;
      if (s.withdraw) add("Pidió arrepentimiento el " + dmy(s.withdraw.date), "p-off");
      else if (s.status === "pago") add("Pago registrado: activar el acceso");
      else if (s.status === "solicitud") add(s.type === "inhouse" ? "Definir el convenio" : "Preparar la propuesta");
      else if (s.status === "cotizada") add("Registrar el pago inicial cuando se acredite", "p-i");
      else if (s.status === "seleccion") add("El cliente eligió cursos: falta el pago", "p-i");
      if (overdue(s)) add("Fee de mantenimiento vencido el " + dmy(s.nextFee), "p-off");
    });
    return out;
  }

  /* ---------- Resumen ---------- */
  function res() {
    const p = pending(), act = users().filter(u => u.active && !u.roles.includes("admin"));
    return `<h1>Administración</h1><p class="mu">Solo usted puede dar o quitar accesos y habilitar permisos de edición.</p>
    <div class="kpis"><div class="kpi"><b>${act.length}</b><small>usuarios activos</small></div><div class="kpi"><b>${subs().filter(s => s.status === "activa").length}</b><small>suscripciones activas</small></div><div class="kpi"><b>${p.length}</b><small>tareas pendientes</small></div></div>
    <h2>Pendientes</h2>${p.length ? p.map(x => `<div class="row"><div class="m"><b>${esc(x.who)}</b><small>${x.id}</small></div><div class="ctl">${pill(x.t, x.k)}<button class="btn g" data-ad="opensub" data-v="${x.id}">Abrir</button></div></div>`).join("") : `<div class="empty">No hay tareas pendientes.</div>`}
    <h2>Perfiles</h2><div class="tw"><table><tr><th>Perfil</th><th class="n">Usuarios</th><th>Cursos por perfil</th><th>Permisos de edición</th><th></th></tr>
    ${H3LA.ROLES.map(r => { const a = L().cfg().roleCourses[r], c = H3LA.CAPS.filter(([k]) => L().cap(r, k)).map(x => x[1]);
      return `<tr><td><b>${N[r]}</b></td><td class="n">${act.filter(u => u.roles.includes(r)).length}</td><td>${a === "*" ? "Todos" : (a || []).length}</td><td>${c.length ? esc(c.join(", ")) : `<span class="mu">Solo lectura</span>`}</td><td><button class="btn g" data-ad="view" data-v="${r}">Ver como</button></td></tr>` }).join("")}</table></div>
    <p class="mu sm">“Ver como” muestra el campus tal como lo ve cada perfil. Para ver lo que hizo cada alumno, use <button class="lnk" data-act="go" data-v="actividad">Seguimiento por materia</button>.</p>`;
  }

  /* ---------- Usuarios ---------- */
  function credsBox() {
    const c = S.creds; if (!c) return "";
    return `<div class="card creds" role="status"><b>${esc(c.title)}</b><p class="mu sm">Copie estos datos ahora: las contraseñas no se vuelven a mostrar. Envíelas por un canal privado.</p>
    <div class="tw"><table><tr><th>Usuario</th><th>Contraseña</th></tr>${c.list.map(x => `<tr><td>${esc(x.user)}</td><td><code>${esc(x.pass)}</code></td></tr>`).join("")}</table></div>
    <p><button class="btn g" data-ad="dlcreds">Descargar como archivo</button> <button class="btn g" data-ad="hidecreds">Ya las guardé</button></p></div>`;
  }
  function editor() {
    const e = S.edit; if (!e) return "";
    const u = e.id ? users().find(x => x.id === e.id) : null, d = u || e.preset;
    return `<form class="card frm" data-adf="user"><h3>${u ? "Editar usuario" : e.preset.roles.includes("interna") ? "Alta de Capacitación Interna" : "Nuevo usuario"}</h3>
    <div class="f2"><label>Nombre y apellido<input name="name" value="${esc(d.name)}" required></label><label>Mail (usuario)<input name="user" type="email" value="${esc(d.user)}" required autocomplete="off"></label></div>
    <fieldset><legend>Perfiles con los que puede ingresar</legend>${H3LA.ROLES.map(r => `<label class="ckl in"><input type="checkbox" name="roles" value="${r}" ${d.roles.includes(r) ? "checked" : ""}> ${N[r]}</label>`).join("")}</fieldset>
    <fieldset><legend>Cursos habilitados</legend>
      <label class="ckl"><input type="radio" name="mode" value="role" ${d.mode === "role" ? "checked" : ""}> Los de su perfil (se definen en Accesos)</label>
      <label class="ckl"><input type="radio" name="mode" value="custom" ${d.mode === "custom" ? "checked" : ""}> Elegidos para esta persona</label>
      <div class="when-custom">${checks("courses", d.courses || [])}</div>
      <label class="ckl"><input type="radio" name="mode" value="plan" ${d.mode === "plan" ? "checked" : ""} ${subs().length ? "" : "disabled"}> Los de una suscripción o convenio</label>
      <div class="when-plan"><select name="plan" class="in" aria-label="Suscripción">${subs().filter(s => s.status !== "cancelada").map(s => `<option value="${s.id}" ${d.plan === s.id ? "selected" : ""}>${s.id} · ${esc(s.client.org || s.client.contact)}</option>`).join("")}</select></div></fieldset>
    ${u ? "" : `<label>Contraseña inicial (mínimo ${H3LA.MINPASS}, con letras y números)<span class="pwl"><input name="pass" value="${esc(L().genPass())}" autocomplete="off" required><button type="button" class="btn g" data-ad="gen">Generar otra</button></span></label>`}
    <p><button class="btn" type="submit">${u ? "Guardar cambios" : "Crear usuario"}</button> <button type="button" class="btn g" data-ad="canceledit">Cancelar</button></p></form>`;
  }
  function usrRows() {
    const q = norm(S.q.trim());
    const l = users().filter(u => !q || norm(u.name + " " + u.user + " " + u.roles.map(r => N[r]).join(" ")).includes(q));
    return l.map(u => { const adm = u.roles.includes("admin");
      return `<tr class="${u.active ? "" : "dim"}"><td><b>${esc(u.name)}</b><small>${esc(u.user)}</small></td><td>${u.roles.map(r => pill(N[r], "p-i")).join(" ")}</td>
      <td>${adm ? "Todo" : u.mode === "role" ? "Según perfil" : u.mode === "custom" ? "Particular: " + u.courses.length : `<button class="lnk" data-ad="opensub" data-v="${u.plan}">${u.plan}</button>`}</td>
      <td>${u.active ? pill("Activo", "p-ok") : pill("Desactivado", "p-off")}</td><td>${lastLogin(u)}</td>
      <td class="acts">${adm ? (u.id === H3LA.session().uid ? `<button class="btn g" data-ad="page" data-v="a_cfg">Cambiar clave</button>` : "") : `<button class="btn g" data-ad="edit" data-v="${u.id}">Editar</button><button class="btn g" data-ad="resetpw" data-v="${u.id}">${S.armed === "pw" + u.id ? "Confirmar nueva clave" : "Nueva clave"}</button><button class="btn g" data-ad="active" data-v="${u.id}">${u.active ? "Desactivar" : "Activar"}</button>`}</td></tr>` }).join("") || `<tr><td colspan="6" class="mu">Sin resultados.</td></tr>`;
  }
  function usr() {
    return `<h1>Usuarios</h1><p class="mu">Alta, perfiles, cursos y contraseñas.</p>
    <div class="bar"><input type="search" id="adq" placeholder="Buscar por nombre, mail o perfil" value="${esc(S.q)}" aria-label="Buscar usuario"><button class="btn" data-ad="new">Nuevo usuario</button><button class="btn g" data-ad="newint">Alta de Capacitación Interna</button></div>
    ${credsBox()}${editor()}
    <div class="tw"><table class="usr"><thead><tr><th>Usuario</th><th>Perfiles</th><th>Cursos</th><th>Estado</th><th>Último ingreso</th><th></th></tr></thead><tbody id="adrows">${usrRows()}</tbody></table></div>`;
  }

  /* ---------- Accesos ---------- */
  function acc() {
    const rc = L().cfg().roleCourses, other = users().filter(u => u.mode !== "role" && !u.roles.includes("admin"));
    const cell = (r, id) => { const on = H3LA.has(L().access(null, r), id);
      return `<td class="n"><input type="checkbox" data-adc="acc" data-r="${r}" data-c="${id}" ${on ? "checked" : ""} aria-label="${esc(N[r] + ": " + title(id))}"></td>` };
    return `<h1>Accesos a cursos</h1><p class="mu">Marque qué ve cada perfil. Cada cambio se guarda al momento y queda en Actividad.</p>
    <div class="tw mx"><table><thead><tr><th>Curso</th>${H3LA.ROLES.map(r => `<th class="n">${N[r]}</th>`).join("")}</tr></thead><tbody>
    <tr class="all"><td><b>Todo el catálogo, incluidos los cursos futuros</b></td>${H3LA.ROLES.map(r => `<td class="n"><input type="checkbox" data-adc="acc" data-r="${r}" data-c="*" ${rc[r] === "*" ? "checked" : ""} aria-label="${N[r]}: todos"></td>`).join("")}</tr>
    ${groups(allIds()).map(g => `<tr class="gr"><th colspan="6">${esc(g.g)}</th></tr>` + g.c.map(id => `<tr><td>${esc(title(id))}</td>${H3LA.ROLES.map(r => cell(r, id)).join("")}</tr>`).join("")).join("")}</tbody></table></div>
    <h2>Personas con cursos propios o por suscripción</h2><p class="mu sm" style="margin-top:-6px">A ellas no les afecta la tabla de arriba.</p>
    ${other.length ? `<div class="tw"><table><tr><th>Usuario</th><th>Origen</th><th>Cursos</th><th></th></tr>${other.map(u => `<tr><td>${esc(u.user)}</td><td>${u.mode === "custom" ? "Particular" : "Suscripción " + u.plan}</td><td>${accessText(u, u.roles[0])}</td><td><button class="btn g" data-ad="edit" data-v="${u.id}">Cambiar</button></td></tr>`).join("")}</table></div>` : `<div class="empty">Todos los usuarios siguen la tabla de su perfil.</div>`}`;
  }

  /* ---------- Suscripciones ---------- */
  function stepper(s) {
    const st = H3LA.STEPS[s.type], eff = s.status === "suspendida" ? "activa" : s.status, k = st.findIndex(x => x[0] === eff);
    const done = s.status === "cancelada" ? -1 : k;
    /* un convenio creado por el administrador no pasó por "solicitud": igual cuenta como cumplido */
    return `<ol class="steps">${st.map(([, n], i) => `<li class="${i <= done ? "ok" : i === done + 1 ? "next" : ""}" ${i === done + 1 ? 'aria-current="step"' : ""}>${n}</li>`).join("")}</ol>`;
  }
  const field = (label, name, value, extra) => `<label>${label}<input name="${name}" value="${esc(value == null ? "" : value)}" ${extra || ""}></label>`;
  const periodSel = v => `<label>Período del fee<select name="period" class="in"><option value="anual" ${v !== "mensual" ? "selected" : ""}>Anual</option><option value="mensual" ${v === "mensual" ? "selected" : ""}>Mensual</option></select></label>`;
  function quoteForm(s) {
    return `<form class="card frm" data-adf="quote"><h3>Propuesta: pago inicial y fee de mantenimiento</h3>
    <div class="f3">${field("Usuarios", "seats", s.seats, 'type="number" min="1" required')}${field("Pago inicial (" + s.price.cur + ")", "setup", s.price.setup || "", 'type="number" min="0" step="0.01" required')}${field("Fee de mantenimiento (" + s.price.cur + ")", "fee", s.price.fee || "", 'type="number" min="0" step="0.01" required')}${periodSel(s.price.period)}${field("Vigencia (meses)", "months", s.months || 12, 'type="number" min="1" required')}</div>
    <fieldset><legend>Cursos incluidos</legend>${checks("courses", s.courses, catIds())}</fieldset>
    <p><button class="btn" type="submit">${s.status === "cotizada" ? "Actualizar propuesta" : "Registrar propuesta"}</button></p></form>`;
  }
  function agreeForm(s) {
    const c = s ? s.client : { org: "", contact: "", email: "", country: "Argentina", tax: "" };
    return `<form class="card frm" data-adf="agree"><h3>Condiciones pactadas In House</h3>
    <div class="f3">${field("Organización", "org", c.org, "required")}${field("Contacto", "contact", c.contact, "required")}${field("Mail del contacto", "email", c.email, 'type="email" required')}${field("País", "country", c.country, "required")}${field("CUIT o identificación fiscal", "tax", c.tax)}
    ${field("Participantes", "seats", s ? s.seats : 10, 'type="number" min="1" required')}${field("Monto pactado (" + (s ? s.price.cur : L().cfg().prices.cur) + ")", "setup", s ? s.price.setup || "" : "", 'type="number" min="0.01" step="0.01" required')}${field("Cursos que puede elegir", "maxCourses", s ? s.maxCourses || (s.pool || []).length : 3, 'type="number" min="1" required')}${field("Vigencia (meses)", "months", s ? s.months : 12, 'type="number" min="1" required')}</div>
    <fieldset><legend>Cursos disponibles para elegir</legend>${checks("pool", s ? s.pool || [] : [], catIds())}</fieldset>
    <p><button class="btn" type="submit">Guardar convenio</button>${s ? "" : ` <button type="button" class="btn g" data-ad="page" data-v="a_sub">Cancelar</button>`}</p></form>`;
  }
  function payForm(s, fee) {
    return `<form class="card frm" data-adf="pay" data-fee="${fee ? 1 : ""}"><h3>${fee ? "Registrar fee de mantenimiento" : "Registrar el pago inicial"}</h3>
    <div class="f3">${field("Monto (" + s.price.cur + ")", "amount", fee ? s.price.fee : s.price.setup, 'type="number" min="0.01" step="0.01" required')}<label>Medio<select name="method" class="in"><option>Transferencia</option><option>Plataforma de pago</option><option>Orden de compra</option></select></label>${field("Referencia del comprobante", "ref", "", 'required placeholder="N.º de transferencia o factura"')}</div>
    <p class="mu sm">Registre el pago recién cuando esté acreditado. El campus no cobra: solo deja constancia.</p><p><button class="btn" type="submit">Registrar pago</button></p></form>`;
  }
  function subDetail() {
    if (S.sub === "new") return `<div class="crumb"><button data-ad="page" data-v="a_sub">Suscripciones</button> › Nuevo convenio</div><h1>Nuevo convenio In House</h1>${stepper({ type: "inhouse", status: "solicitud" })}${agreeForm(null)}`;
    const s = L().subOf(S.sub); if (!s) return `<div class="empty">No se encontró la suscripción.</div>`;
    const org = s.type === "universidad" || s.type === "empresa", mine = users().filter(u => u.plan === s.id), c = s.client, cancel = s.status === "cancelada";
    const total = s.payments.reduce((a, p) => a + p.amount, 0);
    let h = `<div class="crumb"><button data-ad="page" data-v="a_sub">Suscripciones</button> › ${s.id}</div>
    <h1>${esc(c.org || c.contact)}</h1><p class="mu">${H3LA.TYPES[s.type]} · ${s.id} · alta ${dmy(s.created)} ${s.example ? pill("Ejemplo", "p-sch") : ""} ${spill(s.status)}</p>${stepper(s)}
    ${s.withdraw && !cancel ? `<div class="card alert"><b>Solicitud de arrepentimiento (${dmy(s.withdraw.date)})</b><p class="mu sm">${esc(s.withdraw.reason || "Sin motivo indicado.")} Verifique el avance en Seguimiento, gestione la devolución y cancele la suscripción.</p></div>` : ""}
    ${overdue(s) ? `<div class="card alert"><b>Fee de mantenimiento vencido el ${dmy(s.nextFee)}</b></div>` : ""}
    <div class="card"><div class="dl2"><div><span>Contacto</span>${esc(c.contact)}</div><div><span>Mail</span>${esc(c.email)}</div><div><span>País</span>${esc(c.country)}</div><div><span>Identificación fiscal</span>${esc(c.tax || "—")}</div><div><span>Usuarios acordados</span>${s.seats}</div>
    <div><span>${org ? "Pago inicial" : s.type === "inhouse" ? "Monto pactado" : "Total"}</span>${s.status === "solicitud" ? "A definir" : cur(s.price.setup, s.price.cur)}</div>${org ? `<div><span>Fee de mantenimiento</span>${s.status === "solicitud" ? "A definir" : cur(s.price.fee, s.price.cur) + " " + s.price.period}</div>` : ""}
    <div><span>Vigencia</span>${s.start ? dmy(s.start) + (s.end ? " a " + dmy(s.end) : " sin vencimiento") : s.months ? s.months + " meses" : "Permanente"}</div>${s.nextFee ? `<div><span>Próximo fee</span>${dmy(s.nextFee)}</div>` : ""}</div>
    ${c.notes ? `<p class="mu sm">Comentarios del cliente: ${esc(c.notes)}</p>` : ""}
    ${s.pool ? `<p><b>Disponibles (elige hasta ${s.maxCourses || s.pool.length}):</b> ${s.pool.map(i => esc(title(i))).join("; ")}</p>` : ""}
    <p><b>${s.type === "inhouse" ? "Cursos elegidos" : "Cursos"}:</b> ${s.courses.length ? s.courses.map(i => esc(title(i))).join("; ") : `<span class="mu">Todavía no hay.</span>`}</p></div>`;
    if (!cancel) {
      if (s.status === "pago") h += `<div class="card next"><b>Siguiente paso: activar el acceso</b><p class="mu sm">${s.type === "individual" ? "Se crea el usuario " + esc(c.email) + " con la contraseña que eligió al suscribirse." : "Los usuarios de esta suscripción pasan a ver los cursos."}</p><button class="btn" data-ad="activate">Activar acceso</button></div>`;
      if (org && ["solicitud", "cotizada"].includes(s.status)) h += quoteForm(s);
      if (org && s.status === "cotizada") h += payForm(s, false);
      if (s.type === "inhouse" && ["solicitud", "convenio"].includes(s.status)) h += agreeForm(s);
      if (s.type === "inhouse" && ["convenio", "seleccion"].includes(s.status)) h += `<form class="card frm" data-adf="choose"><h3>Elegir cursos en nombre del cliente</h3><p class="mu sm">Normalmente los elige el cliente desde “Mi convenio”.</p>${checks("courses", s.courses, s.pool)}<p><button class="btn g" type="submit">Guardar selección</button></p></form>`;
      if (s.type === "inhouse" && s.status === "seleccion") h += payForm(s, false);
      if (["activa", "suspendida"].includes(s.status) && s.price.fee > 0) h += payForm(s, true);
      if (s.type !== "individual" && s.status !== "solicitud") h += `<h2>Usuarios (${mine.length} de ${s.seats})</h2>${S.creds ? credsBox() : ""}${mine.length ? `<div class="tw"><table><tr><th>Usuario</th><th>Estado</th><th>Último ingreso</th></tr>${mine.map(u => `<tr><td>${esc(u.user)}</td><td>${u.active ? "Activo" : "Desactivado"}</td><td>${lastLogin(u)}</td></tr>`).join("")}</table></div>` : ""}
        ${mine.length < s.seats ? `<form class="card frm" data-adf="seats"><label>Mails de las personas a dar de alta (uno por línea)<textarea name="mails" rows="3" required></textarea></label><p><button class="btn g" type="submit">Crear usuarios</button></p></form>` : ""}`;
    }
    h += `<h2>Pagos</h2>${s.payments.length ? `<div class="tw"><table><tr><th>Fecha</th><th>Concepto</th><th>Medio</th><th>Referencia</th><th class="n">Monto</th></tr>${s.payments.map(p => `<tr><td>${dmy(p.date)}</td><td>${esc(p.concept)}</td><td>${esc(p.method)}</td><td>${esc(p.ref)}</td><td class="n">${cur(p.amount, s.price.cur)}</td></tr>`).join("")}<tr><td colspan="4"><b>Total registrado</b></td><td class="n"><b>${cur(total, s.price.cur)}</b></td></tr></table></div>` : `<div class="empty">Sin pagos registrados.</div>`}
    <h2>Historial</h2><div class="tw"><table><tr><th>Fecha</th><th>Quién</th><th>Qué pasó</th></tr>${[...s.history].reverse().map(x => `<tr><td>${when(x.t)}</td><td>${esc(x.who)}</td><td>${esc(x.what)}</td></tr>`).join("")}</table></div>`;
    if (!cancel) h += `<div class="card frm"><label>Motivo (para suspender o cancelar)<input id="adwhy"></label><p>${s.status === "activa" ? `<button class="btn g" data-ad="suspend">Suspender acceso</button> ` : s.status === "suspendida" ? `<button class="btn" data-ad="resume">Reactivar acceso</button> ` : ""}<button class="btn g danger" data-ad="cancelsub">${S.armed === "cancel" ? "Confirmar cancelación" : "Cancelar suscripción"}</button></p></div>`;
    return h;
  }
  function sub() {
    if (S.sub) return subDetail();
    const l = subs().filter(s => !S.type || s.type === S.type).slice().reverse();
    return `<h1>Suscripciones</h1><p class="mu">Particulares, universidades, empresas y convenios In House, paso a paso.</p>
    <div class="bar"><select class="in" data-adc="type" aria-label="Tipo"><option value="">Todos los tipos</option>${Object.entries(H3LA.TYPES).map(([k, v]) => `<option value="${k}" ${S.type === k ? "selected" : ""}>${v}</option>`).join("")}</select>
    <button class="btn" data-ad="newsub">Nuevo convenio In House</button><a class="btn g lk" href="suscripcion/" target="_blank">Abrir la página pública</a></div>
    ${l.length ? `<div class="tw"><table><tr><th>N.º</th><th>Cliente</th><th>Tipo</th><th>Estado</th><th class="n">Usuarios</th><th>Vence</th><th></th></tr>${l.map(s => `<tr><td>${s.id}</td><td><b>${esc(s.client.org || s.client.contact)}</b>${s.example ? " " + pill("Ejemplo", "p-sch") : ""}<small>${esc(s.client.email)}</small></td><td>${H3LA.TYPES[s.type]}</td><td>${spill(s.status)}${overdue(s) ? " " + pill("Fee vencido", "p-off") : ""}</td><td class="n">${users().filter(u => u.plan === s.id).length}/${s.seats}</td><td>${s.end ? dmy(s.end) : "—"}</td><td><button class="btn g" data-ad="opensub" data-v="${s.id}">Abrir</button></td></tr>`).join("")}</table></div>` : `<div class="empty">No hay suscripciones de este tipo.</div>`}
    <p class="mu sm">En esta versión de prueba las solicitudes de la página pública llegan solo si se cargan desde este mismo navegador.</p>`;
  }

  /* ---------- Actividad ---------- */
  const logList = () => L().logs().filter(e => !S.lr || e.r === S.lr).reverse();
  function actLog() {
    const all = L().logs(), wk = Date.now() - 7 * 864e5, w = all.filter(e => e.t > wk), l = logList();
    return `<h1>Actividad</h1><p class="mu">Ingresos y cambios de todos los perfiles. El avance por materia está en <button class="lnk" data-act="go" data-v="actividad">Seguimiento por materia</button>.</p>
    <div class="kpis"><div class="kpi"><b>${w.filter(e => e.a === "Ingreso").length}</b><small>ingresos en 7 días</small></div><div class="kpi"><b>${new Set(w.filter(e => e.a === "Ingreso").map(e => e.u)).size}</b><small>personas distintas</small></div><div class="kpi"><b>${w.filter(e => e.a === "Ingreso rechazado").length}</b><small>ingresos rechazados</small></div></div>
    <div class="bar"><select class="in" data-adc="lr" aria-label="Perfil"><option value="">Todos los perfiles</option>${["admin", ...H3LA.ROLES].map(r => `<option value="${r}" ${S.lr === r ? "selected" : ""}>${N[r]}</option>`).join("")}</select><button class="btn g" data-ad="xlog">Descargar Excel</button></div>
    ${l.length ? `<div class="tw"><table><tr><th>Fecha y hora</th><th>Usuario</th><th>Perfil</th><th>Acción</th><th>Detalle</th></tr>${l.slice(0, S.more).map(e => `<tr><td>${when(e.t)}</td><td>${esc(e.u)}</td><td>${esc(N[e.r] || "—")}</td><td>${esc(e.a)}</td><td>${esc(e.d)}</td></tr>`).join("")}</table></div>${l.length > S.more ? `<p><button class="btn g" data-ad="morelog">Ver más</button></p>` : ""}` : `<div class="empty">Sin registros para este filtro.</div>`}
    <p class="mu sm">El registro se guarda en este navegador (últimos 2.000 eventos).</p>`;
  }
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10e3); toast("Descarga solicitada: " + name);
  }
  function xlog() {
    const St = XLSXW.ST, H = l => l.map(v => ({ v, s: St.head }));
    const rows = [H(["Fecha y hora", "Usuario", "Perfil", "Acción", "Detalle"]), ...logList().map(e => { const d = new Date(e.t); return [{ v: (e.t - d.getTimezoneOffset() * 60e3) / 864e5 + 25569, s: St.datetime }, e.u, N[e.r] || "", e.a, e.d] })];
    download("actividad_campus_" + H3LA.today() + ".xlsx", XLSXW.build({ author: "Leandro Collell", title: "Actividad del campus", sheets: [{ name: "Actividad", cols: [18, 32, 22, 28, 60], rows, freeze: 1, filter: "A1:E" + Math.max(2, rows.length) }] }), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  }

  /* ---------- Configuración ---------- */
  function cfgPage() {
    const p = L().cfg().prices;
    return `<h1>Configuración</h1>
    <h2>Permisos de edición</h2><p class="mu sm" style="margin-top:-6px">Sin marcar, el perfil solo puede consultar. El administrador siempre puede editar.</p>
    <div class="tw mx"><table><thead><tr><th>Permiso</th>${H3LA.ROLES.map(r => `<th class="n">${N[r]}</th>`).join("")}</tr></thead><tbody>${H3LA.CAPS.map(([k, n]) => `<tr><td>${n}</td>${H3LA.ROLES.map(r => `<td class="n"><input type="checkbox" data-adc="cap" data-r="${r}" data-c="${k}" ${L().cap(r, k) ? "checked" : ""} aria-label="${N[r]}: ${n}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <h2>Suscripción particular</h2><form class="card frm" data-adf="prices"><div class="f3">${field("Precio por curso", "individual", p.individual, 'type="number" min="0" step="0.01" required')}${field("Cursos gratis por cuenta", "free", p.free, 'type="number" min="0" required')}${field("Moneda (3 letras)", "cur", p.cur, 'maxlength="3" required')}</div><p><button class="btn" type="submit">Guardar precios</button></p></form>
    <h2>Su contraseña de administrador</h2><form class="card frm" data-adf="adminpw"><div class="f2"><label>Contraseña nueva (mínimo ${H3LA.MINPASS}, con letras y números)<input name="a" type="password" autocomplete="new-password" required></label><label>Repetir<input name="b" type="password" autocomplete="new-password" required></label></div><p><button class="btn" type="submit">Cambiar contraseña</button></p></form>
    <h2>Copia de la configuración</h2><div class="card frm"><p class="mu sm">Usuarios, accesos y suscripciones se guardan en este navegador. Descargue una copia para respaldarlos o llevarlos a otro equipo. El archivo es privado: contiene mails y huellas de contraseñas.</p>
    <p><button class="btn" data-ad="export">Descargar copia</button> <label class="btn g">Cargar una copia<input type="file" id="adimp" accept=".json,application/json" hidden></label> <button class="btn g danger" data-ad="reset">${S.armed === "reset" ? "Confirmar: volver a los datos iniciales" : "Restablecer datos iniciales"}</button></p></div>
    <div class="card alert"><b>Versión de prueba sin servidor</b><p class="mu sm">Los accesos se controlan en el navegador: ordenan el uso, pero una persona con conocimientos técnicos puede saltarlos. Antes de usarlos con clientes reales hay que pasar usuarios, permisos y pagos a un servidor.</p></div>`;
  }

  function page(p) { return ({ a_res: res, a_usr: usr, a_acc: acc, a_sub: sub, a_log: actLog, a_cfg: cfgPage, a_pay: () => COBROS.page(), a_shop: () => VENTAS.page() })[p]() }
  function open(p) { if (p === "a_pay") COBROS.reset(); if (p === "a_shop") VENTAS.reset(); S.armed = null; S.edit = null; S.creds = null; S.sub = null; ST.page = p; ST.menu = false; window.scrollTo(0, 0) }

  /* ---------- eventos ---------- */
  const vals = f => { const d = {}; new FormData(f).forEach((v, k) => { if (["roles", "courses", "pool"].includes(k)) (d[k] = d[k] || []).push(v); else d[k] = v }); return d };
  const run = async fn => { try { await fn() } catch (e) { console.warn(e); toast(e.message || "No se pudo completar la acción.") } };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-ad]"); if (!b || ST.role !== "admin") return;
    const a = b.dataset.ad, v = b.dataset.v, armed = S.armed; S.armed = null;
    run(async () => {
      switch (a) {
        case "page": open(v); break;
        case "view": H3LA.setView(v); location.href = location.pathname; return;
        case "opensub": open("a_sub"); S.sub = v; break;
        case "newsub": S.sub = "new"; break;
        case "new": S.creds = null; S.edit = { preset: { name: "", user: "", roles: ["alumno"], mode: "role", courses: [] } }; break;
        case "newint": S.creds = null; S.edit = { preset: { name: "", user: "", roles: ["interna"], mode: "custom", courses: [H3LA.INTERNA] } }; break;
        case "edit": open("a_usr"); S.edit = { id: v }; break;
        case "canceledit": S.edit = null; break;
        case "gen": $("input[name=pass]").value = H3LA.genPass(); return;
        case "resetpw": { if (armed !== "pw" + v) { S.armed = "pw" + v; break } const pw = H3LA.genPass(); await H3LA.setPassword(v, pw); S.creds = { title: "Contraseña nueva", list: [{ user: users().find(x => x.id === v).user, pass: pw }] }; break }
        case "active": H3LA.setActive(v, !users().find(x => x.id === v).active); break;
        case "hidecreds": S.creds = null; break;
        case "dlcreds": download("usuarios_campus_PRIVADO_" + H3LA.today() + ".txt", "PRIVADO\r\n\r\n" + S.creds.list.map(x => "Usuario: " + x.user + "\r\nContraseña: " + x.pass + "\r\n").join("\r\n"), "text/plain;charset=utf-8"); return;
        case "activate": H3LA.activate(S.sub); toast("Acceso activado"); break;
        case "suspend": H3LA.setStatus(S.sub, "suspendida", $("#adwhy").value.trim()); break;
        case "resume": H3LA.setStatus(S.sub, "activa", $("#adwhy").value.trim()); break;
        case "cancelsub": { const why = $("#adwhy").value.trim(); if (armed !== "cancel") { S.armed = "cancel"; render(); $("#adwhy").value = why; return } H3LA.setStatus(S.sub, "cancelada", why); break }
        case "morelog": S.more += 200; break;
        case "xlog": xlog(); return;
        case "export": download("campus_configuracion_PRIVADO_" + H3LA.today() + ".json", H3LA.exportCfg(), "application/json"); return;
        case "reset": if (armed !== "reset") { S.armed = "reset"; break } H3LA.reset(); toast("Se restablecieron los datos iniciales"); break;
      }
      render();
    });
  });
  document.addEventListener("change", e => {
    const t = e.target; if (ST.role !== "admin") return;
    if (t.id === "adimp" && t.files[0]) { run(async () => { H3LA.importCfg(await t.files[0].text()); toast("Configuración cargada"); render() }); return }
    const k = t.dataset && t.dataset.adc; if (!k) return;
    run(() => {
      if (k === "acc") H3LA.setRoleCourse(t.dataset.r, t.dataset.c, t.checked);
      if (k === "cap") H3LA.setCap(t.dataset.r, t.dataset.c, t.checked);
      if (k === "type") S.type = t.value;
      if (k === "lr") { S.lr = t.value; S.more = 100 }
      render();
    });
  });
  document.addEventListener("input", e => { if (e.target.id === "adq") { S.q = e.target.value; $("#adrows").innerHTML = usrRows() } });
  document.addEventListener("submit", e => {
    const f = e.target.closest("[data-adf]"); if (!f) return; e.preventDefault(); if (ST.role !== "admin") return;
    const k = f.dataset.adf, d = vals(f), btn = f.querySelector("[type=submit]");
    btn.disabled = true;
    run(async () => {
      if (k === "user") {
        if (S.edit.id) { H3LA.updateUser(S.edit.id, d); toast("Usuario actualizado") }
        else { const u = await H3LA.addUser(d, d.pass); S.creds = { title: "Usuario creado", list: [{ user: u.user, pass: d.pass }] } }
        S.edit = null;
      }
      if (k === "quote") { H3LA.quote(S.sub, d); toast("Propuesta registrada") }
      if (k === "agree") { const s = H3LA.agreement(S.sub === "new" ? null : S.sub, Object.assign({ client: d }, d)); S.sub = s.id; toast("Convenio guardado") }
      if (k === "choose") { H3LA.choose(S.sub, d.courses || []); toast("Selección guardada") }
      if (k === "pay") { H3LA.pay(S.sub, Object.assign(d, { concept: f.dataset.fee ? "fee" : "inicial" })); toast("Pago registrado") }
      if (k === "seats") { const l = await H3LA.seats(S.sub, d.mails.split(/[\s,;]+/)); S.creds = { title: l.length + " usuarios creados", list: l } }
      if (k === "prices") { H3LA.setPrices(Object.assign(d, { cur: d.cur.toUpperCase() })); toast("Precios guardados") }
      if (k === "adminpw") { if (d.a !== d.b) throw new Error("Las contraseñas no coinciden."); await H3LA.setPassword(H3LA.session().uid, d.a); toast("Su contraseña fue actualizada") }
      render();
    }).finally(() => { btn.disabled = false });
  });

  return { page, open, PAGES, title, pending };
})();
