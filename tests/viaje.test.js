// Animaciones de portada y «atrás».
//  - abrir / cerrar el reproductor: la portada viaja de la barra a su lugar y de vuelta; nunca se ven dos; cae exacta; se puede interrumpir
//  - arrastrar hacia abajo cierra el reproductor (poco: vuelve) y no pausa la música
//  - álbum: la portada de la tarjeta viaja a la cabecera de la hoja; al volver, la tarjeta reaparece
//  - cambiar de canción: la portada vieja se funde con la nueva, sin quedar vacía; un golpe corto y rápido también cambia
//  - «atrás» de Android cierra de arriba hacia abajo: menú, panel, letra, reproductor, hoja; y no deja entradas de más en el historial
//  - un archivo dañado salta a la siguiente; si todos están dañados, se detiene
//  - con «reducir movimiento» no hay viaje
// Uso: node tests/viaje.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [], errs = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  async function abre(reduce) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    await ctx.addInitScript(() => { try { localStorage.setItem('musica.v2.efectos', 'equi') } catch (e) {} });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message || String(e)));
    await p.goto(base); await sleep(900); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(700);
    /* 4 álbumes de 4 canciones, cada uno con su color de portada */
    await p.evaluate(async () => {
      const N = s => s.toLowerCase(), f = new File([await (await fetch('tests/fixtures/prueba1.mp3')).blob()], 'x.mp3', { type: 'audio/mpeg' }), T = [];
      for (let i = 0; i < 4; i++) { const al = 'Disco ' + (i + 1), aa = 'Artista ' + (i + 1), k = 'a|' + N(aa) + '|' + N(al);
        for (let j = 0; j < 4; j++) T.push({ p: `M/${aa}/${al}/${j + 1}.mp3`, s: 1000 + j, m: Date.now(), t: `Tema ${j + 1} del ${i + 1}`, a: aa, aa, al, n: j + 1, dn: 0, d: 150, k, q: null, cm: 3, ov: 2 });
        const c = new OffscreenCanvas(200, 200), g = c.getContext('2d'); g.fillStyle = `hsl(${i * 90} 80% 50%)`; g.fillRect(0, 0, 200, 200); LIB.covers.set(k, await c.convertToBlob({ type: 'image/jpeg' })) }
      LIB.tracks = T; LIB.files = new Map(T.map(t => [t.p, f])); libRebuild(); libWarm();
    });
    await sleep(2500); return p }
  const p = await abre(false), cdp = await p.context().newCDPSession(p);
  const dedo = async (x, y, dx, dy, ms, pasos = 10, alto) => { const T = (type, X, Y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y: Y }] });
    await T('touchStart', x, y); for (let k = 1; k <= pasos; k++) { await sleep(ms / pasos); await T('touchMove', x + dx * k / pasos, y + dy * k / pasos) } if (alto) await alto(); await T('touchEnd') };
  /* golpe rápido: los toques salen seguidos, sin esperar a que la página conteste cada uno (así tardan lo que tarda un dedo) */
  const golpe = (x, y, dx, dy) => Promise.all([['touchStart', 0], ['touchMove', .4], ['touchMove', .75], ['touchMove', 1], ['touchEnd', 1]].map(([type, k]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx * k, y: y + dy * k }] })));
  const est = () => p.evaluate(() => { const w = document.querySelector('#player iframe').contentWindow, d = w.document; return { on: player.classList.contains('on'), hoja: sheet.classList.contains('on'), fly: document.querySelectorAll('.fly').length,
    restos: document.querySelectorAll('.vj,.hero,.arr,.vjing').length + d.querySelectorAll('.vj,.vieja,.gho').length, tr: player.style.transform, pausa: d.querySelector('audio') ? d.querySelector('audio').paused : w.eval('audio.paused'), t: w.eval('queue[qi].meta?queue[qi].meta.t:""'), cap: w.__capas.abiertas(), d: __atras.ATR.d, n: __atras.n(), hl: history.length, st: history.state && history.state.msh || 0 } });
  /* graba cada cuadro mientras corre la acción */
  const graba = (acc, ms) => p.evaluate(([acc, ms]) => new Promise(r => { const F = [], d = document.querySelector('#player iframe').contentDocument, t0 = performance.now(); (0, eval)(acc);
    const q = () => { const f = document.querySelector('.fly'), c = d.querySelector('.cover'), m = document.querySelector('#mini .mc'), R = e => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, s: b.width } };
      F.push({ t: performance.now() - t0, f: f && R(f), c: R(c), co: +getComputedStyle(c).opacity, m: R(m), mo: +getComputedStyle(m).opacity, po: +getComputedStyle(player).opacity }); performance.now() - t0 < ms ? requestAnimationFrame(q) : r(F) }; q() }), [acc, ms]);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  const al = await p.evaluate(() => ALB.findIndex(a => a.real && a.tr.length === 4 && !a.lib && !a.pl));
  await p.evaluate(j => setI(j, true), al); await sleep(700);
  /* --- hoja --- */
  await p.evaluate(j => openSheet(j), al); await sleep(60);
  const h1 = await p.evaluate(() => ({ fly: document.querySelectorAll('.fly').length, card: getComputedStyle(rail.querySelector('.al.cur .card')).visibility, shc: getComputedStyle(document.getElementById('shc')).opacity }));
  ok('abrir un álbum: la portada viaja de la tarjeta a la hoja, y se ve una sola', h1.fly === 1 && h1.card === 'hidden' && h1.shc === '0');
  const hf = await p.evaluate(() => new Promise(r => { let u = null; const q = () => { const f = document.querySelector('.fly'), s = document.getElementById('shc').getBoundingClientRect(); if (f) { const b = f.getBoundingClientRect(); u = Math.hypot(b.left - s.left, b.top - s.top) + Math.abs(b.width - s.width); requestAnimationFrame(q) } else r(u) }; q() }));
  ok(`y cae justo en su lugar (${hf.toFixed(1)} px)`, hf < 2);
  await sleep(300); await p.evaluate(() => closeSheet()); await sleep(80);
  const h2 = await p.evaluate(() => document.querySelectorAll('.fly').length); await sleep(900);
  const h3 = await p.evaluate(() => ({ v: getComputedStyle(rail.querySelector('.al.cur .card')).visibility, n: document.querySelectorAll('.vjc,.fly').length }));
  ok('al volver, la portada regresa y la tarjeta reaparece', h2 === 1 && h3.v === 'visible' && h3.n === 0);
  await p.evaluate(j => openSheet(j), al); await sleep(700); await p.evaluate(j => { closeSheet(); setI(j + 1) }, al); await sleep(1200);
  ok('cerrar la hoja yendo a otro álbum no deja ninguna tarjeta escondida', await p.evaluate(() => document.querySelectorAll('.vjc,.fly').length) === 0);

  /* --- tocar una canción --- */
  await p.evaluate(j => setI(j, true), al); await sleep(500); await p.evaluate(j => openSheet(j), al); await sleep(900);
  await p.evaluate(() => tl.querySelectorAll('.tr')[1].click()); await sleep(100);
  const t1 = await p.evaluate(() => document.querySelectorAll('.fly').length); await sleep(2600); let e = await est();
  ok(`tocar una canción: su portada viaja al reproductor y suena («${e.t}»)`, t1 === 1 && e.on && !e.pausa && /Tema 2/.test(e.t) && !e.fly && !e.restos);
  /* --- atrás: reproductor encima de la hoja --- */
  ok(`el historial lleva dos capas: hoja y reproductor (${e.d})`, e.d === 2 && e.st === 2);
  await p.goBack(); await sleep(900); e = await est(); const a1 = !e.on && e.hoja && e.d === 1;
  await p.goBack(); await sleep(900); e = await est();
  ok('«atrás» cierra el reproductor y luego la hoja, sin salir de la app', a1 && !e.on && !e.hoja && e.d === 0 && e.st === 0 && !e.restos);

  /* hoja abierta debajo del reproductor y todo se cierra a la vez: la tarjeta del centro no puede quedar escondida */
  await p.evaluate(j => openSheet(j), al); await sleep(700); await p.evaluate(() => document.getElementById('mini').click()); await sleep(1100);
  await p.evaluate(() => { closeSheet(); document.getElementById('pBack').click() }); await sleep(1200);
  const tj = await p.evaluate(() => [getComputedStyle(rail.querySelector('.al.cur .card')).visibility, document.querySelectorAll('.vjc').length]); e = await est();
  ok('cerrar la hoja y el reproductor a la vez deja la tarjeta del centro a la vista', tj[0] === 'visible' && tj[1] === 0 && !e.on && !e.hoja && !e.restos && e.d === 0);

  /* --- abrir y cerrar desde la barra --- */
  let F = await graba(`document.getElementById('mini').click()`, 1100), V = F.filter(x => x.f), u = V[V.length - 1];
  ok(`abrir: la portada sale de la barra (${dist(V[0].f, V[0].m).toFixed(1)} px) y llega a su lugar (${dist(u.f, u.c).toFixed(1)} px, tamaño ${u.f.s.toFixed(0)} y ${u.c.s.toFixed(0)})`, dist(V[0].f, V[0].m) < 30 && dist(u.f, u.c) < 3 && Math.abs(u.f.s - u.c.s) < u.c.s * .08);
  const enVuelo = V.slice(0, Math.floor(V.length * .6));
  ok('durante el viaje se ve una sola portada', enVuelo.length > 3 && enVuelo.every(x => x.co === 0 && x.mo === 0));
  await sleep(500); e = await est(); ok('al terminar no queda nada suelto', e.on && !e.fly && !e.restos);
  F = await graba(`document.getElementById('pBack').click()`, 1000); V = F.filter(x => x.f); u = V[V.length - 1];
  ok(`cerrar: la portada vuelve justo a la barra (${dist(u.f, u.m).toFixed(1)} px)`, V.length > 3 && dist(V[0].f, V[0].c) < 40 && dist(u.f, u.m) < 2 && Math.abs(u.f.s - u.m.s) < 2);
  await sleep(500); e = await est(); ok('y no queda nada suelto', !e.on && !e.fly && !e.restos && e.d === 0);
  /* interrumpir */
  F = await graba(`document.getElementById('mini').click();setTimeout(()=>{const b=document.querySelector('.fly').getBoundingClientRect();window.__a=[b.left+b.width/2,b.top+b.height/2];document.getElementById('pBack').click();const c=document.querySelector('.fly').getBoundingClientRect();window.__b=[c.left+c.width/2,c.top+c.height/2]},140)`, 1100);
  const salto = await p.evaluate(() => Math.hypot(__a[0] - __b[0], __a[1] - __b[1])); await sleep(400); e = await est();
  ok(`cerrar a mitad de camino sigue desde donde iba (salto ${salto.toFixed(1)} px) y termina limpio`, salto < 4 && !e.on && !e.fly && !e.restos);

  await p.evaluate(() => document.querySelector('#player iframe').contentWindow.eval('audio.currentTime=0;audio.play()'));   /* la canción de prueba dura 40 s: que no se acabe a mitad */
  /* --- arrastrar hacia abajo --- */
  await p.evaluate(() => document.getElementById('mini').click()); await sleep(1100);
  let mid = null; await dedo(206, 250, 0, 60, 500, 10, async () => { mid = await p.evaluate(() => new DOMMatrix(getComputedStyle(player).transform).f); await sleep(200) }); await sleep(900); e = await est();
  ok(`arrastrar un poco hacia abajo: sigue al dedo (${mid.toFixed(0)} px), vuelve y no pausa`, mid > 35 && mid < 62 && e.on && !e.pausa && !e.tr && !e.restos);
  await dedo(206, 250, 0, 260, 350); await sleep(1000); e = await est();
  ok('arrastrar más lo cierra, y la música sigue', !e.on && !e.pausa && !e.restos && !e.tr && e.d === 0);
  await p.evaluate(() => document.getElementById('mini').click()); await sleep(1100);
  await golpe(206, 812, 0, 96); await sleep(1000); e = await est();
  const suelta = await p.evaluate(() => !document.querySelector('#player iframe').contentDocument.querySelector('.zone.drag'));
  if (e.on || e.pausa || e.restos || !suelta) console.log(JSON.stringify([e, suelta]));
  ok('un golpe rápido hacia abajo, aun desde la franja de abajo, también lo cierra', !e.on && !e.pausa && !e.restos && suelta);

  /* --- atrás dentro del reproductor --- */
  await p.evaluate(() => document.getElementById('mini').click()); await sleep(1100);
  const rep = f => p.evaluate(f => document.querySelector('#player iframe').contentWindow.eval(f), f);
  await rep(`$('optLyr').click()`); await sleep(900); e = await est(); const conLetra = e.cap.includes('letra');
  await p.goBack(); await sleep(900); e = await est(); ok('«atrás» con la letra abierta cierra solo la letra', conLetra && e.on && !e.cap.length && e.d === 1);
  await rep(`openMenu()`); await sleep(400); await p.goBack(); await sleep(500); e = await est(); const m1 = e.on && !e.cap.length;
  await rep(`PS.open('x','Prueba',()=>{})`); await sleep(500); const cp = (await est()).cap; await p.goBack(); await sleep(600); e = await est();
  ok('con el menú o un panel abierto, cierra solo eso', m1 && cp.includes('panel') && e.on && !e.cap.length && e.d === 1);

  await rep(`audio.currentTime=0;audio.play()`);
  /* --- cambiar de canción --- */
  const cambia = await p.evaluate(async () => { const w = document.querySelector('#player iframe').contentWindow, d = w.document, i = d.getElementById('coverImg'), F = [];
    const c = new OffscreenCanvas(200, 200), g = c.getContext('2d'); g.fillStyle = '#0af'; g.fillRect(0, 0, 200, 200); const u = w.URL.createObjectURL(await c.convertToBlob());
    w.eval('applyCover').call(w, u); const t0 = performance.now(); await new Promise(r => { const q = () => { const v = d.querySelector('.vieja'); F.push([+getComputedStyle(i).opacity, v ? +getComputedStyle(v).opacity : 0, i.src === u]); performance.now() - t0 < 900 ? requestAnimationFrame(q) : r() }; q() });
    return { hueco: F.filter(x => Math.max(x[0], x[1]) < .5).length, cruce: F.filter(x => x[1] > 0 && x[1] < 1 && x[2]).length, fin: i.src === u, n: F.length } });
  ok(`cambio de portada: fundido sin hueco (${cambia.hueco} cuadros vacíos, ${cambia.cruce} de cruce)`, cambia.hueco === 0 && cambia.cruce > 5 && cambia.fin);
  const antes = (await est()).t; await golpe(230, 845, -55, 0); await sleep(1500); e = await est();
  ok(`un golpe corto y rápido cambia de canción («${antes}» → «${e.t}»)`, e.t !== antes && e.on && !e.pausa);
  const t2 = e.t; await dedo(230, 845, -45, 0, 500, 10); await sleep(1000); e = await est();
  ok('un arrastre corto y lento no la cambia', e.t === t2 && !e.pausa);

  /* --- archivos dañados --- */
  await rep(`(()=>{const m=new File([new Uint8Array(4000)],'roto.mp3',{type:'audio/mpeg'}),i=(qi+1)%queue.length;queue[i].file=m;playIndex(i)})()`); await sleep(400); const roto = (await est()).t; await sleep(3600); e = await est();
  ok(`un archivo dañado salta a la siguiente («${roto}» → «${e.t}») y suena`, e.t !== roto && !e.pausa);
  await rep(`(()=>{const i=(qi+1)%queue.length;queue[i].file=null;queue[i].need=()=>Promise.reject({motivo:'Ese archivo ya no está en tu Drive.'});window.__borrada=queue[i].meta.t;PREP.clear();playIndex(i)})()`); await sleep(500);
  const av = await rep(`document.querySelector('#toast')?document.querySelector('#toast').textContent:''`), borr = await rep('window.__borrada'); await sleep(3300); e = await est();
  ok(`una canción borrada de Drive avisa («${av}») y sigue con la próxima`, /ya no está en tu Drive/.test(av) && e.t !== borr && !e.pausa);
  const saltos = await p.evaluate(async () => { const w = document.querySelector('#player iframe').contentWindow; w.eval(`queue.forEach((q,i)=>{q.file=new File([new Uint8Array(4000)],'roto'+i+'.mp3',{type:'audio/mpeg'})});PREP.clear();window.__e=0;audio.addEventListener('error',()=>window.__e++);playIndex(0)`); await new Promise(r => setTimeout(r, 14000)); return [w.__e, w.eval('queue.length')] });
  ok(`si todos están dañados, prueba 5 más y se detiene (${saltos[0]} intentos, ${saltos[1]} en la cola)`, saltos[0] >= 3 && saltos[0] <= Math.min(6, saltos[1]));

  /* --- reducir movimiento --- */
  const q = await abre(true); await q.evaluate(j => { setI(j, true); openSheet(j) }, al); await sleep(80); const r1 = await q.evaluate(() => document.querySelectorAll('.fly').length);
  await q.evaluate(() => tl.querySelector('.tr').click()); await sleep(80); const r2 = await q.evaluate(() => [document.querySelectorAll('.fly').length, player.classList.contains('on')]);
  ok('con «reducir movimiento» abre igual, sin viaje', r1 === 0 && r2[0] === 0 && r2[1]);
  ok('sin errores en la página' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''), !errs.length);
  await b.close(); srv.close(); const mal = res.filter(r => !r[1]).length; console.log(`\n${res.length - mal}/${res.length} pruebas`); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
