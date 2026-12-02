/* Nube de temas de Noticias OIL & GAS.
   Se calcula con los titulares reales de data/news.json (los mismos que muestra la sección y lee el podcast).
   No se generan textos con IA: cada tema se detecta con un diccionario de palabras en es/en/fr/pt
   y el tamaño depende de cuántos titulares lo mencionan. Respeta las pestañas Todas / Argentina / Internacional
   y, al tocar un tema, filtra las tarjetas de abajo. */
(function(){
  'use strict';

  var TOPICS=[
    {id:'gnl',re:/\b(lng|gnl|gnc|lique[fn]|licuefaccion|licuado|liquefeito|liquefie)/,l:{es:'GNL',en:'LNG',fr:'GNL',pt:'GNL'}},
    {id:'vm',re:/vaca muerta|neuquen/,l:{es:'Vaca Muerta',en:'Vaca Muerta',fr:'Vaca Muerta',pt:'Vaca Muerta'}},
    {id:'ypf',re:/\bypf\b/,l:{es:'YPF',en:'YPF',fr:'YPF',pt:'YPF'}},
    {id:'opep',re:/\bopec|\bopep/,l:{es:'OPEP+',en:'OPEC+',fr:'OPEP+',pt:'OPEP+'}},
    {id:'crudo',re:/\bcrude\b|\boil\b|petroleo|petrole|\bbrent\b|\bwti\b|barril|barrel/,l:{es:'Petróleo',en:'Oil',fr:'Pétrole',pt:'Petróleo'}},
    {id:'gas',re:/\bgas\b|\bgaz\b|gasoduc/,l:{es:'Gas',en:'Gas',fr:'Gaz',pt:'Gás'}},
    {id:'prod',re:/\bproduc|\boutput\b|\bproduz|extraccion/,l:{es:'Producción',en:'Production',fr:'Production',pt:'Produção'}},
    {id:'off',re:/offshore|costa afuera|costa fora|en mer\b|au large/,l:{es:'Offshore',en:'Offshore',fr:'Offshore',pt:'Offshore'}},
    {id:'shale',re:/shale|permian|permico|delaware|eagle ford|bakken|haynesville|marcellus|no convencional|unconventional/,l:{es:'Shale',en:'Shale',fr:'Shale',pt:'Shale'}},
    {id:'expl',re:/explor|discover|descubr|decouvert|descobert|appraisal|evaluacion|drilling|perforac/,l:{es:'Exploración',en:'Exploration',fr:'Exploration',pt:'Exploração'}},
    {id:'ma',re:/acquir|acquisition|merger|takeover|adquir|adquisicion|fusion|rachat|aquisic|\bcompra\b|farm(s|ed)? out|cede\b|cesion/,l:{es:'Adquisiciones',en:'Deals',fr:'Acquisitions',pt:'Aquisições'}},
    {id:'inv',re:/\bfid\b|invest|inversion|investimento|investissement|capex|financ|\busd\b|us\$/,l:{es:'Inversiones',en:'Investment',fr:'Investissements',pt:'Investimentos'}},
    {id:'exp',re:/\bexport|exportac|exportation/,l:{es:'Exportaciones',en:'Exports',fr:'Exportations',pt:'Exportações'}},
    {id:'mid',re:/pipeline|oleoduc|gasoduc|midstream|terminal|tanker|buque/,l:{es:'Midstream',en:'Midstream',fr:'Midstream',pt:'Midstream'}},
    {id:'ref',re:/refiner|refin|raffin|refino/,l:{es:'Refinación',en:'Refining',fr:'Raffinage',pt:'Refino'}},
    {id:'trans',re:/transicion|transition|renewable|renovable|renovavel|solar|eolic|\bwind\b|hydrogen|hidrogeno|hydrogene|hidrogenio|carbon|\bco2\b|\bccus\b|decarbon|emission|emision|emissoes/,l:{es:'Transición energética',en:'Energy transition',fr:'Transition énergétique',pt:'Transição energética'}},
    {id:'dc',re:/data cent|centros? de datos|centres? de donnees|centros? de dados/,l:{es:'Data centers',en:'Data centers',fr:'Data centers',pt:'Data centers'}},
    {id:'pow',re:/electric|electricit|eletric|power plant|power gen|generacion/,l:{es:'Electricidad',en:'Power',fr:'Électricité',pt:'Eletricidade'}},
    {id:'reg',re:/regulat|\brigi\b|decreto|royalt|regalia|impuesto|retenc|reglement|regulac/,l:{es:'Regulación',en:'Regulation',fr:'Réglementation',pt:'Regulação'}},
    {id:'precio',re:/\bprice|\bprecio|\bprix\b|\bpreco|cotiz/,l:{es:'Precios',en:'Prices',fr:'Prix',pt:'Preços'}}
  ];

  var S={
    es:{title:'Temas en los titulares',hint:'Tocá un tema para filtrar las noticias',one:'titular',many:'titulares',clear:'Quitar filtro',foot:'Calculado con los titulares publicados abajo.'},
    en:{title:'Topics in the headlines',hint:'Tap a topic to filter the news',one:'headline',many:'headlines',clear:'Clear filter',foot:'Based on the headlines published below.'},
    fr:{title:'Sujets dans les titres',hint:'Touchez un sujet pour filtrer les actualités',one:'titre',many:'titres',clear:'Retirer le filtre',foot:'Calculé à partir des titres publiés ci-dessous.'},
    pt:{title:'Temas nas manchetes',hint:'Toque em um tema para filtrar as notícias',one:'manchete',many:'manchetes',clear:'Remover filtro',foot:'Calculado com as manchetes publicadas abaixo.'}
  };

  var data=null, loading=null, active=null;

  function lg(){ try{ return (typeof curLg==='function'&&curLg())||'es'; }catch(e){ return 'es'; } }
  function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\b(oil|petroleo|petrole)\s*(&|and|y|e|et)\s*(gas|gaz|gás)\b/g,' '); }
  function tab(){ try{ return typeof currentNewsTab==='string'?currentNewsTab:'todas'; }catch(e){ return 'todas'; } }

  function load(){
    if(data) return Promise.resolve(data);
    if(loading) return loading;
    function get(u){ return fetch(u,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }); }
    loading=Promise.all([get('data/news.json'),get('data/news-i18n.json').catch(function(){ return {items:{}}; })]).then(function(r){
      var tr=(r[1]&&r[1].items)||{}, byUrl={};
      var items=(r[0].items||[]).map(function(it){
        var parts=[it.title], t=tr[it.title];
        if(t) Object.keys(t).forEach(function(k){ parts.push(t[k]); });
        var o={url:it.url,ar:it.region==='AR',text:norm(parts.join(' | ')),topics:{}};
        TOPICS.forEach(function(tp){ if(tp.re.test(o.text)) o.topics[tp.id]=1; });
        byUrl[it.url]=o; return o;
      });
      data={items:items,byUrl:byUrl}; return data;
    }).catch(function(){ data={items:[],byUrl:{}}; return data; });
    return loading;
  }

  function inTab(it){ var t=tab(); return t==='todas'||(t==='arg'?it.ar:!it.ar); }

  function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }

  function render(){
    var host=document.getElementById('news-cloud'); if(!host||!data) return;
    var L=lg(), s=S[L]||S.es, counts={};
    data.items.filter(inTab).forEach(function(it){ Object.keys(it.topics).forEach(function(k){ counts[k]=(counts[k]||0)+1; }); });
    var list=TOPICS.filter(function(t){ return counts[t.id]; }).sort(function(a,b){ return counts[b.id]-counts[a.id]; }).slice(0,14);
    if(active&&!counts[active]) active=null;
    host.textContent='';
    if(list.length<3){ host.hidden=true; return; }
    host.hidden=false;

    var max=counts[list[0].id], min=counts[list[list.length-1].id];
    var head=el('div','ncloud-head');
    head.appendChild(el('span','ncloud-title',s.title));
    head.appendChild(el('span','ncloud-hint',s.hint));
    host.appendChild(head);

    var words=el('div','ncloud-words'); words.setAttribute('role','group'); words.setAttribute('aria-label',s.title);
    var order=[]; list.forEach(function(t,i){ if(i%2===0) order.push(t); else order.unshift(t); });
    order.forEach(function(t){
      var n=counts[t.id], k=max===min?0.5:(n-min)/(max-min);
      var b=el('button','ncloud-w '+(k>=0.66?'t1':k>=0.33?'t2':'t3')); b.type='button';
      b.style.fontSize=(14+Math.round(k*16))+'px';
      b.setAttribute('aria-pressed',active===t.id?'true':'false');
      b.setAttribute('aria-label',t.l[L]+', '+n+' '+(n===1?s.one:s.many));
      if(active===t.id) b.className+=' on';
      b.appendChild(document.createTextNode(t.l[L]));
      b.appendChild(el('sup',null,String(n)));
      b.addEventListener('click',function(){ active=(active===t.id?null:t.id); render(); apply(); });
      words.appendChild(b);
    });
    host.appendChild(words);

    var foot=el('div','ncloud-foot');
    if(active){
      var t0=TOPICS.filter(function(t){ return t.id===active; })[0], n0=counts[active];
      foot.appendChild(el('span','ncloud-state',t0.l[L]+' · '+n0+' '+(n0===1?s.one:s.many)));
      var c=el('button','ncloud-clear',s.clear); c.type='button';
      c.addEventListener('click',function(){ active=null; render(); apply(); });
      foot.appendChild(c);
    } else foot.appendChild(el('span','ncloud-note',s.foot));
    host.appendChild(foot);
  }

  function apply(){
    if(!data) return;
    var cards=document.querySelectorAll('#noticias-grid > div');
    cards.forEach(function(card){
      var a=card.querySelector('a[href]'), it=a&&data.byUrl[a.getAttribute('href')];
      if(!it){ if(active) card.style.display='none'; return; }
      card.style.display=(inTab(it)&&(!active||it.topics[active]))?'':'none';
    });
  }

  function refresh(){ load().then(function(){ render(); apply(); }); }

  function hook(){
    var rn=window.renderNews, fb=window.filterNewsByTab;
    if(typeof rn==='function'&&!rn._nc){
      window.renderNews=function(){ var r=rn.apply(this,arguments); setTimeout(refresh,0); return r; };
      window.renderNews._nc=1;
    }
    if(typeof fb==='function'&&!fb._nc){
      window.filterNewsByTab=function(){ var r=fb.apply(this,arguments); refresh(); return r; };
      window.filterNewsByTab._nc=1;
    }
  }

  hook();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){ hook(); refresh(); });
  else refresh();
})();
