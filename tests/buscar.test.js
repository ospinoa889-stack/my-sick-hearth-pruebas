// Buscador y explorar.
//  - con el buscador vacío: recientes, tus artistas y todas las tarjetas del inicio en una cuadrícula (app primero, álbumes A–Z)
//  - tocar una tarjeta cierra la hoja y lleva el carrusel a ese álbum
//  - las portadas de la cuadrícula se ponen al entrar a la vista (no todas de una)
//  - errores de dedo o dictado: «nirbana» encuentra Nirvana, «fuego lnto» encuentra Fuego Lento; lo que no se parece a nada no
//  - las búsquedas recientes se guardan en msh.v2.busquedas (clave nueva) y se pueden borrar; las claves de la app real no cambian
//  - tocar un artista llena el buscador con su nombre
// Uso: node tests/buscar.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };
const ART = ['Nirvana', 'Bad Bunny', 'Rosalía', 'Daft Punk', 'Kendrick Lamar'];
const AL = ['Fuego Lento', 'Ciudad de Cristal', 'Marea', 'Astros', 'Neón', 'Zafiro', 'Árbol Alto', '7 Mares'];
const fakeLib = (p, n) => p.evaluate(async ([n, ART, AL]) => {
  const tracks = [], norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  for (let i = 0; i < n; i++) { const aa = ART[i % ART.length], al = AL[i % AL.length] + ' ' + (i + 1), k = 'a|' + norm(aa) + '|' + norm(al);
    for (let j = 0; j < 4 + (i % 3); j++) tracks.push({ p: `M/${aa}/${al}/${j + 1}.mp3`, s: 9, m: 1, t: 'Tema ' + (j + 1) + ' de ' + al, a: aa, aa, al, n: j + 1, dn: 0, d: 150, k, q: null, cm: 3, ov: 2 });
    if (i % 4 !== 3) { const S = 160, c = new OffscreenCanvas(S, S), g = c.getContext('2d'); g.fillStyle = `hsl(${i * 47 % 360} 70% 45%)`; g.fillRect(0, 0, S, S);
      LIB.covers.set(k, await c.convertToBlob({ type: 'image/jpeg', quality: .8 })) } }
  LIB.tracks = tracks; libRebuild(); return ALB.length;
}, [n, ART, AL]);

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch(), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('musica.v2.efectos', 'equi'); localStorage.setItem('msh.ordenT', 'orig') } catch (e) {} });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message || String(e)));
  await p.goto(base); await sleep(900); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
  await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(700);
  const viejas = () => p.evaluate(() => Object.keys(localStorage).filter(k => !/^(musica\.v2\.|msh\.v2\.)/.test(k)).sort().map(k => k + '=' + localStorage.getItem(k)).join('\n'));
  const nAlb = await fakeLib(p, 60); await sleep(800);
  const v0 = await viejas();

  // explorar
  await p.click('#searchGo'); await sleep(900);
  const ex = await p.evaluate(() => { const t = [...document.querySelectorAll('#qRes .xt')], heads = [...document.querySelectorAll('#qRes .qhead')].map(e => e.textContent);
    const mine = t.filter(e => ALB[+e.dataset.xal].real).map(e => ALB[+e.dataset.xal].n), coll = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
    const sorted = mine.slice().sort((a, b) => coll.compare(a, b));
    return { n: t.length, alb: ALB.length, heads, az: mine.join('|') === sorted.join('|'), mine: mine.length, real: ALB.filter(a => a.real).length,
      art: [...document.querySelectorAll('#qRes .chips .chip')].map(e => e.textContent), letras: [...document.querySelectorAll('#qRes .xl')].map(e => e.textContent).join(''),
      conCk: t.filter(e => e.dataset.ck).length, ultimas: t.filter(e => e.dataset.ck).slice(-6).filter(e => e.firstElementChild.style.backgroundImage).length } });
  ok(`explorar muestra todas las tarjetas del inicio (${ex.n} de ${ex.alb}); secciones: ${ex.heads.join(' / ')}`, ex.n === ex.alb && ex.heads.includes('Para ti') && ex.heads.some(h => h.startsWith('Tus álbumes')));
  ok(`tus álbumes van de la A a la Z (${ex.mine} de ${ex.real}) con letras guía «${ex.letras}»`, ex.az && ex.mine === ex.real && /^#?A/.test(ex.letras));
  ok(`tus artistas como atajos: ${ex.art.join(', ')}`, ART.every(a => ex.art.includes(a)));
  await p.evaluate(() => { tl.scrollTop = tl.scrollHeight }); await sleep(700);
  const ex2 = await p.evaluate(() => [...document.querySelectorAll('#qRes .xt[data-ck]')].slice(-6).filter(e => e.firstElementChild.style.backgroundImage).length);
  ok(`las portadas se ponen al entrar a la vista: las 6 últimas, arriba ${ex.ultimas} puestas; abajo ${ex2}`, ex.ultimas === 0 && ex2 === 6);

  // tocar una tarjeta lleva el carrusel ahí
  const dest = await p.evaluate(() => { const x = [...document.querySelectorAll('#qRes .xt')].filter(e => ALB[+e.dataset.xal].real).pop(); x.scrollIntoView({ block: 'center' }); return +x.dataset.xal });
  await sleep(400); await p.click(`#qRes .xt[data-xal="${dest}"]`); await sleep(2200);
  const at = await p.evaluate(() => ({ I, pos: CAR.pos, open: sheet.classList.contains('on') }));
  ok(`tocar «${await p.evaluate(j => ALB[j].n, dest)}» cierra la hoja y el carrusel llega ahí (I ${at.I}, pos ${at.pos.toFixed(2)})`, at.I === dest && Math.abs(at.pos - dest) < .02 && !at.open);

  // buscar con errores
  const buscar = async q => { await p.evaluate(() => { closeSheet(); openSheet(-1) }); await sleep(700); await p.fill('#qIn', q); await sleep(400);
    return p.evaluate(() => ({ heads: [...document.querySelectorAll('#qRes .qhead')].map(e => e.textContent), rows: [...document.querySelectorAll('#qRes .tr[data-id]')].map(e => e.querySelector(':scope > div > span').textContent), top: tl.scrollTop, empty: (document.querySelector('#qRes .empty') || {}).textContent || '' })) };
  let r = await buscar('nirbana');
  ok(`«nirbana» encuentra ${r.rows.length} de Nirvana bajo «${r.heads[0]}»`, r.rows.length > 0 && r.rows.every(x => x.startsWith('Nirvana')) && /^Parecidas/.test(r.heads[0]));
  r = await buscar('fuego lnto');
  ok(`«fuego lnto» encuentra ${r.rows.length} de Fuego Lento`, r.rows.length > 0 && r.rows.every(x => /Fuego Lento/.test(x)));
  r = await buscar('rosalia');
  ok(`«rosalia» (sin tilde) encuentra Rosalía tal cual, sin «Parecidas» (${r.rows.length})`, r.rows.length > 0 && r.rows.every(x => x.startsWith('Rosalía')) && !r.heads.some(h => /Parecidas/.test(h)));
  r = await buscar('xqzwv');
  ok(`lo que no se parece a nada no inventa resultados: «${r.empty.slice(0, 40)}»`, r.rows.length === 0 && /Nada con/.test(r.empty));
  r = await buscar('ab');
  ok(`palabras cortas no se buscan aproximadas (${r.rows.length} filas exactas, sin «Parecidas»)`, !r.heads.some(h => /Parecidas/.test(h)));

  // recientes
  await p.fill('#qIn', 'marea'); await sleep(300); await p.press('#qIn', 'Enter'); await sleep(200);
  await p.fill('#qIn', 'daft'); await sleep(300); await p.click('#qRes .tr[data-id]'); await sleep(900);
  await p.evaluate(() => { closeSheet(); openSheet(-1) }); await sleep(700); await p.fill('#qIn', ''); await sleep(300);
  const rc = await p.evaluate(() => ({ k: localStorage.getItem('msh.v2.busquedas'), chips: [...document.querySelectorAll('#qRes .chip')].slice(0, 2).map(e => e.textContent), top: tl.scrollTop }));
  ok(`recientes: Enter y tocar un resultado las guardan, la última primero (${rc.k}); explorar vuelve arriba (scroll ${rc.top})`, rc.k === '["daft","marea"]' && rc.chips.join() === 'daft,marea' && rc.top === 0);
  await p.click('#qRes .chip[data-qs="marea"]'); await sleep(500);
  const ch = await p.evaluate(() => ({ v: document.getElementById('qIn').value, n: document.querySelectorAll('#qRes .tr[data-id]').length }));
  ok(`tocar una reciente la busca («${ch.v}», ${ch.n} canciones)`, ch.v === 'marea' && ch.n > 0);
  await p.fill('#qIn', ''); await sleep(300); await p.click('#qRes [data-qclr]'); await sleep(300);
  const cl = await p.evaluate(() => ({ k: localStorage.getItem('msh.v2.busquedas'), h: [...document.querySelectorAll('#qRes .qhead')].map(e => e.textContent).join('/') }));
  ok(`«Borrar» quita las recientes (${cl.k}; ${cl.h})`, cl.k === null && !/Recientes/.test(cl.h));
  await p.click('#qRes .chip[data-qs="Bad Bunny"]'); await sleep(500);
  const ar = await p.evaluate(() => ({ v: document.getElementById('qIn').value, rows: [...document.querySelectorAll('#qRes .tr[data-id] > div > span')].map(e => e.textContent) }));
  ok(`tocar un artista lo busca («${ar.v}», ${ar.rows.length} canciones suyas)`, ar.v === 'Bad Bunny' && ar.rows.length > 0 && ar.rows.every(x => x.startsWith('Bad Bunny')));

  // la hoja de un álbum muestra su portada junto al título; el buscador no
  const cab = await p.evaluate(() => { closeSheet(); const con = ALB.findIndex(a => a.real && window.libCoverFor(a)), sin = ALB.findIndex(a => a.real && !window.libCoverFor(a));
    const ver = j => { openSheet(j); const h = sheet.querySelector('header'), c = document.getElementById('shc'); const r = { hasc: h.classList.contains('hasc'), bg: c.style.backgroundImage.slice(0, 9), w: c.offsetWidth }; closeSheet(); return r };
    return { con: ver(con), sin: ver(sin), buscar: ver(-1), foto: ver(ALB.findIndex(a => a.img && !a.real)) } });
  ok(`cabecera de la hoja: portada en un álbum con carátula (${cab.con.w} px, ${cab.con.bg}), en una estación con foto (${cab.foto.bg}); sin portada sin carátula ni en el buscador`,
    cab.con.hasc && cab.con.w === 60 && cab.con.bg.startsWith('url("blob') && cab.foto.hasc && !cab.sin.hasc && !cab.buscar.hasc && cab.buscar.w === 0);

  // Tu música: la música primero; carpeta, Drive, reparto y calidad plegados en «Fuentes y calidad» (se recuerda si la abres)
  const tm = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); closeSheet(); const j = ALB.findIndex(a => a.lib); openSheet(j); await w(400);
    const d = () => document.querySelector('#tl details.fuentes'), r = {};
    r.cerrada = !d().open; r.botonesOcultos = !document.querySelector('#tl [data-act="connect"]').checkVisibility();   /* dentro de un <details> cerrado sí tiene offsetParent */ r.primeraFila = Math.round(document.querySelector('#tl .tr').getBoundingClientRect().top - tl.getBoundingClientRect().top);
    r.resumen = d().querySelector('summary small').textContent;
    d().querySelector('summary').click(); await w(80); r.abre = d().open && document.querySelector('#tl [data-act="connect"]').checkVisibility();
    document.querySelector('[data-orda="art"]').click(); await w(150); r.recuerda = d().open;
    d().querySelector('summary').click(); await w(80); document.querySelector('[data-orda="n"]').click(); await w(150); r.cierra = !d().open;
    closeSheet(); return r });
  ok(`Tu música: «Fuentes y calidad» plegada (${tm.resumen}), la primera fila a ${tm.primeraFila} px del borde de la hoja; se abre y se recuerda al cambiar de vista`,
    tm.cerrada && tm.botonesOcultos && tm.primeraFila < 420 && /canciones/.test(tm.resumen) && tm.abre && tm.recuerda && tm.cierra);

  // listas largas: con 400 álbumes, abrir «Tu música» solo arma las filas cercanas a la vista
  await p.evaluate(async () => { const tr = [], norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    for (let i = 0; i < 400; i++) { const aa = 'Grupo ' + (i % 90), al = 'Placa ' + i, k = 'a|' + norm(aa) + '|' + norm(al);
      for (let j = 0; j < 8; j++) tr.push({ p: `G/${aa}/${al}/${j + 1}.mp3`, s: 9, m: 1, t: 'Pista ' + (j + 1) + ' ' + al, a: aa, aa, al, n: j + 1, dn: 0, d: 180, k, q: null, cm: 3, ov: 2 }) }
    LIB.tracks = LIB.tracks.concat(tr); libRebuild() }); await sleep(600);
  const lay = await p.evaluate(() => { const j = ALB.findIndex(a => a.lib); closeSheet(); setI(j, true); openSheet(j); const h = tl.innerHTML;
    const med = () => { tl.innerHTML = ''; tl.offsetHeight; tl.innerHTML = h; const t0 = performance.now(); tl.offsetHeight; return performance.now() - t0 };
    med(); const con = Math.min(med(), med(), med()); const st = document.createElement('style'); st.textContent = '#tl .tr{content-visibility:visible!important}'; document.head.appendChild(st);
    med(); const sin = Math.min(med(), med(), med()); st.remove(); closeSheet();
    return { con, sin, filas: tl.querySelectorAll('.tr').length, cv: getComputedStyle(tl.querySelector('.tr')).contentVisibility } });
  ok(`listas largas: ${lay.filas} filas en «Tu música» se acomodan en ${lay.con.toFixed(1)} ms (sin content-visibility ${lay.sin.toFixed(1)} ms)`, lay.cv === 'auto' && lay.filas >= 400 && lay.con < lay.sin * .6);

  // sin música: explorar no se rompe
  const v1 = await viejas();
  ok('las claves de la app real no cambiaron', v0 === v1);
  await p.evaluate(() => { LIB.tracks = []; LIB.covers.clear(); libRebuild() }); await sleep(400);
  await p.evaluate(() => { closeSheet(); openSheet(-1) }); await sleep(700); await p.fill('#qIn', ''); await sleep(300);
  const vac = await p.evaluate(() => ({ n: document.querySelectorAll('#qRes .xt').length, alb: ALB.length, t: (document.querySelector('#qRes .empty') || {}).textContent || '' }));
  ok(`sin música: explorar muestra las ${vac.n} tarjetas de la app y un aviso («${vac.t.slice(0, 30)}…»)`, vac.n === vac.alb && /Cuando cargues/.test(vac.t));
  const tv = await p.evaluate(async () => { closeSheet(); openSheet(ALB.findIndex(a => a.lib)); await new Promise(r => setTimeout(r, 400)); const d = document.querySelector('#tl details.fuentes');
    const r = { open: d.open, t: d.querySelector('summary b').textContent, btn: document.querySelector('#tl [data-act="connect"]').checkVisibility() }; closeSheet(); return r });
  ok(`sin música: Tu música abre «${tv.t}» desplegada, con «Elegir carpeta» a la vista`, tv.open && tv.t === 'Agrega tu música' && tv.btn);
  ok('sin errores de JavaScript ' + errs.join(' | '), !errs.length);

  await b.close(); srv.close();
  const bad = res.filter(x => !x[1]).length;
  console.log(`\n${res.length - bad}/${res.length} OK`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
