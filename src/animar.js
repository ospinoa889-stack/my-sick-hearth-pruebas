/* Animaciones del inicio. Cada una responde a algo que haces; ninguna corre sola salvo la luz de la cabecera, que se apaga al tapar o cerrar la hoja.
   Con «reducir movimiento» no se mueve nada; en «ligero» se quitan las de lienzo. Escritas para esta app; las ideas vienen de:
   transitions.dev y motion-design-skill (MIT: escalonado, resorte, números que ruedan), plugins de Anthropic (Apache-2.0: escena «ripple tank»)
   y paper-design/shaders (Apache-2.0: degradado de malla). */
const quieto=()=>MOV.reduced()||document.hidden,pesado=()=>!quieto()&&EFX!=='ligero';
const RES_E='cubic-bezier(.2,1.35,.35,1)',SAL_E='cubic-bezier(.05,.7,.1,1)';
/* escalonado: los primeros 14 entran uno detrás de otro */
function cascada(els,paso,espera){if(quieto())return;[...els].slice(0,14).forEach((e,k)=>{if(e.animate)e.animate([{opacity:0,transform:'translateY(12px) scale(.985)'},{opacity:1,transform:'none'}],{duration:340,delay:(espera||0)+k*paso,easing:SAL_E,fill:'backwards'})})}
/* «así no»: sacudida corta, para un campo vacío o mal escrito */
function sacude(e){MOV.hap([8,30,8]);if(!quieto())e.animate([0,-7,6,-4,3,0].map(x=>({transform:'translateX('+x+'px)'})),{duration:320,easing:'ease-out'})}
/* algo nuevo en la lista: crece con rebote */
function entra(e){if(!quieto())e.animate([{opacity:0,transform:'scale(.82)'},{opacity:1,transform:'none'}],{duration:460,easing:RES_E});e.scrollIntoView({block:'nearest'})}
/* número que rueda de a hasta b, cifra por cifra; al terminar queda el texto normal */
function cuenta(e,a,b){if(!e)return;e.textContent=b;if(quieto()||a===b)return;const s=String(b),v=String(a).padStart(s.length,' ').slice(-s.length),d=b>a?1:-1;
  e.innerHTML=[...s].map((c,i)=>c===v[i]?c:`<i class="rod"><s>${c}</s><s class="vi">${v[i]}</s></i>`).join('');
  e.querySelectorAll('.rod').forEach((r,k)=>{const o={duration:420,delay:k*40,easing:SAL_E,fill:'both'};r.children[0].animate([{transform:`translateY(${d*100}%)`},{transform:'none'}],o);r.children[1].animate([{transform:'none',opacity:1},{transform:`translateY(${-d*100}%)`,opacity:0}],o)});
  clearTimeout(e._rt);e._rt=setTimeout(()=>{e.textContent=b},640)}
/* la portada vuela en arco hasta la playlist y esta la recibe con un rebote */
function vuelaA(url,de,a){if(!a||quieto()||!url)return;const o=de&&de.isConnected?de.getBoundingClientRect():{left:innerWidth/2,top:innerHeight*.3,width:0,height:0},d=a.getBoundingClientRect(),S=d.width||44;if(!d.width)return;
  const f=document.createElement('i'),x0=Math.min(o.left+o.width/2,innerWidth-40)-S/2,y0=o.top+o.height/2-S/2,dx=d.left-x0,dy=d.top-y0,al=Math.min(90,40+Math.abs(dy)*.25);f.className='vlt';f.setAttribute('aria-hidden','true');
  f.style.cssText=`left:${x0}px;top:${y0}px;width:${S}px;height:${S}px;background-image:url("${url}")`;document.body.appendChild(f);const P=[];
  for(let i=0;i<=12;i++){const t=i/12;P.push({transform:`translate3d(${(dx*t).toFixed(1)}px,${(dy*t-al*4*t*(1-t)).toFixed(1)}px,0) scale(${(1.5-.62*t).toFixed(3)}) rotate(${(-12*Math.sin(t*Math.PI)).toFixed(1)}deg)`,opacity:i<1?0:1})}
  f.animate(P,{duration:520,easing:'cubic-bezier(.45,.05,.35,1)'}).onfinish=()=>{f.remove();MOV.hap(7);if(a.isConnected)a.animate([{transform:'scale(1)'},{transform:'scale(1.22)'},{transform:'scale(.94)'},{transform:'scale(1)'}],{duration:420,easing:'ease-out'})}}
/* la imagen nueva se descubre en círculo desde el centro */
function revela(e,url){const v=e.cloneNode(false);v.removeAttribute('aria-label');v.className='rvl';v.style.backgroundImage=`url("${url}")`;
  if(quieto()){e.style.backgroundImage=v.style.backgroundImage;return}e.prepend(v);v.animate([{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)'}],{duration:520,easing:SAL_E}).onfinish=()=>{e.style.backgroundImage=v.style.backgroundImage;v.remove()}}
/* un lienzo encima de todo, solo mientras dura el efecto. dib(g,t) recibe t de 0 a 1 */
function lienzo(x,y,w,h,ms,dib){const c=document.createElement('canvas'),k=Math.min(2,devicePixelRatio||1);c.className='lnz';c.setAttribute('aria-hidden','true');c.width=w*k;c.height=h*k;c.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`;document.body.appendChild(c);
  const g=c.getContext('2d'),t0=performance.now();g.scale(k,k);return new Promise(r=>{const fin=()=>{c.remove();r()};const paso=n=>{const t=Math.max(0,(n-t0)/ms);if(t>=1||document.hidden){fin();return}g.clearRect(0,0,w,h);dib(g,t);requestAnimationFrame(paso)};requestAnimationFrame(paso);setTimeout(()=>{if(c.isConnected)fin()},ms+400)})}
/* ceniza: se deshace de derecha a izquierda en motas que suben con el viento, y el hueco se cierra. Devuelve cuándo acabó */
function ceniza(e){if(!e||!e.isConnected||quieto())return Promise.resolve();const b=e.getBoundingClientRect(),fila=e.classList.contains('tr'),D=520;if(!b.width||b.bottom<0||b.top>innerHeight)return Promise.resolve();
  const url=vjUrl(e),n=EFX==='cine'?170:90,M=40;e.style.pointerEvents='none';
  const mask=k=>`linear-gradient(90deg,#000 ${k}%,#0000 ${k+26}%)`;e.style.webkitMaskImage=e.style.maskImage='linear-gradient(90deg,#000 0 35%,#0000 65%)';e.style.webkitMaskSize=e.style.maskSize='340% 100%';
  e.animate([{webkitMaskPosition:'0% 0',maskPosition:'0% 0'},{webkitMaskPosition:'100% 0',maskPosition:'100% 0'}],{duration:D*.8,easing:'ease-in',fill:'forwards'});
  const P=EFX==='ligero'?null:Array.from({length:n},()=>{const u=Math.random();return {x:u*b.width,y:Math.random()*b.height,z:(1-u)*.42+Math.random()*.1,vx:14+Math.random()*46,vy:-10-Math.random()*44,s:.7+Math.random()*(url?2.4:1.5),f:Math.random()*6,c:Math.random()<.16?'#ff5a4d':Math.random()<.5?'#e9e2ea':'#8f8794'}});
  if(P)lienzo(b.left-M,b.top-M,b.width+2*M,b.height+2*M,D+260,(g,t)=>{for(const p of P){const q=(t-p.z)/.55;if(q<=0||q>=1)continue;g.globalAlpha=(1-q)*(q<.12?q/.12:1)*.9;g.fillStyle=p.c;g.beginPath();g.arc(M+p.x+p.vx*q+Math.sin(p.f+q*5)*5,M+p.y+p.vy*q*q,p.s*(1-q*.6),0,7);g.fill()}});
  const cierra=()=>{if(!fila)return Promise.resolve();e.style.overflow='hidden';return e.animate([{height:b.height+'px',paddingTop:getComputedStyle(e).paddingTop,paddingBottom:getComputedStyle(e).paddingBottom},{height:'0px',paddingTop:'0px',paddingBottom:'0px'}],{duration:230,easing:SAL_E,fill:'forwards'}).finished.catch(()=>{})};
  return new Promise(r=>setTimeout(r,D*.8)).then(cierra).then(()=>{if(!fila)setTimeout(()=>{e.getAnimations().forEach(a=>a.cancel());e.style.maskImage=e.style.webkitMaskImage=e.style.maskSize=e.style.webkitMaskSize=e.style.pointerEvents=''},700)})}
/* colores de una portada (con la misma medición que el brillo de la barra) */
const COLS=new Map();
function colores(url,cb){if(!url){cb(null);return}if(COLS.has(url)){cb(COLS.get(url));return}const im=new Image();im.onload=()=>{let r=null;try{const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,24,24);const p=palOf(g.getImageData(0,0,24,24).data);r=p.length?p:[[0,0,.8],[0,0,.5]]}catch(e){}if(COLS.size>60)COLS.clear();COLS.set(url,r);cb(r)};im.onerror=()=>cb(null);im.src=url}
/* onda: al tocar una canción, el golpe sale de tu dedo con los colores de su portada y cruza la pantalla mientras la portada viaja */
window.onda=(x,y,p)=>{if(!pesado())return;const lt=libByP().get(p),k=trackCk(lt),R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));let C=[[352,1,.62],[20,.9,.6]];
  colores(k&&coverUrl(k),c=>{if(c)C=c.length>1?c:[c[0],c[0]]});const n=EFX==='cine'?3:2;
  lienzo(0,0,innerWidth,innerHeight,760,(g,t)=>{g.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const q=t*1.12-i*.11;if(q<=0||q>=1)continue;const r=R*(1-Math.pow(1-q,2.4)),w=26+70*q,c=C[i%C.length],col=a=>`hsla(${c[0]|0},${Math.min(100,c[1]*110)|0}%,${Math.max(52,Math.min(76,c[2]*110))|0}%,${a.toFixed(3)})`,a=(1-q)*(1-q)*(.55-.13*i),r0=Math.max(0,r-w),gr=g.createRadialGradient(x,y,r0,x,y,r+6);
      gr.addColorStop(0,col(0));gr.addColorStop(.72,col(a*.55));gr.addColorStop(.92,col(a));gr.addColorStop(1,col(0));g.fillStyle=gr;g.beginPath();g.arc(x,y,r+6,0,Math.PI*2);g.closePath();g.moveTo(x+r0,y);g.arc(x,y,r0,0,Math.PI*2,true);g.fill()}})};
/* corazón: anillo que se abre y gotas que saltan */
window.chispa=b=>{if(!pesado()||!b)return;const r=b.getBoundingClientRect(),S=110,P=Array.from({length:11},(_,i)=>({a:i/11*6.283+Math.random()*.35,d:26+Math.random()*18,s:1.6+Math.random()*2,c:['#ff3d52','#ff8a96','#ffd0d5'][i%3]}));
  lienzo(r.left+r.width/2-S/2,r.top+r.height/2-S/2,S,S,620,(g,t)=>{const e=1-Math.pow(1-t,3);g.strokeStyle='#ff3d52';g.globalAlpha=Math.max(0,1-t*1.9);g.lineWidth=5*(1-e)+.2;g.beginPath();g.arc(S/2,S/2,5+20*e,0,7);g.stroke();
    for(const p of P){const q=Math.max(0,t-.06)/.94,d=p.d*(1-Math.pow(1-q,3));g.globalAlpha=1-q*q;g.fillStyle=p.c;g.beginPath();g.arc(S/2+Math.cos(p.a)*d,S/2+Math.sin(p.a)*d+13*q*q,p.s*(1-q*.7),0,7);g.fill()}});
  const s=b.querySelector('svg');if(s)s.animate([{transform:'scale(.4)'},{transform:'scale(1.32)'},{transform:'scale(.92)'},{transform:'scale(1)'}],{duration:460,easing:'ease-out'})};
/* el título de la hoja se arma letra por letra (solo en «cine» y si es corto) */
function tituloVivo(e){const s=e.textContent;if(quieto()||EFX!=='cine'||s.length>26||!s.trim())return;e.setAttribute('aria-label',s);e.innerHTML=s.split(' ').map(w=>'<span class="pl">'+[...w].map(c=>`<span>${esc(c)}</span>`).join('')+'</span>').join(' ');
  const L=e.querySelectorAll('.pl>span');L.forEach((l,k)=>l.animate([{opacity:0,transform:'translateY(.55em) rotate(7deg) scale(.8)',filter:'blur(7px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:520,delay:90+k*22,easing:RES_E,fill:'backwards'}));
  clearTimeout(e._tv);e._tv=setTimeout(()=>{e.removeAttribute('aria-label');if(e.querySelector('.pl'))e.textContent=s},640+L.length*22)}
/* ---------- luz viva detrás de la cabecera de la hoja: degradado de malla con los colores de la portada, que respira con la música ---------- */
const AUR={c:null,g:null,u:null,raf:0,t:0,l:0,n:0,k:'',on:false};
function auraMonta(){if(AUR.c)return !!AUR.g;const c=AUR.c=document.createElement('canvas');c.id='aura';c.width=72;c.height=54;c.setAttribute('aria-hidden','true');sheet.prepend(c);const g=c.getContext('webgl',{alpha:true,antialias:false,depth:false,powerPreference:'low-power'});if(!g)return false;
  const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o},p=g.createProgram();
  g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  g.attachShader(p,sh(g.FRAGMENT_SHADER,`precision mediump float;varying vec2 v;uniform float t,n;uniform vec3 c0,c1,c2;
    void main(){vec2 p=v*vec2(1.35,1.);p+=.16*sin(p.yx*4.2+vec2(t*.55,-t*.43));p+=.09*sin(p.yx*7.3+vec2(-t*.7,t*.6)+1.7);
      float a=0.,k;vec3 s=vec3(0.);
      k=1./(.03+pow(distance(p,vec2(.28+.2*sin(t*.31),.72+.16*cos(t*.37))),2.));s+=c0*k;a+=k;
      k=1./(.03+pow(distance(p,vec2(1.02+.18*cos(t*.27),.6+.2*sin(t*.41))),2.));s+=c1*k;a+=k;
      k=1./(.03+pow(distance(p,vec2(.66+.26*sin(t*.23+2.),.26+.14*cos(t*.33))),2.));s+=c2*k;a+=k;
      float o=smoothstep(0.,.85,v.y)*(.6+.4*n);gl_FragColor=vec4(s/a*(.8+.45*n)*o,o);}`));
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return false;g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const l=g.getAttribLocation(p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
  AUR.u={};for(const k of ['t','n','c0','c1','c2'])AUR.u[k]=g.getUniformLocation(p,k);AUR.g=g;return true}
const hslRgb=(h,s,l)=>{const f=n=>{const k=(n+h/30)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0),f(8),f(4)]};
const auraVa=()=>AUR.on&&pesado()&&sheet.classList.contains('on')&&!document.body.classList.contains('playerOn');
function auraPaso(now){AUR.raf=0;if(!auraVa())return;AUR.raf=requestAnimationFrame(auraPaso);const paso=EFX==='cine'?33:50;if(now-AUR.l<paso)return;const dt=Math.min(.1,(now-AUR.l)/1000);AUR.l=now;
  let v=.35;if(nowPlaying)try{const w=frame&&frame.contentWindow,x=w&&w.__nivel?w.__nivel():-1;if(x>=0)v=x}catch(e){}AUR.n+=(v-AUR.n)*(1-Math.exp(-dt/.25));AUR.t+=dt*(.75+1.1*AUR.n);const g=AUR.g;g.uniform1f(AUR.u.t,AUR.t);g.uniform1f(AUR.u.n,AUR.n);g.drawArrays(g.TRIANGLES,0,3)}
window.aura=()=>{const u=vjUrl(document.getElementById('shc'));if(!u||!pesado()){AUR.on=false;if(AUR.c)AUR.c.classList.remove('on');return}
  colores(u,C=>{if(!C||vjUrl(document.getElementById('shc'))!==u||!auraMonta())return;const g=AUR.g,q=i=>{const c=C[i%C.length];return hslRgb(c[0]+(i>=C.length?i*22:0),Math.min(1,c[1]*1.05),Math.max(.3,Math.min(.52,c[2])))};['c0','c1','c2'].forEach((k,i)=>g.uniform3fv(AUR.u[k],q(i)));AUR.on=true;AUR.c.classList.add('on');if(!AUR.raf)AUR.raf=requestAnimationFrame(auraPaso)})};
const auraMira=()=>{if(auraVa()&&!AUR.raf)AUR.raf=requestAnimationFrame(auraPaso)};document.addEventListener('visibilitychange',auraMira);new MutationObserver(auraMira).observe(document.body,{attributes:true,attributeFilter:['class']});
new MutationObserver(()=>{const on=sheet.classList.contains('on');if(on&&!sheet._a){sheet._a=1;tituloVivo(document.getElementById('sht'));auraMira()}else if(!on)sheet._a=0}).observe(sheet,{attributes:true,attributeFilter:['class']});

/* ---------- burbujas de géneros: flotan, chocan, se lanzan con el dedo y siguen la inclinación del celular ---------- */
function burbujas(caja,G,elige){const W=caja.clientWidth||340,n=Math.min(G.length,13),mx=G[0].l.length,esc0=Math.min(1,W/380);if(!n)return;
  const B=G.slice(0,n).map((x,i)=>{const r=(30+38*Math.sqrt(x.l.length/mx))*esc0;return {x,r,i,vx:0,vy:0}}),area=B.reduce((s,b)=>s+b.r*b.r*3.1416,0),H=Math.round(Math.max(B[0].r*2+30,Math.min(430,area/.56/W)));caja.style.height=H+'px';
  B.forEach((b,i)=>{const a=i*2.4,d=Math.sqrt(i)*46;b.px=Math.max(b.r,Math.min(W-b.r,W/2+Math.cos(a)*d));b.py=Math.max(b.r,Math.min(H-b.r,H/2+Math.sin(a)*d*.8));
    const e=b.e=document.createElement('button'),t=b.x.l.find(ownCk)||b.x.l[0],k=trackCk(t),u=k&&coverUrl(k),h=hue(b.x.k);e.className='bub';e.dataset.gen=b.x.k;e.style.cssText=`width:${2*b.r}px;height:${2*b.r}px;--h:${h};font-size:${Math.max(11,Math.min(17,b.r*.27)).toFixed(1)}px`;
    e.innerHTML=`<i style="${u?`background-image:url(${u})`:''}"></i><b>${esc(b.x.n)}</b><small>${b.x.l.length}</small>`;e.setAttribute('aria-label',b.x.n+', '+b.x.l.length+(b.x.l.length===1?' canción':' canciones'));caja.appendChild(e);
    /* la luz de la burbuja es el color más vivo de su portada */
    if(u)colores(u,C=>{if(!C)return;const c=C.reduce((m,x)=>x[1]*(1-Math.abs(x[2]-.55))>m[1]*(1-Math.abs(m[2]-.55))?x:m,C[0]);b.c=`${c[0]|0} ${Math.min(100,c[1]*115)|0}% ${Math.max(52,Math.min(70,c[2]*105))|0}%`;e.style.setProperty('--c',b.c)})});
  const pon=()=>{for(const b of B)b.e.style.transform=`translate3d(${(b.px-b.r).toFixed(2)}px,${(b.py-b.r).toFixed(2)}px,0)`};
  let ag=null,raf=0,l=0,ve=true,calma=0,gx=0,gy=0;
  function fis(dt,t){let mov=0;for(const b of B){if(ag&&ag.b===b)continue;const viv=quieto()?0:EFX==='ligero'?0:7;b.vx+=((W/2-b.px)*1.5+gx*260+Math.sin(t*.7+b.i*1.9)*viv)*dt;b.vy+=((H/2-b.py)*2.6+gy*260+Math.cos(t*.6+b.i*2.3)*viv)*dt;const f=Math.exp(-dt*1.9);b.vx*=f;b.vy*=f;b.px+=b.vx*dt;b.py+=b.vy*dt}
    for(let k=0;k<4;k++)for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=B[i],b=B[j],dx=b.px-a.px||.01,dy=b.py-a.py||.01,d=Math.hypot(dx,dy),m=a.r+b.r+5-d;if(m<=0)continue;const nx=dx/d,ny=dy/d,ma=a.r*a.r,mb=b.r*b.r,ta=ag&&ag.b===a,tb=ag&&ag.b===b,wa=ta?0:tb?1:mb/(ma+mb),wb=1-wa;a.px-=nx*m*wa;a.py-=ny*m*wa;b.px+=nx*m*wb;b.py+=ny*m*wb;
      if(!k){const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const q=-1.5*rv;if(!ta){a.vx-=q*nx*wa;a.vy-=q*ny*wa}if(!tb){b.vx+=q*nx*wb;b.vy+=q*ny*wb}}}}
    for(const b of B){if(b.px<b.r){b.px=b.r;b.vx=Math.abs(b.vx)*.5}if(b.px>W-b.r){b.px=W-b.r;b.vx=-Math.abs(b.vx)*.5}if(b.py<b.r){b.py=b.r;b.vy=Math.abs(b.vy)*.5}if(b.py>H-b.r){b.py=H-b.r;b.vy=-Math.abs(b.vy)*.5}mov=Math.max(mov,Math.abs(b.vx)+Math.abs(b.vy))}return mov}
  const va=()=>ve&&caja.isConnected&&!document.hidden&&sheet.classList.contains('on')&&!document.body.classList.contains('playerOn');
  const paso=now=>{raf=0;if(!va())return;const dt=Math.min(.032,(now-l)/1000||.016);l=now;const m=fis(dt,now/1000);pon();calma=!ag&&m<2.5?calma+1:0;if(quieto()||(EFX==='ligero'&&calma>40))return;raf=requestAnimationFrame(paso)},kick=()=>{calma=0;if(!raf&&!quieto()){l=performance.now();raf=requestAnimationFrame(paso)}};
  for(let i=0;i<220;i++)fis(.02,0);for(const b of B)b.vx=b.vy=0;pon();
  if(!quieto())B.forEach((b,i)=>b.e.firstChild.parentNode.animate([{scale:0,opacity:0},{scale:1,opacity:1}],{duration:620,delay:40+i*36,easing:RES_E,fill:'backwards'}));
  const io=new IntersectionObserver(e=>{ve=e[0].isIntersecting;if(ve)kick()},{root:tl});io.observe(caja);
  const gyr=e=>{if(!caja.isConnected){removeEventListener('deviceorientation',gyr);io.disconnect();obs.disconnect();return}if(e.gamma==null)return;gx=Math.max(-1,Math.min(1,e.gamma/40));gy=Math.max(-1,Math.min(1,((e.beta||45)-45)/45));if(EFX==='ligero')gx=gy=0;else kick()};
  if(!MOV.reduced())addEventListener('deviceorientation',gyr);
  const obs=new MutationObserver(()=>{if(!caja.isConnected){obs.disconnect();io.disconnect();removeEventListener('deviceorientation',gyr)}else if(va())kick()});obs.observe(sheet,{attributes:true,attributeFilter:['class']});obs.observe(document.body,{attributes:true,attributeFilter:['class']});obs.observe(tl,{childList:true});
  /* dedo: mover una la arrastra y empuja a las otras; un toque la abre. En vertical, si no agarraste con intención, la lista se desliza */
  let mv=0;caja.addEventListener('pointerdown',e=>{const el=e.target.closest('.bub');if(!el)return;const b=B.find(x=>x.e===el);mv=0;ag={b,x:e.clientX,y:e.clientY,ox:b.px,oy:b.py,t:performance.now()};el.setPointerCapture(e.pointerId);kick()});
  caja.addEventListener('pointermove',e=>{if(!ag)return;const dx=e.clientX-ag.x,dy=e.clientY-ag.y;mv=Math.max(mv,Math.hypot(dx,dy));if(mv<7)return;const b=ag.b,t=performance.now(),q=Math.max(8,t-ag.t),nx=Math.max(b.r,Math.min(W-b.r,ag.ox+dx)),ny=Math.max(b.r,Math.min(H-b.r,ag.oy+dy));b.vx=b.vx*.5+(nx-b.px)/q*500;b.vy=b.vy*.5+(ny-b.py)/q*500;b.px=nx;b.py=ny;ag.t=t;if(quieto())pon()});
  const su=()=>{ag=null;kick()};caja.addEventListener('pointerup',su);caja.addEventListener('pointercancel',su);
  caja.addEventListener('click',e=>{const el=e.target.closest('.bub');if(!el)return;e.stopPropagation();if(mv>=7&&e.detail){mv=0;return}const b=B.find(x=>x.e===el);MOV.hap([6,30,10]);B.forEach(x=>x.e.classList.toggle('on',x===b));
    if(!quieto()){el.animate([{scale:1},{scale:1.2},{scale:.95},{scale:1}],{duration:480,easing:'ease-out'});for(const x of B)if(x!==b){const dx=x.px-b.px,dy=x.py-b.py,d=Math.max(30,Math.hypot(dx,dy)),f=Math.min(520,42000/d);x.vx+=dx/d*f;x.vy+=dy/d*f}
      const a=document.createElement('i');a.className='anl';a.style.cssText=`left:${b.px-b.r}px;top:${b.py-b.r}px;width:${2*b.r}px;height:${2*b.r}px;--c:${b.c||hue(b.x.k)+' 85% 62%'}`;caja.prepend(a);a.animate([{transform:'scale(1)',opacity:.9},{transform:'scale(2.3)',opacity:0}],{duration:620,easing:SAL_E}).onfinish=()=>a.remove();kick()}
    elige(b.x,el)});
  window.__bub={B,W,H}}
