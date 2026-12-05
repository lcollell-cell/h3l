"use strict";
/* Campus Virtual H3L · suscripción paso a paso (particular, universidad, empresa, In House) en 4 idiomas. Autor: Leandro Collell.
   Pago SIMULADO: no se piden datos de tarjeta ni se cobra. La solicitud queda en este navegador (versión de prueba sin servidor). */
(function () {
  const LKEY = "h3l_campus_lang", MAIL = "info@h3lglobalenergy.com";
  const T = {
    es: { loc: "es-AR", page: "Suscripción · Campus Virtual H3L", back: "Volver al ingreso", lang: "Idioma", title: "Suscripción a cursos H3L", sub: "Elija la modalidad y complete los pasos.",
      types: { individual: ["Particular", "Elige cursos y paga en línea"], universidad: ["Universidad", "Pago inicial y mantenimiento"], empresa: ["Empresa", "Pago inicial y mantenimiento"], inhouse: ["In House", "Cursos a medida por convenio"] },
      steps: { individual: ["Cursos", "Sus datos", "Resumen", "Pago", "Confirmación"], org: ["Cursos", "Usuarios", "Organización", "Resumen", "Confirmación"], inhouse: ["Cursos de interés", "Participantes", "Organización", "Resumen", "Confirmación"] },
      sel: "{n} elegidos", pickT: "Elija los cursos", pickI: "Los primeros {f} cursos son gratis; cada curso adicional cuesta {p} (pago único).", pickO: "Marque los cursos que quiere incluir en la propuesta.", pickH: "Marque los cursos de interés. Los disponibles y el monto quedan fijados en el convenio.",
      name: "Nombre y apellido", email: "Mail", emailU: "Será su usuario del campus.", country: "País", tax: "Identificación fiscal", opt: "(opcional)", pass: "Contraseña", pass2: "Repetir contraseña", passH: "Mínimo {n} caracteres, con letras y números.", org: "Nombre de la organización", contact: "Persona de contacto", cemail: "Mail de contacto", notes: "Comentarios",
      seats: "Cantidad de usuarios", part: "Cantidad de participantes", period: "Período del fee de mantenimiento", yearly: "Anual", monthly: "Mensual",
      sumT: "Revise antes de continuar", course: "Curso", price: "Precio", free: "Gratis", total: "Total", once: "Pago único, acceso permanente. El acceso se habilita cuando el administrador confirma el pago.",
      model: "Modalidad", modelO: "Pago inicial más fee de mantenimiento ({p}). H3L le envía una propuesta con los montos.", modelH: "Convenio In House: se acuerdan los cursos disponibles, cuántos se eligen y el monto. Después los participantes eligen en el campus y se paga lo pactado.",
      termsI: "Acepto las condiciones. Puedo pedir el arrepentimiento mientras el avance de cada curso sea menor al 50 %.", termsO: "Autorizo a H3L a usar estos datos para responder esta solicitud.", privacy: "Política de privacidad",
      payT: "Pago", sim: "Pago simulado", simP: "Esta es una versión de prueba: no se piden datos de tarjeta, no se cobra y no se emite factura. En la versión definitiva se paga en la plataforma de un proveedor de pagos.", pay: "Confirmar pago simulado de {t}", noPay: "No hay monto a pagar. Confirme para pedir la activación.", confirmFree: "Confirmar suscripción", send: "Enviar solicitud",
      doneI: "Suscripción registrada", doneO: "Solicitud registrada", ref: "Número de referencia", nextT: "Qué sigue", nextI: ["El administrador verifica el pago y activa su acceso.", "Ingrese al campus con su mail y la contraseña que eligió, perfil Estudiante."], nextO: ["H3L prepara la propuesta con pago inicial y fee de mantenimiento.", "Al aceptar y acreditarse el pago, se crean los usuarios y se activa el acceso."], nextH: ["H3L acuerda con usted los cursos, los participantes y el monto del convenio.", "Los participantes ingresan, eligen los cursos y se registra el pago pactado.", "El administrador activa el acceso."],
      receipt: "Descargar comprobante de ejemplo", rcTitle: "COMPROBANTE DE EJEMPLO, sin valor fiscal", rcDate: "Fecha", toLogin: "Ir al ingreso", again: "Cargar otra solicitud", local: "Versión de prueba: la solicitud queda guardada solo en este navegador; no se envía a H3L. Para una consulta real escriba a {m}.",
      next: "Continuar", prev: "Volver", yourT: "Su selección", none: "Todavía no eligió cursos.", quoteLater: "Montos a confirmar en la propuesta.",
      e: { courses: "Elija al menos un curso.", fields: "Complete los campos obligatorios con un mail válido.", weak: "La contraseña no cumple el mínimo pedido.", match: "Las contraseñas no coinciden.", exists: "Ese mail ya tiene un usuario o una suscripción. Escriba a {m}.", seats: "Indique una cantidad entre 1 y 5000.", terms: "Marque la casilla para continuar.", other: "No se pudo registrar. Pruebe de nuevo.", nosec: "Abra esta página con una conexión segura (https)." } },
    en: { loc: "en-GB", page: "Subscription · H3L Virtual Campus", back: "Back to sign in", lang: "Language", title: "Subscribe to H3L courses", sub: "Choose a plan type and follow the steps.",
      types: { individual: ["Individual", "Pick courses and pay online"], universidad: ["University", "Setup payment and maintenance"], empresa: ["Company", "Setup payment and maintenance"], inhouse: ["In-House", "Tailored courses by agreement"] },
      steps: { individual: ["Courses", "Your details", "Summary", "Payment", "Confirmation"], org: ["Courses", "Users", "Organisation", "Summary", "Confirmation"], inhouse: ["Courses of interest", "Participants", "Organisation", "Summary", "Confirmation"] },
      sel: "{n} selected", pickT: "Choose your courses", pickI: "The first {f} courses are free; each additional course costs {p} (one-off payment).", pickO: "Tick the courses to include in the proposal.", pickH: "Tick the courses of interest. Available courses and price are set in the agreement.",
      name: "Full name", email: "Email", emailU: "This will be your campus username.", country: "Country", tax: "Tax ID", opt: "(optional)", pass: "Password", pass2: "Repeat password", passH: "At least {n} characters, with letters and numbers.", org: "Organisation name", contact: "Contact person", cemail: "Contact email", notes: "Comments",
      seats: "Number of users", part: "Number of participants", period: "Maintenance fee period", yearly: "Yearly", monthly: "Monthly",
      sumT: "Check before you continue", course: "Course", price: "Price", free: "Free", total: "Total", once: "One-off payment, permanent access. Access is enabled once the administrator confirms the payment.",
      model: "Plan", modelO: "Setup payment plus maintenance fee ({p}). H3L sends you a proposal with the amounts.", modelH: "In-House agreement: available courses, how many can be chosen and the price are agreed. Participants then choose in the campus and the agreed amount is paid.",
      termsI: "I accept the terms. I can withdraw while progress in every course is below 50 %.", termsO: "I authorise H3L to use these details to answer this request.", privacy: "Privacy policy",
      payT: "Payment", sim: "Simulated payment", simP: "This is a test version: no card data is requested, nothing is charged and no invoice is issued. The final version will pay on a payment provider’s platform.", pay: "Confirm simulated payment of {t}", noPay: "There is nothing to pay. Confirm to request activation.", confirmFree: "Confirm subscription", send: "Send request",
      doneI: "Subscription registered", doneO: "Request registered", ref: "Reference number", nextT: "What happens next", nextI: ["The administrator checks the payment and activates your access.", "Sign in with your email and chosen password, using the Student profile."], nextO: ["H3L prepares a proposal with setup payment and maintenance fee.", "Once accepted and paid, users are created and access is activated."], nextH: ["H3L agrees courses, participants and price with you.", "Participants sign in, choose courses and the agreed payment is registered.", "The administrator activates access."],
      receipt: "Download sample receipt", rcTitle: "SAMPLE RECEIPT, no tax value", rcDate: "Date", toLogin: "Go to sign in", again: "New request", local: "Test version: the request is stored only in this browser and is not sent to H3L. For a real enquiry write to {m}.",
      next: "Continue", prev: "Back", yourT: "Your selection", none: "No courses chosen yet.", quoteLater: "Amounts to be confirmed in the proposal.",
      e: { courses: "Choose at least one course.", fields: "Complete the required fields with a valid email.", weak: "The password does not meet the minimum.", match: "The passwords do not match.", exists: "That email already has a user or subscription. Write to {m}.", seats: "Enter a number between 1 and 5000.", terms: "Tick the box to continue.", other: "It could not be registered. Try again.", nosec: "Open this page over a secure (https) connection." } },
    fr: { loc: "fr-FR", page: "Abonnement · Campus virtuel H3L", back: "Retour à la connexion", lang: "Langue", title: "S’abonner aux cours H3L", sub: "Choisissez la formule et suivez les étapes.",
      types: { individual: ["Particulier", "Choisir des cours et payer en ligne"], universidad: ["Université", "Paiement initial et maintenance"], empresa: ["Entreprise", "Paiement initial et maintenance"], inhouse: ["In-House", "Cours sur mesure par convention"] },
      steps: { individual: ["Cours", "Vos données", "Récapitulatif", "Paiement", "Confirmation"], org: ["Cours", "Utilisateurs", "Organisation", "Récapitulatif", "Confirmation"], inhouse: ["Cours souhaités", "Participants", "Organisation", "Récapitulatif", "Confirmation"] },
      sel: "{n} choisis", pickT: "Choisissez les cours", pickI: "Les {f} premiers cours sont gratuits ; chaque cours supplémentaire coûte {p} (paiement unique).", pickO: "Cochez les cours à inclure dans la proposition.", pickH: "Cochez les cours qui vous intéressent. Les cours disponibles et le montant sont fixés dans la convention.",
      name: "Nom et prénom", email: "E-mail", emailU: "Ce sera votre identifiant sur le campus.", country: "Pays", tax: "Identifiant fiscal", opt: "(facultatif)", pass: "Mot de passe", pass2: "Répéter le mot de passe", passH: "Au moins {n} caractères, avec lettres et chiffres.", org: "Nom de l’organisation", contact: "Personne de contact", cemail: "E-mail de contact", notes: "Commentaires",
      seats: "Nombre d’utilisateurs", part: "Nombre de participants", period: "Périodicité des frais de maintenance", yearly: "Annuelle", monthly: "Mensuelle",
      sumT: "Vérifiez avant de continuer", course: "Cours", price: "Prix", free: "Gratuit", total: "Total", once: "Paiement unique, accès permanent. L’accès est activé après confirmation du paiement par l’administrateur.",
      model: "Formule", modelO: "Paiement initial plus frais de maintenance ({p}). H3L vous envoie une proposition avec les montants.", modelH: "Convention In-House : les cours disponibles, le nombre à choisir et le montant sont convenus. Les participants choisissent ensuite sur le campus et le montant convenu est réglé.",
      termsI: "J’accepte les conditions. Je peux me rétracter tant que la progression de chaque cours est inférieure à 50 %.", termsO: "J’autorise H3L à utiliser ces données pour répondre à cette demande.", privacy: "Politique de confidentialité",
      payT: "Paiement", sim: "Paiement simulé", simP: "Version d’essai : aucune donnée de carte n’est demandée, rien n’est débité et aucune facture n’est émise. La version définitive passera par la plateforme d’un prestataire de paiement.", pay: "Confirmer le paiement simulé de {t}", noPay: "Rien à payer. Confirmez pour demander l’activation.", confirmFree: "Confirmer l’abonnement", send: "Envoyer la demande",
      doneI: "Abonnement enregistré", doneO: "Demande enregistrée", ref: "Numéro de référence", nextT: "Prochaines étapes", nextI: ["L’administrateur vérifie le paiement et active votre accès.", "Connectez-vous avec votre e-mail et le mot de passe choisi, profil Étudiant."], nextO: ["H3L prépare la proposition avec paiement initial et frais de maintenance.", "Après acceptation et paiement, les utilisateurs sont créés et l’accès activé."], nextH: ["H3L convient avec vous des cours, des participants et du montant.", "Les participants se connectent, choisissent les cours et le paiement convenu est enregistré.", "L’administrateur active l’accès."],
      receipt: "Télécharger le reçu d’exemple", rcTitle: "REÇU D’EXEMPLE, sans valeur fiscale", rcDate: "Date", toLogin: "Aller à la connexion", again: "Nouvelle demande", local: "Version d’essai : la demande reste uniquement dans ce navigateur et n’est pas envoyée à H3L. Pour une demande réelle, écrivez à {m}.",
      next: "Continuer", prev: "Retour", yourT: "Votre sélection", none: "Aucun cours choisi.", quoteLater: "Montants à confirmer dans la proposition.",
      e: { courses: "Choisissez au moins un cours.", fields: "Remplissez les champs obligatoires avec un e-mail valide.", weak: "Le mot de passe ne respecte pas le minimum.", match: "Les mots de passe ne correspondent pas.", exists: "Cet e-mail a déjà un compte ou un abonnement. Écrivez à {m}.", seats: "Indiquez un nombre entre 1 et 5000.", terms: "Cochez la case pour continuer.", other: "Enregistrement impossible. Réessayez.", nosec: "Ouvrez cette page avec une connexion sécurisée (https)." } },
    pt: { loc: "pt-BR", page: "Assinatura · Campus Virtual H3L", back: "Voltar ao acesso", lang: "Idioma", title: "Assinatura de cursos H3L", sub: "Escolha a modalidade e siga as etapas.",
      types: { individual: ["Pessoa física", "Escolha cursos e pague on-line"], universidad: ["Universidade", "Pagamento inicial e manutenção"], empresa: ["Empresa", "Pagamento inicial e manutenção"], inhouse: ["In House", "Cursos sob medida por convênio"] },
      steps: { individual: ["Cursos", "Seus dados", "Resumo", "Pagamento", "Confirmação"], org: ["Cursos", "Usuários", "Organização", "Resumo", "Confirmação"], inhouse: ["Cursos de interesse", "Participantes", "Organização", "Resumo", "Confirmação"] },
      sel: "{n} escolhidos", pickT: "Escolha os cursos", pickI: "Os primeiros {f} cursos são grátis; cada curso adicional custa {p} (pagamento único).", pickO: "Marque os cursos que deseja incluir na proposta.", pickH: "Marque os cursos de interesse. Os disponíveis e o valor são definidos no convênio.",
      name: "Nome e sobrenome", email: "E-mail", emailU: "Será seu usuário no campus.", country: "País", tax: "Identificação fiscal", opt: "(opcional)", pass: "Senha", pass2: "Repetir a senha", passH: "Mínimo de {n} caracteres, com letras e números.", org: "Nome da organização", contact: "Pessoa de contato", cemail: "E-mail de contato", notes: "Comentários",
      seats: "Quantidade de usuários", part: "Quantidade de participantes", period: "Periodicidade da taxa de manutenção", yearly: "Anual", monthly: "Mensal",
      sumT: "Confira antes de continuar", course: "Curso", price: "Preço", free: "Grátis", total: "Total", once: "Pagamento único, acesso permanente. O acesso é liberado quando o administrador confirma o pagamento.",
      model: "Modalidade", modelO: "Pagamento inicial mais taxa de manutenção ({p}). A H3L envia uma proposta com os valores.", modelH: "Convênio In House: combinam-se os cursos disponíveis, quantos podem ser escolhidos e o valor. Depois os participantes escolhem no campus e paga-se o combinado.",
      termsI: "Aceito as condições. Posso desistir enquanto o avanço de cada curso for menor que 50 %.", termsO: "Autorizo a H3L a usar estes dados para responder a esta solicitação.", privacy: "Política de privacidade",
      payT: "Pagamento", sim: "Pagamento simulado", simP: "Versão de teste: não são pedidos dados de cartão, nada é cobrado e nenhuma nota é emitida. Na versão definitiva o pagamento será feito na plataforma de um provedor de pagamentos.", pay: "Confirmar pagamento simulado de {t}", noPay: "Não há valor a pagar. Confirme para pedir a ativação.", confirmFree: "Confirmar assinatura", send: "Enviar solicitação",
      doneI: "Assinatura registrada", doneO: "Solicitação registrada", ref: "Número de referência", nextT: "Próximos passos", nextI: ["O administrador verifica o pagamento e ativa seu acesso.", "Entre com seu e-mail e a senha escolhida, perfil Estudante."], nextO: ["A H3L prepara a proposta com pagamento inicial e taxa de manutenção.", "Com o aceite e o pagamento, os usuários são criados e o acesso é ativado."], nextH: ["A H3L combina com você os cursos, os participantes e o valor.", "Os participantes entram, escolhem os cursos e o pagamento combinado é registrado.", "O administrador ativa o acesso."],
      receipt: "Baixar recibo de exemplo", rcTitle: "RECIBO DE EXEMPLO, sem valor fiscal", rcDate: "Data", toLogin: "Ir para o acesso", again: "Nova solicitação", local: "Versão de teste: a solicitação fica salva somente neste navegador e não é enviada à H3L. Para uma consulta real, escreva para {m}.",
      next: "Continuar", prev: "Voltar", yourT: "Sua seleção", none: "Nenhum curso escolhido.", quoteLater: "Valores a confirmar na proposta.",
      e: { courses: "Escolha pelo menos um curso.", fields: "Preencha os campos obrigatórios com um e-mail válido.", weak: "A senha não atende ao mínimo.", match: "As senhas não conferem.", exists: "Esse e-mail já tem usuário ou assinatura. Escreva para {m}.", seats: "Informe um número entre 1 e 5000.", terms: "Marque a caixa para continuar.", other: "Não foi possível registrar. Tente novamente.", nosec: "Abra esta página com uma conexão segura (https)." } }
  };
  const q = new URLSearchParams(location.search);
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let lang; try { lang = localStorage.getItem(LKEY) } catch (e) { }
  if (T[q.get("lang")]) lang = q.get("lang"); if (!T[lang]) lang = "es";
  const blank = () => ({ courses: [], client: { country: "" }, password: "", password2: "", seats: "", period: "anual", terms: false });
  const S = { type: H3LA.STEPS[q.get("tipo")] ? q.get("tipo") : "individual", step: 0, d: blank(), err: "", done: null, busy: false, open: {} };
  if (q.get("c")) S.d.courses = [q.get("c")];
  let CAT = null, EN = {};
  const t = (k, v) => { let s = T[lang][k]; if (v) s = s.replace(/\{(\w+)\}/g, (m, n) => v[n] ?? m); return s };
  const group = () => S.type === "individual" ? "individual" : S.type === "inhouse" ? "inhouse" : "org";
  const money = v => H3LA.cfg().prices.cur + " " + Number(v).toLocaleString(T[lang].loc, { maximumFractionDigits: 2 });
  const total = () => H3LA.amountFor(S.d.courses.length);
  const title = id => { const m = CAT.courses.find(c => c.id === id); return (lang === "en" && EN.courses && EN.courses[id] && EN.courses[id].title) || (m ? m.title : id) };
  const secTitle = s => (lang === "en" && EN.sections && EN.sections[s.id] && EN.sections[s.id].title) || s.title;

  const input = (k, label, type, extra, hint, full) => `<label class="f${full ? " full" : ""}">${label}${type === "area" ? `<textarea class="in" data-k="${k}" rows="3" maxlength="600">${esc(S.d.client[k] || "")}</textarea>` : `<input type="${type || "text"}" data-k="${k}" value="${esc(k in S.d.client ? S.d.client[k] : S.d[k] || "")}" ${extra || ""}>`}${hint ? `<small>${hint}</small>` : ""}</label>`;
  function courses() {
    const p = H3LA.cfg().prices, h = S.type === "individual" ? t("pickI", { f: p.free, p: money(p.individual) }) : t(S.type === "inhouse" ? "pickH" : "pickO");
    return `<h2>${t("pickT")}</h2><p class="sx-sub">${h}</p>${CAT.sections.map((s, i) => { const l = s.courses.filter(id => CAT.courses.some(c => c.id === id)), n = l.filter(id => S.d.courses.includes(id)).length, open = S.open[s.id] ?? (i === 0 || n > 0);
      return `<details data-s="${s.id}" ${open ? "open" : ""}><summary>${esc(secTitle(s))}<span>${n ? t("sel", { n }) : l.length}</span></summary>${l.map(id => `<label class="sx-ck"><input type="checkbox" data-c="${id}" ${S.d.courses.includes(id) ? "checked" : ""}> ${esc(title(id))}</label>`).join("")}</details>` }).join("")}`;
  }
  function details() {
    if (S.type === "individual") return `<h2>${T[lang].steps.individual[1]}</h2><div class="sx-grid">${input("contact", t("name"), "text", 'autocomplete="name"')}${input("email", t("email"), "email", 'autocomplete="email"', t("emailU"))}${input("country", t("country"), "text", 'autocomplete="country-name"')}${input("tax", t("tax") + " " + t("opt"))}${input("password", t("pass"), "password", 'autocomplete="new-password"', t("passH", { n: H3LA.MINPASS }))}${input("password2", t("pass2"), "password", 'autocomplete="new-password"')}</div>`;
    return `<h2>${T[lang].steps[group()][1]}</h2><div class="sx-grid">${input("seats", t(S.type === "inhouse" ? "part" : "seats"), "number", 'min="1" max="5000"')}${S.type !== "inhouse" ? `<label class="f">${t("period")}<select class="in" data-k="period"><option value="anual" ${S.d.period === "anual" ? "selected" : ""}>${t("yearly")}</option><option value="mensual" ${S.d.period === "mensual" ? "selected" : ""}>${t("monthly")}</option></select></label>` : ""}</div>`;
  }
  const orgData = () => `<h2>${T[lang].steps[group()][2]}</h2><div class="sx-grid">${input("org", t("org"), "text", 'autocomplete="organization"', "", true)}${input("contact", t("contact"), "text", 'autocomplete="name"')}${input("email", t("cemail"), "email", 'autocomplete="email"')}${input("country", t("country"), "text", 'autocomplete="country-name"')}${input("tax", t("tax") + " " + t("opt"))}${input("notes", t("notes") + " " + t("opt"), "area", "", "", true)}</div>`;
  function summary() {
    const ind = S.type === "individual", p = H3LA.cfg().prices, c = S.d.client;
    const rows = S.d.courses.map((id, i) => `<tr><td>${esc(title(id))}</td>${ind ? `<td class="n">${i < p.free ? t("free") : money(p.individual)}</td>` : ""}</tr>`).join("");
    return `<h2>${t("sumT")}</h2><table>${rows}${ind ? `<tr><td><b>${t("total")}</b></td><td class="n"><b>${money(total())}</b></td></tr>` : ""}</table>
    <div class="sx-box">${ind ? `<p><b>${esc(c.contact)}</b>, ${esc(c.email)}, ${esc(c.country)}</p><p>${t("once")}</p>` : `<p><b>${esc(c.org)}</b>, ${esc(c.contact)}, ${esc(c.email)}</p><p>${t(S.type === "inhouse" ? "part" : "seats")}: <b>${esc(S.d.seats)}</b></p><p><b>${t("model")}:</b> ${S.type === "inhouse" ? t("modelH") : t("modelO", { p: t(S.d.period === "mensual" ? "monthly" : "yearly").toLowerCase() })}</p>`}</div>
    <label class="sx-terms"><input type="checkbox" data-k="terms" ${S.d.terms ? "checked" : ""}><span>${t(ind ? "termsI" : "termsO")} <a href="../../privacidad.html" target="_blank" rel="noopener">${t("privacy")}</a></span></label>`;
  }
  const payment = () => `<h2>${t("payT")}</h2><div class="sx-box sx-sim"><p><b>${t("sim")}</b></p><p>${t("simP")}</p></div>${total() ? "" : `<p>${t("noPay")}</p>`}`;
  function done() {
    const ind = S.done.type === "individual", next = T[lang][ind ? "nextI" : S.done.type === "inhouse" ? "nextH" : "nextO"];
    return `<div class="sx-box sx-ok"><h2>${t(ind ? "doneI" : "doneO")}</h2><p>${t("ref")}</p><p class="sx-ref">${S.done.id}</p></div><h2>${t("nextT")}</h2><ol>${next.map(x => `<li>${x}</li>`).join("")}</ol>
    <div class="sx-nav">${ind ? `<button type="button" class="sx-sec" id="rc">${t("receipt")}</button>` : `<button type="button" class="sx-sec" id="again">${t("again")}</button>`}<a class="sx-sec" href="../">${t("toLogin")}</a></div>`;
  }
  function aside() {
    const l = S.d.courses;
    return `<h2>${t("yourT")}</h2><p><b>${T[lang].types[S.type][0]}</b></p>${l.length ? `<ul>${l.map(id => `<li>${esc(title(id))}</li>`).join("")}</ul>${S.type === "individual" ? `<p class="sx-total">${money(total())}</p>` : `<p>${t("quoteLater")}</p>`}` : `<p>${t("none")}</p>`}`;
  }
  function draw() {
    document.documentElement.lang = lang; document.title = t("page");
    const names = T[lang].steps[group()], last = S.step === 3 && S.type === "individual";
    const body = !CAT ? "<p>…</p>" : S.done ? done() : [courses, details, S.type === "individual" ? summary : orgData, S.type === "individual" ? payment : summary][S.step]();
    const go = S.type === "individual" ? (last ? (total() ? t("pay", { t: money(total()) }) : t("confirmFree")) : t("next")) : S.step === 3 ? t("send") : t("next");
    $("#app").innerHTML = `<div class="lg"><header class="lg-top"><a href="../../" class="lg-logo"><img src="../../LOGO_H3L.png" alt="H3L Global Energy"></a><a href="../" class="lg-back">${t("back")}</a>
      <label class="lg-lang"><span class="vh">${t("lang")}</span><select id="lang">${[["es", "Español"], ["en", "English"], ["fr", "Français"], ["pt", "Português"]].map(([k, n]) => `<option value="${k}" ${k === lang ? "selected" : ""}>${n}</option>`).join("")}</select></label></header>
      <div class="sx"><main><h1>${t("title")}</h1><p class="sx-sub">${t("sub")}</p>
      ${S.step === 0 && !S.done ? `<div class="sx-types" role="radiogroup" aria-label="${t("model")}">${Object.entries(T[lang].types).map(([k, [n, d]]) => `<label class="sx-type"><input type="radio" name="type" value="${k}" ${S.type === k ? "checked" : ""}><b>${n}</b><small>${d}</small></label>`).join("")}</div>` : ""}
      <ol class="sx-steps">${names.map((n, i) => { const now = S.done ? 4 : S.step; return `<li class="${i < now ? "ok" : i === now ? "now" : ""}" ${i === now ? 'aria-current="step"' : ""}>${i + 1}. <span>${n}</span></li>` }).join("")}</ol>
      <form id="f" novalidate>${body}<p class="lg-msg" role="alert">${S.err ? T[lang].e[S.err].replace("{m}", MAIL) : ""}</p>
      ${S.done || !CAT ? "" : `<div class="sx-nav">${S.step ? `<button type="button" class="sx-sec" id="prev">${t("prev")}</button>` : ""}<button type="submit" class="lg-go${S.busy ? " busy" : ""}" ${S.busy ? "disabled" : ""}>${go}</button></div>`}</form>
      <p class="lg-help"><a href="../tienda/?lang=${lang}">${({ es: "Ver paquetes, promociones y campus a medida en la Tienda", en: "See bundles, offers and tailored campuses in the Store", fr: "Formules, promotions et campus sur mesure dans la Boutique", pt: "Ver pacotes, promoções e campus sob medida na Loja" })[lang]}</a></p><p class="lg-help">${t("local", { m: MAIL })}</p></main>${CAT && !S.done ? `<aside id="side">${aside()}</aside>` : ""}</div><footer class="lg-foot">© 2026 H3L Global Energy S.R.L.</footer></div>`;
  }
  const mailOk = m => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
  function check() {
    const c = S.d.client, ind = S.type === "individual", filled = k => String(c[k] || "").trim();
    if (S.step === 0) return S.d.courses.length ? "" : "courses";
    if (S.step === 1) {
      if (!ind) { const n = Number(S.d.seats); return Number.isInteger(n) && n >= 1 && n <= 5000 ? "" : "seats" }
      if (!filled("contact") || !filled("country") || !mailOk(filled("email"))) return "fields";
      const m = filled("email").toLowerCase(), cf = H3LA.cfg();
      if (cf.users.some(u => u.user.toLowerCase() === m) || cf.subs.some(x => x.type === "individual" && x.status !== "cancelada" && x.client.email === m)) return "exists";
      if (H3LA.weak(S.d.password)) return "weak";
      return S.d.password === S.d.password2 ? "" : "match";
    }
    if (S.step === 2) return ind ? (S.d.terms ? "" : "terms") : filled("org") && filled("contact") && filled("country") && mailOk(filled("email")) ? "" : "fields";
    if (S.step === 3 && !ind) return S.d.terms ? "" : "terms";
    return "";
  }
  async function submit() {
    S.err = check(); if (S.err) { draw(); return }
    if (S.step < 3) { S.step++; draw(); window.scrollTo(0, 0); return }
    S.busy = true; draw();
    try {
      H3LA.reload();
      S.done = await H3LA.request({ type: S.type, courses: S.d.courses, client: S.d.client, seats: S.d.seats, period: S.d.period, password: S.d.password });
      S.d.password = S.d.password2 = "";
    } catch (e) { S.err = T[lang].e[e.message] ? e.message : "other" }
    S.busy = false; draw(); window.scrollTo(0, 0);
  }
  function receipt() {
    const s = S.done, p = s.payments[0];
    const text = [t("rcTitle"), "", "H3L Global Energy · Campus Virtual", t("ref") + ": " + s.id + " / " + p.ref, t("rcDate") + ": " + p.date, s.client.contact + " · " + s.client.email + " · " + s.client.country, "", ...s.courses.map(title), "", t("total") + ": " + money(p.amount) + " (" + t("sim") + ")"].join("\r\n");
    const u = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/plain;charset=utf-8" })), a = document.createElement("a");
    a.href = u; a.download = "H3L_comprobante_ejemplo_" + s.id + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10e3);
  }
  document.addEventListener("submit", e => { e.preventDefault(); if (!S.busy) submit() });
  document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.k; if (!k || e.target.type === "checkbox") return; if (["seats", "period", "password", "password2"].includes(k)) S.d[k] = e.target.value; else S.d.client[k] = e.target.value });
  document.addEventListener("change", e => {
    const x = e.target;
    if (x.id === "lang") { lang = x.value; try { localStorage.setItem(LKEY, lang) } catch (err) { } draw(); $("#lang").focus(); return }
    if (x.name === "type") { S.type = x.value; S.err = ""; S.d.terms = false; draw(); $(`input[name=type][value=${S.type}]`).focus(); return }
    if (x.dataset.c) { S.d.courses = x.checked ? [...S.d.courses, x.dataset.c] : S.d.courses.filter(i => i !== x.dataset.c); S.err = ""; $("#side").innerHTML = aside(); const d = x.closest("details"), n = d.querySelectorAll("input:checked").length; d.querySelector("summary span").textContent = n ? t("sel", { n }) : d.querySelectorAll("input").length; return }
    if (x.dataset.k === "terms") S.d.terms = x.checked;
    if (x.dataset.k === "period") S.d.period = x.value;
  });
  document.addEventListener("toggle", e => { if (e.target.dataset && e.target.dataset.s) S.open[e.target.dataset.s] = e.target.open }, true);
  document.addEventListener("click", e => {
    if (e.target.id === "prev") { S.step--; S.err = ""; draw() }
    if (e.target.id === "rc") receipt();
    if (e.target.id === "again") { S.done = null; S.step = 0; S.d = blank(); draw() }
  });
  draw();
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json() });
  Promise.all([get("../../cursos/data/catalog.json"), get("../../cursos/data/en/catalog.json").catch(() => ({}))]).then(([c, en]) => { CAT = c; EN = en; S.d.courses = S.d.courses.filter(id => c.courses.some(m => m.id === id)); draw() }).catch(() => { $("#app").textContent = "No se pudo cargar el catálogo de cursos." });
})();
