// Gestos de la barra de abajo (lo que suena, en el inicio).
//  - deslizar a la izquierda = siguiente canción; a la derecha = anterior; portada y texto siguen al dedo y vuelven a su lugar
//  - un arrastre corto y lento no cambia nada y vuelve a su lugar
//  - hacia arriba abre el reproductor; un toque también; el botón de pausa sigue pausando sin abrirlo
//  - con una sola canción en la cola, deslizar no rompe nada: vuelve a su lugar con la misma canción
//  - «Reproducir después» en la hoja de un disco: lo mete entero tras lo que suena (sin cortarlo); si no suena nada, lo reproduce
//  - Seguir escuchando: al abrir, la última canción (musica.ultimo, solo se lee) sale abajo en pausa; play la retoma desde su punto
//  - índice A–Z de Tu música: aparece al bajar a la lista, salta a la letra con burbuja; no sale con menos de 30 filas ni en otras hojas
// Uso: node tests/gestos.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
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
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('musica.v2.efectos', 'equi') } catch (e) {} });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message || String(e)));
  await p.goto(base); await sleep(900); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
  await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(700);

  const poner = n => p.evaluate(async n => {
    const t = Array.from({ length: n }, (_, i) => ({ p: `M/Prueba/Disco/${i + 1}.mp3`, t: 'Canción ' + (i + 1), a: 'Prueba', al: 'Disco' }));
    const f = new File([await (await fetch('tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' });
    LIB.files = new Map(t.map(x => [x.p, f])); await libPlay(t.map(x => ({ id: 'f:' + x.p, p: x.p, t: x.t, a: x.a, al: x.al, d: 60 })), 'f:' + t[0].p) }, n);
  const cerrar = () => p.evaluate(() => document.getElementById('pBack').click());
  const tit = () => p.evaluate(() => document.querySelector('#mini b').textContent);
  const quieto = () => p.evaluate(() => [...document.querySelectorAll('#mini .mc,#mini .mt')].every(e => !e.style.transform && !e.style.opacity));
  const abierto = () => p.evaluate(() => document.getElementById('player').classList.contains('on'));

  await poner(3); await sleep(2500); await cerrar(); await sleep(1200);
  const box = await p.evaluate(() => { const r = document.getElementById('mini').getBoundingClientRect(); return { x: r.x + r.width * .45, y: r.y + r.height / 2, on: document.getElementById('mini').classList.contains('on') } });
  ok('la barra de abajo se ve con lo que suena', box.on && /Canción 1/.test(await tit()));
  const arrastra = async (dx, dy, pasos = 8, ms = 120, mitad) => { await p.mouse.move(box.x, box.y); await p.mouse.down();
    for (let k = 1; k <= pasos; k++) { await p.mouse.move(box.x + dx * k / pasos, box.y + dy * k / pasos); await sleep(ms / pasos); if (k === pasos >> 1 && mitad) await mitad() }
    await p.mouse.up() };

  let sigue = null;
  await arrastra(-140, 0, 8, 120, async () => { sigue = await p.evaluate(() => [...document.querySelectorAll('#mini .mc,#mini .mt')].map(e => e.style.transform)) });
  await sleep(1500);
  ok(`a mitad del gesto la portada y el texto siguen al dedo (${sigue && sigue[1]})`, sigue && sigue[0] === sigue[1] && /translateX\(-\d/.test(sigue[1]));
  ok(`deslizar a la izquierda pasa a la siguiente («${await tit()}») sin abrir el reproductor`, /Canción 2/.test(await tit()) && !(await abierto()));
  ok('después vuelve a su lugar', await quieto());
  await arrastra(140, 0); await sleep(1500);
  ok(`deslizar a la derecha vuelve a la anterior («${await tit()}»)`, /Canción 1/.test(await tit()) && !(await abierto()) && await quieto());
  await arrastra(-30, 0, 4, 240); await sleep(800);
  ok('un arrastre corto y lento no cambia de canción y vuelve a su lugar', /Canción 1/.test(await tit()) && !(await abierto()) && await quieto());
  await arrastra(0, -80); await sleep(900);
  ok('deslizar hacia arriba abre el reproductor', await abierto());
  await cerrar(); await sleep(900);
  await p.mouse.click(box.x, box.y); await sleep(900);
  ok('un toque sigue abriendo el reproductor', await abierto());
  await cerrar(); await sleep(900);
  const l0 = await p.evaluate(() => document.querySelector('#mini .mp').getAttribute('aria-label')); await p.click('#mini .mp'); await sleep(800);
  const l1 = await p.evaluate(() => document.querySelector('#mini .mp').getAttribute('aria-label'));
  ok(`el botón de pausa sigue funcionando sin abrir nada (${l0} → ${l1})`, l0 === 'Pausar' && l1 === 'Reproducir' && !(await abierto()));
  await p.click('#mini .mp'); await sleep(600);

  await poner(1); await sleep(2500); await cerrar(); await sleep(1200);
  const u0 = await tit(); await arrastra(-140, 0); await sleep(1600);
  ok(`con una sola canción, deslizar vuelve a su lugar con la misma («${u0}»)`, u0 === await tit() && await quieto() && !(await abierto()));

  // índice A–Z
  await p.evaluate(() => { document.getElementById('pBack').click(); const ART = 'Abba,Bad Bunny,Café Tacvba,Daft Punk,Eminem,Feid,Gorillaz,Haim,Interpol,Juanes,Karol G,Lorde,Muse,Nirvana,Ñengo Flow,Oasis,Pixies,Queen,Rosalía,Shakira,Tame Impala,U2,Vetusta Morla,Weezer,Xavi,Yes,Zoé,2Pac'.split(',');
    const tracks = [], norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    for (let i = 0; i < 140; i++) { const aa = ART[i % ART.length], al = 'Disco ' + (i + 1), k = 'a|' + norm(aa) + '|' + norm(al); for (let j = 0; j < 6; j++) tracks.push({ p: `M/${aa}/${al}/${j + 1}.mp3`, s: 9, m: 1, t: 'Tema ' + (j + 1), a: aa, aa, al, n: j + 1, dn: 0, d: 150, k, q: null, cm: 3, ov: 2 }) }
    LIB.tracks = tracks; libRebuild(); const j = ALB.findIndex(a => a.lib); openSheet(j); document.querySelector('[data-orda="n"]').click() }); await sleep(700);
  const az = () => p.evaluate(() => { const r = document.getElementById('azr'); return { on: r.classList.contains('on'), vis: r.classList.contains('vis'), k: r.dataset.k || '', op: getComputedStyle(r).opacity, pe: getComputedStyle(r).pointerEvents } });
  const a0 = await az();
  ok(`índice A–Z listo en Álbumes (${a0.k}) pero escondido arriba, sin tapar las pestañas`, a0.on && a0.k === '#ABCDEFGHIJKLMNOPQRSTUVWXYZ' && !a0.vis && a0.pe === 'none');
  await p.evaluate(() => { const o = tl.querySelector('.seg.ord'); tl.scrollTop = o.offsetTop - tl.offsetTop + o.offsetHeight + 40 }); await sleep(400);
  const a1 = await az(); ok('al bajar a la lista aparece', a1.vis && a1.pe === 'auto' && +a1.op > .9);
  const rr = await p.evaluate(() => { const r = document.getElementById('azr').getBoundingClientRect(); return { x: r.x + r.width / 2, top: r.top, h: r.height } });
  const yDe = l => rr.top + (a1.k.indexOf(l) + .5) / a1.k.length * rr.h;
  const arriba = () => p.evaluate(() => { const t = tl.getBoundingClientRect().top; const r = [...tl.querySelectorAll('.tr[data-l]')].find(e => e.getBoundingClientRect().bottom > t + 8); return r ? r.dataset.l + (r === tl.querySelector('.tr[data-l="' + r.dataset.l + '"]') ? '' : ' (no es la primera de su letra)') : '' });
  await p.mouse.move(rr.x, yDe('M')); await p.mouse.down(); await sleep(250);
  const bM = await p.evaluate(() => [document.getElementById('azB').textContent, document.getElementById('azB').classList.contains('on')]), fM = await arriba();
  await p.mouse.move(rr.x, yDe('R'), { steps: 5 }); await sleep(400); const fR = await arriba();
  await p.mouse.up(); await sleep(300);
  const bF = await p.evaluate(() => document.getElementById('azB').classList.contains('on'));
  ok(`tocar la M salta a la M (arriba: ${fM}, burbuja «${bM[0]}»); arrastrar a la R salta a la R (${fR}); al soltar se va la burbuja`, fM === 'M' && bM[0] === 'M' && bM[1] && fR === 'R' && !bF);
  const otros = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), r = {}, on = () => document.getElementById('azr').classList.contains('on');
    document.querySelector('[data-orda="art"]').click(); await w(200); r.art = on() + ' (' + tl.querySelectorAll('.tr[data-l]').length + ' artistas)';
    document.querySelector('[data-orda="rec"]').click(); await w(200); r.rec = on();
    closeSheet(); openSheet(ALB.findIndex(a => a.real && !a.pl)); await w(200); r.alb = on(); closeSheet(); openSheet(-1); await w(200); r.bus = on(); closeSheet();
    r.barra = getComputedStyle(document.getElementById('rail')).display; return r });
  ok(`sin índice con menos de 30 filas (Artistas: ${otros.art}), en Recientes, en un álbum ni en el buscador`, otros.art.startsWith('false') && !otros.rec && !otros.alb && !otros.bus);
  ok(`la barrita de arriba del inicio sigue visible (display ${otros.barra})`, otros.barra !== 'none');

  // «Reproducir después» de un disco entero
  const cola = () => p.evaluate(() => document.querySelector('#player iframe').contentWindow.eval('[queue.map(x => x.meta && x.meta.al), qi]'));
  await p.evaluate(async () => { const f = new File([await (await fetch('tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' }); LIB.files = new Map(LIB.tracks.map(t => [t.p, f]));
    libStop(); closeSheet(); openSheet(ALB.findIndex(a => a.real && a.n === 'Disco 1')) }); await sleep(900);
  await p.click('#tl [data-play="next"]'); await sleep(3000);
  const c0 = await cola();
  ok(`sin nada sonando, «Reproducir después» reproduce el disco (${c0[0].length} en la cola, suena «${await tit()}»)`, c0[0].length === 6 && c0[0].every(x => x === 'Disco 1') && /Tema 1/.test(await tit()));
  await p.evaluate(() => { document.getElementById('pBack').click(); closeSheet(); openSheet(ALB.findIndex(a => a.real && a.n === 'Disco 2')) }); await sleep(900);
  await p.click('#tl [data-play="next"]'); await sleep(900);
  const c1 = await cola(), av = await p.evaluate(() => document.getElementById('toast').textContent);
  ok(`con algo sonando, el disco entra justo después sin cortarla («${av}»): ${c1[0].slice(0, 8).join(', ')}…`,
    c1[1] === 0 && c1[0].length === 12 && c1[0][0] === 'Disco 1' && c1[0].slice(1, 7).every(x => x === 'Disco 2') && c1[0].slice(7).every(x => x === 'Disco 1') && /6 canciones/.test(av));

  // Seguir escuchando, en una app «recién abierta» (otra página: aquí todavía no sonó nada)
  {
    await p.evaluate(() => libStop()); await sleep(300);   // la otra página no debe seguir guardando su canción mientras tanto
    const q = await ctx.newPage(), e2 = []; q.on('pageerror', e => e2.push(e.message || String(e)));
    await q.goto(base); await sleep(900); await q.mouse.click(206, 457); await sleep(1100); await q.mouse.click(206, 457);
    await q.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(500);
    const arma = () => q.evaluate(async () => { const tracks = [], norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      for (let i = 0; i < 4; i++) { const aa = 'Artista ' + i, al = 'Álbum ' + i, k = 'a|' + norm(aa) + '|' + norm(al); for (let j = 0; j < 5; j++) tracks.push({ p: `R/${i}/${j + 1}.mp3`, s: 9, m: 1, t: 'Pista ' + (j + 1) + ' de ' + al, a: aa, aa, al, n: j + 1, dn: 0, d: 40, k, q: null, cm: 3, ov: 2 }) }
      LIB.tracks = tracks; libRebuild(); const f = new File([await (await fetch('tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' }); LIB.files = new Map(tracks.map(t => [t.p, f])) });
    await arma();
    const barra = () => q.evaluate(() => ({ on: document.getElementById('mini').classList.contains('on'), t: document.querySelector('#mini b').textContent, s: document.querySelector('#mini .mt span').textContent }));
    await q.evaluate(() => { localStorage.removeItem('musica.ultimo'); libResumeCheck() }); await sleep(300);
    ok('sin una última canción guardada no aparece nada', !(await barra()).on);
    await q.evaluate(() => { localStorage.setItem('musica.ultimo', JSON.stringify({ k: 'no/existe.mp3', t: 30 })); libResumeCheck() }); await sleep(300);
    ok('si la última ya no está en tu música, tampoco', !(await barra()).on);
    await q.evaluate(() => { localStorage.setItem('musica.ultimo', JSON.stringify({ k: 'R/2/3.mp3', t: 25 })); libResumeCheck() }); await sleep(400);
    const b1 = await barra();
    ok(`al abrir sale abajo «${b1.t}» · «${b1.s}», en pausa`, b1.on && b1.t === 'Pista 3 de Álbum 2' && /^Seguir escuchando · Artista 2$/.test(b1.s) && await q.evaluate(() => document.querySelector('#mini .mp').getAttribute('aria-label') === 'Seguir escuchando'));
    await q.click('#mini .mx'); await sleep(400);
    ok('la X la esconde sin tocar lo guardado', !(await barra()).on && await q.evaluate(() => JSON.parse(localStorage.getItem('musica.ultimo')).k === 'R/2/3.mp3'));
    await q.evaluate(() => { RES = null; libResumeCheck() }); await sleep(300);
    await q.click('#mini .mp'); await sleep(3200);
    const r = await q.evaluate(() => { const w = document.querySelector('#player iframe').contentWindow, a = w.document.getElementById('audio'); return { t: a.currentTime, paused: a.paused, title: w.document.getElementById('title').textContent, cola: w.eval('[queue.map(x => x.meta && x.meta.t), qi]') } });
    ok(`play la retoma desde su punto (${r.t.toFixed(1)} s) con su disco como cola (${r.cola[0].length} pistas, va la ${r.cola[1] + 1})`, !r.paused && r.t > 24 && r.t < 32 && r.title === 'Pista 3 de Álbum 2' && r.cola[0].length === 5 && r.cola[1] === 2);
    ok('sin errores de JavaScript (app recién abierta) ' + e2.join(' | '), !e2.length);
    await q.close();
  }
  ok('sin errores de JavaScript ' + errs.join(' | '), !errs.length);

  await b.close(); srv.close();
  const bad = res.filter(x => !x[1]).length;
  console.log(`\n${res.length - bad}/${res.length} OK`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
