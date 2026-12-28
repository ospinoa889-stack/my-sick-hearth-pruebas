/* Playlists de verdad, editar datos, géneros y años, repetidas, y memoria de la música aunque cambie la carpeta.
   Va dentro del bloque BIBLIOTECA de index.html (usa LIB, REP, ALB, dbPut, rebuild…). Se edita en src/inicio.js y se arma con tools/build.py. */

/* ---------- panel que sube desde abajo (elegir playlist, editar datos, añadir canciones) ---------- */
const pan=document.createElement('div');pan.id='pan';pan.innerHTML='<div class="pnv"></div><div class="pnc" role="dialog" aria-modal="true"><div class="grabzone"><i class="grab"></i></div><header><h3></h3></header><div class="pnb"></div></div>';
document.getElementById('home').appendChild(pan);
const pnc=pan.querySelector('.pnc'),pnb=pan.querySelector('.pnb');let panFin=null;
function panel(titulo,html,fin){panFin=fin||null;pan.querySelector('h3').textContent=titulo;pnb.innerHTML=html;pnb.scrollTop=0;pan.classList.add('on');MOV.hap(6);cascada(pnb.querySelectorAll('.pe,.pf'),18,60)}
function panelOff(){if(!pan.classList.contains('on'))return;pan.classList.remove('on');pnc.style.transform='';const f=panFin;panFin=null;if(document.activeElement&&pan.contains(document.activeElement))document.activeElement.blur();if(f)f()}
window.__panOff=panelOff;pan.querySelector('.pnv').onclick=panelOff;
(function(){let y0=null,dy=0,t0=0;const h=[pan.querySelector('.grabzone'),pan.querySelector('header')];   /* arrastrar hacia abajo para cerrar */
  for(const e of h){e.addEventListener('pointerdown',v=>{y0=v.clientY;dy=0;t0=performance.now();pnc.style.transition='none';e.setPointerCapture(v.pointerId)});
    e.addEventListener('pointermove',v=>{if(y0===null)return;dy=Math.max(0,v.clientY-y0);pnc.style.transform='translateY('+dy+'px)'});
    const u=()=>{if(y0===null)return;y0=null;pnc.style.transition='';if(dy>90||(dy>24&&dy/(performance.now()-t0)>.5))panelOff();else pnc.style.transform=''};e.addEventListener('pointerup',u);e.addEventListener('pointercancel',u)}})();
const IC={mas:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',lista:'<svg viewBox="0 0 24 24"><path d="M8 4h9a3 3 0 0 1 3 3v9M7 8h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3zM10 11.500v5M7.500 14h5"/></svg>',lapiz:'<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3"/></svg>',
  menos:'<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>',basura:'<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2m-7 0l.8 12h8.400L17 7"/></svg>',orden:'<svg viewBox="0 0 24 24"><path d="M8 5v14m0 0l-3-3m3 3l3-3M16 19V5m0 0l-3 3m3-3l3 3"/></svg>',
  ok:'<svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',asa:'<svg viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg>',pts:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/></svg>'};
/* el menú de los tres puntitos (#trm) con cualquier lista de acciones: [icono, texto, función] */
function menuEn(btn,items,p){trm.innerHTML=items.map((x,i)=>`<button data-m="${i}"${x[3]?` data-q="${x[3]}"`:''}>${x[0]}${esc(x[1])}</button>`).join('');trm._m=items;trm.dataset.p=p||'';trm.hidden=false;
  const r=btn.getBoundingClientRect(),w=trm.offsetWidth,h=trm.offsetHeight,up=r.bottom+h+10>innerHeight;
  trm.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';trm.style.top=Math.max(8,up?r.top-h-4:r.bottom+4)+'px';trm.style.transformOrigin=(up?'bottom':'top')+' right';cascada(trm.children,22,40)}
trm.onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const f=trm._m[+b.dataset.m][2];trm.hidden=true;MOV.hap(6);f()};

/* ---------- playlists ---------- */
const esFija=a=>!!a&&!a.real&&!a.lib&&!a.fav&&!a.smart,esLista=a=>!!a&&(!!a.pl||esFija(a));
const lKey=a=>a.pl?a.k.slice(3):plKey(a.n);
const listasTodas=()=>ALB.filter(esLista);
const repL=(key,n)=>{let L=REP.lists.find(l=>l.key===key);if(!L){L={key,n,ids:[]};REP.lists.push(L)}return L};
/* rehace el carrusel y deja abierta la misma hoja donde estaba */
function rehacer(){const a=ALB[openA],k=a&&(a.k||a.n),on=sheet.classList.contains('on'),st0=tl.scrollTop;rebuild();
  if(k!==undefined){const j=ALB.findIndex(x=>(x.k||x.n)===k);if(j>=0){openA=j;if(on){renderSheet();tl.scrollTop=st0}}else if(on)closeSheet()}}
function plPon(key,n,ps){const L=repL(key,n),u=new Set(L.u||[]);let c=0;
  for(const p of ps){const k=codeOf.get(p);if(!k)continue;if(L.xs)L.xs=L.xs.filter(x=>x!==k);if(!L.ids.includes(k)){L.ids.push(k);u.add(k);c++}}
  L.u=[...u];repSave();return c}
function plQuita(key,n,ps){const L=repL(key,n),fx=ALB.some(a=>esFija(a)&&plKey(a.n)===key);
  for(const p of ps){const k=codeOf.get(p);L.ids=L.ids.filter(x=>x!==k);if(L.u)L.u=L.u.filter(x=>x!==k);if(fx){L.xs=L.xs||[];if(!L.xs.includes(k))L.xs.push(k)}}repSave()}
function plNueva(n){n=n.replace(/\s+/g,' ').trim().slice(0,60);if(!n)return null;const key=plKey(n);if(key==='ninguna')return null;
  if(REP.lists.some(l=>l.key===key&&l.ui)||listasTodas().some(a=>lKey(a)===key))return {key,n,ya:1};
  const L=repL(key,n);L.ui=1;L.n=n;repSave();return {key,n}}
function plTapa(a){const us=[];for(const t of (a&&a.tr||[]).slice(0,60)){const c=trackCk(libByP().get(t.p)),u=c&&coverUrl(c);if(u&&!us.includes(u))us.push(u);if(us.length===4)break}
  const h=hue((a&&(a.k||a.n))||'x');return us.length===4?`<span class="pc q">${us.map(u=>`<i style="background-image:url(${u})"></i>`).join('')}</span>`:`<span class="pc" style="${us[0]?`background-image:url(${us[0]})`:a&&a.img?`background-image:url(${PHC.u[a.img]||IMG[a.img]})`:`background:linear-gradient(135deg,hsl(${h} 55% 34%),hsl(${(h+40)%360} 55% 15%))`}"></span>`}
/* elegir playlist para una canción o para muchas: cada toque la pone o la quita, sin cerrar el panel */
function plElegir(ps,titulo,desde){ps=ps.filter(p=>codeOf.has(p));if(!ps.length)return;let cambio=false;
  const fila=a=>{const S=new Set(a.tr.map(t=>t.p)),n=ps.filter(p=>S.has(p)).length,todo=n===ps.length;return `<button class="pe" data-k="${esc(lKey(a))}" aria-pressed="${todo}">${plTapa(a)}<span class="pt"><b>${esc(a.n)}</b><small><u class="num">${a.tr.length}</u> ${a.tr.length===1?'canción':'canciones'}</small></span><span class="pk${todo?' on':''}">${IC.ok}</span></button>`};
  const pinta=()=>`<form class="pn"><input maxlength="60" placeholder="Nueva playlist" autocomplete="off" aria-label="Nombre de la playlist nueva" enterkeyhint="done"><button class="pill pri" type="submit">Crear</button></form>`+listasTodas().sort((a,b)=>(b.pl||0)-(a.pl||0)||b.tr.length-a.tr.length).map(fila).join('');
  panel(titulo||(ps.length===1?'Añadir a playlist':'Añadir '+ps.length+' canciones'),pinta(),()=>{if(cambio)rehacer()});
  const url=()=>{const c=trackCk(libByP().get(ps[0]));return c&&coverUrl(c)};
  const mete=(key,n)=>{const c=plPon(key,n,ps);cambio=true;return c};
  pnb.onsubmit=e=>{e.preventDefault();const i=pnb.querySelector('.pn input'),r=plNueva(i.value);if(!r){sacude(i);i.focus();return}
    mete(r.key,r.n);rebuild();cambio=true;pnb.innerHTML=pinta();const b=pnb.querySelector(`[data-k="${CSS.escape(r.key)}"]`);if(b){entra(b);vuelaA(url(),desde||i,b.querySelector('.pc'))}toast(r.ya?'Ya tenías «'+r.n+'»: la añadí ahí':'«'+r.n+'» creada')};
  pnb.onclick=e=>{const b=e.target.closest('.pe');if(!b)return;const a=listasTodas().find(x=>lKey(x)===b.dataset.k);if(!a)return;const k=b.querySelector('.pk'),num=b.querySelector('.num'),on=!k.classList.contains('on');
    if(on){const c=mete(b.dataset.k,a.n);vuelaA(url(),desde||pnc.querySelector('header'),b.querySelector('.pc'));cuenta(num,+num.textContent,+num.textContent+c);MOV.hap([6,40,10])}
    else{const S=new Set(a.tr.map(t=>t.p)),n0=+num.textContent;plQuita(b.dataset.k,a.n,ps);cambio=true;cuenta(num,n0,Math.max(0,n0-ps.length));MOV.hap(6)}
    k.classList.toggle('on',on);b.setAttribute('aria-pressed',on);desde=null}}
/* añadir canciones a una playlist, buscando en tu música */
function plLlenar(a){const key=lKey(a),n=a.n;let q='',cambio=false;const S=new Set(a.tr.map(t=>t.p)),todas=allTr().filter(t=>t.p).sort((x,y)=>coll.compare(x.a||'',y.a||'')||coll.compare(x.t,y.t)),BP=libByP();
  const filas=()=>{const Q=norm(q).split(' ').filter(Boolean),R=todas.filter(t=>{const s=norm(t.t+' '+(t.a||'')+' '+(t.al||''));return Q.every(x=>s.includes(x))});
    return R.slice(0,120).map(t=>{const c=trackCk(BP.get(t.p)),u=c&&coverUrl(c);return `<button class="pe" data-p="${esc(t.p)}" aria-pressed="${S.has(t.p)}"><span class="pc" style="${u?`background-image:url(${u})`:`background:hsl(${hue(t.a||t.t)} 50% 22%)`}"></span><span class="pt"><b>${esc(t.t)}</b><small>${esc(t.a||'')}</small></span><span class="pk${S.has(t.p)?' on':''}">${S.has(t.p)?IC.ok:IC.mas}</span></button>`}).join('')+(R.length>120?`<p class="pnn">Hay ${R.length-120} más: escribe para encontrarlas.</p>`:R.length?'':'<p class="pnn">No encontré nada con eso.</p>')};
  panel('Añadir a «'+n+'»','<div class="pn"><input type="search" placeholder="Canción, artista o álbum" autocomplete="off" aria-label="Buscar en tu música"></div><div class="pnl">'+filas()+'</div>',()=>{if(cambio)rehacer()});
  const l=pnb.querySelector('.pnl');let tm=0;pnb.querySelector('input').oninput=e=>{q=e.target.value;clearTimeout(tm);tm=setTimeout(()=>{l.innerHTML=filas()},90)};pnb.onsubmit=null;
  pnb.onclick=e=>{const b=e.target.closest('.pe');if(!b)return;const p=b.dataset.p,on=!S.has(p);cambio=true;on?S.add(p):S.delete(p);on?plPon(key,n,[p]):plQuita(key,n,[p]);const k=b.querySelector('.pk');k.innerHTML=on?IC.ok:IC.mas;k.classList.toggle('on',on);b.setAttribute('aria-pressed',on);MOV.hap(on?[6,40,10]:6)}}
/* un texto corto: nombre de playlist */
function pideTexto(titulo,valor,boton,f){panel(titulo,`<form class="pn"><input maxlength="60" value="${esc(valor)}" autocomplete="off" aria-label="${esc(titulo)}" enterkeyhint="done"><button class="pill pri" type="submit">${esc(boton)}</button></form>`);pnb.onclick=null;
  const i=pnb.querySelector('input');setTimeout(()=>{i.focus();i.select()},240);pnb.onsubmit=e=>{e.preventDefault();if(f(i.value)===false)sacude(i);else panelOff()}}
function plCrear(){pideTexto('Nueva playlist','','Crear',v=>{const r=plNueva(v);if(!r)return false;if(r.ya){toast('Ya tienes una con ese nombre');return false}
  setTimeout(()=>{rebuild();const j=ALB.findIndex(a=>a.k==='pl|'+r.key);if(j>=0){closeSheet();setI(j);setTimeout(()=>openSheet(j),300)}},60)})}
function plRenombra(a){pideTexto('Cambiar nombre',a.n,'Guardar',v=>{const n=v.replace(/\s+/g,' ').trim(),key=plKey(n),L=REP.lists.find(l=>l.key===lKey(a));if(!n||key==='ninguna'||!L)return false;
  if(key!==L.key&&listasTodas().some(x=>lKey(x)===key)){toast('Ya tienes una con ese nombre');return false}
  L.n=n;L.key=key;repSave();const j=openA;ALB[j].k='pl|'+key;ALB[j].n=n;setTimeout(rehacer,40)})}
async function plBorra(a){if(!await ask('¿Eliminar la playlist «'+a.n+'»? Las canciones siguen en tu música.','Eliminar','Cancelar'))return;
  REP.lists=REP.lists.filter(l=>l.key!==lKey(a));repSave();await ceniza(document.getElementById('shc'));closeSheet();setTimeout(rebuild,300);toast('Playlist eliminada')}
let ORDEN='';   /* clave de la lista que se está ordenando */
function listaMenu(btn){const a=ALB[openA];if(!a)return;const ps=(a.fav?favTr():a.tr).filter(t=>t.p).map(t=>t.p),it=[];
  if(esLista(a)){it.push([IC.mas,'Añadir canciones',()=>plLlenar(a)]);if(ps.length)it.push([IC.orden,'Ordenar y quitar',()=>{ORDEN=a.k||a.n;ordT='orig';renderSheet();cascada(tl.querySelectorAll('.tr'),14,0)}]);
    if(a.pl){it.push([IC.lapiz,'Cambiar nombre',()=>plRenombra(a)]);it.push([IC.basura,'Eliminar playlist',()=>plBorra(a)])}}
  if(ps.length)it.push([IC.lista,esLista(a)?'Copiar a otra playlist':'Añadir todo a una playlist',()=>plElegir(ps)]);
  menuEn(btn,it)}
/* menú de una canción */
window.trMenuItems=(p,row,btn)=>{const a=ALB[openA],it=[[TRM_N,'Reproducir después',()=>libQueue(p,true),'next'],[TRM_E,'Añadir a la cola',()=>libQueue(p,false),'end'],[IC.lista,'Añadir a playlist',()=>plElegir([p],'',row)],[IC.lapiz,'Editar datos',()=>edAbre(p)]];
  if(openA>=0&&esLista(a))it.push([IC.menos,'Quitar de esta playlist',async()=>{plQuita(lKey(a),a.n,[p]);await ceniza(row);rehacer();toast('Quitada de «'+a.n+'»')}]);
  menuEn(btn,it,p)};
/* ordenar arrastrando: la fila se levanta y sigue al dedo; las demás le hacen sitio con resorte */
(function(){let d=null;
  const pon=(r,y)=>{r.style.transform=y?'translateY('+y+'px)':''};
  tl.addEventListener('pointerdown',e=>{const h=e.target.closest('.asa');if(!h)return;const row=h.closest('.tr'),R=[...tl.querySelectorAll('.tr.od')];e.preventDefault();h.setPointerCapture(e.pointerId);
    const H=R.length>1?R[1].offsetTop-R[0].offsetTop:row.offsetHeight;d={row,R,i:R.indexOf(row),j:R.indexOf(row),H,y:e.clientY,st:tl.scrollTop,cy:e.clientY,v:0,raf:0};row.classList.add('alza');tl.classList.add('ordenando');MOV.hap(12);const paso=()=>{if(!d)return;const b=tl.getBoundingClientRect(),q=d.cy<b.top+70?-1:d.cy>b.bottom-70?1:0;if(q){tl.scrollTop+=q*7;mueve()}d.raf=requestAnimationFrame(paso)};paso()});
  function mueve(){const dy=d.cy-d.y+(tl.scrollTop-d.st),j=Math.max(0,Math.min(d.R.length-1,d.i+Math.round(dy/d.H))),vv=d.cy-(d.lc||d.cy);d.lc=d.cy;d.v=d.v*.8+vv*.2;
    d.row.style.transform='translateY('+dy+'px) scale(1.03) rotate('+Math.max(-2.5,Math.min(2.5,d.v*.25)).toFixed(2)+'deg)';
    if(j!==d.j){d.j=j;MOV.hap(4);d.R.forEach((r,k)=>{if(r!==d.row)pon(r,k>d.i&&k<=j?-d.H:k<d.i&&k>=j?d.H:0)})}}
  tl.addEventListener('pointermove',e=>{if(!d)return;d.cy=e.clientY;mueve()});
  const fin=()=>{if(!d)return;const x=d;d=null;cancelAnimationFrame(x.raf);MOV.hap(8);x.row.classList.remove('alza');x.row.classList.add('cae');pon(x.row,(x.j-x.i)*x.H);
    setTimeout(()=>{tl.classList.remove('ordenando');if(x.i!==x.j){const a=ALB[openA],ps=x.R.map(r=>r.dataset.p);ps.splice(x.j,0,ps.splice(x.i,1)[0]);plOrden(a,ps);const st0=tl.scrollTop;renderSheet();tl.scrollTop=st0}else{x.row.classList.remove('cae');x.R.forEach(r=>pon(r,0))}},MOV.reduced()?0:260)};
  tl.addEventListener('pointerup',fin);tl.addEventListener('pointercancel',fin)})();
function plOrden(a,ps){const L=repL(lKey(a),a.n),antes=new Set(L.ids.filter(c=>!(L.u||[]).includes(c)));const v=ps.map(p=>codeOf.get(p)).filter(Boolean),S=new Set(v);
  L.ids=v.concat(L.ids.filter(c=>!S.has(c)));L.u=L.ids.filter(c=>!antes.has(c));const B=new Map(a.tr.map(t=>[t.p,t]));a.tr=ps.map(p=>B.get(p)).filter(Boolean);repSave()}
/* piezas que pinta renderSheet: botones de la cabecera, filas en modo ordenar y la lista vacía */
window.listaActs=(a,L)=>{const k=a.k||a.n;if(ORDEN===k&&!esLista(a))ORDEN='';
  if(ORDEN&&ORDEN===k)return `<div class="sh-acts"><button class="pill pri" data-li="listo">${IC.ok}Listo</button><span class="odn">Arrastra por las rayitas</span></div>`;ORDEN='';return ''};
window.listaBtn=a=>a.lib||a.flow||a.rec?'':`<button class="pill ico" data-li="menu" aria-label="Opciones de esta lista">${IC.pts}</button>`;
window.listaVacia=a=>esLista(a)?`<div class="empty">${LIB.tracks.length?'Esta playlist está vacía.':'Aquí va tu música. Primero cárgala con la nota musical de arriba.'}${LIB.tracks.length?'<br><button class="pill pri" data-li="llenar">'+IC.mas+'Añadir canciones</button>':''}${a.pl?`<br><button class="pill" data-li="menu">Más opciones</button>`:''}</div>`:'';
window.enOrden=a=>!!ORDEN&&ORDEN===(a.k||a.n);
window.filaOrden=(t,i)=>`<div class="tr od" data-id="${esc(t.id)}" data-p="${esc(t.p||'')}"><button class="asa" aria-label="Mover ${esc(t.t)}">${IC.asa}</button><div><b>${esc(t.t)}</b><span>${esc(t.a||'')}</span></div><button class="qt" aria-label="Quitar ${esc(t.t)}">${IC.menos}</button></div>`;
tl.addEventListener('click',e=>{const q=e.target.closest('.tr.od');if(q){e.stopPropagation();if(e.target.closest('.qt')){const a=ALB[openA],p=q.dataset.p;MOV.hap(8);plQuita(lKey(a),a.n,[p]);a.tr=a.tr.filter(t=>t.p!==p);LSUC=1;ceniza(q).then(()=>{const s=tl.scrollTop;renderSheet();tl.scrollTop=s})}return}
  const b=e.target.closest('[data-li]');if(!b)return;e.stopPropagation();const k=b.dataset.li,a=ALB[openA];
  if(k==='menu')listaMenu(b);else if(k==='llenar')plLlenar(a);else if(k==='nueva')plCrear();else if(k==='listo'){ORDEN='';MOV.hap(8);rehacer();cascada(tl.querySelectorAll('.tr'),14,0)}},true);
let LSUC=0;
/* la sección «Tus playlists» en Tu música › Listas */
window.misListas=()=>{const L=ALB.map((a,i)=>[a,i]).filter(([a])=>a.pl||(esFija(a)&&a.tr.length));
  return `<h4 class="lh">Tus playlists</h4><div class="lgrid"><button class="lm nu" data-li="nueva"><span class="lc">${IC.mas}</span><b>Nueva playlist</b><span>Ponle nombre y llénala</span></button>`+L.map(([a,i],j)=>{const t=plTapa(a).replace('"pc q"','"lc q"').replace('"pc"','"lc"');return `<button class="lm" data-lst="${i}" style="--i:${Math.min(j+1,10)}">${t}<b>${esc(a.n)}</b><em>${a.tr.length} ${a.tr.length===1?'canción':'canciones'}</em></button>`}).join('')+'</div>'+(ALB.some(a=>a.smart)?'<h4 class="lh">Para ti</h4>':'')};

/* ---------- editar los datos de una canción (se guardan en la app; el archivo no se toca) ---------- */
let ED={},OCU={};LIB.hid=[];
const edTipo=p=>LIB.covers.has('e|'+p)?2:ED[p]?1:0;window.edTipo=edTipo;
/* pone encima de una canción lo que editaste. o: cómo estaba antes, para poder volver */
function edPon(t){const e=ED[t.p];if(!e)return t;
  if(!t.ed){e.o={t:t.t,a:t.a,aa:t.aa,al:t.al,k:t.k,ck:t.ck,g:t.g,y:t.y};t.ed=1}
  for(const f of ['t','a','g','y'])if(e[f]!==undefined)t[f]=e[f];
  if(e.a!==undefined&&(!e.o.aa||e.o.aa===e.o.a))t.aa=e.a;
  if(e.al!==undefined)t.al=e.al;
  if(e.a!==undefined||e.al!==undefined){const quien=t.aa||t.a,x=t.al&&LIB.tracks.find(x=>x!==t&&!x.ed&&norm(x.al)===norm(t.al)&&norm(x.aa||x.a)===norm(quien)),k=x?x.k:albumKey({aa:quien,al:t.al},t.p);
    if(k!==t.k){if(!t.ck&&LIB.covers.has(e.o.k))t.ck=e.o.k;t.k=k}}
  return t}
const edSave=()=>dbPut('kv',ED,'edits').catch(()=>toast('El celular no me dejó guardar el cambio.'));
function edAvisa(ps){if(frame&&ready)for(const p of ps){const lt=libByP().get(p);if(lt)frame.contentWindow.postMessage({type:'msh-ed',meta:qMeta(lt)},'*')}
  if(ps.includes(nowP)){const lt=libByP().get(nowP);if(lt)miniSet({title:lt.t,artist:lt.a,playing:nowPlaying,p:nowP})}}
async function edGuarda(ps,campos,tapa){const S=new Set(ps),L=LIB.tracks.filter(t=>S.has(t.p));
  for(const t of L){const e=ED[t.p]=ED[t.p]||{};Object.assign(e,campos(t));edPon(t);if(tapa){LIB.covers.set('e|'+t.p,tapa);await dbPut('covers',tapa,'e|'+t.p).catch(()=>{})}}
  await edSave();if(!LIB.files)await dbPutMany('tracks',L).catch(()=>{});rehacer();edAvisa(ps)}
async function edDeshace(p){const e=ED[p],t=libByP().get(p);if(!t)return;if(e&&e.o){for(const f in e.o)t[f]=e.o[f];for(const f of ['ck','g','y'])if(e.o[f]===undefined)delete t[f]}delete t.ed;delete ED[p];
  if(LIB.covers.has('e|'+p)){LIB.covers.delete('e|'+p);await dbDelMany('covers',['e|'+p]).catch(()=>{})}
  await edSave();if(!LIB.files)await dbPutMany('tracks',[t]).catch(()=>{});rehacer();edAvisa([p])}
function edAbre(p){const t=libByP().get(p);if(!t)return;const dis=t.al?LIB.tracks.filter(x=>x.k===t.k):[t],c=trackCk(t),u=c&&coverUrl(c);let tapa=null;
  const f=(n,l,v,x)=>`<label class="pf"><span>${l}</span><input name="${n}" value="${esc(v||'')}" autocomplete="off" ${x||''}></label>`;
  panel('Editar datos',`<form class="edf"><button type="button" class="edc" aria-label="Cambiar la portada" style="${u?`background-image:url(${u})`:`background:hsl(${hue(t.k||t.t)} 50% 24%)`}"><b>Cambiar</b></button>
    ${f('t','Título',t.t,'maxlength="200"')}${f('a','Artista',t.a||t.aa,'maxlength="200"')}${f('al','Álbum',t.al,'maxlength="200"')}<div class="pf2">${f('g','Género',genDe(t),'maxlength="40" list="edgs"')}${f('y','Año',t.y||'','inputmode="numeric" maxlength="4"')}</div>
    <datalist id="edgs">${[...new Set(LIB.tracks.map(genDe).filter(Boolean))].slice(0,80).map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
    ${dis.length>1?`<label class="pf ck"><input type="checkbox" name="dis"><span>Usar este álbum, portada, género y año en las ${dis.length} canciones del disco</span></label>`:''}
    <div class="row"><button class="pill pri" type="submit">Guardar</button>${ED[p]||edTipo(p)?'<button class="pill" type="button" data-v="1">Volver a lo original</button>':''}</div><p class="pnn">Tu archivo no se modifica: el cambio queda guardado en la app.</p></form>`);
  const F=pnb.querySelector('form'),cb=F.querySelector('.edc');
  pnb.onclick=e=>{if(e.target.closest('.edc')){const i=Object.assign(document.createElement('input'),{type:'file',accept:'image/*'});i.onchange=async()=>{if(!i.files[0])return;const th=await thumb(i.files[0]);if(!th){toast('No pude leer esa imagen. Prueba con JPG o PNG.');return}tapa=th;revela(cb,URL.createObjectURL(th))};window.__edIn=i;i.click()}
    else if(e.target.closest('[data-v]')){panelOff();edDeshace(p).then(()=>toast('Volvió a como estaba'))}};
  pnb.onsubmit=e=>{e.preventDefault();const v=n=>F.elements[n].value.replace(/\s+/g,' ').trim();if(!v('t')){sacude(F.elements.t);F.elements.t.focus();return}
    const y=/^(19|20)\d\d$/.test(v('y'))?+v('y'):0;if(v('y')&&!y){sacude(F.elements.y);toast('Escribe el año con cuatro cifras, por ejemplo 2015.');return}
    const todo=F.elements.dis&&F.elements.dis.checked,ps=todo?dis.map(x=>x.p):[p],al=v('al'),g=v('g');
    const cam=x=>{const r={};if(x.p===p){if(v('t')!==x.t)r.t=v('t');if(v('a')!==(x.a||x.aa||''))r.a=v('a')}if(al!==(x.al||''))r.al=al;if(g!==genDe(x))r.g=g;if(y!==(x.y||0))r.y=y;return r};
    const algo=tapa||ps.some(q=>Object.keys(cam(libByP().get(q))).length);panelOff();if(algo)edGuarda(ps,cam,tapa).then(()=>toast(ps.length>1?ps.length+' canciones actualizadas':'Datos guardados'))}}
window.edAbre=edAbre;

/* ---------- la música cambió de sitio (renombraste o moviste la carpeta): favoritas, listas, escuchas y letras se van con ella ---------- */
async function migrar(ant,nuevas){
  const pares=[],uA=new Set(),uN=new Set(),bn=t=>norm(baseName(t.p));
  for(const f of [t=>t.s&&t.m?t.s+'|'+t.m+'|'+bn(t):'',t=>t.s&&t.m?t.s+'|'+t.m:'',t=>t.s?t.s+'|'+bn(t):'']){
    const uno=(L,u)=>{const m=new Map();for(const x of L){if(u.has((x.t&&x.t.p)||x.p))continue;const k=f(x.t&&x.t.p?x.t:x);if(k)m.set(k,m.has(k)?null:x)}return m},A=uno(ant,uA),N=uno(nuevas,uN);
    for(const [k,a] of A){const n=N.get(k);if(a&&n){pares.push([a,n]);uA.add(a.t.p);uN.add(n.p)}}}
  if(!pares.length)return 0;
  codes();const mapa=new Map(),P=pares.map(([a,n])=>[a.t.p,n.p]);let fv=false,ed=false,oc=false;
  for(const [x,n] of pares){const {t:a,c}=x,o=a.p,q=n.p;x.ya=1;if(c)mapa.set(c,codeOf.get(q));
    if(favs.delete('f:'+o)){favs.add('f:'+q);fv=true}
    if(ED[o]){ED[q]=ED[o];delete ED[o];ed=true}if(OCU[o]){OCU[q]=OCU[o];delete OCU[o];oc=true}for(const x in OCU)if(OCU[x]===o){OCU[x]=q;oc=true}
    for(const f of ['t','a','aa','al','dz','dzc','g','y','ed','fa'])if(a[f]!==undefined)n[f]=a[f];
    n.k=a.k&&a.k.startsWith('d|')?albumKey({aa:a.aa,al:a.al},q):a.k;if(n.ed&&ED[q]&&ED[q].o&&ED[q].o.k&&ED[q].o.k.startsWith('d|'))ED[q].o.k=albumKey({aa:ED[q].o.aa,al:ED[q].o.al},q);
    for(const [de,a1] of [['t|'+o,'t|'+q],['e|'+o,'e|'+q],[a.k,n.k]]){const b=LIB.covers.get(de);if(b&&de!==a1&&!LIB.covers.has(a1)){LIB.covers.set(a1,b);dbPut('covers',b,a1).catch(()=>{})}}
    if(a.ck)n.ck=a.ck==='t|'+o?'t|'+q:a.ck}
  const cam=l=>(l||[]).map(c=>mapa.get(c)||c);
  for(const L of REP.lists){L.ids=cam(L.ids);if(L.u)L.u=cam(L.u);if(L.xs)L.xs=cam(L.xs)}REP.no=cam(REP.no);
  if(fv)saveF();if(ed)edSave();if(oc)dbPut('kv',OCU,'ocultas').catch(()=>{});await repSave();
  try{const s=await dbGet('kv','repSug');if(Array.isArray(s))await dbPut('kv',cam(s),'repSug')}catch(e){}
  if(!LIB.files)await dbPutMany('tracks',pares.map(x=>x[1])).catch(()=>{});
  /* las escuchas: si el reproductor está cargado las tiene en memoria y las guarda él; si no, se cambian aquí */
  let w=null;try{w=frame&&frame.contentWindow&&frame.contentWindow.__mover?frame.contentWindow:null}catch(e){}
  const lee=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},pon=(k,v)=>{try{if(v)localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  if(w)w.__mover(P);else{const s=lee('musica.escuchas'),i=lee('musica.v2.escuchasInfo'),r=lee('musica.rasgos');COMUN.mover(P,s,i,r);pon('musica.escuchas',s);pon('musica.v2.escuchasInfo',i);pon('musica.rasgos',r)}
  const M=new Map(P),re=lee('musica.recientes'),ul=lee('musica.ultimo'),co=lee('musica.v2.cola');
  if(Array.isArray(re))pon('musica.recientes',re.map(x=>M.get(x)||x));if(ul&&M.has(ul.k)){ul.k=M.get(ul.k);pon('musica.ultimo',ul)}if(co&&co.ps){co.ps=co.ps.map(x=>M.get(x)||x);co.k=M.get(co.k)||co.k;pon('musica.v2.cola',co)}
  if(window.Letras)Letras.mover(P.map(([a,b])=>['p:'+a,'p:'+b])).catch(()=>{});
  console.log('[biblioteca] '+pares.length+' canciones cambiaron de sitio: se llevaron sus datos');return pares.length}
window.__migrar=migrar;

/* ---------- copia de seguridad: lo que no está en los ajustes del navegador ---------- */
const aURL=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
window.__memSale=async()=>{const p={};for(const [k,b] of LIB.covers)if(k.startsWith('e|'))p[k]=await aURL(b);
  return {reparto:{v:1,lists:REP.lists,no:REP.no||[]},repSug:await dbGet('kv','repSug').catch(()=>null),edits:ED,ocultas:OCU,portadas:p,letras:window.Letras?await Letras.manuales().catch(()=>[]):[]}};
window.__memEntra=async x=>{if(x.reparto&&Array.isArray(x.reparto.lists)){await dbPut('kv',x.reparto,'reparto');if(Array.isArray(x.repSug))await dbPut('kv',x.repSug,'repSug')}
  if(x.edits)await dbPut('kv',x.edits,'edits');if(x.ocultas)await dbPut('kv',x.ocultas,'ocultas');
  for(const [k,u] of Object.entries(x.portadas||{}))if(k.startsWith('e|')&&u.startsWith('data:image/'))await dbPut('covers',await (await fetch(u)).blob(),k);
  if(Array.isArray(x.letras)&&window.Letras)await Letras.ponManuales(x.letras)};
async function iniCarga(){try{const [e,o]=await Promise.all([dbGet('kv','edits'),dbGet('kv','ocultas')]);if(e&&typeof e==='object')ED=e;if(o&&typeof o==='object')OCU=o}catch(x){}
  LIB.ant=(await dbGet('kv','faltan').catch(()=>null))||[];LIB.tracks.forEach(t=>{if(ED[t.p])edPon(t)});separa();setTimeout(gyLlena,9000)}

/* ---------- géneros y años ---------- */
const genDe=t=>{if(!t)return '';if(t.g)return t.g;if(!genDe.i){let o={};try{o=(JSON.parse(localStorage.getItem('musica.v2.escuchasInfo')||'{}')||{}).s||{}}catch(e){}genDe.i=o;setTimeout(()=>{genDe.i=null},4000)}const e=t.ed&&ED[t.p]&&ED[t.p].g==='';return e?'':(genDe.i[t.p]||{}).g||''};
const genFam=g=>{const n=norm(g).replace(/[^a-z0-9ñ&]+/g,' ').trim();return /^(hip hop|rap|hip hop rap|rap hip hop|rap & hip hop|hip hop & rap)$/.test(n)?'Hip-Hop / Rap':/^(r&b|rnb|r&b soul|rhythm and blues)$/.test(n)?'R&B':/^(techno|tecno)$/.test(n)?'Techno':/^(reggaeton|regueton)$/.test(n)?'Reggaetón':/^(classical|clasica|classica|musica clasica)$/.test(n)?'Clásica':/^(electronic|electronica|dance electronic|electro)$/.test(n)?'Electrónica':g};
/* saca género y año del principio del archivo (64 KB); si no están ahí y el archivo está en el celular, lo lee bien */
async function leeGY(f,local){const o={};let u=await rd(f,0,65536);
  try{if(s4(u,0).startsWith('ID3'))id3(u,o);
    else if(s4(u,0)==='fLaC'){let p=4;for(let i=0;i<32&&p+4<u.length;i++){const ty=u[p]&127,l=(u[p+1]<<16)|(u[p+2]<<8)|u[p+3];if(ty===4)vorbis(u.subarray(p+4,p+4+l),0,o);if(u[p]&128)break;p+=4+l}}
    else if(s4(u,0)==='OggS')await oggTags({size:u.length,slice:(a,b)=>new Blob([u]).slice(a,b)},o)}catch(e){}
  if(!o.g&&!o.y&&s4(u,4)==='ftyp')try{let p=0;while(p+8<u.length){const sz=u32(u,p);if(sz<8)break;if(s4(u,p+4)==='moov'){mp4(u.subarray(p,Math.min(u.length,p+sz)),o);break}p+=sz}}catch(e){}
  if(!o.g&&!o.y&&local)try{Object.assign(o,await readMeta(f))}catch(e){}
  return {g:normGenre(o.g||''),y:o.y||0,s:local||!!(o.g||o.y)||s4(u,4)!=='ftyp'}}   /* s: ya se sabe (de un .m4a de Drive sin bajar puede no verse: se mira cuando esté en el celular) */
const gySalta=new Set();let gyV=false;
async function gyLlena(){if(gyV)return;gyV=true;const dirty=[];let red=0,n=0;
  const guarda=async()=>{const b=dirty.splice(0);if(b.length&&!LIB.files)await dbPutMany('tracks',b).catch(()=>{})};
  try{for(const t of LIB.tracks.slice()){if(t.g!==undefined||LIB.scanning||gySalta.has(t.p))continue;await whenVisible();let f=null,loc=true;
      try{if(gdOn(t.p)){const id=t.p.slice(6);if(gdcHas(id)){const b=await gdcGet(id);f=b&&new File([b],'x')}
          else if(red<400&&navigator.onLine!==false&&gdNet()==='wifi'&&gdViva()&&GD.it.get(id)){f=gdRemote(GD.it.get(id));f={size:Math.min(f.size,65536),slice:f.slice};loc=false;red++}}
        else if(LIB.files||LC.have.has(t.p)||LIB.perm==='granted')f=await fileFor(t.p,{bg:true});
        if(!f)continue;const r=await leeGY(f,loc);if(!r.s){gySalta.add(t.p);continue}if(t.ed&&ED[t.p]&&ED[t.p].o){ED[t.p].o.g=r.g;ED[t.p].o.y=r.y}t.g=t.ed&&ED[t.p]&&ED[t.p].g!==undefined?ED[t.p].g:r.g;t.y=t.ed&&ED[t.p]&&ED[t.p].y!==undefined?ED[t.p].y:r.y;dirty.push(t);n++}
      catch(e){if(e&&e.name==='GdErr')red=1e9}
      if(dirty.length>=60)await guarda();await new Promise(r=>setTimeout(r,loc?12:120))}
    await guarda()}finally{gyV=false}
  if(n){console.log('[géneros] '+n+' canciones leídas');const a=ALB[openA];if(ordA==='gen'&&a&&a.lib&&sheet.classList.contains('on')&&!GEN.sel)rerender()}}
window.__gy={llena:gyLlena,leeGY};
const GEN={sel:null,tr:[]};
function genGrupos(){const G=new Map(),D=new Map();let sin=0;for(const t of LIB.tracks){const g=genDe(t);if(g){const f=genFam(g),k=norm(f);if(!G.has(k))G.set(k,{k,n:f,l:[]});G.get(k).l.push(t)}else sin++;
    if(t.y>=1900){const d=Math.floor(t.y/10)*10;if(!D.has(d))D.set(d,{k:String(d),n:d>=2000?'Los '+d:'Los '+String(d).slice(2),l:[]});D.get(d).l.push(t)}}
  return {g:[...G.values()].sort((a,b)=>b.l.length-a.l.length),d:[...D.values()].sort((a,b)=>b.k-a.k),sin}}
const genFila=L=>L.slice().sort((x,y)=>coll.compare(mainArt(x.aa||x.a),mainArt(y.aa||y.a))||coll.compare(x.al,y.al)||(x.n-y.n)||coll.compare(x.t,y.t)).map(lt=>({id:'f:'+lt.p,t:lt.t,a:lt.a||lt.aa||'',al:lt.al||'',p:lt.p,d:lt.d}));
window.libGenTr=()=>GEN.tr;
window.genHTML=()=>{const {g,d,sin}=genGrupos();GEN.G=g;GEN.D=d;
  if(!g.length&&!d.length)return `<div class="empty">Todavía no sé el género de tus canciones.<br>Lo leo solo, de a poco, mientras tienes la app abierta.${LIB.tracks.length?'<br><button class="pill" data-gy="1">Leer ahora</button>':''}</div>`;
  return `<div class="gb" id="gb" aria-label="Tus géneros"></div>${g.length>13?`<div class="decs">${g.slice(13).map(x=>`<button class="pill" data-gen="${esc(x.k)}">${esc(x.n)}<small>${x.l.length}</small></button>`).join('')}</div>`:''}${d.length?`<div class="decs">${d.map(x=>`<button class="pill" data-dec="${x.k}">${x.n}<small>${x.l.length}</small></button>`).join('')}</div>`:''}${sin?`<p class="gsin">${sin===1?'1 canción no tiene':sin.toLocaleString('es')+' canciones no tienen'} género. Se lo puedes poner con ⋮ › Editar datos.</p>`:''}<div id="gl"></div>`};
function genAbre(t,x,el){GEN.sel={t,k:x.k};GEN.tr=genFila(x.l);tl.querySelectorAll('[data-dec]').forEach(b=>b.classList.toggle('on',t==='d'&&b.dataset.dec===x.k));
  const gl=document.getElementById('gl');gl.innerHTML=`<div class="glh"><b>${esc(x.n)}</b><small>${x.l.length} ${x.l.length===1?'canción':'canciones'}</small></div><div class="sh-acts"><button class="pill pri" data-gp="0"><svg viewBox="0 0 24 24"><path d="M8 5.500v13l10.500-6.500z"/></svg>Reproducir</button><button class="pill" data-gp="1">Aleatorio</button><button class="pill ico" data-gp="2" aria-label="Añadir a una playlist">${IC.lista}</button></div>`+GEN.tr.slice(0,400).map((s,i)=>trHTML(s,i,{pl:1})).join('');
  libWarm();cascada(gl.children,26,120);const y=gl.getBoundingClientRect().top-tl.getBoundingClientRect().top;if(y>tl.clientHeight*.6||y<0)tl.scrollTo({top:tl.scrollTop+y-tl.clientHeight*.42,behavior:MOV.reduced()?'auto':'smooth'})}
window.libWire=()=>{GEN.sel=null;GEN.tr=[];const b=document.getElementById('gb');if(b)burbujas(b,GEN.G,(x,el)=>genAbre('g',x,el))};
tl.addEventListener('click',e=>{const m=e.target.closest('.decs [data-gen]');if(m){e.stopPropagation();MOV.hap(6);genAbre('g',GEN.G.find(x=>x.k===m.dataset.gen),m);return}const d=e.target.closest('[data-dec]');if(d){e.stopPropagation();MOV.hap(6);genAbre('d',GEN.D.find(x=>x.k===d.dataset.dec),d);return}
  const y=e.target.closest('[data-gy]');if(y){e.stopPropagation();y.disabled=true;y.textContent='Leyendo…';gyLlena().then(()=>rerender());return}
  const g=e.target.closest('[data-gp]');if(g){e.stopPropagation();const L=GEN.tr;if(!L.length)return;MOV.hap(6);if(g.dataset.gp==='2'){plElegir(L.map(t=>t.p));return}const sh=g.dataset.gp==='1';libPlay(L,(sh?L[Math.floor(Math.random()*L.length)]:L[0]).id,{shuffle:sh})}},true);

/* ---------- canciones repetidas ---------- */
const qPeso=t=>{const q=t.q;if(!q)return 0;if(q.l)return 1e4+(q.b||16)*100+(q.sr||0)/1000;return (q.kb||0)*(qEff[q.c]||1)};
function repetidas(){const G=new Map();for(const t of LIB.tracks){const k=loose(t.t)+'|'+norm(mainArt(t.a||t.aa));if(k.length<3||!t.a&&!t.aa)continue;(G.get(k)||G.set(k,[]).get(k)).push(t)}
  const out=[];for(const l of G.values()){if(l.length<2)continue;l.sort((a,b)=>qPeso(b)-qPeso(a)||(b.s||0)-(a.s||0));const m=l[0],r=l.slice(1).filter(x=>x.d&&m.d&&Math.abs(x.d-m.d)<=3);if(r.length)out.push([m,r])}return out}
function separa(){const h=[],v=[];for(const t of LIB.tracks)(OCU[t.p]?h:v).push(t);if(h.length)LIB.tracks=v;const S=new Set(h.map(t=>t.p));LIB.hid=LIB.hid.filter(t=>!S.has(t.p)).concat(h)}
/* esconder la copia peor: su lugar en favoritas y playlists lo toma la mejor. El archivo sigue ahí. */
async function esconde(L){for(const [mejor,p] of L){OCU[p]=mejor;if(favs.delete('f:'+p))favs.add('f:'+mejor);const c=codeOf.get(p),d=codeOf.get(mejor);for(const l of REP.lists){const i=l.ids.indexOf(c);if(i<0)continue;if(l.ids.includes(d))l.ids.splice(i,1);else l.ids[i]=d;if(l.u&&l.u.includes(c))l.u=[...new Set(l.u.map(x=>x===c?d:x))]}}
  saveF();await repSave();await dbPut('kv',OCU,'ocultas').catch(()=>{});separa();rehacer()}
async function muestra(){OCU={};await dbPut('kv',OCU,'ocultas').catch(()=>{});LIB.tracks=LIB.tracks.concat(LIB.hid);LIB.hid=[];rehacer()}
let dupV=null;window.dupHTML=()=>{if(!LIB.tracks.length||LIB.scanning)return '';if(!dupV||dupV.n!==LIB.tracks)dupV={n:LIB.tracks,l:repetidas()};const R=dupV.l,n=R.reduce((s,x)=>s+x[1].length,0),h=LIB.hid.length;if(!n&&!h)return '';
  return `<div class="qrep"><b>Canciones repetidas</b><p>${n?`Tienes ${n} ${n===1?'copia de más':'copias de más'}. Dejo siempre la que suena mejor.`:'No quedan repetidas.'}${h?` ${h} ${h===1?'escondida':'escondidas'}.`:''}</p>${n?`<details><summary>Ver cuáles</summary>${R.slice(0,80).map(([m,r])=>r.map(x=>`<div class="ql"><span>${esc(m.t)}${m.a?' · '+esc(m.a):''}</span><em>${esc(qLabel(x.q)||'?')} → ${esc(qLabel(m.q)||'?')}</em></div>`).join('')).join('')}</details>`:''}<div class="row">${n?`<button class="pill" data-dup="1">Esconder ${n===1?'la copia':'las '+n+' copias'}</button>`:''}${h?'<button class="pill" data-dup="0">Mostrar todas</button>':''}</div></div>`};
tl.addEventListener('click',e=>{const b=e.target.closest('[data-dup]');if(!b)return;e.stopPropagation();MOV.hap(8);if(b.dataset.dup==='1'){const L=dupV.l.flatMap(([m,r])=>r.map(x=>[m.p,x.p]));esconde(L).then(()=>toast('Listo: '+(L.length===1?'una copia escondida':L.length+' copias escondidas')+'. Los archivos siguen en su sitio.'))}else muestra().then(()=>toast('Se ven todas otra vez'))},true);
window.__ini={ED:()=>ED,OCU:()=>OCU,repetidas,esconde,muestra,plPon,plQuita,plNueva,edGuarda,edDeshace,plElegir,plLlenar,GEN,genGrupos,codeOf:p=>codeOf.get(p)};
