"use strict";
/* Registro de actividad de alumnos: captura, indicadores, histogramas y descarga en Excel por materia y docente.
   Campus Virtual H3L · autor: Leandro Collell · versión de prueba (localStorage, sin backend).
   Se carga antes de campus.js y usa sus utilidades ($, esc, DB, CD, meta, ST) solo en tiempo de ejecución. */
const ACT=(()=>{
  const KEY="h3l_campus_act_v1", MAX=6000, PROF="Prof. Leandro Collell";
  const INACT=7, LOW=0.5, GAP=30*60e3, IDLE=5*60e3;
  const A={ing:"Ingreso a la materia",sec:"Vista de sección",mver:"Abrió material",mdl:"Descargó material",clase:"Ingresó a clase virtual",vdl:"Descargó video de clase",foro:"Publicó en el foro",cursar:"Abrió el curso en Cursos H3L",cert:"Vio su certificado",alta:"Se inscribió al curso"};
  const SEC={prog:"Programa",mat:"Materiales",asis:"Asistencia",cal:"Calificaciones",foro:"Foro",cert:"Certificado"};
  const F={sid:"",per:"todo",from:"",to:"",more:25};
  let EV=null, cur=null, curKey=null, mark=Date.now(), lastIn=Date.now();

  /* ---------- fechas ---------- */
  const p2=n=>String(n).padStart(2,"0");
  const iso=t=>{const d=new Date(t);return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())};
  const dayN=s=>{const[a,m,d]=s.split("-");return Math.round(Date.UTC(+a,m-1,+d)/864e5)};
  const fromN=n=>new Date(n*864e5).toISOString().slice(0,10);
  const dmy=s=>s?s.slice(8)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"—";
  const hm=t=>{const d=new Date(t);return p2(d.getHours())+":"+p2(d.getMinutes())};
  const serial=s=>dayN(s)+25569;
  const today=()=>iso(Date.now());
  function term(per){const m=/(\d{4}).*?([12])\./.exec(per||"");if(!m)return[today().slice(0,4)+"-01-01",today()];
    return m[2]==="1"?[m[1]+"-03-16",m[1]+"-07-03"]:[m[1]+"-08-10",m[1]+"-12-04"]}
  const cutoff=cid=>{const e=term(CD(cid).per)[1],t=today();return e<t?e:t};

  /* ---------- almacenamiento y datos de ejemplo ---------- */
  function rng(str){let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);
    return()=>{h=(h+0x6D2B79F5)|0;let t=Math.imul(h^(h>>>15),1|h);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
  function sample(){
    const out=[],prof={s1:[.9,0],s2:[1.5,0],s3:[.35,0],s4:[1.1,0],s5:[.9,17]};
    const none={eor:["s4"]};
    Object.keys(DB.c).forEach(cid=>{const d=CD(cid);(d.enr||[]).forEach(sid=>{
      if(!prof[sid]||(none[cid]||[]).includes(sid))return;
      const R=rng(cid+"|"+sid),pick=l=>l[Math.floor(R()*l.length)];
      let[a,b]=term(d.per);if(a<"2026-12-31"&&a.startsWith("2026-08"))a="2026-10-01";
      const y=fromN(dayN(today())-1);if(b>y)b=y;
      const[rate,stop]=prof[sid],mats=d.mat.filter(vis);
      for(let n=dayN(a);n<=dayN(b)-stop;n++){
        const day=fromN(n),wd=new Date(n*864e5).getUTCDay(),cls=d.cls.find(c=>c.f===day);
        if(R()>(cls?.85:rate*(wd===0||wd===6?.08:.19)))continue;
        const[Y,M,D]=day.split("-").map(Number);
        let t=new Date(Y,M-1,D,pick([8,9,12,13,17,18,19,19,20,20,20,21,21,22]),Math.floor(R()*60)).getTime();
        const push=(code,sec,dt,s,mid)=>{out.push({t,c:cid,s:sid,a:code,sec,d:dt||"",m:mid,sg:s||0,ex:1});t+=(s||0)*1000+Math.floor(20+R()*90)*1000};
        push("ing","prog","Programa",Math.floor(25+R()*200));
        const steps=1+Math.floor(R()*4*Math.min(1.3,rate+.2));
        for(let k=0;k<steps;k++){
          const sec=pick(mats.length?["mat","mat","mat","asis","cal","foro","prog"]:["prog","prog","asis","cal","foro"]);
          push("sec",sec,SEC[sec],Math.floor(20+R()*(sec==="mat"?420:180)));
          if(sec==="mat"&&mats.length){const m=pick(mats);push("mver","mat",m.t,0,m.id);if(m.dl&&R()<.45)push("mdl","mat",m.t,0,m.id)}
          if(sec==="foro"&&R()<.18*rate)push("foro","foro","Mensaje publicado");
        }
        if(cls&&cls.mod==="Virtual"&&cls.asis[sid]==="P")push("clase","asis",cls.t);
        if(R()<.12*rate)push("cursar","prog","Cursos H3L");
      }
    })});
    return out;
  }
  function all(){
    if(EV)return EV;
    try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.v===1&&Array.isArray(j.ev))EV=j.ev}catch(e){}
    if(!EV){EV=sample();store()}
    return EV;
  }
  function store(){
    if(EV.length>MAX){EV.sort((a,b)=>a.t-b.t);EV=EV.slice(-MAX)}
    try{localStorage.setItem(KEY,JSON.stringify({v:1,ev:EV}))}catch(e){}
  }

  /* ---------- captura (solo alumnos inscriptos) ---------- */
  const tracked=cid=>ST.role==="alumno"&&cid&&DB.c[cid]&&(DB.c[cid].enr||[]).includes(ME);
  function log(cid,code,detail,mid,sec){
    if(!tracked(cid))return null;
    all();const e={t:Date.now(),c:cid,s:ME,a:code,sec:sec||ST.tab,d:String(detail||"").slice(0,120),m:mid,sg:0};
    EV.push(e);store();return e;
  }
  function accrue(){
    const now=Date.now();
    if(cur&&now-lastIn<IDLE){cur.sg=Math.round((cur.sg+Math.min(now-mark,30e3)/1000)*10)/10;store()}
    mark=now;
  }
  /* se llama en cada render: registra cambios de materia o de sección */
  function sync(){
    const on=(ST.page==="curso"||ST.page==="cert")&&tracked(ST.cid);
    const key=on?ST.cid+"|"+(ST.page==="cert"?"cert":ST.tab):null;
    if(key===curKey)return;
    if(document.visibilityState!=="hidden")accrue();
    const prev=curKey&&curKey.split("|")[0];curKey=key;cur=null;mark=lastIn=Date.now();
    if(!key)return;
    const sec=ST.page==="cert"?"cert":ST.tab;
    cur=log(ST.cid,sec==="cert"?"cert":prev===ST.cid?"sec":"ing",SEC[sec],undefined,sec);
  }
  setInterval(()=>{if(document.visibilityState!=="hidden")accrue()},10e3);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")accrue();else mark=lastIn=Date.now()});
  window.addEventListener("pagehide",accrue);
  ["pointerdown","pointermove","keydown","scroll","touchstart"].forEach(ev=>document.addEventListener(ev,()=>{lastIn=Date.now()},{passive:true,capture:true}));

  /* ---------- cálculo (única fuente para pantalla y Excel) ---------- */
  const median=l=>{if(!l.length)return 0;const s=[...l].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
  function range(cid,f){
    const c=cutoff(cid);
    if(f.per==="7"||f.per==="30")return[fromN(dayN(c)-(+f.per)+1),c];
    if(f.per==="rango")return[f.from||"0000-01-01",f.to||"9999-12-31"];
    return["0000-01-01","9999-12-31"];
  }
  function compute(ids,f){
    const courses=ids.map(cid=>{
      const d=CD(cid),[from,to]=range(cid,f),ref=f.per==="rango"&&f.to&&f.to<cutoff(cid)?f.to:cutoff(cid);
      const ev=all().filter(e=>e.c===cid&&d.enr.includes(e.s)).map(e=>Object.assign({day:iso(e.t)},e)).filter(e=>e.day>=from&&e.day<=to).sort((a,b)=>a.t-b.t);
      const visible=d.mat.filter(vis),visIds=new Set(visible.map(m=>m.id));
      const med=median(d.enr.map(s=>ev.filter(e=>e.s===s).length));
      const students=d.enr.filter(s=>!f.sid||s===f.sid).map(sid=>{
        const l=ev.filter(e=>e.s===sid),days=new Set(),mats=new Set();let ses=0,end=-Infinity;
        l.forEach(e=>{e.fd=days.has(e.day)?0:1;days.add(e.day);e.ns=e.t-end>GAP?1:0;ses+=e.ns;end=Math.max(end,e.t+e.sg*1000);
          e.nm=0;if((e.a==="mver"||e.a==="mdl")&&visIds.has(e.m)&&!mats.has(e.m)){e.nm=1;mats.add(e.m)}});
        const n=l.length,last=n?l[n-1]:null,idle=n?Math.max(0,dayN(ref)-dayN(last.day)):null,low=Math.round(med*LOW*10)/10;
        const estado=!n?"Sin ingresos":idle>=INACT?"Inactivo":n<low?"Baja actividad":"Al día";
        const st=STUDENTS.find(s=>s.id===sid)||{};
        return{cid,sid,leg:st.leg||sid,name:stName(sid),n,days:days.size,ses,min:l.reduce((a,e)=>a+e.sg,0)/60,mats:mats.size,
          dl:l.filter(e=>e.a==="mdl").length,clase:l.filter(e=>e.a==="clase").length,foro:l.filter(e=>e.a==="foro").length,
          att:attPct(cid,sid),tp:tpAvg(cid,sid),first:n?l[0].t:null,last:last?last.t:null,idle,low,ref,estado};
      });
      const sel=new Set(students.map(s=>s.sid));
      return{id:cid,title:meta(cid)?meta(cid).title:cid,per:d.per,prof:d.prof||PROF,ref,nvis:visible.length,students,events:ev.filter(e=>sel.has(e.s))};
    });
    const students=courses.flatMap(c=>c.students),events=courses.flatMap(c=>c.events).sort((a,b)=>a.t-b.t);
    return{courses,students,events,kpi:kpis(courses,students,events)};
  }
  function kpis(courses,st,ev){
    const withMat=courses.filter(c=>c.nvis),cov=withMat.flatMap(c=>c.students.map(s=>s.mats/c.nvis));
    return{total:st.length,active:st.filter(s=>s.n).length,n:ev.length,perSt:st.length?ev.length/st.length:0,
      min:st.reduce((a,s)=>a+s.min,0),cov:cov.length?cov.reduce((a,b)=>a+b,0)/cov.length:null,
      foro:st.filter(s=>s.foro).length,alert:st.filter(s=>s.estado!=="Al día").length};
  }

  /* ---------- histogramas ---------- */
  const MES=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  function timeBins(ev){
    if(!ev.length)return{unit:"día",bins:[]};
    const a=dayN(ev[0].day),b=dayN(ev[ev.length-1].day),span=b-a+1,unit=span<=45?"día":span<=200?"semana":"mes";
    const bins=[];
    if(unit==="mes"){let[y,m]=ev[0].day.split("-").map(Number);const end=ev[ev.length-1].day.slice(0,7);
      for(;;){const k=y+"-"+p2(m);bins.push({from:k+"-01",to:fromN(dayN((m===12?(y+1)+"-01":y+"-"+p2(m+1))+"-01")-1),label:MES[m-1]+" "+String(y).slice(2)});if(k>=end)break;if(++m>12){m=1;y++}}}
    else{const step=unit==="día"?1:7,start=unit==="día"?a:a-((new Date(a*864e5).getUTCDay()+6)%7);
      for(let n=start;n<=b;n+=step){const f=fromN(n);bins.push({from:f,to:fromN(n+step-1),label:f.slice(8)+"/"+f.slice(5,7)})}}
    bins.forEach(x=>{x.v=ev.filter(e=>e.day>=x.from&&e.day<=x.to).length});
    return{unit,bins};
  }
  const hourBins=ev=>Array.from({length:24},(_,h)=>({h,label:p2(h),v:ev.filter(e=>new Date(e.t).getHours()===h).length}));
  /* alumnos según cantidad: primera barra = 0, el resto en intervalos iguales */
  function countBins(vals){
    const max=Math.ceil(Math.max(0,...vals));let w=1;
    for(const x of [1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000]){w=x;if(max/x<=6)break}
    const bins=[{lo:0,hi:0,label:"0",v:vals.filter(v=>v===0).length}];
    for(let lo=0;lo<Math.max(max,1);lo+=w){const hi=lo+w;bins.push({lo,hi,label:w===1?String(hi):(lo?lo+1:">0")+"–"+hi,v:vals.filter(v=>v>lo&&v<=hi).length})}
    return bins;
  }
  const typeBins=ev=>Object.entries(A).map(([k,l])=>({k,label:l,v:ev.filter(e=>e.a===k).length})).filter(x=>x.v).sort((a,b)=>b.v-a.v);

  /* ---------- pantalla ---------- */
  const nf=(n,d=0)=>n.toLocaleString("es-AR",{minimumFractionDigits:d,maximumFractionDigits:d});
  const dur=m=>m>0&&m<1?Math.max(1,Math.round(m*60))+" s":m>=60?nf(Math.floor(m/60))+" h "+p2(Math.floor(m%60))+" min":nf(m,m&&m<10?1:0)+" min";
  const PILL={"Al día":["p-ok","✓"],"Baja actividad":["p-sch","▲"],"Inactivo":["p-sch","▲"],"Sin ingresos":["p-off","✕"]};
  const pill=e=>`<span class="pill ${PILL[e][0]}"><span aria-hidden="true">${PILL[e][1]}</span> ${e}</span>`;
  const nice=m=>{if(m<=4)return 4;const p=10**Math.floor(Math.log10(m));for(const k of [1,2,4,5,8,10])if(k*p>=m)return k*p;return 10*p};
  function chart(title,sub,bins,o){
    if(!bins.some(b=>b.v))return `<figure class="chart"><figcaption><b>${title}</b><small>${sub}</small></figcaption><p class="mu sm nodata">Sin datos en el período.</p></figure>`;
    const top=nice(Math.max(...bins.map(b=>b.v))),every=Math.max(1,Math.ceil(bins.length/(o.ticks||8)));
    return `<figure class="chart${bins.length>8?" dense":""}"><figcaption><b>${title}</b><small>${sub}</small></figcaption>
     <div class="plot"><div class="yax" aria-hidden="true"><span>${nf(top)}</span><span>${nf(top/2)}</span><span>0</span></div>
     <div class="area"><i class="gl" style="bottom:100%"></i><i class="gl" style="bottom:50%"></i>
     ${bins.map(b=>{const tip=(o.tip?o.tip(b):b.label)+": "+nf(b.v)+" "+(b.v===1?o.one:o.many.toLowerCase());return `<div class="col" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${o.labels&&b.v?`<em style="bottom:${b.v/top*100}%">${nf(b.v)}</em>`:""}<span style="height:${b.v/top*100}%"></span></div>`}).join("")}</div></div>
     <div class="xax" aria-hidden="true">${bins.map((b,i)=>`<span>${i%every===0?`<i>${esc(b.label)}</i>`:""}</span>`).join("")}</div>
     <p class="axt">${o.x}</p>
     <details><summary>Ver datos</summary><div class="tw"><table><tr><th>${o.x}</th><th class="n">${o.many}</th></tr>${bins.map(b=>`<tr><td>${esc(o.tip?o.tip(b):b.label)}</td><td class="n">${nf(b.v)}</td></tr>`).join("")}</table></div></details></figure>`;
  }
  function hbars(bins){
    if(!bins.length)return `<figure class="chart wide"><figcaption><b>Interacciones por tipo</b></figcaption><p class="mu sm nodata">Sin datos en el período.</p></figure>`;
    const m=Math.max(...bins.map(b=>b.v));
    return `<figure class="chart wide"><figcaption><b>Interacciones por tipo</b><small>Qué hicieron los alumnos en el período</small></figcaption>${bins.map(b=>`<div class="hb"><span>${esc(b.label)}</span><div><i style="width:${b.v/m*100}%"></i></div><b>${nf(b.v)}</b></div>`).join("")}</figure>`;
  }
  const kpi=(v,l,s)=>`<div class="kpi"><b>${v}</b><small>${l}</small>${s?`<small class="k2">${s}</small>`:""}</div>`;
  function filters(ids,single){
    const sids=single?CD(ids[0]).enr:[];
    return `<div class="fil noprint">${single?`<label class="t">Alumno <select data-af="sid"><option value="">Todos</option>${sids.map(s=>`<option value="${s}" ${F.sid===s?"selected":""}>${esc(stName(s))}</option>`).join("")}</select></label>`:""}
     <label class="t">Período <select data-af="per">${[["todo","Todo el registro"],["30","Últimos 30 días"],["7","Últimos 7 días"],["rango","Entre fechas"]].map(([k,l])=>`<option value="${k}" ${F.per===k?"selected":""}>${l}</option>`).join("")}</select></label>
     ${F.per==="rango"?`<label class="t">Desde <input type="date" data-af="from" value="${esc(F.from)}"></label><label class="t">Hasta <input type="date" data-af="to" value="${esc(F.to)}"></label>`:""}
     <div class="sp"></div><button class="btn" data-act="axlsx" data-v="${single?ids[0]:""}">⤓ Descargar Excel${single?"":" (todas mis materias)"}</button></div>`;
  }
  const NOTE=`<p class="mu sm">Los eventos marcados <b>Ejemplo</b> son simulados para esta versión de prueba. Lo que haga en este navegador con el perfil <b>Alumno</b> se agrega como <b>Registrado</b>. El registro real de varios alumnos requiere el servidor de la versión definitiva.</p>`;
  function tab(cid){
    if(!CD(cid).enr.length)return `<div class="empty">Sin alumnos inscriptos: no hay actividad para mostrar.</div>`;
    if(F.sid&&!CD(cid).enr.includes(F.sid))F.sid="";
    const f=Object.assign({},F),R=compute([cid],f),c=R.courses[0],k=R.kpi,t=timeBins(R.events);
    const inter=countBins(R.students.map(s=>s.n)),mins=countBins(R.students.map(s=>Math.ceil(s.min)));
    const rows=[...R.events].reverse();
    return filters([cid],true)+NOTE+
    `<div class="kpis k6">${kpi(`${k.active} de ${k.total}`,"alumnos con actividad")}${kpi(nf(k.n),"interacciones",nf(k.perSt,1)+" por alumno")}${kpi(dur(k.min),"tiempo activo estimado",k.total?dur(k.min/k.total)+" por alumno":"")}${kpi(k.cov==null?"—":Math.round(k.cov*100)+" %","cobertura de materiales",c.nvis?`promedio sobre ${c.nvis} visibles`:"sin materiales visibles")}${kpi(`${k.foro} de ${k.total}`,"publicaron en el foro")}${kpi(nf(k.alert),"alumnos para seguimiento","inactivos, baja actividad o sin ingresos")}</div>
    <h3>Seguimiento por alumno</h3>
    <div class="tw"><table class="seg-al"><tr><th>Alumno</th><th>Estado</th><th class="n">Interacc.</th><th class="n">Días activos</th><th class="n">Sesiones</th><th class="n">Tiempo</th><th class="n">Materiales</th><th class="n">Foro</th><th class="n">Asist.</th><th class="n">Prom. TPs</th><th>Último acceso</th></tr>
    ${R.students.map(s=>`<tr><td><button class="lnk" data-act="asid" data-v="${F.sid?"":s.sid}" title="${F.sid?"Ver todos":"Ver solo este alumno"}">${esc(s.name)}</button></td><td>${pill(s.estado)}</td><td class="n">${s.n}</td><td class="n">${s.days}</td><td class="n">${s.ses}</td><td class="n">${dur(s.min)}</td><td class="n">${c.nvis?s.mats+" / "+c.nvis:"—"}</td><td class="n">${s.foro}</td><td class="n">${s.att==null?"—":s.att+" %"}</td><td class="n">${f1(s.tp)}</td><td>${s.last?dmy(iso(s.last))+" "+hm(s.last):"—"}</td></tr>`).join("")}</table></div>
    <p class="mu sm">Fecha de corte: <b>${dmy(c.ref)}</b>. <b>Inactivo</b>: ${INACT} días o más sin actividad. <b>Baja actividad</b>: menos de la mitad de la mediana de interacciones de la materia.</p>
    <h3>Histogramas</h3><div class="charts">
    ${chart("Actividad en el tiempo",`Interacciones por ${t.unit}`,t.bins,{one:"interacción",many:"Interacciones",x:t.unit==="semana"?"Semana (inicio)":t.unit==="mes"?"Mes":"Día",ticks:7,tip:b=>t.unit==="semana"?"Semana del "+dmy(b.from):t.unit==="mes"?b.label:dmy(b.from)})}
    ${chart("Franja horaria","Interacciones por hora del día",hourBins(R.events),{one:"interacción",many:"Interacciones",x:"Hora",ticks:12,tip:b=>b.label+":00–"+b.label+":59"})}
    ${chart("Alumnos según interacciones","Cuántos alumnos caen en cada intervalo",inter,{one:"alumno",many:"Alumnos",x:"Interacciones",labels:true,ticks:8})}
    ${chart("Alumnos según tiempo activo","Cuántos alumnos caen en cada intervalo",mins,{one:"alumno",many:"Alumnos",x:"Minutos",labels:true,ticks:8})}
    ${hbars(typeBins(R.events))}</div>
    <h3>Registro detallado <span class="mu sm">(${nf(rows.length)} eventos, del más reciente al más antiguo)</span></h3>
    ${rows.length?`<div class="tw"><table><tr><th>Fecha y hora</th><th>Alumno</th><th>Acción</th><th>Detalle</th><th class="n">Tiempo</th><th>Origen</th></tr>${rows.slice(0,F.more).map(e=>`<tr><td>${dmy(e.day)} ${hm(e.t)}</td><td>${esc(stName(e.s))}</td><td>${esc(A[e.a]||e.a)}</td><td class="det">${esc(e.d)}</td><td class="n">${e.sg?dur(e.sg/60):"—"}</td><td><span class="pill ${e.ex?"p-i":"p-ok"}">${e.ex?"Ejemplo":"Registrado"}</span></td></tr>`).join("")}</table></div>${rows.length>F.more?`<p><button class="btn g" data-act="amore">Ver 50 más</button></p>`:""}`:`<div class="empty">No hay eventos en el período elegido.</div>`}
    <p class="mu sm">El tiempo activo se cuenta con la pestaña visible y se pausa tras 5 minutos sin uso. Una sesión nueva empieza después de 30 minutos sin actividad.</p>`;
  }
  function index(ids){
    const f=Object.assign({},F,{sid:""}),R=compute(ids,f),k=R.kpi;
    return `<h1>Actividad de alumnos</h1><p class="mu">${esc(PROF)} · materias a su cargo. Elija una para ver el detalle por alumno.</p>
    ${ids.length?filters(ids,false)+NOTE+`<div class="kpis">${kpi(`${k.active} de ${k.total}`,"inscripciones con actividad")}${kpi(nf(k.n),"interacciones")}${kpi(dur(k.min),"tiempo activo estimado")}${kpi(nf(k.alert),"inscripciones para seguimiento")}</div>
    <div class="grid">${R.courses.map(c=>{const al=c.students.filter(s=>s.estado!=="Al día").length;return `<button class="cc" style="--c:${esc(meta(c.id).color)}" data-act="curso" data-v="${c.id}" data-tab="act"><b>${esc(c.title)}</b><small>${esc(c.per)} · corte ${dmy(c.ref)}</small><small>${c.students.filter(s=>s.n).length} de ${c.students.length} alumnos con actividad · ${nf(c.events.length)} interacciones</small><small class="k3">${al?pill("Inactivo").replace("Inactivo",al+" para seguimiento"):pill("Al día")}</small></button>`}).join("")}</div>`:`<div class="empty">No tiene materias con alumnos inscriptos.</div>`}`;
  }

  /* ---------- Excel ---------- */
  function workbook(ids,f){
    const R=compute(ids,f),S=XLSXW.ST,H=l=>l.map(v=>({v,s:S.head})),I=v=>({v,s:S.int}),D=v=>({v,s:S.dec}),P=v=>({v,s:S.pct});
    const dt=t=>serial(iso(t))+(new Date(t).getHours()*60+new Date(t).getMinutes())/1440;
    const multi=R.courses.length>1,names=Object.fromEntries(R.courses.map(c=>[c.id,c.title]));

    /* Registro */
    const reg=[H(["Fecha","Hora","Materia","Legajo","Alumno","Acción","Detalle","Sección","Minutos activos","Hora (0-23)","Primer evento del día","Inicio de sesión","Material nuevo","Origen"])];
    R.events.forEach(e=>{const st=STUDENTS.find(s=>s.id===e.s)||{};
      reg.push([{v:serial(e.day),s:S.date},{v:(new Date(e.t).getHours()*60+new Date(e.t).getMinutes())/1440,s:S.time},names[e.c],st.leg||e.s,stName(e.s),A[e.a]||e.a,e.d,SEC[e.sec]||"",D(Math.round(e.sg/60*100)/100),I(new Date(e.t).getHours()),I(e.fd),I(e.ns),I(e.nm),e.ex?"Ejemplo (simulado)":"Registrado en el navegador"])});
    const last=Math.max(2,reg.length),rg=c=>`Registro!$${c}$2:$${c}$${last}`;

    /* Por alumno */
    const al=[H(["Materia","Legajo","Alumno","Interacciones","Días con actividad","Sesiones","Tiempo activo (min)","Materiales abiertos","Materiales visibles","Cobertura","Descargas","Ingresos a clase virtual","Publicaciones en foro","Asistencia","Promedio TPs","Primer acceso","Último acceso","Fecha de corte","Días sin actividad","Umbral baja actividad","Estado"])];
    R.courses.forEach(c=>c.students.forEach(s=>{const r=al.length+1,k=`${rg("C")},$A${r},${rg("D")},$B${r}`;
      const cnt=(v,act)=>({f:`COUNTIFS(${k}${act?`,${rg("F")},"${act}"`:""})`,v,s:S.int}),sum=(col,v,st)=>({f:`SUMIFS(${rg(col)},${k})`,v,s:st||S.int});
      al.push([c.title,s.leg,s.name,cnt(s.n),sum("K",s.days),sum("L",s.ses),sum("I",Math.round(s.min*100)/100,S.dec),sum("M",s.mats),I(c.nvis),
        {f:`IF(I${r}=0,"",H${r}/I${r})`,v:c.nvis?s.mats/c.nvis:"",s:S.pct},cnt(s.dl,A.mdl),cnt(s.clase,A.clase),cnt(s.foro,A.foro),
        s.att==null?"":P(s.att/100),s.tp==null?"":D(Math.round(s.tp*100)/100),s.first?{v:dt(s.first),s:S.datetime}:"",s.last?{v:dt(s.last),s:S.datetime}:"",{v:serial(s.ref),s:S.date},
        {f:`IF(Q${r}="","",MAX(0,R${r}-INT(Q${r})))`,v:s.idle==null?"":s.idle,s:S.int},D(s.low),
        {f:`IF(D${r}=0,"Sin ingresos",IF(S${r}>=${INACT},"Inactivo",IF(D${r}<T${r},"Baja actividad","Al día")))`,v:s.estado}])}));
    const na=Math.max(2,al.length),ar=c=>`'Por alumno'!$${c}$2:$${c}$${na}`;

    /* Resumen */
    const periodo=f.per==="rango"?`Entre ${f.from?dmy(f.from):"el inicio"} y ${f.to?dmy(f.to):"hoy"}`:f.per==="todo"?"Todo el registro":`Últimos ${f.per} días hasta la fecha de corte de cada materia`;
    const res=[[{v:"Campus Virtual H3L · Registro de actividad de alumnos",s:S.title}],
      [{v:"Docente",s:S.bold},[...new Set(R.courses.map(c=>c.prof))].join(", ")],
      [{v:"Período",s:S.bold},periodo],
      [{v:"Alumno",s:S.bold},f.sid?stName(f.sid):"Todos"],
      [{v:"Generado",s:S.bold},{v:dt(Date.now()),s:S.datetime}],
      [{v:"Versión de prueba: incluye eventos de ejemplo (simulados). Ver columna Origen en la hoja Registro.",s:S.note}],[],
      H(["Materia","Período","Fecha de corte","Alumnos","Con actividad","Participación","Interacciones","Interacciones por alumno","Tiempo activo (h)","Minutos por alumno","Cobertura de materiales","Publicaron en foro","Para seguimiento"])];
    R.courses.forEach(c=>{const r=res.length+1,w=`${ar("A")},$A${r}`,k=kpis([c],c.students,c.events);
      res.push([c.title,c.per,{v:serial(c.ref),s:S.date},{f:`COUNTIFS(${w})`,v:k.total,s:S.int},{f:`COUNTIFS(${w},${ar("D")},">0")`,v:k.active,s:S.int},
        {f:`IF(D${r}=0,"",E${r}/D${r})`,v:k.total?k.active/k.total:"",s:S.pct},{f:`SUMIFS(${ar("D")},${w})`,v:k.n,s:S.int},{f:`IF(D${r}=0,"",G${r}/D${r})`,v:k.total?k.perSt:"",s:S.dec},
        {f:`SUMIFS(${ar("G")},${w})/60`,v:k.min/60,s:S.dec},{f:`IF(D${r}=0,"",I${r}*60/D${r})`,v:k.total?k.min/k.total:"",s:S.dec},
        {f:`IFERROR(AVERAGEIFS(${ar("J")},${w}),"")`,v:k.cov==null?"":k.cov,s:S.pct},{f:`COUNTIFS(${w},${ar("M")},">0")`,v:k.foro,s:S.int},{f:`COUNTIFS(${w},${ar("U")},"<>Al día")`,v:k.alert,s:S.int}])});

    /* Histogramas: tablas con fórmulas + gráficos de Excel */
    const hs=[[{v:"Histogramas",s:S.title}],[{v:"Las tablas se calculan con fórmulas sobre las hojas Registro y Por alumno; los gráficos leen esas tablas.",s:S.note}]],charts=[];
    const block=(title,heads,rows,chartOpt)=>{
      while(hs.length<(charts.length?charts[charts.length-1].at[1]+charts[charts.length-1].at[3]+1:3))hs.push([]);
      const top=hs.length;hs.push(H(heads));rows.forEach(r=>hs.push(r(hs.length+1)));
      if(!rows.length){hs.push(["Sin datos"]);return}
      const a=top+2,b=top+1+rows.length;
      charts.push(Object.assign({title,series:heads[1],catRef:`Histogramas!$A$${a}:$A$${b}`,valRef:`Histogramas!$B$${a}:$B$${b}`,
        cats:hs.slice(a-1,b).map(r=>r[0]),vals:hs.slice(a-1,b).map(r=>r[1].v),at:[5,top,10,Math.max(16,rows.length+2)]},chartOpt||{}));
    };
    const t=timeBins(R.events),who=multi?"Inscripciones":"Alumnos";
    block(`Interacciones por ${t.unit}`,[t.unit==="semana"?"Semana":t.unit==="mes"?"Mes":"Día","Interacciones","Desde","Hasta"],t.bins.map(b=>r=>[b.label,{f:`COUNTIFS(${rg("A")},">="&C${r},${rg("A")},"<="&D${r})`,v:b.v,s:S.int},{v:serial(b.from),s:S.date},{v:serial(b.to),s:S.date}]));
    block("Interacciones por hora del día",["Hora","Interacciones","Hora (n.º)"],hourBins(R.events).map(b=>r=>[b.label,{f:`COUNTIFS(${rg("J")},C${r})`,v:b.v,s:S.int},I(b.h)]));
    const dist=(title,col,head,vals,ceil)=>block(title,[head,who,"Mayor que","Hasta"],countBins(vals).map((b,i)=>r=>[b.label,{f:i===0?`COUNTIFS(${ar(col)},0)`:`COUNTIFS(${ar(col)},">"&C${r},${ar(col)},"<="&D${r})`,v:b.v,s:S.int},I(b.lo),I(b.hi)]),{labels:true});
    dist(`${who} según interacciones`,"D","Interacciones",R.students.map(s=>s.n));
    dist(`${who} según tiempo activo (min)`,"G","Minutos",R.students.map(s=>Math.round(s.min*100)/100));
    block("Interacciones por tipo",["Acción","Interacciones"],typeBins(R.events).map(b=>r=>[b.label,{f:`COUNTIFS(${rg("F")},A${r})`,v:b.v,s:S.int}]),{horizontal:true,labels:true});

    const notes=[[{v:"Definiciones",s:S.title}],[],H(["Concepto","Cómo se calcula"]),...[
      ["Interacción","Cada evento registrado: ingreso a la materia, cambio de sección, apertura o descarga de material, clase virtual, descarga de video, foro, curso, certificado o inscripción."],
      ["Tiempo activo","Estimado: se cuenta con la pestaña visible y se pausa tras 5 minutos sin uso. No incluye lo que ocurre fuera del campus (por ejemplo, dentro de la videollamada o de Cursos H3L)."],
      ["Sesión","Grupo de eventos de un alumno en una materia; empieza una nueva tras 30 minutos sin actividad."],
      ["Cobertura de materiales","Archivos visibles hoy que el alumno abrió o descargó, sobre el total de archivos visibles."],
      ["Inactivo",`${INACT} días o más sin actividad, contados hasta la fecha de corte (hoy o el fin de la cursada).`],
      ["Baja actividad",`Menos del ${LOW*100} % de la mediana de interacciones de la materia en el período.`],
      ["Asistencia y promedio de TPs","Valores actuales de la materia; no dependen del período elegido."],
      ["Datos personales","Documento de uso docente. Contiene actividad individual de alumnos: compartir solo con personas autorizadas."]].map(([a,b])=>[{v:a,s:S.bold},{v:b,s:S.wrap}]),[],[{v:"Desarrollado por H3L Global Energy · Autor: Leandro Collell",s:S.note}]];

    return XLSXW.build({author:"Leandro Collell",title:"Registro de actividad · "+(multi?"materias a cargo":R.courses[0].title),sheets:[
      {name:"Resumen",cols:[46,22,14,10,13,13,13,14,13,13,14,13,13],rows:res,heights:{7:30}},
      {name:"Por alumno",cols:[40,11,24,13,12,10,12,12,12,11,10,13,13,11,11,16,16,13,11,12,16],rows:al,freeze:1,filter:`A1:U${na}`,heights:{0:30},states:{range:`U2:U${na}`,first:"U2",list:[["Sin ingresos",0],["Inactivo",1],["Baja actividad",1],["Al día",2]]}},
      {name:"Registro",cols:[11,7,40,11,24,28,38,14,10,9,10,10,10,24],rows:reg,freeze:1,filter:`A1:N${last}`,heights:{0:30}},
      {name:"Histogramas",cols:[30,14,11,11,3],rows:hs,charts},
      {name:"Definiciones",cols:[28,100],rows:notes}]});
  }
  function download(cid){
    const ids=cid?[cid]:myCourses(),f=Object.assign({},F,{sid:cid?F.sid:""});
    if(!ids.length)return;
    try{
      const st=f.sid&&STUDENTS.find(s=>s.id===f.sid);
      const name=`actividad_${cid||"mis_materias"}${st?"_"+st.leg:""}_${today()}.xlsx`;
      const url=URL.createObjectURL(new Blob([workbook(ids,f)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
      const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10e3);
      toast("Descarga solicitada: "+name);
    }catch(e){console.error(e);toast("No se pudo generar el Excel.")}
  }

  /* filtros y ayudas de la pantalla */
  document.addEventListener("change",e=>{const k=e.target.dataset&&e.target.dataset.af;if(!k)return;F[k]=e.target.value;F.more=25;render()});
  const tip=(el)=>{let t=document.getElementById("ctip");if(!el){if(t)t.remove();return}
    if(!t){t=document.createElement("div");t.id="ctip";t.setAttribute("role","tooltip");document.body.appendChild(t)}
    t.textContent=el.dataset.tip;const r=(el.querySelector("span")||el).getBoundingClientRect(),w=t.offsetWidth;
    t.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+"px";t.style.top=Math.max(6,r.top-t.offsetHeight-8)+"px"};
  ["pointerover","focusin","click"].forEach(ev=>document.addEventListener(ev,e=>tip(e.target.closest&&e.target.closest("[data-tip]"))));
  document.addEventListener("scroll",()=>tip(null),{passive:true,capture:true});

  return{log,sync,tab,index,download,workbook,compute,
    pickStudent(s){F.sid=s;F.more=25},more(){F.more+=50},reset(){F.sid="";F.more=25},PROF};
})();
