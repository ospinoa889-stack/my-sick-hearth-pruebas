// Playlists, editar datos, géneros, repetidas, memoria (cola, carpeta renombrada, copia, dos apps), volumen con pantalla apagada y animaciones.
const { abrir, sleep } = require('./_app'); const fs = require('fs');
const FOTOS = process.env.FOTOS;   // carpeta para guardar capturas
const G = ['Hip-Hop', 'Rap', 'Hip-Hop', 'Reggaeton', 'Rock', 'Hip-Hop', 'Electronic', 'Trap Latino', 'Rock', 'Hip-Hop', 'R&B', 'Classical'];
const L = Array.from({ length: 36 }, (_, i) => ({ p: `Musica/D${i % 9}/tema ${i}.mp3`, t: 'Tema ' + i, a: 'Artista ' + (i % 9), al: 'Disco ' + (i % 9), n: i, s: 5000 + i, m: 1000 + i, g: G[i % 12], y: 1985 + i, q: { c: 'MP3', kb: 320 } }));
(async () => {
  const A = await abrir({ init: () => { try { if (!localStorage.getItem('musica.v2.efectos')) localStorage.setItem('musica.v2.efectos', 'cine'); } catch (e) {} } }), { ok } = A;
  const c = await A.ctx(), p = await A.pagina(c); let nf = 0;
  const foto = async n => { if (FOTOS) await p.screenshot({ path: `${FOTOS}/${String(++nf).padStart(2, '0')}-${n}.png` }); };
  ok('sin canciones de muestra', await p.evaluate(() => !document.body.innerHTML.includes('Artista 1') && ALB.filter(a => !a.lib && !a.fav).every(a => a.tr.length === 0)));
  await A.poner(p, L);
  await p.evaluate(async () => {   // portadas de colores
    for (let i = 0; i < 9; i++) { const k = document.createElement('canvas'); k.width = k.height = 200; const g = k.getContext('2d'), h = i * 40; const q = g.createLinearGradient(0, 0, 200, 200); q.addColorStop(0, `hsl(${h} 90% 55%)`); q.addColorStop(1, `hsl(${h + 70} 80% 25%)`); g.fillStyle = q; g.fillRect(0, 0, 200, 200); g.fillStyle = '#fff'; g.beginPath(); g.arc(60 + i * 8, 100, 40, 0, 7); g.fill(); LIB.covers.set('a|artista ' + i + '|disco ' + i, await new Promise(r => k.toBlob(r, 'image/jpeg'))); }
    libRebuild(); });
  const abre = async f => { const i = await p.evaluate(`ALB.findIndex(${f})`); await p.evaluate(i => { closeSheet(); setI(i, true); openSheet(i); }, i); await sleep(750); return i; };

  /* ---- playlists ---- */
  await abre("a=>a.n==='Disco 1'"); await foto('hoja');
  await p.locator('#tl .tr .mas').first().tap(); await sleep(300); await foto('menu');
  const mt = await p.locator('#trm').innerText(); ok('menú con playlist y editar', /Añadir a playlist/.test(mt) && /Editar datos/.test(mt) && /Añadir a la cola/.test(mt));
  await p.locator('#trm button', { hasText: 'Añadir a playlist' }).tap(); await sleep(500);
  await p.fill('#pan .pn input', 'Para el gym'); await p.locator('#pan .pn button').tap(); await sleep(200); await foto('vuela'); await sleep(600); await foto('panel');
  ok('se crea con la canción dentro', await p.evaluate(() => { const a = ALB.find(a => a.k === 'pl|para el gym'); return a && a.tr.length === 1 && document.querySelector('#pan [data-k="para el gym"]').getAttribute('aria-pressed') === 'true'; }));
  ok('no se quitó de donde estaba', await p.evaluate(() => ALB.find(a => a.n === 'Disco 1').tr.length === 4));
  await p.goBack(); await sleep(500); ok('«atrás» cierra el panel y deja la hoja', await p.evaluate(() => !document.getElementById('pan').classList.contains('on') && sheet.classList.contains('on')));
  await abre("a=>a.k==='pl|para el gym'");
  await p.locator('#tl [data-li=menu]').first().tap(); await sleep(250); await p.locator('#trm button', { hasText: 'Añadir canciones' }).tap(); await sleep(500);
  await p.fill('#pan input[type=search]', 'artista 3'); await sleep(250); await foto('llenar');
  for (let i = 0; i < 3; i++) await p.locator('#pan .pe').nth(i).tap(); await p.goBack(); await sleep(600);
  ok('añadir buscando', await p.evaluate(() => ALB[openA].tr.length === 4 && document.querySelectorAll('#tl .tr').length === 4), await p.evaluate(() => ALB[openA].tr.length));
  // ordenar arrastrando
  await p.locator('#tl [data-li=menu]').first().tap(); await sleep(200); await p.locator('#trm button', { hasText: 'Ordenar y quitar' }).tap(); await sleep(600);
  const antes = await p.evaluate(() => ALB[openA].tr.map(t => t.p)), bx = await p.locator('#tl .asa').nth(0).boundingBox();
  await p.mouse.move(bx.x + 20, bx.y + 20); await p.mouse.down(); for (let i = 1; i <= 12; i++) { await p.mouse.move(bx.x + 20, bx.y + 20 + i * 11); await sleep(16); } await foto('arrastra'); await sleep(120); await p.mouse.up(); await sleep(450);
  const desp = await p.evaluate(() => ALB[openA].tr.map(t => t.p)); ok('arrastrar cambia el orden', desp[2] === antes[0] && desp[0] === antes[1] && desp.length === 4);
  await p.evaluate(() => libRebuild()); ok('el orden queda guardado', JSON.stringify(await p.evaluate(() => ALB.find(a => a.k === 'pl|para el gym').tr.map(t => t.p))) === JSON.stringify(desp));
  await p.locator('#tl .qt').first().tap(); await sleep(230); await foto('ceniza'); await sleep(1000);
  ok('quitar una', await p.evaluate(() => document.querySelectorAll('#tl .tr.od').length === 3)); await p.locator('#tl [data-li=listo]').tap(); await sleep(500);
  ok('al terminar vuelve la lista normal', await p.evaluate(() => document.querySelectorAll('#tl .tr:not(.od)').length === 3));
  await p.locator('#tl [data-li=menu]').first().tap(); await sleep(200); await p.locator('#trm button', { hasText: 'Cambiar nombre' }).tap(); await sleep(500); await p.fill('#pan .pn input', 'Gimnasio'); await p.locator('#pan .pn button').tap(); await sleep(500);
  ok('cambiar nombre', await p.evaluate(() => ALB.some(a => a.k === 'pl|gimnasio' && a.n === 'Gimnasio' && a.tr.length === 3) && !ALB.some(a => a.k === 'pl|para el gym') && document.getElementById('sht').textContent === 'Gimnasio'));
  // categoría fija: añadir y quitar
  const px = 'Musica/D2/tema 2.mp3';
  ok('en una categoría fija: entra, y al quitarla no vuelve sola', await p.evaluate(async px => { __ini.plPon('rock', 'Rock', [px]); libRebuild(); const r = () => ALB.find(a => a.n === 'Rock').tr.some(t => t.p === px); const a = r(); __ini.plQuita('rock', 'Rock', [px]); libRebuild(); return a && !r(); }, px));
  await abre('a=>a.lib'); await p.locator('[data-orda=lis]').tap(); await sleep(700); await foto('listas');
  ok('«Tus playlists» y «Nueva playlist» en Listas', /Nueva playlist/.test(await p.locator('#tl').innerText()) && /Gimnasio/.test(await p.locator('#tl').innerText()));

  /* ---- géneros ---- */
  await p.locator('[data-orda=gen]').tap(); await sleep(350); await foto('burbujas-nacen'); await sleep(1300); await foto('burbujas');
  ok('una burbuja por género, juntando Rap con Hip-Hop', await p.evaluate(() => { const n = [...document.querySelectorAll('.bub b')].map(b => b.textContent); return n.includes('Hip-Hop / Rap') && !n.includes('Rap') && n.length === 7; }), await p.evaluate(() => [...document.querySelectorAll('.bub b')].map(b => b.textContent)));
  ok('no se pisan ni se salen', await p.evaluate(() => { const { B, W, H } = __bub; return B.every(b => b.px >= b.r - 1 && b.px <= W - b.r + 1 && b.py >= b.r - 1 && b.py <= H - b.r + 1) && B.every((a, i) => B.every((b, j) => i === j || Math.hypot(a.px - b.px, a.py - b.py) > a.r + b.r - 3)); }));
  await p.locator('.bub').first().tap(); await sleep(160); await foto('burbuja-toque'); await sleep(900); await foto('genero-abierto');
  ok('tocar una abre sus canciones', await p.evaluate(() => document.querySelectorAll('#gl .tr').length === 15), await p.evaluate(() => document.querySelectorAll('#gl .tr').length));
  ok('por década', await p.evaluate(() => [...document.querySelectorAll('[data-dec]')].map(b => b.textContent).join() === 'Los 20201,Los 201010,Los 200010,Los 9010,Los 805'), await p.evaluate(() => [...document.querySelectorAll('[data-dec]')].map(b => b.textContent)));
  /* etiquetas de verdad */
  ok('lee género y año de ID3, FLAC y M4A', await p.evaluate(async () => {
    const e = new TextEncoder(), fr = (id, t) => { const b = e.encode('\u0003' + t); return [...e.encode(id), 0, 0, 0, b.length, 0, 0, ...b]; };
    const f = [...fr('TIT2', 'x'), ...fr('TCON', '(17)Rock'), ...fr('TDRC', '1994-05-01')], id3 = new Blob([new Uint8Array([73, 68, 51, 4, 0, 0, 0, 0, f.length >> 7, f.length & 127, ...f, 0, 0])]);
    const le = n => [n & 255, n >> 8 & 255, 0, 0], vc = s => { const b = e.encode(s); return [...le(b.length), ...b]; }, v = [...le(0), ...le(2), ...vc('GENRE=Trap'), ...vc('DATE=2018')], fl = new Blob([new Uint8Array([102, 76, 97, 67, 132, 0, 0, v.length, ...v])]);
    const be = n => [0, 0, n >> 8, n & 255], at = (t, d) => [...be(d.length + 8), ...[...t].map(c => c.charCodeAt(0)), ...d], da = s => at('data', [...be(1), ...be(0), ...e.encode(s)]), m = [...at('ftyp', e.encode('M4A mp42')), ...at('moov', at('udta', at('meta', [0, 0, 0, 0, ...at('hdlr', Array(20).fill(0)), ...at('ilst', [...at('©gen', da('Pop')), ...at('©day', da('2021'))])])))];
    const r = []; for (const b of [id3, fl, new Blob([new Uint8Array(m)])]) { const x = await __gy.leeGY(new File([b], 'a'), true); r.push(x.g + x.y); } window.__r = r; return r.join() === 'Rock1994,Trap2018,Pop2021'; }), await p.evaluate(() => window.__r));

  /* ---- editar datos ---- */
  await abre("a=>a.n==='Disco 5'"); await p.locator('#tl .tr .mas').first().tap(); await sleep(200); await p.locator('#trm button', { hasText: 'Editar datos' }).tap(); await sleep(600); await foto('editar');
  const pe = await p.evaluate(() => ALB[openA].tr[0].p);
  await p.fill('#pan [name=t]', 'Título nuevo'); await p.fill('#pan [name=g]', 'Trap'); await p.fill('#pan [name=y]', '2019'); await p.locator('#pan [type=submit]').tap(); await sleep(600);
  ok('título, género y año cambiados', await p.evaluate(q => { const t = libByP().get(q); return t.t === 'Título nuevo' && t.g === 'Trap' && t.y === 2019 && document.getElementById('tl').innerText.includes('Título nuevo'); }, pe));
  ok('volver a lo original', await p.evaluate(async q => { await __ini.edDeshace(q); const t = libByP().get(q); return /^Tema \d+$/.test(t.t) && t.g !== 'Trap' && !__ini.ED()[q]; }, pe));
  ok('disco entero con portada propia', await p.evaluate(async () => { const k = document.createElement('canvas'); k.width = k.height = 50; k.getContext('2d').fillRect(0, 0, 50, 50); const b = await new Promise(r => k.toBlob(r)), ps = ALB.find(a => a.n === 'Disco 6').tr.map(t => t.p); await __ini.edGuarda(ps, () => ({ al: 'Otro disco' }), b); const a = ALB.find(a => a.n === 'Otro disco'); return a && a.tr.length === 4 && !ALB.some(a => a.n === 'Disco 6') && !!libCoverFor(a); }));

  /* ---- repetidas ---- */
  ok('repetidas: esconde la peor y la mejor toma su lugar', await p.evaluate(async () => {
    const t = LIB.tracks[0], m = Object.assign({}, t, { p: 'Otra/tema 0.flac', q: { c: 'FLAC', l: 1, b: 16, sr: 44100 }, d: t.d + 1 }), o = Object.assign({}, t, { p: 'Otra/vivo.mp3', d: 300 }); LIB.files.set(m.p, LIB.files.get(t.p)); LIB.tracks = LIB.tracks.concat([m, o]); libRebuild(); favs.add('f:' + t.p); __ini.plPon('gimnasio', 'Gimnasio', [t.p]);
    const R = __ini.repetidas(); if (R.length !== 1 || R[0][0].p !== m.p || R[0][1].length !== 1) return 'detecta ' + R.length; await __ini.esconde([[m.p, t.p]]); const pl = ALB.find(a => a.k === 'pl|gimnasio').tr.map(x => x.p), r = !libByP().has(t.p) && favs.has('f:' + m.p) && !favs.has('f:' + t.p) && pl.includes(m.p); await __ini.muestra(); LIB.tracks = LIB.tracks.filter(x => x.p !== m.p && x.p !== o.p); libRebuild(); return r && libByP().has(t.p); }) === true);

  /* ---- carpeta renombrada ---- */
  ok('carpeta renombrada: favoritas, listas, escuchas, cola y ediciones se van con ella', await p.evaluate(async () => {
    const ant = LIB.tracks.map(t => ({ t: Object.assign({}, t), c: __ini.codeOf(t.p) })), P = 'Musica/D4/tema 4.mp3', N = 'Nueva/D4/tema 4.mp3'; favs.add('f:' + P); __ini.plPon('gimnasio', 'Gimnasio', [P]); await __ini.edGuarda([P], () => ({ t: 'Editada' }));
    ant.find(x => x.t.p === P).t = Object.assign({}, libByP().get(P)); localStorage.setItem('musica.escuchas', JSON.stringify({ t: { [P]: { n: 7, last: 5 } } })); localStorage.setItem('musica.v2.cola', JSON.stringify({ ps: [P], k: P, t: 12 }));
    LIB.tracks = LIB.tracks.map(t => { const n = Object.assign({}, t, { p: t.p.replace('Musica/', 'Nueva/') }); LIB.files.set(n.p, LIB.files.get(t.p)); if (t.p === P) { n.t = 'Tema 4'; delete n.ed; } return n; }); const k = await __migrar(ant, LIB.tracks); libRebuild();
    const s = JSON.parse(localStorage.getItem('musica.escuchas')), q = JSON.parse(localStorage.getItem('musica.v2.cola')); window.__m = [k, favs.has('f:' + N), ALB.find(a => a.k === 'pl|gimnasio').tr.some(t => t.p === N), s.t[N] && s.t[N].n, q.k, libByP().get(N).t]; return JSON.stringify(window.__m) === JSON.stringify([36, true, true, 7, N, 'Editada']); }), await p.evaluate(() => window.__m));

  /* ---- sonar, recordar y volver ---- */
  const ps = await p.evaluate(() => LIB.tracks.slice(10, 14).map(t => t.p));
  await abre("a=>a.n==='Disco 7'"); const fila = p.locator('#tl .tr').nth(1); await fila.tap({ position: { x: 150, y: 20 } }); await sleep(230); await foto('onda');
  const r = await A.rep(p); await A.tocar(p, ps, 1); await r.waitForFunction(() => audio.currentTime > 6, null, { timeout: 20000 });
  const co = JSON.parse(await p.evaluate(() => localStorage.getItem('musica.v2.cola'))); ok('guarda la cola y el segundo casi desde el principio', co.ps.length === 4 && co.k === ps[1] && co.t >= 1, co.t);
  ok('se midió su volumen y su pico', await (async () => { await r.waitForFunction(k => AudioEngine.rasgos[k] && AudioEngine.rasgos[k].pk > 0, ps[1], { timeout: 20000 }).catch(() => {}); return r.evaluate(k => { const x = AudioEngine.rasgos[k]; return !!x && isFinite(x.lu) && x.pk > 0; }, ps[1]); })());
  // dos apps a la vez
  ok('dos apps abiertas: las escuchas se suman', await r.evaluate(() => { stSave(true); const a = JSON.parse(localStorage.getItem('musica.escuchas')); a.t.otra = { n: 3, last: 9 }; localStorage.setItem('musica.escuchas', JSON.stringify(a)); ST.t.mia = { n: 1, last: 4 }; stSave(true); const b = JSON.parse(localStorage.getItem('musica.escuchas')).t; return b.otra.n === 3 && b.mia.n === 1; }));
  // copia
  const ex = await p.evaluate(() => window.__memSale()); ok('la copia lleva playlists, ediciones y portadas', ex.reparto.lists.some(l => l.n === 'Gimnasio' && l.ids.length > 2) && Object.keys(ex.edits).length > 3 && Object.values(ex.portadas).every(u => u.startsWith('data:image/')) && Object.keys(ex.portadas).length >= 4);
  ok('importar en otro celular los devuelve', await (async () => { const c2 = await A.ctx(), q = await A.pagina(c2); const v = await q.evaluate(async x => { await window.__memEntra(x); const d = await new Promise(r => { const o = indexedDB.open('msh-biblioteca'); o.onsuccess = () => r(o.result); }), g = (s, k) => new Promise(r => { const y = d.transaction(s).objectStore(s).get(k); y.onsuccess = () => r(y.result); }); const a = await g('kv', 'reparto'), b = await g('covers', Object.keys(x.portadas)[0]); return a.lists.length === x.reparto.lists.length && b instanceof Blob && b.size > 50; }, ex); await c2.close(); return v; })());
  ok('importar sonando no se pisa', await r.evaluate(() => { window.__importando = true; localStorage.setItem('musica.escuchas', '{"t":{"imp":{"n":9}}}'); stDirty = true; stSave(true); posSave(true); const v = localStorage.getItem('musica.escuchas').includes('imp'); window.__importando = false; return v; }));

  /* ---- animaciones quietas con «reducir movimiento» ---- */
  await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => document.getElementById("pBack").click()); await sleep(500); await abre('a=>a.lib'); await p.evaluate(() => { const b = document.querySelector('[data-orda=gen]'); b.click(); }); await sleep(400);
  ok('con «reducir movimiento» las burbujas no se mueven', await p.evaluate(async () => { const f = () => [...document.querySelectorAll('.bub')].map(b => b.style.transform).join(); const a = f(); await new Promise(r => setTimeout(r, 300)); return a === f() && a.length > 50; }));
  ok('ni lienzos sueltos', await p.evaluate(() => document.querySelectorAll('.lnz,.vlt').length === 0)); await foto('reducido');
  await A.fin();
})().catch(e => { console.error('FALLÓ', e); process.exit(1); });
