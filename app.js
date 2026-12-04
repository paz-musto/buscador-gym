// Buscador de clases SportClub
// Los datos se cargan de data/sedes.csv, data/horarios.csv y data/ocultas.csv
function parseCSV(text){const rows=[];let row=[],f="",q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;else if(c===","){row.push(f);f=""}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f=""}
  else f+=c}
 if(f||row.length){row.push(f);rows.push(row)}
 const head=rows.shift().map(h=>h.trim());
 return rows.filter(r=>r.some(x=>x.trim())).map(r=>Object.fromEntries(head.map((h,i)=>[h,(r[i]||"").trim()])))}
async function load(p){const r=await fetch(p,{cache:"no-store"});if(!r.ok)throw new Error(p+" ("+r.status+")");return parseCSV(await r.text())}
Promise.all([load("data/sedes.csv"),load("data/horarios.csv"),load("data/ocultas.csv")]).then(([sedes,horarios,ocultas])=>{
const SEDES={};for(const s of sedes)SEDES[s.id]={n:s.nombre,lat:+s.lat,lng:+s.lng,h:s.musculacion,d:s.direccion};
const HORARIOS=horarios;
const norm0=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const EXCLUDE=ocultas.map(o=>norm0(o.clase).replace(/\s+/g,"")).filter(Boolean);
const DL={L:1,M:2,X:3,J:4,V:5,S:6};
const DN=["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];
const DS=["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const FAM=[
 ["yoga","Yoga",/yoga/i],
 ["func","Funcional",/function|funcional|fulltraining|hybrid|programa de fuerza/i],
 ["hiit","HIIT y cross",/hiit|cross|hyrox|boxeo|combat/i],
 ["fuerza","Fuerza",/localizada|power local|gap|fuerza|abs|flexibilidad|calistenia|pump|glúteos|levantamiento/i],
 ["baile","Baile",/salsa|mix dance|ritmos|ballet|aerobox|step/i],
 ["calma","Pilates y stretching",/pilates|stretching|movilidad|flexibilidad/i],
 ["agua","Pileta",/natación|aqua/i],
 ["kids","Chicos",/kids/i]];
const norm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const hidden=n=>{const k=norm(n).replace(/\s+/g,"");return EXCLUDE.some(e=>e.endsWith("*")?k.startsWith(e.slice(0,-1)):k===e)};
const DAYMAP={lun:1,mar:2,mie:3,jue:4,vie:5,sab:6};
const C=[];HORARIOS.forEach(r=>{const s=r.sede,n=r.clase,t=r.hora;if(!SEDES[s]||!t||!n||hidden(n))return;const[h,m]=t.split(":").map(Number);
 for(const ch of norm(r.dias).split(/[\s,;]+/).filter(Boolean).map(x=>DAYMAP[x.slice(0,3)]).filter(Boolean))C.push({s,min:h*60+m,t:String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"),n,day:ch,k:norm(n),id:s+"|"+String(h)+":"+String(m).padStart(2,"0")+"|"+n+"|"+ch})});
const ORIG=[
 ["nunez","Núñez",[-34.5549,-58.4623]],["saav","Saavedra",[-34.5537,-58.4866]],["belg","Belgrano",[-34.5622,-58.4563]],
 ["cogh","Coghlan",[-34.5596,-58.4749]],["urq","Villa Urquiza",[-34.5735,-58.4868]],["cole","Colegiales",[-34.5745,-58.4495]],
 ["pal","Palermo",[-34.5810,-58.4210]],["vl","Vicente López",[-34.5262,-58.4746]],["oli","Olivos",[-34.5083,-58.4823]],
 ["cen","Microcentro",[-34.6037,-58.3816]],["custom","Mi casa (link de Maps)",null]];
const MODES=[["walking","A pie",4.8,0,1.3],["bicycling","Bici",14,2,1.3],["transit","Colectivo o subte",14,10,1.35],["driving","Auto",20,6,1.35]];
const SORTS=[["time","Horario"],["near","Más cerca primero"]];
const SLOTS=[["all","Todo el día",0,1440],["man","Mañana",0,720],["med","Mediodía",720,960],["tar","Tarde",960,1140],["noc","Noche",1140,1440]];
const $=id=>document.getElementById(id);
const now=new Date();const today=now.getDay();let nowMin=now.getHours()*60+now.getMinutes();
const firstDay=today===0?1:today;
// próximos 6 días con clases (sin domingos), empezando hoy
const NEXT=[];for(let i=0;NEXT.length<6;i++){const dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);if(dt.getDay()!==0)NEXT.push(dt)}
const dateOf=d=>NEXT.find(x=>x.getDay()===d).getDate();
let st={q:"",fam:[],day:firstDay,slot:"all",origin:"",custom:"",mode:"bicycling",sort:"time",favs:[],view:"clases",sede:""};
try{const sv=JSON.parse(localStorage.getItem("scb2")||"{}");delete sv.day;delete sv.view;Object.assign(st,sv)}catch(e){}
const save=()=>{try{const{day,view,...rest}=st;localStorage.setItem("scb2",JSON.stringify(rest))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function parseCustom(s){if(!s)return null;const m=s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
 if(!m)return null;const a=+m[1],b=+m[2];return Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null}
const originPt=()=>{if(st.origin==="custom")return parseCustom(st.custom);const o=ORIG.find(o=>o[0]===st.origin);return o?o[2]:null};
function km(a,b){const R=6371,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dg=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dg/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function travel(sk){const o=originPt();if(!o)return null;const s=SEDES[sk];const m=MODES.find(m=>m[0]===st.mode);const d=km(o,[s.lat,s.lng])*m[4];return{d,min:Math.max(2,Math.round(d/m[2]*60+m[3]))}}
function route(sk){const s=SEDES[sk];const o=originPt();return "https://www.google.com/maps/dir/?api=1&destination="+s.lat+","+s.lng+"&travelmode="+st.mode+(o?"&origin="+o[0]+","+o[1]:"")}
const kmTxt=d=>d.toFixed(1).replace(".",",")+" km";
function card(c,showDay){
 const t=travel(c.s);const fav=st.favs.includes(c.id);const past=c.day===today&&c.min<nowMin;
 return `<div class="card${past?" past":""}"><div class="tm">${c.t}${showDay?`<small>${DS[c.day]}</small>`:""}</div>
 <div><div class="nm">${esc(c.n)}</div><div class="sd"><svg><use href="#i-pin"/></svg>${esc(SEDES[c.s].n)}</div></div>
 <div class="rt">${t?`<div class="trv">~${t.min} min<small>${kmTxt(t.d)}</small></div>`:""}
 <div class="acts"><button class="ib${fav?" on":""}" data-fav="${esc(c.id)}" aria-label="${fav?"Quitar de favoritas":"Guardar en favoritas"}" aria-pressed="${fav}"><svg><use href="#i-star"/></svg></button>
 <a class="ib go" href="${route(c.s)}" target="_blank" rel="noopener" aria-label="Ver ruta a ${esc(SEDES[c.s].n)}"><svg><use href="#i-route"/></svg></a></div></div></div>`}
function fromLabel(){if(!st.origin)return "¿Desde dónde?";const o=ORIG.find(o=>o[0]===st.origin);const m=MODES.find(m=>m[0]===st.mode);
 return (st.origin==="custom"?"Mi casa":o[1])+" · "+m[1].split(" ")[0]}
function renderClases(){
 $("fromTxt").textContent=fromLabel();$("q").value=st.q;
 $("fam").innerHTML=FAM.map(f=>`<button class="pill" data-f="${f[0]}" aria-pressed="${st.fam.includes(f[0])}">${f[1]}</button>`).join("");
 $("days").innerHTML=NEXT.map(x=>x.getDay()).map(d=>`<button class="dy${d===today?" today":""}" data-d="${d}" aria-pressed="${d===st.day}"><b>${DS[d]}</b><span>${dateOf(d)}</span></button>`).join("");
 $("weekTxt").textContent=DN[st.day]+(st.day===today?", hoy":"");
 $("slots").innerHTML=SLOTS.map(s=>`<button class="sl" data-s="${s[0]}" aria-pressed="${s[0]===st.slot}">${s[1]}</button>`).join("");
 const words=norm(st.q.trim()).split(/\s+/).filter(Boolean);const fams=FAM.filter(f=>st.fam.includes(f[0]));
 const sl=SLOTS.find(s=>s[0]===st.slot)||SLOTS[0];
 $("sedeBar").innerHTML=st.sede?`<div class="sbar"><p>Estás viendo:<b>${esc(SEDES[st.sede].n)}</b>${SEDES[st.sede].d?`<small>${esc(SEDES[st.sede].d)}</small>`:""}</p><button data-clr="1">Ver todas</button></div>`:"";
 const match=c=>(!st.sede||c.s===st.sede)&&words.every(w=>c.k.includes(w)||norm(SEDES[c.s].n).includes(w))&&(!fams.length||fams.some(f=>f[2].test(c.n)));
 let res=C.filter(c=>c.day===st.day&&match(c)&&(st.day!==today||c.min>=nowMin)&&c.min>=sl[2]&&c.min<sl[3]);
 const tv={};for(const k in SEDES)tv[k]=travel(k);
 res.sort((a,b)=>st.sort==="near"&&tv[a.s]?(tv[a.s].min-tv[b.s].min)||(a.min-b.min):(a.min-b.min)||(tv[a.s]&&tv[b.s]?tv[a.s].min-tv[b.s].min:0));
 $("count").textContent=res.length+(res.length===1?" clase":" clases");
 // próxima clase: hoy, que coincida con la búsqueda, que todavía no empezó
 let nx=null;if(today!==0)nx=C.filter(c=>c.day===today&&c.min>=nowMin&&match(c)).sort((a,b)=>a.min-b.min||((tv[a.s]?.min??0)-(tv[b.s]?.min??0)))[0];
 if(nx){const t=tv[nx.s];const left=nx.min-nowMin;
  $("next").innerHTML=`<div class="next"><small>${words.length||fams.length?"Tu próxima clase de esto":"Lo próximo hoy"}</small><div><h3>${esc(nx.n)}</h3><p>${esc(SEDES[nx.s].n)}</p></div><div class="t">${nx.t}</div>
  <div class="tags"><span class="tag"><i></i>Empieza en ${left<60?left+" min":Math.floor(left/60)+" h "+(left%60)+" min"}</span>${t?`<span class="tag"><i></i>~${t.min} min de viaje</span>`:""}${t&&t.min>left?`<span class="tag"><i></i>No llegás a tiempo</span>`:""}</div></div>`}
 else $("next").innerHTML="";
 $("list").innerHTML=res.length?res.map(c=>card(c,false)).join(""):`<div class="empty"><b>Nada por acá</b>No quedan clases con esos filtros este día. Probá otro día u horario.</div>`;
}
function renderSedes(){
 $("sedes").innerHTML=Object.entries(SEDES).map(([k,s])=>{const t=travel(k);const n=C.filter(c=>c.s===k).length;const hoy=C.filter(c=>c.s===k&&c.day===today).length;
  return `<div class="scard"><h3>${esc(s.n)}</h3><p>${s.d?esc(s.d):"&nbsp;"}</p>
  <div class="stats"><div>${n}<small>clases por semana</small></div><div>${today===0?"–":hoy}<small>clases hoy</small></div>${t?`<div>~${t.min}′<small>${kmTxt(t.d)}</small></div>`:""}</div>
  ${s.h?`<p>Musculación: ${esc(s.h)}</p>`:""}<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn w" data-sede="${k}">Ver clases</button><a class="btn" href="${route(k)}" target="_blank" rel="noopener">Cómo llegar</a></div></div>`}).join("");
}
function renderFavs(){
 const f=C.filter(c=>st.favs.includes(c.id)&&!(c.day===today&&c.min<nowMin));
 if(!f.length){$("favs").innerHTML=`<div class="empty"><b>Todavía no guardaste clases</b>Tocá la estrella de una clase y aparece acá, ordenada por día.</div>`;return}
 const order=d=>(d-firstDay+7)%7;f.sort((a,b)=>order(a.day)-order(b.day)||a.min-b.min);
 let h="",last=-1;for(const c of f){if(c.day!==last){h+=`<div class="dh">${DN[c.day]}${c.day===today?"<span>hoy</span>":""}</div>`;last=c.day}h+=card(c,false)}
 $("favs").innerHTML=h;
}
function renderPerfil(){
 $("origins").innerHTML=ORIG.map(o=>`<button class="ch" data-o="${o[0]}" aria-pressed="${o[0]===st.origin}">${o[1]}<i></i></button>`).join("");
 $("modes").innerHTML=MODES.map(m=>`<button class="ch" data-m="${m[0]}" aria-pressed="${m[0]===st.mode}">${m[1]}<i></i></button>`).join("");
 $("sorts").innerHTML=SORTS.map(s=>`<button class="ch" data-so="${s[0]}" aria-pressed="${s[0]===st.sort}">${s[1]}<i></i></button>`).join("");
 const cu=$("custom");cu.hidden=st.origin!=="custom";if(document.activeElement!==cu)cu.value=st.custom;
 const h=$("ohint");h.className="hint";
 if(st.origin==="custom"){if(parseCustom(st.custom))h.textContent="Listo, tomé la ubicación del link.";else{h.textContent="En Google Maps buscá tu dirección, copiá el link de la barra (el que tiene @-34.5…) y pegalo acá.";if(st.custom)h.className="hint err"}}
 else h.textContent=st.origin?"":"Elegí un punto para ver cuánto tardás en llegar a cada sede.";
}
function render(){save();
 document.querySelectorAll(".view").forEach(v=>v.hidden=v.id!=="v-"+st.view);
 document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-selected",b.dataset.v===st.view));
 ({clases:renderClases,sedes:renderSedes,favs:renderFavs,perfil:renderPerfil})[st.view]();}
const go=v=>{st.view=v;render();window.scrollTo(0,0)};
document.querySelector("nav").addEventListener("click",e=>{const b=e.target.closest("button");if(b)go(b.dataset.v)});
$("fromBtn").addEventListener("click",()=>go("perfil"));
$("q").addEventListener("input",e=>{st.q=e.target.value;const hit=Object.keys(SEDES).find(k=>norm(SEDES[k].n)===norm(st.q.trim()));if(hit){st.sede=hit;st.q="";e.target.value=""}renderClases();save()});
document.querySelector(".app").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.f){st.fam=st.fam.includes(d.f)?st.fam.filter(x=>x!==d.f):[...st.fam,d.f]}
 else if(d.d){st.day=+d.d}
 else if(d.s)st.slot=d.s;
 else if(d.fav){st.favs=st.favs.includes(d.fav)?st.favs.filter(x=>x!==d.fav):[...st.favs,d.fav]}
 else if(d.o){st.origin=d.o}
 else if(d.m)st.mode=d.m;
 else if(d.so)st.sort=d.so;
 else if(d.sede){st.sede=d.sede;st.q="";st.fam=[];return go("clases")}
 else if(d.clr){st.sede=""}
 else return;
 render();if(d.o==="custom")$("custom").focus()});
$("custom").addEventListener("input",e=>{st.custom=e.target.value;renderPerfil();save()});
if(st.slot==="now")st.slot="all";
render();
setInterval(()=>{const d=new Date();if(d.getDay()!==today)return location.reload();const m=d.getHours()*60+d.getMinutes();if(m!==nowMin){nowMin=m;if(st.view==="clases"||st.view==="favs")render()}},30000);
}).catch(e=>{document.querySelector(".app").insertAdjacentHTML("afterbegin",'<div class="empty"><b>No pude cargar los datos</b>'+String(e.message).replace(/[<>&]/g,"")+'<br>Abrí la app desde un servidor (ver README), no con doble clic.</div>')});
