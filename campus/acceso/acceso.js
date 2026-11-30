/* Capacitación Interna H3L. Autor: Leandro Collell.
   Se muestra solo con sesión del campus y acceso habilitado por el administrador (ver nucleo/guard.js). */
(function(){
'use strict';
if(!window.H3L_OK)return;
var $=function(i){return document.getElementById(i)};
function el(tag,txt,cls){var e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
function safeUrl(u){return /^(https:\/\/|\.\.\/)/.test(u)?u:'#'}
function show(d){
  var a=$('area');a.textContent='';
  a.appendChild(el('h1',d.titulo));a.appendChild(el('p',d.bienvenida,'sub'));
  if(d.video){
    a.appendChild(el('h2',d.video.titulo));
    var v=document.createElement('video');v.controls=true;v.playsInline=true;v.setAttribute('controlsList','nodownload');v.disablePictureInPicture=true;
    v.addEventListener('contextmenu',function(e){e.preventDefault()});
    a.appendChild(v);v.src='datos/'+d.video.archivo;
    v.onerror=function(){a.insertBefore(el('p','No se pudo cargar el video. Pruebe de nuevo.','sub'),v.nextSibling)};
  }
  if(d.curso&&window.H3LCurso){
    a.appendChild(el('h2',d.curso_titulo||'Curso'));
    var aula=el('div');a.appendChild(aula);window.H3LCurso.mount(aula,d.curso,d.archivos);
  }
  (d.secciones||[]).forEach(function(sec){
    a.appendChild(el('h2',sec.titulo));
    sec.items.forEach(function(it){
      var c=el('details',null,'card');c.appendChild(el('summary',it.t));
      if(it.p)c.appendChild(el('p',it.p,'pre'));
      if(it.l){var ul=el('ul');it.l.forEach(function(x){ul.appendChild(el('li',x))});c.appendChild(ul)}
      if(it.u){var pp=el('p'),k=el('a','Fuente');k.href=safeUrl(it.u);k.target='_blank';k.rel='noopener noreferrer';pp.appendChild(k);c.appendChild(pp)}
      a.appendChild(c);
    });
  });
  var ls=el('div',null,'links');(d.enlaces||[]).forEach(function(x){var k=el('a',x.t,'btn');k.href=safeUrl(x.u);ls.appendChild(k)});a.appendChild(ls);
}
$('out').onclick=function(){if(window.H3LCurso)window.H3LCurso.stop();H3LA.logout();location.href='../'};
H3LA.log('Abrió Capacitación Interna','');
fetch('datos/abierto.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(show)
  .catch(function(){$('area').appendChild(el('p','No se pudo abrir el contenido. Pruebe de nuevo.','sub'))});
})();
