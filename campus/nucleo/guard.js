"use strict";
/* Campus Virtual H3L · protege una página: exige sesión y acceso al contenido; si no, vuelve al campus. Autor: Leandro Collell.
   Uso: <script src=".../guard.js" data-need="curso|piloto|interna" data-base="../campus/"> (después de semilla.js y auth.js). */
(function () {
  const el = document.currentScript, need = el.dataset.need, base = el.dataset.base;
  const id = need === "curso" ? new URLSearchParams(location.search).get("c") || "geo" : need === "piloto" ? "res" : H3LA.INTERNA;
  const s = H3LA.session();
  window.H3L_OK = !!s && H3LA.has(H3LA.access(s.view ? null : s.user, s.view || s.role), id);
  if (window.H3L_OK) { ["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, H3LA.touch, { passive: true, capture: true })); return }
  document.documentElement.hidden = true;
  location.replace(base + (need === "curso" ? "?curso=" + encodeURIComponent(id) : "?volver=" + (need === "interna" ? "acceso" : need)));
})();
