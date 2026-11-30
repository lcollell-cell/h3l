"use strict";
/* Seguimiento de alumnos: avance del curso en %, vista total o por alumno y descarga en Excel.
   Campus Virtual H3L · autor: Leandro Collell · versión de prueba (localStorage, sin backend).
   Se carga antes de campus.js y usa sus utilidades ($, esc, DB, CD, meta, ST) solo en tiempo de ejecución. */
const ACT=(()=>{
  const KEY="h3l_campus_act_v1", CURSOS="h3l-cursos-v1", MAX=6000, PROF="Prof. Leandro Collell";
  const INACT=7, LAG=0.2, PASSQ=70, GAP=30*60e3, IDLE=5*60e3;
  const A={ing:"Ingreso a la materia",sec:"Vista de sección",mver:"Abrió material",mdl:"Descargó material",clase:"Ingresó a clase virtual",vdl:"Descargó video de clase",foro:"Publicó en el foro",cursar:"Abrió el curso en Cursos H3L",cert:"Vio su certificado",alta:"Se inscribió al curso"};
  const SEC={prog:"Programa",mat:"Materiales",asis:"Asistencia",cal:"Calificaciones",foro:"Foro",cert:"Certificado"};
  const F={sid:"",log:false,more:25};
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

  /* ---------- registro y datos de ejemplo ---------- */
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
  const tracked=cid=>learner()&&!PREVIEW&&cid&&DB.c[cid]&&(DB.c[cid].enr||[]).includes(ME);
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

  /* ---------- avance del curso: mismo criterio que Cursos H3L (HC.progress) ---------- */
  const COURSE={};
  function need(ids){
    const miss=ids.filter(id=>!COURSE[id]);
    miss.filter(id=>COURSE[id]===undefined).forEach(id=>{COURSE[id]=null;
      fetch("../cursos/data/"+encodeURIComponent(id)+".json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{COURSE[id]=j}).catch(()=>{COURSE[id]=false}).then(()=>render())});
    return !miss.length;
  }
  /* partes del curso en el orden en que se cursa */
  function parts(j){
    const l=[{t:"Presentación",les:["intro"]},...j.modules.map(m=>({t:m.title,les:m.lessons.map(x=>x.id),quiz:m.id})),{t:"Cierre",les:["outro"]},{t:"Examen final",les:[],exam:true}];
    return l;
  }
  function progress(cid,sid,hasSample){
    const P=parts(COURSE[cid]),d=CD(cid),total=P.reduce((a,p)=>a+p.les.length+(p.quiz||p.exam?1:0),0);
    /* avance de ejemplo: los primeros ítems del curso hasta una proporción fija por alumno */
    let target=0;
    if(hasSample){const fin=(d.g[sid]||{}).fin,past=term(d.per)[1]<today();
      target=past&&fin!=null?(fin>=PASS?1:.6):({s1:.55,s2:.88,s3:.2,s4:.72,s5:.38}[sid]||0)+(rng("av|"+cid+"|"+sid)()-.5)*.16;target=Math.max(0,Math.min(1,target))}
    let left=Math.round(target*total);
    /* lo que se hizo de verdad en Cursos H3L en este navegador */
    let real=null;if(sid===ME)try{real=((JSON.parse(localStorage.getItem(CURSOS))||{}).c||{})[cid]||null}catch(e){}
    let reg=0;
    const take=r=>{const s=left>0;if(s)left--;if(r&&!s)reg++;return s||!!r};
    const list=P.map(p=>{
      const done=p.les.filter(id=>take(real&&real.l&&real.l[id]&&real.l[id].d)).length;
      const evals=p.quiz||p.exam?1:0;
      const ok=evals&&take(real&&(p.exam?real.e&&real.e.best>=PASSQ:real.q&&real.q[p.quiz]&&real.q[p.quiz].best>=PASSQ))?1:0;
      return{t:p.t,done,les:p.les.length,ok,evals,p:(done+ok)/(p.les.length+evals)};
    });
    const sum=k=>list.reduce((a,x)=>a+x[k],0),done=sum("done"),les=sum("les"),ok=sum("ok"),evals=sum("evals");
    return{parts:list,done,les,ok,evals,p:(done+ok)/(les+evals),origin:reg?(hasSample?"Ejemplo + registrado":"Registrado"):hasSample?"Ejemplo":real?"Registrado":"Sin datos"};
  }

  /* ---------- cálculo (única fuente para pantalla y Excel) ---------- */
  const avg=l=>l.length?l.reduce((a,b)=>a+b,0)/l.length:0;
  function compute(ids,sid){
    const courses=ids.map(cid=>{
      const d=CD(cid),ref=cutoff(cid);
      const ev=all().filter(e=>e.c===cid&&d.enr.includes(e.s)).map(e=>Object.assign({day:iso(e.t)},e)).sort((a,b)=>a.t-b.t);
      const list=d.enr.map(s=>{
        const l=ev.filter(e=>e.s===s),days=new Set();let ses=0,end=-Infinity;
        l.forEach(e=>{e.fd=days.has(e.day)?0:1;days.add(e.day);e.ns=e.t-end>GAP?1:0;ses+=e.ns;end=Math.max(end,e.t+e.sg*1000)});
        const last=l.length?l[l.length-1]:null,st=STUDENTS.find(x=>x.id===s)||{};
        return{cid,sid:s,leg:st.leg||s,name:stName(s),pr:progress(cid,s,l.some(e=>e.ex)),n:l.length,ses,min:l.reduce((a,e)=>a+e.sg,0)/60,
          att:attPct(cid,s),tp:tpAvg(cid,s),last:last?last.t:null,idle:last?Math.max(0,dayN(ref)-dayN(last.day)):null,ref};
      });
      const mean=avg(list.map(s=>s.pr.p));
      list.forEach(s=>{s.mean=mean;s.estado=s.pr.p===1?"Completado":!s.n?"Sin ingresos":s.idle>=INACT?"Inactivo":s.pr.p<mean-LAG?"Atrasado":"Al día"});
      const students=list.filter(s=>!sid||s.sid===sid),sel=new Set(students.map(s=>s.sid));
      return{id:cid,title:meta(cid)?meta(cid).title:cid,per:d.per,prof:d.prof||PROF,ref,mean,students,events:ev.filter(e=>sel.has(e.s))};
    });
    const students=courses.flatMap(c=>c.students),events=courses.flatMap(c=>c.events).sort((a,b)=>a.t-b.t);
    return{courses,students,events,kpi:kpis(students)};
  }
  const kpis=st=>({total:st.length,avg:avg(st.map(s=>s.pr.p)),done:st.filter(s=>s.estado==="Completado").length,
    active:st.filter(s=>s.idle!=null&&s.idle<INACT).length,alert:st.filter(s=>s.estado!=="Al día"&&s.estado!=="Completado").length});
  const modAvg=c=>c.students.length?c.students[0].pr.parts.map((p,i)=>({label:p.t,v:avg(c.students.map(s=>s.pr.parts[i].p))})):[];
  const BANDS=[["0 %",p=>p===0],["≤25 %",p=>p>0&&p<=.25],["26–50 %",p=>p>.25&&p<=.5],["51–75 %",p=>p>.5&&p<=.75],["76–99 %",p=>p>.75&&p<1],["100 %",p=>p===1]];
  const bandBins=st=>BANDS.map(([label,f])=>({label,v:st.filter(s=>f(s.pr.p)).length}));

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

  /* ---------- pantalla ---------- */
  const nf=(n,d=0)=>n.toLocaleString("es-AR",{minimumFractionDigits:d,maximumFractionDigits:d});
  const pc=p=>Math.round(p*100)+" %";
  const dur=m=>m>0&&m<1?Math.max(1,Math.round(m*60))+" s":m>=60?nf(Math.floor(m/60))+" h "+p2(Math.floor(m%60))+" min":nf(m)+" min";
  const PILL={"Completado":["p-ok","✓"],"Al día":["p-i","●"],"Atrasado":["p-sch","▲"],"Inactivo":["p-sch","▲"],"Sin ingresos":["p-off","✕"]};
  const pill=e=>`<span class="pill ${PILL[e][0]}"><span aria-hidden="true">${PILL[e][1]}</span> ${e}</span>`;
  const bar=p=>`<div class="pb"><div role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p*100)}" aria-label="Avance"><i style="width:${p*100}%"></i></div><b>${pc(p)}</b></div>`;
  const kpi=(v,l,s)=>`<div class="kpi"><b>${v}</b><small>${l}</small>${s?`<small class="k2">${s}</small>`:""}</div>`;
  const nice=m=>{if(m<=4)return 4;const p=10**Math.floor(Math.log10(m));for(const k of [1,2,4,5,8,10])if(k*p>=m)return k*p;return 10*p};
  function chart(title,bins,o){
    if(!bins.some(b=>b.v))return `<figure class="chart"><figcaption><b>${title}</b></figcaption><p class="mu sm nodata">Sin datos todavía.</p></figure>`;
    const top=nice(Math.max(...bins.map(b=>b.v))),every=Math.max(1,Math.ceil(bins.length/7));
    return `<figure class="chart${bins.length>8?" dense":""}"><figcaption><b>${title}</b></figcaption>
     <div class="plot"><div class="yax" aria-hidden="true"><span>${nf(top)}</span><span>${nf(top/2)}</span><span>0</span></div>
     <div class="area"><i class="gl" style="bottom:100%"></i><i class="gl" style="bottom:50%"></i>
     ${bins.map(b=>{const tip=(o.tip?o.tip(b):b.label)+": "+nf(b.v)+" "+(b.v===1?o.one:o.many);return `<div class="col" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${o.labels&&b.v?`<em style="bottom:${b.v/top*100}%">${nf(b.v)}</em>`:""}<span style="height:${b.v/top*100}%"></span></div>`}).join("")}</div></div>
     <div class="xax" aria-hidden="true">${bins.map((b,i)=>`<span>${i%every===0?`<i>${esc(b.label)}</i>`:""}</span>`).join("")}</div>
     <p class="axt">${o.x}</p></figure>`;
  }
  const modules=(title,rows)=>`<div class="card mods"><b class="ct2">${title}</b>${rows.map(r=>`<div class="mr"><span>${esc(r.label)}${r.sub?`<small>${r.sub}</small>`:""}</span>${bar(r.v)}</div>`).join("")}</div>`;
  const timeChart=ev=>{const t=timeBins(ev);return chart("Actividad en el campus",t.bins,{one:"interacción",many:"interacciones",x:"Interacciones por "+t.unit,tip:b=>t.unit==="semana"?"Semana del "+dmy(b.from):t.unit==="mes"?b.label:dmy(b.from)})};
  const when=t=>t?dmy(iso(t))+" "+hm(t):"—";
  const note=ref=>`<p class="mu sm foot"><b>Avance</b>: lecciones vistas y evaluaciones aprobadas (desde ${PASSQ} %) sobre el total del curso, igual que en Cursos H3L. <b>Atrasado</b>: ${LAG*100} puntos o más por debajo del promedio. <b>Inactivo</b>: ${INACT} días o más sin entrar${ref?` (al ${dmy(ref)})`:""}.<br>Versión de prueba: incluye <b>datos de ejemplo</b>; lo que se haga en este navegador como Alumno también se suma.</p>`;
  const xbtn=(cid,l)=>`<button class="btn" data-act="axlsx" data-v="${cid}">⤓ ${l}</button>`;
  const failed=ids=>ids.some(id=>COURSE[id]===false);
  const wait=ids=>`<div class="empty">${failed(ids)?"No se pudo cargar el programa del curso. Recargue la página.":"Calculando el avance…"}</div>`;

  function tab(cid){
    const d=CD(cid);
    if(!d.enr.length)return `<div class="empty">Sin alumnos inscriptos: no hay actividad para mostrar.</div>`;
    if(!need([cid]))return wait([cid]);
    if(F.sid&&!d.enr.includes(F.sid))F.sid="";
    const c=compute([cid],"").courses[0],s=F.sid&&c.students.find(x=>x.sid===F.sid);
    const head=`<div class="fil noprint"><div class="seg" role="group" aria-label="Vista"><button data-act="asid" data-v="" aria-pressed="${!s}">Total del curso</button><button data-act="asid" data-v="${s?s.sid:d.enr[0]}" aria-pressed="${!!s}">Por alumno</button></div>
      ${s?`<select data-af="sid" aria-label="Alumno">${d.enr.map(x=>`<option value="${x}" ${x===s.sid?"selected":""}>${esc(stName(x))}</option>`).join("")}</select>`:""}<div class="sp"></div>${xbtn(cid,"Descargar Excel")}</div>`;
    return head+(s?one(c,s):total(c))+note(c.ref);
  }
  function total(c){
    const k=kpis(c.students);
    return `<div class="kpis k4">${kpi(pc(k.avg),"avance promedio del curso")}${kpi(`${k.done} de ${k.total}`,"completaron el curso")}${kpi(`${k.active} de ${k.total}`,c.ref<today()?"activos en la última semana de cursada":`activos en los últimos ${INACT} días`)}${kpi(nf(k.alert),"para seguimiento")}</div>
    <div class="tw"><table class="seg-al"><tr><th>Alumno</th><th class="av-c">Avance</th><th>Estado</th><th>Último acceso</th><th class="n">Tiempo activo</th></tr>
    ${c.students.map(s=>`<tr><td><button class="lnk" data-act="asid" data-v="${s.sid}" title="Ver detalle">${esc(s.name)}</button></td><td>${bar(s.pr.p)}</td><td>${pill(s.estado)}</td><td>${when(s.last)}</td><td class="n">${dur(s.min)}</td></tr>`).join("")}</table></div>
    <div class="charts">${chart("Alumnos según avance",bandBins(c.students),{one:"alumno",many:"alumnos",x:"Avance del curso",labels:true})}${timeChart(c.events)}</div>
    ${modules("Avance promedio por módulo",modAvg(c))}`;
  }
  function one(c,s){
    const ev=c.events.filter(e=>e.s===s.sid),rows=[...ev].reverse(),diff=Math.round(s.pr.p*100)-Math.round(c.mean*100);
    return `<div class="card hero"><div><b>${esc(s.name)}</b> ${pill(s.estado)}</div>${bar(s.pr.p)}<small class="mu">${diff===0?"Igual al promedio del curso":Math.abs(diff)+" puntos "+(diff>0?"por encima":"por debajo")+" del promedio del curso"} (${pc(c.mean)})</small></div>
    <div class="kpis k4">${kpi(`${s.pr.done} de ${s.pr.les}`,"lecciones vistas")}${kpi(`${s.pr.ok} de ${s.pr.evals}`,"evaluaciones aprobadas")}${kpi(dur(s.min),"tiempo activo en el campus",s.ses+(s.ses===1?" ingreso":" ingresos"))}${kpi(s.last?dmy(iso(s.last)).slice(0,5):"—","último acceso",s.att==null?"":"asistencia "+s.att+" %")}</div>
    ${modules("Avance por módulo",s.pr.parts.map(p=>({label:p.t,v:p.p,sub:[p.les?`${p.done} de ${p.les} ${p.les===1?"lección":"lecciones"}`:"",p.evals?(p.ok?"evaluación aprobada":"evaluación pendiente"):""].filter(Boolean).join(" · ")})))}
    <div class="charts one">${timeChart(ev)}</div>
    <p><button class="btn g" data-act="alog" aria-expanded="${F.log}">${F.log?"Ocultar":"Ver"} registro de actividad (${nf(rows.length)})</button></p>
    ${F.log?rows.length?`<div class="tw"><table><tr><th>Fecha y hora</th><th>Acción</th><th>Detalle</th><th>Origen</th></tr>${rows.slice(0,F.more).map(e=>`<tr><td>${when(e.t)}</td><td>${esc(A[e.a]||e.a)}</td><td class="det">${esc(e.d)}</td><td><span class="pill ${e.ex?"p-i":"p-ok"}">${e.ex?"Ejemplo":"Registrado"}</span></td></tr>`).join("")}</table></div>${rows.length>F.more?`<p><button class="btn g" data-act="amore">Ver 50 más</button></p>`:""}`:`<div class="empty">Sin actividad registrada.</div>`:""}`;
  }
  function index(ids){
    const h=`<h1>Seguimiento de alumnos</h1><p class="mu">${esc(USER.name)} · elija una materia para ver el total del curso o cada alumno.</p>`;
    if(!ids.length)return h+`<div class="empty">No tiene materias con alumnos inscriptos.</div>`;
    if(!need(ids))return h+wait(ids);
    const R=compute(ids,""),k=R.kpi;
    return h+`<div class="fil noprint"><div class="sp"></div>${xbtn("","Descargar Excel (todas mis materias)")}</div>
    <div class="kpis k4">${kpi(pc(k.avg),"avance promedio")}${kpi(`${k.done} de ${k.total}`,"inscripciones completas")}${kpi(`${k.active} de ${k.total}`,`activas en los últimos ${INACT} días`)}${kpi(nf(k.alert),"para seguimiento")}</div>
    <div class="tw"><table class="seg-al"><tr><th>Materia</th><th class="av-c">Avance promedio</th><th class="n">Alumnos</th><th class="n">Completaron</th><th class="n">Para seguimiento</th></tr>
    ${R.courses.map(c=>{const q=kpis(c.students);return `<tr><td><button class="lnk" data-act="curso" data-v="${c.id}" data-tab="act">${esc(c.title)}</button><small class="mu per">${esc(c.per)}</small></td><td>${bar(c.mean)}</td><td class="n">${q.total}</td><td class="n">${q.done}</td><td class="n">${q.alert}</td></tr>`}).join("")}</table></div>`+note("");
  }

  /* ---------- Excel ---------- */
  function workbook(ids,sid){
    const R=compute(ids,sid),S=XLSXW.ST,H=l=>l.map(v=>({v,s:S.head})),I=v=>({v,s:S.int}),D=v=>({v,s:S.dec}),P=v=>({v,s:S.pct});
    const tod=t=>(new Date(t).getHours()*60+new Date(t).getMinutes())/1440,dt=t=>serial(iso(t))+tod(t);
    const multi=R.courses.length>1,names=Object.fromEntries(R.courses.map(c=>[c.id,c.title]));

    const reg=[H(["Fecha","Hora","Materia","Legajo","Alumno","Acción","Detalle","Minutos activos","Inicio de sesión","Origen"])];
    R.events.forEach(e=>{const st=STUDENTS.find(s=>s.id===e.s)||{};
      reg.push([{v:serial(e.day),s:S.date},{v:tod(e.t),s:S.time},names[e.c],st.leg||e.s,stName(e.s),A[e.a]||e.a,e.d,D(Math.round(e.sg/60*100)/100),I(e.ns),e.ex?"Ejemplo (simulado)":"Registrado en el navegador"])});
    const lr=Math.max(2,reg.length),rg=c=>`Registro!$${c}$2:$${c}$${lr}`;

    const mod=[H(["Materia","Legajo","Alumno","Módulo","Lecciones vistas","Lecciones","Evaluaciones aprobadas","Evaluaciones","Avance"])];
    R.courses.forEach(c=>c.students.forEach(s=>s.pr.parts.forEach(p=>{const r=mod.length+1;
      mod.push([c.title,s.leg,s.name,p.t,I(p.done),I(p.les),I(p.ok),I(p.evals),{f:`(E${r}+G${r})/(F${r}+H${r})`,v:p.p,s:S.pct}])})));
    const lm=Math.max(2,mod.length),mr=c=>`'Módulos'!$${c}$2:$${c}$${lm}`;

    const al=[H(["Materia","Legajo","Alumno","Avance","Lecciones vistas","Lecciones","Evaluaciones aprobadas","Evaluaciones","Estado","Último acceso","Fecha de corte","Días sin actividad","Ingresos","Tiempo activo (min)","Interacciones","Asistencia","Promedio TPs","Promedio del curso","Origen del avance"])];
    R.courses.forEach(c=>c.students.forEach(s=>{const r=al.length+1,k=`${rg("C")},$A${r},${rg("D")},$B${r}`,m=`${mr("A")},$A${r},${mr("B")},$B${r}`;
      const sm=(col,v)=>({f:`SUMIFS(${mr(col)},${m})`,v,s:S.int});
      al.push([c.title,s.leg,s.name,{f:`(E${r}+G${r})/(F${r}+H${r})`,v:s.pr.p,s:S.pct},sm("E",s.pr.done),sm("F",s.pr.les),sm("G",s.pr.ok),sm("H",s.pr.evals),
        {f:`IF(AND(E${r}=F${r},G${r}=H${r}),"Completado",IF(O${r}=0,"Sin ingresos",IF(L${r}>=${INACT},"Inactivo",IF(D${r}<R${r}-${LAG},"Atrasado","Al día"))))`,v:s.estado},
        s.last?{v:dt(s.last),s:S.datetime}:"",{v:serial(s.ref),s:S.date},{f:`IF(J${r}="","",MAX(0,K${r}-INT(J${r})))`,v:s.idle==null?"":s.idle,s:S.int},
        {f:`SUMIFS(${rg("I")},${k})`,v:s.ses,s:S.int},{f:`SUMIFS(${rg("H")},${k})`,v:Math.round(s.min*100)/100,s:S.dec},{f:`COUNTIFS(${k})`,v:s.n,s:S.int},
        s.att==null?"":P(s.att/100),s.tp==null?"":D(Math.round(s.tp*100)/100),P(s.mean),s.pr.origin])}));
    const la=Math.max(2,al.length),ar=c=>`Alumnos!$${c}$2:$${c}$${la}`;

    const res=[[{v:"Campus Virtual H3L · Seguimiento de alumnos",s:S.title}],
      [{v:"Docente",s:S.bold},[...new Set(R.courses.map(c=>c.prof))].join(", ")],
      [{v:"Vista",s:S.bold},sid?"Alumno: "+stName(sid):multi?"Total · materias a cargo":"Total del curso"],
      [{v:"Generado",s:S.bold},dmy(today())+" "+hm(Date.now())],
      [{v:`Avance = lecciones vistas y evaluaciones aprobadas (desde ${PASSQ} %) sobre el total. Atrasado: ${LAG*100} puntos bajo el promedio. Inactivo: ${INACT} días sin actividad.`,s:S.note}],
      [{v:"Versión de prueba: incluye datos de ejemplo (simulados). Documento de uso docente con datos de alumnos.",s:S.note}],[],
      H(["Materia","Período","Alumnos","Avance promedio","Completaron",`Activos ${INACT} días`,"Para seguimiento"])];
    R.courses.forEach(c=>{const r=res.length+1,w=`${ar("A")},$A${r}`,k=kpis(c.students);
      res.push([c.title,c.per,{f:`COUNTIFS(${w})`,v:k.total,s:S.int},{f:`IFERROR(AVERAGEIFS(${ar("D")},${w}),0)`,v:k.avg,s:S.pct},{f:`COUNTIFS(${w},${ar("I")},"Completado")`,v:k.done,s:S.int},
        {f:`COUNTIFS(${w},${ar("L")},"<${INACT}")`,v:k.active,s:S.int},{f:`C${r}-E${r}-COUNTIFS(${w},${ar("I")},"Al día")`,v:k.alert,s:S.int}])});
    const tableEnd=res.length;

    const charts=[];let free=res.length+1;
    const block=(title,heads,rows,o)=>{
      if(!rows.length)return;
      while(res.length<free)res.push([]);
      const top=res.length;res.push(H(heads));rows.forEach(r=>res.push(r(res.length+1)));
      const a=top+2,b=top+1+rows.length,h=Math.max(15,rows.length+2);
      charts.push(Object.assign({title,series:heads[1],catRef:`Resumen!$A$${a}:$A$${b}`,valRef:`Resumen!$B$${a}:$B$${b}`,cats:res.slice(a-1,b).map(x=>x[0]),vals:res.slice(a-1,b).map(x=>x[1].v),at:[4,top,6,h]},o||{}));
      free=top+h+1;
    };
    if(!sid){const who=multi?"Inscripciones":"Alumnos",cnt=[
        v=>`COUNTIFS(${ar("D")},0)`,v=>`COUNTIFS(${ar("D")},">0",${ar("D")},"<=0.25")`,v=>`COUNTIFS(${ar("D")},">0.25",${ar("D")},"<=0.5")`,
        v=>`COUNTIFS(${ar("D")},">0.5",${ar("D")},"<=0.75")`,v=>`COUNTIFS(${ar("D")},">0.75",${ar("D")},"<1")`,v=>`COUNTIFS(${ar("D")},1)`];
      block(who+" según avance",["Avance",who],bandBins(R.students).map((x,i)=>()=>[x.label,{f:cnt[i](),v:x.v,s:S.int}]),{labels:true})}
    if(!multi){const c=R.courses[0];
      block(sid?"Avance por módulo":"Avance promedio por módulo",["Módulo","Avance"],modAvg(c).map(x=>r=>[x.label,{f:`AVERAGEIFS(${mr("I")},${mr("D")},A${r})`,v:x.v,s:S.pct}]),{horizontal:true,labels:true,pct:true})}
    const t=timeBins(R.events);
    block(`Interacciones por ${t.unit}`,[t.unit==="semana"?"Semana":t.unit==="mes"?"Mes":"Día","Interacciones","Desde / hasta",""],t.bins.map(b=>r=>[b.label,{f:`COUNTIFS(${rg("A")},">="&C${r},${rg("A")},"<="&D${r})`,v:b.v,s:S.int},{v:serial(b.from),s:S.date},{v:serial(b.to),s:S.date}]));

    return XLSXW.build({author:"Leandro Collell",title:"Seguimiento de alumnos · "+(multi?"materias a cargo":R.courses[0].title),sheets:[
      {name:"Resumen",cols:[46,22,13,16,14,14,16,12,12],rows:res,charts,bars:`D9:D${tableEnd}`},
      {name:"Alumnos",cols:[40,11,24,12,11,10,13,12,14,16,13,11,10,13,13,11,11,12,20],rows:al,freeze:1,filter:`A1:S${la}`,heights:{0:30},bars:`D2:D${la}`,
        states:{range:`I2:I${la}`,first:"I2",list:[["Sin ingresos",0],["Inactivo",1],["Atrasado",1],["Completado",2],["Al día",2]]}},
      {name:"Módulos",cols:[40,11,24,46,11,10,13,12,12],rows:mod,freeze:1,filter:`A1:I${lm}`,heights:{0:30},bars:`I2:I${lm}`},
      {name:"Registro",cols:[11,7,40,11,24,28,38,10,10,24],rows:reg,freeze:1,filter:`A1:J${lr}`,heights:{0:30}}]});
  }
  function download(cid){
    const ids=cid?[cid]:myCourses(),sid=cid?F.sid:"";
    if(!ids.length||!need(ids))return;
    try{
      const st=sid&&STUDENTS.find(s=>s.id===sid);
      const name=`seguimiento_${cid||"mis_materias"}${st?"_"+st.leg:""}_${today()}.xlsx`;
      const url=URL.createObjectURL(new Blob([workbook(ids,sid)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
      const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10e3);
      toast("Descarga solicitada: "+name);
    }catch(e){console.error(e);toast("No se pudo generar el Excel.")}
  }

  /* selector de alumno y ayudas de la pantalla */
  document.addEventListener("change",e=>{if(!e.target.dataset||e.target.dataset.af!=="sid")return;F.sid=e.target.value;F.more=25;render()});
  const tip=(el)=>{let t=document.getElementById("ctip");if(!el){if(t)t.remove();return}
    if(!t){t=document.createElement("div");t.id="ctip";t.setAttribute("role","tooltip");document.body.appendChild(t)}
    t.textContent=el.dataset.tip;const r=(el.querySelector("span")||el).getBoundingClientRect(),w=t.offsetWidth;
    t.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+"px";t.style.top=Math.max(6,r.top-t.offsetHeight-8)+"px"};
  ["pointerover","focusin","click"].forEach(ev=>document.addEventListener(ev,e=>tip(e.target.closest&&e.target.closest("[data-tip]"))));
  document.addEventListener("scroll",()=>tip(null),{passive:true,capture:true});

  return{log,sync,tab,index,download,need,pct:cid=>COURSE[cid]?progress(cid,ME,false).p:0,
    pickStudent(s){F.sid=s;F.more=25},more(){F.more+=50},toggleLog(){F.log=!F.log},reset(){F.sid="";F.log=false;F.more=25},PROF};
})();
