"use strict";
/* Campus Virtual H3L · pantalla de ingreso por perfil, en 4 idiomas (español por defecto). Autor: Leandro Collell. */
const INGRESO = (() => {
  const LKEY = "h3l_campus_lang", MAIL = "info@h3lglobalenergy.com";
  const T = {
    es: { page: "Campus Virtual H3L · Ingreso", site: "Volver al sitio", lang: "Idioma", lead: "Formación en Oil & Gas, transición energética y ciencia de datos.", test: "Versión de prueba en Desarrollo: usuarios, cursos asignados y montos son de ejemplo.",
      title: "Ingresar al campus", role: "Perfil", alumno: ["Estudiante", "Mis cursos, notas y certificados"], docente: ["Docente", "Cursos a cargo y seguimiento"], coordinador: ["Coordinador", "Vista de cursos y avance"], interna: ["Capacitación Interna", "Formación para partners H3L"], inhouse: ["Capacitación In House", "Cursos del convenio de su organización"],
      user: "Mail o usuario", pass: "Contraseña", show: "Mostrar", hide: "Ocultar", caps: "Bloq Mayús está activado.", enter: "Ingresar", wait: "Verificando…",
      empty: "Complete su mail y su contraseña.", bad: "El mail o la contraseña no coinciden. Revíselos e intente de nuevo.", norole: "Su usuario no tiene habilitado ese perfil. Elija otro o escriba a {m}.", off: "Su usuario está desactivado. Escriba a {m}.", lock: "Demasiados intentos. Espere {n} min y vuelva a probar.", nosec: "Abra esta página con una conexión segura (https).",
      forgot: "¿Olvidó su contraseña? Escriba a", none: "¿Todavía no tiene acceso?", subP: "Suscribirse como particular", subO: "Universidades, empresas e In House" },
    en: { page: "H3L Virtual Campus · Sign in", site: "Back to website", lang: "Language", lead: "Training in oil and gas, energy transition and data science.", test: "Test version in Development: users, assigned courses and amounts are examples.",
      title: "Sign in to the campus", role: "Profile", alumno: ["Student", "My courses, grades and certificates"], docente: ["Teacher", "Assigned courses and tracking"], coordinador: ["Coordinator", "Courses and progress overview"], interna: ["Internal Training", "Training for H3L partners"], inhouse: ["In-House Training", "Courses agreed with your organisation"],
      user: "Email or username", pass: "Password", show: "Show", hide: "Hide", caps: "Caps Lock is on.", enter: "Sign in", wait: "Checking…",
      empty: "Enter your email and password.", bad: "The email or password does not match. Check them and try again.", norole: "Your user does not have that profile. Pick another one or write to {m}.", off: "Your user is disabled. Write to {m}.", lock: "Too many attempts. Wait {n} min and try again.", nosec: "Open this page over a secure (https) connection.",
      forgot: "Forgot your password? Write to", none: "No access yet?", subP: "Subscribe as an individual", subO: "Universities, companies and In-House" },
    fr: { page: "Campus virtuel H3L · Connexion", site: "Retour au site", lang: "Langue", lead: "Formation en pétrole et gaz, transition énergétique et science des données.", test: "Version d’essai en développement : utilisateurs, cours attribués et montants sont des exemples.",
      title: "Se connecter au campus", role: "Profil", alumno: ["Étudiant", "Mes cours, notes et certificats"], docente: ["Enseignant", "Cours assignés et suivi"], coordinador: ["Coordinateur", "Vue des cours et de la progression"], interna: ["Formation interne", "Formation des partenaires H3L"], inhouse: ["Formation In-House", "Cours convenus avec votre organisation"],
      user: "E-mail ou identifiant", pass: "Mot de passe", show: "Afficher", hide: "Masquer", caps: "Le verrouillage des majuscules est activé.", enter: "Se connecter", wait: "Vérification…",
      empty: "Saisissez votre e-mail et votre mot de passe.", bad: "L’e-mail ou le mot de passe ne correspond pas. Vérifiez et réessayez.", norole: "Ce profil n’est pas activé pour votre compte. Choisissez-en un autre ou écrivez à {m}.", off: "Votre compte est désactivé. Écrivez à {m}.", lock: "Trop de tentatives. Patientez {n} min puis réessayez.", nosec: "Ouvrez cette page avec une connexion sécurisée (https).",
      forgot: "Mot de passe oublié ? Écrivez à", none: "Pas encore d’accès ?", subP: "S’abonner à titre individuel", subO: "Universités, entreprises et In-House" },
    pt: { page: "Campus Virtual H3L · Acesso", site: "Voltar ao site", lang: "Idioma", lead: "Formação em óleo e gás, transição energética e ciência de dados.", test: "Versão de teste em Desenvolvimento: usuários, cursos atribuídos e valores são exemplos.",
      title: "Entrar no campus", role: "Perfil", alumno: ["Estudante", "Meus cursos, notas e certificados"], docente: ["Docente", "Cursos sob responsabilidade e acompanhamento"], coordinador: ["Coordenador", "Visão dos cursos e do progresso"], interna: ["Capacitação Interna", "Formação para parceiros H3L"], inhouse: ["Capacitação In House", "Cursos do convênio da sua organização"],
      user: "E-mail ou usuário", pass: "Senha", show: "Mostrar", hide: "Ocultar", caps: "Caps Lock está ativado.", enter: "Entrar", wait: "Verificando…",
      empty: "Preencha seu e-mail e sua senha.", bad: "O e-mail ou a senha não conferem. Revise e tente novamente.", norole: "Seu usuário não tem esse perfil. Escolha outro ou escreva para {m}.", off: "Seu usuário está desativado. Escreva para {m}.", lock: "Muitas tentativas. Aguarde {n} min e tente de novo.", nosec: "Abra esta página com uma conexão segura (https).",
      forgot: "Esqueceu a senha? Escreva para", none: "Ainda não tem acesso?", subP: "Assinar como pessoa física", subO: "Universidades, empresas e In House" }
  };
  const lang = () => { let l; try { l = localStorage.getItem(LKEY) } catch (e) { } const q = new URLSearchParams(location.search).get("lang"); return T[q] ? q : T[l] ? l : "es" };
  const setLang = l => { try { localStorage.setItem(LKEY, l) } catch (e) { } };

  /* mapa de contornos estructurales (anticlinal con falla y pozos): dibujo propio, sin datos reales */
  function map() {
    const ring = (i) => {
      const cx = 330 - i * 5, cy = 300 + i * 7, rx = 34 + i * 38, ry = 22 + i * 25, p = [];
      for (let k = 0; k < 72; k++) {
        const a = k / 72 * Math.PI * 2, w = 1 + .07 * Math.sin(3 * a + i * .55) + .045 * Math.sin(5 * a - i * .3), c = Math.cos(a), s = Math.sin(a);
        const x = c * rx * w, y = s * ry * w, t = -.42;
        p.push([cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)]);
      }
      const m = (a, b) => ((a[0] + b[0]) / 2).toFixed(1) + " " + ((a[1] + b[1]) / 2).toFixed(1);
      return "M" + m(p[71], p[0]) + p.map((q, k) => "Q" + q[0].toFixed(1) + " " + q[1].toFixed(1) + " " + m(q, p[(k + 1) % 72])).join("") + "Z";
    };
    const wells = [[318, 292], [372, 262], [270, 345], [412, 330]];
    return `<svg class="map" viewBox="0 0 640 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      ${Array.from({ length: 11 }, (_, i) => `<path class="iso${i === 2 ? " owc" : i % 5 === 4 ? " idx" : ""}" pathLength="1" d="${ring(i)}"/>`).join("")}
      <path class="fault" d="M96 96 C190 190 205 250 246 300 S330 450 396 560"/>
      ${wells.map(([x, y], i) => `<g class="well${i < 2 ? " prod" : ""}"><circle cx="${x}" cy="${y}" r="5"/><path d="M${x - 9} ${y}h18M${x} ${y - 9}v18"/></g>`).join("")}
    </svg>`;
  }

  function mount(root) {
    let l = lang(), role = new URLSearchParams(location.search).get("rol"), msg = null, busy = false;
    if (!H3LA.ROLES.includes(role)) role = "alumno";
    const t = k => T[l][k];
    const say = () => { const e = $("#lmsg"); if (e) e.textContent = msg ? t(msg[0]).replace("{m}", MAIL).replace("{n}", msg[1]) : "" };
    function draw() {
      const keepU = ($("#lu") || {}).value || "", keepP = ($("#lp") || {}).value || "";
      document.documentElement.lang = l; document.title = t("page"); document.body.classList.add("in-login");
      root.innerHTML = `<div class="lg">
        <header class="lg-top"><a href="../" class="lg-logo"><img src="../LOGO_H3L.png" alt="H3L Global Energy"></a><a href="../" class="lg-back">${t("site")}</a>
          <label class="lg-lang"><span class="vh">${t("lang")}</span><select id="llang">${[["es", "Español"], ["en", "English"], ["fr", "Français"], ["pt", "Português"]].map(([k, n]) => `<option value="${k}" ${k === l ? "selected" : ""}>${n}</option>`).join("")}</select></label></header>
        <div class="lg-body">
          <section class="lg-art">${map()}<div class="lg-hero"><p class="lg-h">Campus Virtual H3L</p><p>${t("lead")}</p></div><p class="lg-test">${t("test")}</p></section>
          <main class="lg-form"><form id="lf" novalidate>
            <h1>${t("title")}</h1>
            <fieldset><legend>${t("role")}</legend><div class="lg-roles">${H3LA.ROLES.map(r => `<label class="lg-role"><input type="radio" name="rol" value="${r}" ${r === role ? "checked" : ""}><span><b>${t(r)[0]}</b><small>${t(r)[1]}</small></span></label>`).join("")}</div></fieldset>
            <label class="lg-f" for="lu">${t("user")}</label>
            <input id="lu" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
            <label class="lg-f" for="lp">${t("pass")}</label>
            <div class="lg-pw"><input id="lp" name="password" type="password" autocomplete="current-password" required><button type="button" id="leye" aria-pressed="false" aria-controls="lp">${t("show")}</button></div>
            <p id="lcaps" class="lg-caps" hidden>${t("caps")}</p>
            <p id="lmsg" class="lg-msg" role="alert"></p>
            <button type="submit" id="lgo" class="lg-go">${t("enter")}</button>
            <p class="lg-help">${t("forgot")} <a href="mailto:${MAIL}">${MAIL}</a></p>
            <div class="lg-new"><b>${t("none")}</b><a href="suscripcion/?tipo=individual">${t("subP")}</a><a href="suscripcion/?tipo=universidad">${t("subO")}</a></div>
          </form></main>
        </div>
        <footer class="lg-foot">© 2026 H3L Global Energy S.R.L.</footer></div>`;
      $("#lu").value = keepU; $("#lp").value = keepP; say();
      $("#llang").onchange = e => { l = e.target.value; setLang(l); draw(); $("#llang").focus() };
      $$("input[name=rol]").forEach(r => r.onchange = () => { role = r.value; msg = null; say() });
      $("#leye").onclick = () => { const p = $("#lp"), on = p.type === "password"; p.type = on ? "text" : "password"; $("#leye").textContent = t(on ? "hide" : "show"); $("#leye").setAttribute("aria-pressed", on) };
      const caps = e => { if (e.getModifierState) $("#lcaps").hidden = !e.getModifierState("CapsLock") };
      $("#lp").onkeydown = caps; $("#lp").onkeyup = caps; $("#lp").onblur = () => { $("#lcaps").hidden = true };
      $("#lf").onsubmit = async e => {
        e.preventDefault(); if (busy) return;
        const u = $("#lu").value.trim(), p = $("#lp").value;
        if (!u || !p) { msg = ["empty"]; say(); $(u ? "#lp" : "#lu").focus(); return }
        const go = $("#lgo"); busy = true; msg = null; say(); go.disabled = true; go.classList.add("busy"); go.textContent = t("wait");
        let r; try { r = await H3LA.login(u, p, role) } catch (err) { r = { error: "nosec" } }
        if (r.ok) { location.reload(); return }
        busy = false; go.disabled = false; go.classList.remove("busy"); go.textContent = t("enter");
        msg = [r.error, r.min]; say(); $("#lp").select();
      };
    }
    setLang(l); draw();
    if (matchMedia("(min-width:900px)").matches) $("#lu").focus();
  }
  return { mount, T, lang, setLang };
})();
