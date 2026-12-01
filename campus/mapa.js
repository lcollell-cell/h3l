"use strict";
/* Campus Virtual H3L · mapa estructural animado de la pantalla de ingreso: se arma a partir de tres gráficos
   (perfiles de pozo, sección sísmica y presión contra profundidad). Autor: Leandro Collell.
   Dibujo propio y datos ilustrativos: no representa ningún yacimiento real. Todo el cuadro es función del tiempo t. */
const MAPA = (() => {
  const T = {
    es: { s: [["Perfiles de pozo", "Rayos gamma y resistividad marcan el tope del reservorio en cada pozo."], ["Sísmica", "La sísmica atada al pozo P-1 y convertida a profundidad (línea A–A′) guía las curvas y la falla."], ["Presión y profundidad", "Los gradientes se cruzan en el nivel de agua libre, que en esta arena se toma como contacto agua-petróleo."]],
      map: "Mapa estructural al tope", top: "Tope", p: "Presión (psi)", z: "Cota (m)", oil: "Petróleo 1,14 psi/m", wat: "Agua 1,45 psi/m", fwl: "NAL", ve: "Exageración vertical ≈ {n}×", prod: "Pozo con petróleo", water: "Pozo con agua", cont: "Contacto agua-petróleo (−2175 m)", fault: "Falla normal, bloque oeste hundido", ex: "Datos ilustrativos", pause: "Pausar", play: "Seguir", again: "Ver de nuevo", unit: "Cotas en m respecto del nivel del mar · Equidistancia: 25 m" },
    en: { s: [["Well logs", "Gamma ray and resistivity mark the top of the reservoir in each well."], ["Seismic", "Seismic tied to well P-1 and depth-converted (line A–A′) guides the contours and the fault."], ["Pressure and depth", "The gradients cross at the free water level, taken in this sand as the oil-water contact."]],
      map: "Top structure map", top: "Top", p: "Pressure (psi)", z: "TVDSS (m)", oil: "Oil 1.14 psi/m", wat: "Water 1.45 psi/m", fwl: "FWL", ve: "Vertical exaggeration ≈ {n}×", prod: "Oil well", water: "Water well", cont: "Oil-water contact (−2175 m)", fault: "Normal fault, west block down", ex: "Illustrative data", pause: "Pause", play: "Resume", again: "Replay", unit: "Subsea depths in m (negative) · Contour interval: 25 m" },
    fr: { s: [["Diagraphies", "Le rayon gamma et la résistivité repèrent le toit du réservoir dans chaque puits."], ["Sismique", "La sismique calée au puits P-1 et convertie en profondeur (ligne A–A′) guide les isobathes et la faille."], ["Pression et profondeur", "Les gradients se croisent au niveau d’eau libre, pris dans ce sable comme contact eau-huile."]],
      map: "Carte structurale au toit", top: "Toit", p: "Pression (psi)", z: "Cote (m)", oil: "Huile 1,14 psi/m", wat: "Eau 1,45 psi/m", fwl: "NEL", ve: "Exagération verticale ≈ {n}×", prod: "Puits à huile", water: "Puits à eau", cont: "Contact eau-huile (−2175 m)", fault: "Faille normale, bloc ouest affaissé", ex: "Données illustratives", pause: "Pause", play: "Reprendre", again: "Revoir", unit: "Cotes en m par rapport au niveau de la mer · Équidistance : 25 m" },
    pt: { s: [["Perfis de poço", "Raios gama e resistividade marcam o topo do reservatório em cada poço."], ["Sísmica", "A sísmica amarrada ao poço P-1 e convertida em profundidade (linha A–A′) orienta as curvas e a falha."], ["Pressão e profundidade", "Os gradientes se cruzam no nível de água livre, adotado nesta areia como contato óleo-água."]],
      map: "Mapa estrutural do topo", top: "Topo", p: "Pressão (psi)", z: "Cota (m)", oil: "Óleo 1,14 psi/m", wat: "Água 1,45 psi/m", fwl: "NAL", ve: "Exagero vertical ≈ {n}×", prod: "Poço com óleo", water: "Poço com água", cont: "Contato óleo-água (−2175 m)", fault: "Falha normal, bloco oeste rebaixado", ex: "Dados ilustrativos", pause: "Pausar", play: "Continuar", again: "Ver de novo", unit: "Cotas em m em relação ao nível do mar · Equidistância: 25 m" }
  };

  /* ---------- geometría: una sola superficie, de la que salen las cotas de los pozos, la sección y las curvas ---------- */
  /* OWC se toma igual al nivel de agua libre. MPU: metros por unidad del dibujo. Falla normal que buza 60° al oeste. */
  const CREST = 2100, STEP = 25, OWC = 2175, THROW = 40, MPU = 5, DIP = 60, COT = 1 / Math.tan(DIP * Math.PI / 180) / MPU;
  const bez = (a, b, c, d, t) => [0, 1].map(i => (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]);
  const FAULT = [[40, 20]];
  for (let k = 0; k <= 30; k++) FAULT.push(bez([96, 96], [190, 190], [205, 250], [246, 300], k / 30));
  for (let k = 1; k <= 30; k++) FAULT.push(bez([246, 300], [287, 350], [330, 450], [396, 560], k / 30));
  FAULT.push([470, 668]); FAULT.unshift([-40, -66]);
  const faultX = y => { for (let i = 1; i < FAULT.length; i++) { const a = FAULT[i - 1], b = FAULT[i]; if (y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) } return FAULT[FAULT.length - 1][0] };
  const base = (x, y) => {
    const dx = x - 330, dy = y - 300, c = Math.cos(.42), s = Math.sin(.42), u = (dx * c - dy * s) / 38, v = (dx * s + dy * c) / 25;
    const r = Math.hypot(u, v), a = Math.atan2(v, u), w = 1 + .07 * Math.sin(3 * a + r * .55) + .045 * Math.sin(5 * a - r * .3);
    return CREST + STEP * (r * r / (r + .8) + .35) / w;   /* cresta redondeada */
  };
  /* plano de falla: a la cota z cruza en x = planeX(y, z); al profundizar se corre hacia el oeste.
     cutX(y, salto): donde el tope (salto 0: bloque este; salto THROW: bloque oeste) corta ese plano. Entre ambos no hay tope. */
  const planeX = (y, z) => faultX(y) - (z - OWC) * COT;
  const cutX = (y, off) => { let x = faultX(y); for (let i = 0; i < 20; i++) x = planeX(y, base(x, y) + off); return x };
  const side = (x, y) => x >= cutX(y, 0) ? "e" : x <= cutX(y, THROW) ? "w" : "gap";
  const depth = (x, y) => base(x, y) + (side(x, y) === "w" ? THROW : 0);

  /* curvas de nivel (marching squares) de f = nivel, unidas en líneas */
  function contour(f, lv) {
    const G = 5, X0 = -110, Y0 = -70, NX = 172, NY = 148, segs = [];
    const v = []; for (let j = 0; j <= NY; j++) { v[j] = []; for (let i = 0; i <= NX; i++) v[j][i] = f(X0 + i * G, Y0 + j * G) - lv }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hit = [];
      for (let e = 0; e < 4; e++) {
        const [a, b] = [c[e], c[(e + 1) % 4]], va = v[a[1]][a[0]], vb = v[b[1]][b[0]];
        if ((va < 0) !== (vb < 0)) { const t = va / (va - vb); hit.push({ k: e % 2 ? "v" + a[0] + "," + Math.min(a[1], b[1]) : "h" + Math.min(a[0], b[0]) + "," + a[1], p: [X0 + (a[0] + t * (b[0] - a[0])) * G, Y0 + (a[1] + t * (b[1] - a[1])) * G] }) }
      }
      for (let h = 0; h + 1 < hit.length; h += 2) segs.push([hit[h], hit[h + 1]]);
    }
    const at = new Map(); segs.forEach((s, n) => s.forEach(e => { (at.get(e.k) || at.set(e.k, []).get(e.k)).push(n) }));
    const used = new Set(), out = [];
    const walk = (n, end) => { const pts = []; for (;;) { const m = (at.get(end.k) || []).find(x => !used.has(x)); if (m == null) return pts; used.add(m); end = segs[m][0].k === end.k ? segs[m][1] : segs[m][0]; pts.push(end.p) } };
    segs.forEach((s, n) => {
      if (used.has(n)) return; used.add(n);
      const fwd = walk(n, s[1]), back = walk(n, s[0]), p = [...back.reverse(), s[0].p, s[1].p, ...fwd];
      out.push("M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L"));
    });
    return out.join("");
  }
  let G = null;
  function geometry() {
    if (G) return G;
    const levels = Array.from({ length: 11 }, (_, i) => CREST + STEP * (i + 1));
    const ys = Array.from({ length: 186 }, (_, i) => -70 + i * 4);
    const fw = ys.map(y => [cutX(y, 0), y]), hw = ys.map(y => [cutX(y, THROW), y]);
    const txt = p => p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L");
    /* marcas sobre el labio del bloque hundido, apuntando hacia él */
    let ticks = "";
    for (let i = 6; i < hw.length - 1; i += 11) { const dx = hw[i + 1][0] - hw[i - 1][0], dy = hw[i + 1][1] - hw[i - 1][1], n = Math.hypot(dx, dy); ticks += `M${hw[i][0].toFixed(1)} ${hw[i][1].toFixed(1)}l${(-dy / n * 8).toFixed(1)} ${(dx / n * 8).toFixed(1)}` }
    const wells = [["P-1", 318, 292], ["P-2", 384, 262], ["P-3", 214, 372], ["P-4", 446, 348]].map(([n, x, y]) => ({ n, x, y, z: Math.round(depth(x, y)) }));
    const label = [2150, 2200, 2250].map(lv => { let r = 0; while (base(330 + r * .5, 300 - r * .866) < lv && r < 600) r += 1; return { lv, x: 330 + r * .5, y: 300 - r * .866 } });
    G = { levels, wells, label, ticks, fwD: "M" + txt(fw), hwD: "M" + txt(hw), gapD: "M" + txt(fw) + "L" + txt([...hw].reverse()) + "Z",
      eastClip: "M" + txt(fw) + "L760 670L760 -70Z", westClip: "M" + txt(hw) + "L-140 670L-140 -70Z",
      east: levels.map(l => contour(base, l)), west: levels.map(l => contour((x, y) => base(x, y) + THROW, l)) };
    return G;
  }

  /* ---------- gráficos de la tarjeta (280 x 176) ---------- */
  const noise = (i, s) => Math.sin(i * 1.7 + s * 5.1) * .55 + Math.sin(i * .61 + s * 2.3) * .45;
  const draw = (d, cls, extra = "") => `<path class="${cls}" pathLength="1" d="${d}" ${extra}/>`;
  /* perfil: rayos gamma (0 a 150 API) y resistividad (0,5 a 100 ohm·m, escala logarítmica); 40 m sobre el tope y 60 m debajo */
  function logChart(w, dec) {
    const Y = z => 22 + (z - (w.z - 40)) / 100 * 146, gr = [], rt = [];
    const lx = lr => 156 + (lr - Math.log10(.5)) / Math.log10(200) * 108;
    for (let i = 0; i <= 100; i++) {
      const z = w.z - 40 + i, sand = 1 / (1 + Math.exp(-(i - 40) * 1.6)), g = 105 - 66 * sand + noise(i, w.x) * (9 - 3 * sand);
      const oil = 1 / (1 + Math.exp((z - OWC) * .7)), lr = Math.log10(3) * (1 - sand) + sand * (Math.log10(1.4) + oil * (Math.log10(35) - Math.log10(1.4))) + noise(i, w.y) * .06;
      gr.push((52 + g / 150 * 104).toFixed(1) + " " + Y(z).toFixed(1));
      rt.push(lx(lr).toFixed(1) + " " + Y(z).toFixed(1));
    }
    const ticks = [-30, 0, 30, 60].map(k => { const z = Math.round((w.z + k) / 10) * 10, y = Y(z); return y > 24 && y < 168 ? `<path class="gr" d="M52 ${y}H264"/><text class="ax" x="46" y="${y + 3}" text-anchor="end">−${z}</text>` : "" }).join("");
    return `<rect class="sand" x="52" y="${Y(w.z)}" width="212" height="${168 - Y(w.z)}" data-k="sand"/>${ticks}
      <path class="gr" d="M${lx(0)} 22V168M${lx(1)} 22V168"/><path class="fr" d="M52 22H264V168H52ZM156 22V168"/>
      <text class="hd" x="104" y="14" text-anchor="middle">GR (API)</text><text class="hd" x="210" y="14" text-anchor="middle">Rt (Ω·m)</text><text class="wl" x="46" y="14" text-anchor="end">${w.n}</text>
      <text class="ax" x="52" y="179">0</text><text class="ax" x="153" y="179" text-anchor="end">150</text><text class="ax" x="159" y="179">${dec}</text><text class="ax" x="${lx(1)}" y="179" text-anchor="middle">10</text><text class="ax" x="264" y="179" text-anchor="end">100</text>
      ${draw("M" + gr.join("L"), "c-gr", 'data-k="c"')}${draw("M" + rt.join("L"), "c-rt", 'data-k="c"')}
      <g data-k="pick"><path class="pick" d="M48 ${Y(w.z)}H268"/><g data-k="tag"><rect class="tagb" x="104" y="${Y(w.z) - 21}" width="108" height="17" rx="3"/><text class="tagt" x="158" y="${Y(w.z) - 9}" text-anchor="middle" data-k="tagt"></text></g></g>`;
  }
  /* línea A–A′: recta que pasa por P-1 (atadura sísmica-pozo) y cruza la falla */
  const A = [180, 292 + 138 * 26 / 302], B = [482, 292 - 164 * 26 / 302];
  const SX0 = 48, SW = 216, SY0 = 20, SH = 140, SZ0 = 2070, SZR = 200;
  const along = s => [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s];
  const sX = s => SX0 + SW * s, sY = z => SY0 + (z - SZ0) / SZR * SH;
  const VE = Math.round((Math.hypot(B[0] - A[0], B[1] - A[1]) * MPU / SW) / (SZR / SH));
  /* posición sobre la línea donde se cumple g(s) = 0, con g creciente */
  const root = g => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (g(m) < 0) a = m; else b = m } return (a + b) / 2 };
  const faultOnLine = z => root(s => { const [x, y] = along(s); return x - planeX(y, z) });
  const cutOnLine = off => root(s => { const [x, y] = along(s); return x - planeX(y, base(x, y) + off) });
  function seisChart(L) {
    const N = 38, tr = [];
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1), [x, y] = along(s); let d = "";
      for (let yy = SY0; yy <= SY0 + SH; yy += 1.4) {
        const z = SZ0 + (yy - SY0) / SH * SZR, top = base(x, y) + (x < planeX(y, z) ? THROW : 0), h = sY(top);
        const ricker = (c, a) => { const q = ((yy - c) / 4) ** 2; return a * (1 - 2 * q) * Math.exp(-q) };
        const amp = ricker(h, 5) + ricker(h - 22, -2.4) + ricker(h + 21, 2.8) + ricker(h + 41, -1.8) + noise(yy * .7, i) * .5;
        d += (d ? "L" : "M") + (sX(s) + amp).toFixed(1) + " " + yy.toFixed(1);
      }
      tr.push(`<path class="tr" d="${d}" data-k="tr" data-i="${i}"/>`);
    }
    const hz = (a, b, off) => "M" + Array.from({ length: 41 }, (_, i) => { const s = a + (b - a) * i / 40, [x, y] = along(s); return sX(s).toFixed(1) + " " + sY(base(x, y) + off).toFixed(1) }).join("L");
    const fault = "M" + Array.from({ length: 21 }, (_, i) => { const z = SZ0 + 4 + (SZR - 8) * i / 20; return sX(faultOnLine(z)).toFixed(1) + " " + sY(z).toFixed(1) }).join("L");
    const p1 = geometry().wells[0], s1 = (p1.x - A[0]) / (B[0] - A[0]);
    const ticks = [2100, 2150, 2200, 2250].map(z => `<path class="gr" d="M${SX0 - 4} ${sY(z)}H${SX0}"/><text class="ax" x="${SX0 - 6}" y="${sY(z) + 3}" text-anchor="end">−${z}</text>`).join("");
    const [tx, ty] = along(.86);
    return `<path class="fr" d="M${SX0} ${SY0}H${SX0 + SW}V${SY0 + SH}H${SX0}Z"/>${ticks}${tr.join("")}
      <g data-k="tie"><path class="tie" d="M${sX(s1)} ${SY0}V${sY(p1.z)}"/><circle class="tiec" cx="${sX(s1)}" cy="${sY(p1.z)}" r="3.4"/><text class="hd" x="${sX(s1)}" y="14" text-anchor="middle">P-1</text></g>
      ${draw(hz(0, cutOnLine(THROW), THROW), "hz", 'data-k="hw"')}${draw(hz(cutOnLine(0), 1, 0), "hz", 'data-k="he"')}
      ${draw(fault, "sfault", 'data-k="sf"')}
      <text class="hd" x="${SX0}" y="14">A</text><text class="hd" x="${SX0 + SW}" y="14" text-anchor="end">A′</text><text class="ax" x="8" y="175">${L.z}</text>
      <text class="ax" x="${SX0 + SW}" y="175" text-anchor="end">${L.ve.replace("{n}", VE)}</text>
      <g data-k="tag"><rect class="tagb" x="${sX(.86) - 22}" y="${sY(base(tx, ty)) - 27}" width="44" height="17" rx="3"/><text class="tagt" x="${sX(.86)}" y="${sY(base(tx, ty)) - 15}" text-anchor="middle" data-k="tagt"></text></g>`;
  }
  const PPOIL = 1.137, PPW = 1.45, PCON = PPW * OWC;
  const px = p => 62 + (p - 3060) / 190 * 202, py = z => 26 + (z - 2100) / 135 * 118;
  function presChart(L) {
    const oil = z => PCON - PPOIL * (OWC - z), wat = z => PPW * z;
    const gx = [3100, 3150, 3200].map(p => `<path class="gr" d="M${px(p)} 26V144"/><text class="ax" x="${px(p)}" y="156" text-anchor="middle">${p}</text>`).join("");
    const gy = [2120, 2150, 2200, 2230].map(z => `<path class="gr" d="M62 ${py(z)}H264"/><text class="ax" x="56" y="${py(z) + 3}" text-anchor="end">−${z}</text>`).join("");
    /* petróleo: P-1 y P-2 entre su tope y el contacto; agua: P-2 bajo el contacto y P-4 */
    const pts = [[2118, 0, .8], [2134, 0, -.6], [2150, 0, .5], [2164, 0, -.4], [2184, 1, .5], [2196, 1, -.6], [2213, 1, .4], [2227, 1, -.4]]
      .map(([z, w, e], i) => `<circle class="${w ? "pw" : "po"}" cx="${px((w ? wat : oil)(z) + e)}" cy="${py(z)}" r="3.6" data-k="pt" data-i="${i}"/>`).join("");
    const ln = (f, a, b) => `M${px(f(a))} ${py(a)}L${px(f(b))} ${py(b)}`;
    return `${gx}${gy}<path class="fr" d="M62 26H264V144H62Z"/>
      <text class="ax" x="8" y="16">${L.z}</text><text class="ax" x="163" y="171" text-anchor="middle">${L.p}</text>
      ${draw(ln(oil, 2108, OWC), "l-o", 'data-k="lo"')}${draw(ln(wat, 2234, OWC), "l-w", 'data-k="lw"')}${pts}
      <text class="lb-o" x="${px(oil(2118)) + 10}" y="${py(2118)}" data-k="lbo">${L.oil}</text><text class="lb-w" x="${px(wat(2218)) - 12}" y="${py(2218) + 4}" text-anchor="end" data-k="lbw">${L.wat}</text>
      <g data-k="x"><path class="pick" d="M62 ${py(OWC)}H264"/><circle class="xc" cx="${px(PCON)}" cy="${py(OWC)}" r="5.5"/><rect class="tagb" x="176" y="${py(OWC) - 22}" width="86" height="17" rx="3"/><text class="tagt" x="219" y="${py(OWC) - 10}" text-anchor="middle">${L.fwl} −${OWC} m</text></g>`;
  }

  /* ---------- línea de tiempo (segundos) ---------- */
  const LOG = [[1.1, 2.4], [3.5, 2.1], [5.6, 1.8], [7.4, 1.8]];
  const SEIS = 9.4, PRES = 15.4, END = 21.6;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = v => v < .5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2;
  const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));

  let now = 0, paused = false, raf = 0, last = 0, ui = null;

  function build(host, l) {
    const L = T[l] || T.es, g = geometry();
    const lines = (list, side) => list.map((d, i) => d ? draw(d, "iso" + (i % 4 === 3 ? " idx" : ""), `data-iso="${i}" data-side="${side}"`) : "").join("");
    const owcI = g.levels.indexOf(OWC);
    host.innerHTML = `<svg class="map" viewBox="0 0 640 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <defs><clipPath id="mE"><path d="${g.eastClip}"/></clipPath><clipPath id="mW"><path d="${g.westClip}"/></clipPath></defs>
        <g clip-path="url(#mE)"><path class="oilfill" d="${g.east[owcI]}" data-k="fill"/>${lines(g.east, "e")}${draw(g.east[owcI], "owc", 'data-k="owc"')}</g>
        <g clip-path="url(#mW)">${lines(g.west, "w")}</g>
        <g data-k="labels">${g.label.map(q => `<text class="iv" x="${q.x.toFixed(1)}" y="${(q.y + 4).toFixed(1)}" text-anchor="middle">−${q.lv}</text>`).join("")}</g>
        <path class="gap" d="${g.gapD}" data-k="gap"/>${draw(g.fwD, "fault", 'data-k="fault"')}${draw(g.hwD, "fault", 'data-k="fault"')}<path class="tick" d="${g.ticks}" data-k="gap"/>
        <g data-k="aa">${draw(`M${A.join(" ")}L${B.join(" ")}`, "aline", 'data-k="al"')}<text class="at" x="${A[0] - 10}" y="${A[1] + 5}" text-anchor="end">A</text><text class="at" x="${B[0] + 8}" y="${B[1] + 4}">A′</text></g>
        ${g.wells.map((w, i) => `<g class="well" data-w="${i}"><circle class="halo" cx="${w.x}" cy="${w.y}" r="6"/><circle class="dot" cx="${w.x}" cy="${w.y}" r="5"/><path d="M${w.x - 9} ${w.y}h18M${w.x} ${w.y - 9}v18"/><text class="wn" x="${w.x + 10}" y="${w.y - 8}">${w.n}</text><text class="wz" x="${w.x + 10}" y="${w.y + 15}" data-k="wz">−${w.z}</text></g>`).join("")}
      </svg>
      <div class="mc" data-k="card"><div class="mc-h"><b data-k="title"></b><p data-k="text"></p></div>
        <div class="mc-b"><svg viewBox="0 0 280 182" aria-hidden="true" focusable="false" data-k="chart"></svg></div>
        <div class="mc-l" data-k="legend"><ul><li><i class="k-p"></i>${L.prod}</li><li><i class="k-w"></i>${L.water}</li><li><i class="k-c"></i>${L.cont}</li><li><i class="k-f"></i>${L.fault}</li></ul><p>${L.unit.replace(" · ", "<br>")}</p></div>
        <div class="mc-f"><span>${L.ex}</span><button type="button" data-k="btn"></button></div></div>
      <div class="m-esc" data-k="esc" aria-hidden="true"><span class="m-n"><b>N</b><i></i></span><span class="m-sc"><i data-k="bar"></i><small>500 m</small></span></div>
      <div class="m-chip" data-k="chip" aria-hidden="true"></div>`;
    const one = k => host.querySelector(`[data-k="${k}"]`), all = k => [...host.querySelectorAll(`[data-k="${k}"]`)];
    ui = { host, L, g, svg: host.querySelector(".map"), one, all, scene: null,
      iso: [...host.querySelectorAll("[data-iso]")], wells: [...host.querySelectorAll("[data-w]")] };
    one("btn").onclick = () => { if (now >= END) { now = 0; paused = false } else paused = !paused; paint(); run() };
  }

  const dash = (el, p) => { if (!el) return; el.style.strokeDasharray = p >= 1 ? "" : "1 1"; el.style.strokeDashoffset = p >= 1 ? "" : String(1 - p); el.style.visibility = p <= 0 ? "hidden" : "" };
  const op = (el, v) => { if (el) el.style.opacity = v >= 1 ? "" : String(v) };

  function paint() {
    if (!ui || !ui.host.isConnected) return;
    const t = now, { L, g, one, all } = ui;
    /* tarjeta: una escena por gráfico y, al final, la leyenda */
    const wi = LOG.reduce((a, [s], i) => t >= s - .3 ? i : a, 0);
    const scene = t >= END - 1.6 ? "end" : t >= PRES ? "pres" : t >= SEIS ? "seis" : "log" + wi;
    const chart = one("chart");
    if (scene !== ui.scene) {
      ui.scene = scene; const n = scene === "seis" ? 1 : scene === "pres" ? 2 : 0;
      one("title").textContent = scene === "end" ? L.map : L.s[n][0];
      one("text").textContent = scene === "end" ? "" : L.s[n][1];
      chart.parentNode.hidden = scene === "end"; one("legend").hidden = scene !== "end"; one("text").hidden = scene === "end";
      chart.innerHTML = scene === "seis" ? seisChart(L) : scene === "pres" ? presChart(L) : scene === "end" ? "" : logChart(g.wells[wi], L === T.en ? "0.5" : "0,5");
    }
    op(one("card"), seg(t, .3, 1));
    const starts = { log0: 0, log1: LOG[1][0] - .3, log2: LOG[2][0] - .3, log3: LOG[3][0] - .3, seis: SEIS, pres: PRES, end: END - 1.6 };
    const ends = { log0: LOG[1][0] - .3, log1: LOG[2][0] - .3, log2: LOG[3][0] - .3, log3: SEIS, seis: PRES, pres: END - 1.6, end: 1e9 };
    const fade = Math.min(seg(t, starts[scene], starts[scene] + .3), 1 - seg(t, ends[scene] - .25, ends[scene]));
    op(chart, fade); op(one("legend"), fade);

    /* pozos: ubicación, cota leída en el perfil y, al conocer el contacto, su estado */
    const chip = one("chip"); let flying = false;
    ui.wells.forEach((el, i) => {
      const [s, d] = LOG[i], p = x => s + d * x;
      op(el, seg(t, .4 + i * .15, .9 + i * .15));
      op(el.querySelector('[data-k="wz"]'), seg(t, p(.9), p(1)));
      const on = Math.min(seg(t, s, s + .4), 1 - seg(t, s + d - .3, s + d)), halo = el.querySelector(".halo");
      halo.style.opacity = String(on); halo.setAttribute("r", (6 + 8 * on).toFixed(1));
      const status = t >= PRES + 4 + i * .12;
      el.classList.toggle("prod", status && g.wells[i].z < OWC);
      el.classList.toggle("water", status && g.wells[i].z > OWC);
      if (scene === "log" + i) {
        all("c").forEach(c => dash(c, seg(t, p(0), p(.45))));
        op(one("sand"), seg(t, p(.45), p(.6))); op(one("pick"), seg(t, p(.45), p(.55))); op(one("tag"), Math.min(seg(t, p(.53), p(.62)), 1 - seg(t, p(.67), p(.74))));
        one("tagt").textContent = `${L.top} −${g.wells[i].z} m`;
        const f = seg(t, p(.66), p(.92));
        if (t > p(.66) && t < p(.94)) {
          const h = ui.host.getBoundingClientRect(), a = chart.querySelector('[data-k="tag"] rect').getBoundingClientRect(), b = el.querySelector('[data-k="wz"]').getBoundingClientRect();
          const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
          chip.textContent = "−" + g.wells[i].z; flying = true;
          chip.style.transform = `translate(${x0 + (x1 - x0) * f - h.left}px,${y0 + (y1 - y0) * f - h.top - Math.sin(f * Math.PI) * 26}px) translate(-50%,-50%)`;
          chip.style.opacity = String(1 - seg(t, p(.9), p(.94)));
        }
      }
    });
    chip.style.visibility = flying ? "visible" : "hidden";

    /* sísmica: línea en el mapa, trazas, horizonte, falla y curvas de nivel */
    dash(one("al"), seg(t, SEIS + .2, SEIS + .9));
    op(one("aa"), Math.min(seg(t, SEIS + .1, SEIS + .4), 1 - seg(t, PRES - .2, PRES + .6)));
    if (scene === "seis") {
      const k = seg(t, SEIS + .3, SEIS + 1.9) * 46;
      all("tr").forEach(e => op(e, clamp((k - e.dataset.i) / 5)));
      op(one("tie"), seg(t, SEIS + 1.5, SEIS + 1.9));
      dash(one("hw"), seg(t, SEIS + 1.9, SEIS + 2.4)); dash(one("he"), seg(t, SEIS + 2.3, SEIS + 3.1)); dash(one("sf"), seg(t, SEIS + 3.0, SEIS + 3.5));
      op(one("tag"), seg(t, SEIS + 2.9, SEIS + 3.3)); one("tagt").textContent = L.top;
    }
    all("fault").forEach(e => dash(e, seg(t, SEIS + 3.2, SEIS + 4.1)));
    all("gap").forEach(e => op(e, seg(t, SEIS + 3.9, SEIS + 4.5)));
    ui.iso.forEach(e => { const i = +e.dataset.iso, a = SEIS + 3.7 + i * .13 + (e.dataset.side === "w" ? .25 : 0); dash(e, seg(t, a, a + 1.1)) });
    op(one("labels"), seg(t, SEIS + 5.2, SEIS + 5.9));
    /* escala gráfica: 500 m en la escala actual del dibujo */
    op(one("esc"), seg(t, SEIS + 5.2, SEIS + 5.9));
    const m = ui.svg.getScreenCTM(); if (m) one("bar").style.width = (500 / MPU * m.a).toFixed(1) + "px";

    /* presión: puntos, gradientes, cruce y contacto en el mapa */
    if (scene === "pres") {
      all("pt").forEach(e => op(e, seg(t, PRES + .4 + e.dataset.i * .13, PRES + .65 + e.dataset.i * .13)));
      dash(one("lo"), seg(t, PRES + 1.5, PRES + 2.2)); dash(one("lw"), seg(t, PRES + 1.8, PRES + 2.5));
      op(one("lbo"), seg(t, PRES + 1.6, PRES + 2)); op(one("lbw"), seg(t, PRES + 1.9, PRES + 2.3)); op(one("x"), seg(t, PRES + 2.5, PRES + 2.9));
    }
    dash(one("owc"), seg(t, PRES + 2.8, PRES + 3.9));
    all("fill").forEach(e => op(e, seg(t, PRES + 3.5, PRES + 4.3)));

    const b = one("btn"), label = t >= END ? L.again : paused ? L.play : L.pause;
    if (b.textContent !== label) b.textContent = label;
  }

  function tick(ms) {
    raf = 0;
    if (!ui || !ui.host.isConnected || paused) return;
    if (last) now = Math.min(END, now + Math.min(ms - last, 60) / 1000);
    last = ms; paint(); run();
  }
  function run() { if (!raf && !paused && now < END) raf = requestAnimationFrame(tick); if (paused || now >= END) last = 0 }

  if (typeof window !== "undefined") window.addEventListener("resize", () => paint());

  /* host: contenedor del mapa. Sin animación en pantallas chicas o con "reducir movimiento": mapa terminado. */
  function mount(host, l) {
    build(host, l);
    const still = !matchMedia("(prefers-reduced-motion:no-preference)").matches || !matchMedia("(min-width:900px)").matches;
    if (still) { now = END; ui.one("btn").hidden = true }
    paint(); last = 0; run();
  }
  /* para pruebas y para generar la vista previa: fija el instante */
  function seek(s) { cancelAnimationFrame(raf); raf = 0; last = 0; paused = false; now = Math.max(0, Math.min(END, s)); paint() }
  return { mount, seek, END, T, geometry, OWC, check: { base, cutX, planeX, side, depth, THROW, MPU, DIP, STEP, A, B, along, cutOnLine, faultOnLine, VE, PPOIL, PPW } };
})();
