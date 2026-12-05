"use strict";
/* Campus Virtual H3L · núcleo de usuarios, sesión, accesos y suscripciones. Autor: Leandro Collell.
   Versión de prueba sin servidor: la configuración vive en este navegador (localStorage), partiendo de semilla.js.
   Todas las pantallas usan solo esta interfaz (H3LA), para poder reemplazarla por un servidor sin rehacerlas.
   AVISO: los controles se ejecutan en el navegador; ordenan el acceso pero no son seguridad real. */
(function (w) {
  const CFG = "h3l_campus_cfg_v1", SES = "h3l_campus_ses_v1", LOG = "h3l_campus_log_v1", TRY = "h3l_campus_try_v2";
  const HOURS = 8, IDLE = 60 * 60e3, MAXTRY = 5, WAIT = 5 * 60e3, MINPASS = 10;
  const ROLES = ["alumno", "docente", "coordinador", "interna", "inhouse"];
  const NAMES = { alumno: "Estudiante", docente: "Docente", coordinador: "Coordinador", interna: "Capacitación Interna", inhouse: "Capacitación In House", admin: "Administrador" };
  const CAPS = [["calificar", "Cargar notas"], ["asistencia", "Registrar asistencia"], ["materiales", "Cargar y publicar materiales"], ["clases", "Editar y grabar clases"], ["foro", "Publicar en el foro"]];
  const INTERNA = "x-interna";
  const TYPES = { individual: "Particular", universidad: "Universidad", empresa: "Empresa", inhouse: "In House" };
  /* pasos de cada proceso, en orden; el estado de una suscripción es el último paso cumplido */
  const STEPS = {
    individual: [["solicitud", "Solicitud"], ["pago", "Pago"], ["activa", "Acceso activo"]],
    universidad: [["solicitud", "Solicitud"], ["cotizada", "Propuesta"], ["pago", "Pago inicial"], ["activa", "Acceso activo"]],
    empresa: [["solicitud", "Solicitud"], ["cotizada", "Propuesta"], ["pago", "Pago inicial"], ["activa", "Acceso activo"]],
    inhouse: [["solicitud", "Solicitud"], ["convenio", "Convenio"], ["seleccion", "Cursos elegidos"], ["pago", "Pago"], ["activa", "Acceso activo"]]
  };
  const STATUS = { solicitud: "Solicitud recibida", cotizada: "Propuesta enviada", convenio: "Convenio acordado", seleccion: "Cursos elegidos", pago: "Pago registrado, falta activar", activa: "Activa", suspendida: "Suspendida", cancelada: "Cancelada" };

  const clone = o => JSON.parse(JSON.stringify(o));
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v } catch (e) { return d } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch (e) { return false } };
  const nowIso = () => new Date().toISOString();
  const day = t => { const d = new Date(t || Date.now()); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") };
  const addMonths = (iso, n) => { const [y, m, d] = iso.split("-").map(Number), last = new Date(y, m - 1 + n + 1, 0).getDate(); return day(new Date(y, m - 1 + n, Math.min(d, last))) };
  const fail = m => { throw new Error(m) };

  /* ---------- configuración ---------- */
  let C = null;
  function cfg() {
    if (C) return C;
    const seed = w.H3L_SEED, got = read(CFG, null);
    if (!got || !Array.isArray(got.users)) { C = clone(seed); return C }
    if (got.rev !== seed.rev) {
      got.users = got.users.filter(x => !(seed.removed || []).includes(x.id));   /* usuarios dados de baja en la semilla */
      seed.users.forEach(u => {
        const x = got.users.find(y => y.id === u.id);
        if (!x) { got.users.push(clone(u)); return }
        /* cambio de usuario publicado en la semilla: solo si aquí sigue uno anterior (no pisa ediciones del administrador) */
        if (u.wasUh && u.wasUh.includes(x.uh)) { x.user = u.user; x.uh = u.uh }
        else if (u.was && u.was.includes(x.user) && !got.users.some(y => y.user === u.user)) { x.user = u.user; if (u.uh) x.uh = u.uh }
        /* nueva versión (v) de los accesos de una persona: nombre, perfiles, cursos y estado pasan a los publicados */
        if (u.v && x.v !== u.v) ["name", "roles", "mode", "courses", "plan", "active", "v"].forEach(k => { x[k] = clone(u[k]) });
        /* contraseña restablecida en la semilla (pwv): reemplaza la guardada en este navegador, una sola vez */
        if (u.pwv && x.pwv !== u.pwv) ["salt", "hash", "pwv"].forEach(k => { x[k] = u[k] });
      });
      got.rev = seed.rev; write(CFG, got);
    }
    C = got; return C;
  }
  const save = () => { if (!write(CFG, cfg())) fail("No se pudo guardar en este navegador.") };
  const reload = () => { C = null };

  /* ---------- registro de actividad ---------- */
  function log(a, d, who) {
    const s = read(SES, null), u = who || (s && cfg().users.find(x => x.id === s.uid)) || null;
    const l = read(LOG, []);
    l.push({ t: Date.now(), u: u ? u.user : "(público)", r: who && who.role ? who.role : s ? s.role : "", a, d: String(d || "").slice(0, 160) });
    write(LOG, l.slice(-2000));
  }
  const logs = () => read(LOG, []);

  /* ---------- contraseñas ---------- */
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
  const unhex = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
  async function derive(pw, salt) {
    if (!w.crypto || !crypto.subtle) fail("nosec");
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
    return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(salt), iterations: cfg().iter }, k, 256));
  }
  /* usuarios reservados: la semilla publica solo la huella (uh) del mail, para no dejar nombres legibles */
  async function idHash(id) {
    if (!w.crypto || !crypto.subtle) fail("nosec");
    return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("h3l-usuario:" + id)));
  }
  async function secret(pw) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); return { salt, hash: await derive(pw, salt) } }
  function genPass() {
    const A = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789", out = [];
    while (out.length < 12) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < A.length * 4) out.push(A[b % A.length]) }
    const pw = out.join("").replace(/(.{4})(.{4})/, "$1-$2-");
    return weak(pw) ? genPass() : pw;
  }
  const weak = pw => String(pw).length < MINPASS || !/[a-z]/i.test(pw) || !/\d/.test(pw);

  /* ---------- sesión ---------- */
  function session() {
    const s = read(SES, null); if (!s) return null;
    const u = cfg().users.find(x => x.id === s.uid), t = Date.now();
    if (!u || !u.active || !u.roles.includes(s.role) || t - s.t > HOURS * 3600e3 || t - s.seen > IDLE) { localStorage.removeItem(SES); return null }
    return { uid: s.uid, role: s.role, view: s.role === "admin" ? s.view || null : null, user: u };
  }
  function touch() { const s = read(SES, null); if (s && Date.now() - s.seen > 30e3 && session()) { s.seen = Date.now(); write(SES, s) } }
  /* intentos fallidos: se cuentan por usuario (huella), así el bloqueo de uno no alcanza a los demás */
  function tries() { const m = read(TRY, {}), t = Date.now(); Object.keys(m).forEach(k => { if (t - m[k].t >= WAIT) delete m[k] }); return m }
  async function login(user, pw, role) {
    const id = String(user || "").trim().toLowerCase();
    const uh = await idHash(id), prev = tries()[uh];
    if (prev && prev.n >= MAXTRY) return { error: "lock", min: Math.ceil((WAIT - (Date.now() - prev.t)) / 60e3) };
    const u = cfg().users.find(x => x.uh ? x.uh === uh : x.user.toLowerCase() === id);
    const salt = u ? u.salt : "00000000000000000000000000000000", raw = String(pw || "");
    let h = await derive(raw, salt);
    /* al pegar la contraseña suele colarse un espacio al principio o al final: se prueba también sin él */
    if (raw !== raw.trim() && (!u || h !== u.hash)) h = await derive(raw.trim(), salt);
    const good = !!u && h === u.hash;
    /* con la contraseña correcta, quien tiene un único perfil entra con él aunque haya marcado otro */
    const isAdmin = u && u.roles.includes("admin"), r = isAdmin ? "admin" : good && u.roles.length === 1 ? u.roles[0] : role;
    if (!good || !u.active || !u.roles.includes(r)) {
      if (!good) { const m = tries(); m[uh] = { n: (m[uh] ? m[uh].n : 0) + 1, t: Date.now() }; write(TRY, m) }
      log("Ingreso rechazado", !u ? "Usuario inexistente" : !good ? "Contraseña incorrecta" : !u.active ? "Usuario desactivado" : "Perfil no habilitado", { user: id.slice(0, 80), role: r });
      return { error: !good ? "bad" : !u.active ? "off" : "norole" };
    }
    const m = tries(); delete m[uh]; write(TRY, m);
    if (u.uh && u.user !== id) { u.user = id; write(CFG, cfg()) }   /* desde aquí este navegador muestra el mail real */
    write(SES, { uid: u.id, role: r, t: Date.now(), seen: Date.now() });
    log("Ingreso", NAMES[r], { user: u.user, role: r });
    return { ok: true, role: r };
  }
  function logout() { if (session()) log("Salida", ""); localStorage.removeItem(SES) }
  function setView(role) { const s = read(SES, null); if (!s || s.role !== "admin") return; s.view = ROLES.includes(role) ? role : null; write(SES, s); if (s.view) log("Vista previa de rol", NAMES[role]) }

  /* ---------- accesos ---------- */
  const subOf = id => cfg().subs.find(s => s.id === id) || null;
  const live = s => !!s && s.status === "activa" && (!s.end || s.end >= day());
  /* devuelve "*" (todo: administrador), "+" (todo el catálogo, sin Capacitación Interna) o la lista de cursos habilitados */
  function access(user, role) {
    if (role === "admin") return "*";
    if (user && user.mode === "custom") return user.courses.slice();
    if (user && user.mode === "plan") { const s = subOf(user.plan); return live(s) ? s.courses.slice() : [] }
    const r = cfg().roleCourses[role];
    return r === "*" ? "+" : (r || []).slice();
  }
  const has = (list, id) => list === "*" || (list === "+" ? id !== INTERNA : list.includes(id));
  const cap = (role, c) => role === "admin" || !!(cfg().caps[role] || {})[c];

  /* ---------- administración (solo admin) ---------- */
  const admin = () => { const s = session(); if (!s || s.role !== "admin" || s.view) fail("Solo el administrador puede hacer este cambio."); return s };
  const mailOk = m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
  function cleanUser(d, self) {
    const user = String(d.user || "").trim().toLowerCase(), name = String(d.name || "").trim();
    if (!name) fail("Falta el nombre.");
    if (!mailOk(user)) fail("El usuario debe ser un mail válido.");
    if (cfg().users.some(x => x.user.toLowerCase() === user && x.id !== self)) fail("Ya existe un usuario con ese mail.");
    const roles = ROLES.filter(r => (d.roles || []).includes(r));
    if (!roles.length) fail("Elija al menos un perfil.");
    const mode = ["role", "custom", "plan"].includes(d.mode) ? d.mode : "role";
    if (mode === "plan" && !subOf(d.plan)) fail("Elija la suscripción.");
    return { user, name: name.slice(0, 80), roles, mode, courses: mode === "custom" ? [...new Set(d.courses || [])] : [], plan: mode === "plan" ? d.plan : null };
  }
  async function addUser(d, pw) {
    admin();
    const c = cleanUser(d, null), h = await idHash(c.user);
    if (cfg().users.some(x => x.uh === h)) fail("Ya existe un usuario con ese mail.");
    if (weak(pw)) fail("La contraseña debe tener al menos " + MINPASS + " caracteres, con letras y números.");
    const u = Object.assign({ id: "u" + Date.now().toString(36) + Math.floor(Math.random() * 1e3), active: true, created: day(), kind: "alta" }, c, await secret(pw));
    cfg().users.push(u); save(); log("Alta de usuario", u.user + " · " + u.roles.map(r => NAMES[r]).join(", "));
    return u;
  }
  function updateUser(id, d) {
    admin();
    const u = cfg().users.find(x => x.id === id); if (!u || u.roles.includes("admin")) fail("Ese usuario no se puede editar.");
    const c = cleanUser(d, id); if (c.user !== u.user.toLowerCase()) delete u.uh;
    Object.assign(u, c); save(); log("Edición de usuario", u.user);
  }
  function setActive(id, on) {
    admin();
    const u = cfg().users.find(x => x.id === id); if (!u || u.roles.includes("admin")) fail("El administrador no se puede desactivar.");
    u.active = !!on; save(); log(on ? "Usuario activado" : "Usuario desactivado", u.user);
  }
  async function setPassword(id, pw) {
    admin();
    const u = cfg().users.find(x => x.id === id); if (!u) fail("Usuario inexistente.");
    if (weak(pw)) fail("La contraseña debe tener al menos " + MINPASS + " caracteres, con letras y números.");
    Object.assign(u, await secret(pw)); save(); log("Cambio de contraseña", u.user);
  }
  function setRoleCourse(role, course, on) {
    admin(); if (!ROLES.includes(role)) return;
    let l = cfg().roleCourses[role];
    if (course === "*") l = on ? "*" : [];
    else { if (l === "*") l = (w.H3L_IDS || []).filter(x => x !== INTERNA); l = (l || []).filter(x => x !== course); if (on) l.push(course) }
    cfg().roleCourses[role] = l; save();
    log(on ? "Acceso otorgado" : "Acceso quitado", NAMES[role] + " · " + (course === "*" ? "todos los cursos" : course));
  }
  function setCap(role, c, on) { admin(); (cfg().caps[role] = cfg().caps[role] || {})[c] = !!on; save(); log(on ? "Permiso otorgado" : "Permiso quitado", NAMES[role] + " · " + c) }
  function setPrices(p) {
    admin();
    const ind = Number(p.individual), free = Math.floor(Number(p.free));
    if (!(ind >= 0) || !(free >= 0) || !/^[A-Z]{3}$/.test(p.cur)) fail("Revise precio, cursos gratis y moneda (3 letras).");
    cfg().prices = { individual: ind, free, cur: p.cur }; save(); log("Cambio de precios", p.cur + " " + ind + " · gratis " + free);
  }
  function exportCfg() { admin(); return JSON.stringify(cfg(), null, 1) }
  function importCfg(text) {
    admin();
    let j; try { j = JSON.parse(text) } catch (e) { fail("El archivo no es válido.") }
    if (!j || !Array.isArray(j.users) || !Array.isArray(j.subs) || !j.roleCourses || !j.iter || !j.users.some(u => u.id === "admin" && u.roles.includes("admin") && u.hash)) fail("El archivo no es una configuración del campus.");
    C = j; save(); log("Configuración importada", "");
  }
  function reset() { admin(); localStorage.removeItem(CFG); C = null; log("Configuración restablecida", "") }

  /* ---------- suscripciones ---------- */
  const hist = (s, what) => { const x = session(); s.history.push({ t: nowIso(), who: x ? x.user.user : "(público)", what }) };
  function nextId(type) { const c = cfg(); c.seq = (c.seq || 0) + 1; return { individual: "IN", universidad: "UN", empresa: "EM", inhouse: "IH" }[type] + "-" + String(c.seq).padStart(4, "0") }
  const amountFor = n => { const p = cfg().prices; return Math.max(0, n - p.free) * p.individual };
  function client(d) {
    const c = {}; ["org", "contact", "email", "country", "tax", "notes"].forEach(k => { c[k] = String((d || {})[k] || "").trim().slice(0, k === "notes" ? 600 : 120) });
    c.email = c.email.toLowerCase(); return c;
  }
  /* alta pública: particular (con pago simulado) o solicitud de universidad, empresa o In House */
  async function request(d) {
    const type = d.type; if (!STEPS[type]) fail("type");
    const cl = client(d.client);
    if (!cl.contact || !mailOk(cl.email) || !cl.country || (type !== "individual" && !cl.org)) fail("fields");
    const courses = [...new Set(d.courses || [])]; if (!courses.length) fail("courses");
    let s;
    if (type === "individual") {
      if (cfg().users.some(u => u.user.toLowerCase() === cl.email) || cfg().subs.some(x => x.type === "individual" && x.status !== "cancelada" && x.client.email === cl.email)) fail("exists");
      if (weak(d.password)) fail("weak");
      const p = cfg().prices, total = amountFor(courses.length);
      const sec = await secret(d.password);
      s = { id: nextId(type), type, status: "pago", created: day(), client: cl, courses, seats: 1, price: { setup: total, fee: 0, period: "unico", cur: p.cur }, months: 0, pending: sec,
        payments: [{ date: day(), concept: total ? "Compra de cursos" : "Cursos gratis", amount: total, method: "Simulado", ref: "SIM-" + Date.now().toString(36).toUpperCase() }], history: [] };
      cfg().subs.push(s); hist(s, "Solicitud y pago simulado");
    } else {
      const seats = Math.floor(Number(d.seats)); if (!(seats >= 1 && seats <= 5000)) fail("seats");
      s = { id: nextId(type), type, status: "solicitud", created: day(), client: cl, courses: type === "inhouse" ? [] : courses, pool: type === "inhouse" ? courses : undefined, seats,
        price: { setup: 0, fee: 0, period: type === "inhouse" ? "unico" : d.period === "mensual" ? "mensual" : "anual", cur: cfg().prices.cur }, months: 12, payments: [], history: [] };
      cfg().subs.push(s); hist(s, "Solicitud enviada");
    }
    save(); log("Solicitud de suscripción", s.id + " · " + TYPES[type]);
    return s;
  }
  function must(id, states) { const s = subOf(id); if (!s) fail("Suscripción inexistente."); if (states && !states.includes(s.status)) fail("El estado actual no permite esta acción."); return s }
  const money = v => { const n = Number(String(v).replace(",", ".")); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null };
  /* universidad / empresa: propuesta = pago inicial + fee de mantenimiento */
  function quote(id, d) {
    admin(); const s = must(id, ["solicitud", "cotizada"]); if (s.type !== "universidad" && s.type !== "empresa") fail("No corresponde.");
    const setup = money(d.setup), fee = money(d.fee), seats = Math.floor(Number(d.seats)), months = Math.floor(Number(d.months));
    if (setup == null || fee == null || !(setup + fee > 0) || !(seats >= 1) || !(months >= 1) || !(d.courses || []).length) fail("Complete cursos, usuarios, pago inicial, fee y vigencia.");
    Object.assign(s, { status: "cotizada", seats, months, courses: [...new Set(d.courses)], price: { setup, fee, period: d.period === "mensual" ? "mensual" : "anual", cur: s.price.cur } });
    hist(s, "Propuesta: " + s.price.cur + " " + setup + " inicial + " + fee + " fee " + s.price.period); save(); log("Propuesta registrada", s.id);
  }
  /* In House: condiciones pactadas (cursos disponibles, cantidad a elegir y monto) */
  function agreement(id, d) {
    admin(); const s = id ? must(id, ["solicitud", "convenio"]) : null; if (s && s.type !== "inhouse") fail("No corresponde.");
    const cl = client(d.client), pool = [...new Set(d.pool || [])], max = Math.floor(Number(d.maxCourses)), seats = Math.floor(Number(d.seats)), months = Math.floor(Number(d.months)), setup = money(d.setup);
    if (!cl.org || !cl.contact || !mailOk(cl.email)) fail("Complete organización, contacto y mail.");
    if (!pool.length || !(max >= 1 && max <= pool.length)) fail("Elija los cursos disponibles y cuántos puede seleccionar el cliente.");
    if (!(seats >= 1) || !(months >= 1) || !(setup > 0)) fail("Complete usuarios, vigencia y monto pactado.");
    const t = s || { id: nextId("inhouse"), type: "inhouse", created: day(), courses: [], payments: [], history: [] };
    Object.assign(t, { status: "convenio", client: cl, pool, maxCourses: max, seats, months, price: { setup, fee: 0, period: "unico", cur: d.cur || cfg().prices.cur } });
    if (!s) cfg().subs.push(t);
    hist(t, "Convenio: " + max + " de " + pool.length + " cursos por " + t.price.cur + " " + setup); save(); log("Convenio In House", t.id);
    return t;
  }
  const own = s => { const x = session(); return !!x && x.role === "inhouse" && x.user.plan === s.id };
  function choose(id, courses) {
    const s = must(id, ["convenio", "seleccion"]); if (!own(s)) admin();
    const l = [...new Set(courses)].filter(c => (s.pool || []).includes(c));
    if (!l.length || l.length > s.maxCourses) fail("Elija entre 1 y " + s.maxCourses + " cursos.");
    s.courses = l; s.status = "seleccion"; hist(s, "Cursos elegidos: " + l.join(", ")); save(); log("Selección de cursos", s.id);
  }
  /* In House: el usuario del convenio paga el monto pactado (simulado) */
  function payAgreed(id) {
    const s = must(id, ["seleccion"]); if (!own(s)) admin();
    s.payments.push({ date: day(), concept: "Monto pactado", amount: s.price.setup, method: "Simulado", ref: "SIM-" + Date.now().toString(36).toUpperCase() });
    s.status = "pago"; hist(s, "Pago simulado del monto pactado"); save(); log("Pago registrado", s.id);
  }
  /* admin: registra un cobro (inicial o fee de mantenimiento) */
  function pay(id, d) {
    admin(); const s = must(id, ["cotizada", "seleccion", "activa", "suspendida"]);
    const amount = money(d.amount), ref = String(d.ref || "").trim().slice(0, 60);
    if (!(amount > 0) || !ref) fail("Indique el monto y la referencia del comprobante.");
    const fee = d.concept === "fee";
    if (fee && !["activa", "suspendida"].includes(s.status)) fail("El fee se registra con la suscripción activa.");
    if (!fee && !["cotizada", "seleccion"].includes(s.status)) fail("El pago inicial ya fue registrado.");
    if (!fee && amount < s.price.setup) fail("El monto es menor al pago inicial acordado.");
    s.payments.push({ date: day(), concept: fee ? "Fee de mantenimiento" : "Pago inicial", amount, method: String(d.method || "Transferencia"), ref });
    if (fee) { if (amount >= s.price.fee) s.nextFee = addMonths(s.nextFee || day(), s.price.period === "mensual" ? 1 : 12) }
    else s.status = "pago";
    hist(s, (fee ? "Fee" : "Pago") + " " + s.price.cur + " " + amount + " (" + ref + ")"); save(); log("Pago registrado", s.id + " · " + ref);
  }
  function activate(id) {
    admin(); const s = must(id, ["pago"]);
    if (s.type === "individual") {
      if (cfg().users.some(u => u.user.toLowerCase() === s.client.email)) fail("Ya existe un usuario con ese mail.");
      if (!s.pending) fail("La solicitud no tiene contraseña.");
      cfg().users.push(Object.assign({ id: "u" + s.id.toLowerCase(), user: s.client.email, name: s.client.contact, roles: ["alumno"], mode: "plan", courses: [], plan: s.id, active: true, created: day(), kind: "particular" }, s.pending));
      delete s.pending;
    }
    s.status = "activa"; s.start = day(); s.end = s.months ? addMonths(day(), s.months) : "";
    if (s.price.fee > 0) s.nextFee = addMonths(day(), s.price.period === "mensual" ? 1 : 12);
    hist(s, "Acceso activado" + (s.end ? " hasta " + s.end : "")); save(); log("Suscripción activada", s.id);
  }
  function setStatus(id, to, why) {
    admin(); const s = must(id);
    if (to === "suspendida" && s.status !== "activa") fail("Solo se suspende una suscripción activa.");
    if (to === "activa" && s.status !== "suspendida") fail("Solo se reactiva una suscripción suspendida.");
    if (!["suspendida", "activa", "cancelada"].includes(to) || s.status === "cancelada") fail("Cambio no permitido.");
    s.status = to; if (to === "cancelada") delete s.pending;
    hist(s, STATUS[to] + (why ? ": " + why : "")); save(); log("Suscripción " + STATUS[to].toLowerCase(), s.id);
  }
  /* crea los usuarios de una organización; devuelve las contraseñas una sola vez */
  async function seats(id, mails) {
    admin(); const s = must(id); if (s.type === "individual" || ["solicitud", "cancelada"].includes(s.status)) fail("Primero registre la propuesta o el convenio.");
    const list = [...new Set(mails.map(m => m.trim().toLowerCase()).filter(Boolean))];
    const used = cfg().users.filter(u => u.plan === s.id).length;
    if (!list.length) fail("Ingrese al menos un mail.");
    if (used + list.length > s.seats) fail("Supera los " + s.seats + " usuarios acordados (ya hay " + used + ").");
    const bad = list.find(m => !mailOk(m) || cfg().users.some(u => u.user.toLowerCase() === m));
    if (bad) fail("Mail inválido o ya registrado: " + bad);
    const out = [];
    for (const m of list) { const pw = genPass(); await addUser({ user: m, name: m.split("@")[0], roles: [s.type === "inhouse" ? "inhouse" : "alumno"], mode: "plan", plan: s.id }, pw); out.push({ user: m, pass: pw }) }
    hist(s, out.length + " usuarios creados"); save(); return out;
  }
  function withdraw(reason) {
    const x = session(); if (!x || !x.user.plan) fail("Sin suscripción.");
    const s = must(x.user.plan); if (s.type !== "individual" || s.withdraw) fail("Ya hay una solicitud registrada.");
    s.withdraw = { date: day(), reason: String(reason || "").slice(0, 400) }; hist(s, "Solicitud de arrepentimiento"); save(); log("Arrepentimiento solicitado", s.id);
  }

  w.H3LA = { ROLES, NAMES, CAPS, INTERNA, TYPES, STEPS, STATUS, MINPASS, cfg, reload, log, logs, genPass, weak, session, touch, login, logout, setView, access, has, cap, subOf, live, amountFor,
    addUser, updateUser, setActive, setPassword, setRoleCourse, setCap, setPrices, exportCfg, importCfg, reset,
    request, quote, agreement, choose, payAgreed, pay, activate, setStatus, seats, withdraw, today: day, requireAdmin: admin, save };
})(window);
