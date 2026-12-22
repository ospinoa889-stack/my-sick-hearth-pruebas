// Seguir con parecidas: cuando se acaba lo que sonaba (un disco, un artista, una lista), la música sigue con lo más parecido
// de Tu música en vez de quedarse en pausa.
//  - al empezar la última de la cola, el reproductor pide más y llegan al final de la cola, marcadas como «parecidas»
//  - primero lo del mismo género (el que el reproductor leyó de lo ya escuchado), luego tus listas, otros discos del mismo artista…
//  - nada de lo que acaba de sonar; como mucho 3 por artista y 2 por disco; sin dos seguidas del mismo artista si se puede
//  - al terminar la última, sigue sonando una parecida (no se queda en pausa en la primera)
//  - con «Al terminar, seguir con parecidas» apagado, con repetir o con aleatorio no se pide nada
// Uso: node tests/parecidas.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('musica.v2.efectos', 'equi'); localStorage.removeItem('musica.v2.seguir') } catch (e) {} });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message || String(e)));
  await p.goto(base); await sleep(900); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
  await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(600);

  // biblioteca: dos de electrónica (Burial con dos discos, Four Tet), dos de reggaetón; el género lo «leyó» el reproductor antes
  await p.evaluate(async () => {
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(), tracks = [], s = {};
    const D = [['Burial', 'Untrue', 5, 'Electronic'], ['Burial', 'Rival Dealer', 3, 'Electronic'], ['Four Tet', 'Rounds', 5, 'Electronica / IDM'], ['HUNTR', 'Fuego', 5, 'Reggaeton'], ['Bad Bunny', 'Verano', 5, 'Reggaeton, Trap Latino']];
    for (const [aa, al, n, g] of D) { const k = 'a|' + norm(aa) + '|' + norm(al);
      for (let j = 0; j < n; j++) { const p = `${aa}/${al}/${j + 1}.mp3`; tracks.push({ p, s: 9, m: 1, t: `${al} ${j + 1}`, a: aa, aa, al, n: j + 1, dn: 0, d: 40, k, q: null, cm: 3, ov: 2 }); if (j < 2) s[p] = { g } } }
    localStorage.setItem('musica.v2.escuchasInfo', JSON.stringify({ v: 1, s, d: {}, p: {} }));
    LIB.tracks = tracks; libRebuild(); const f = new File([await (await fetch('tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' }); LIB.files = new Map(tracks.map(t => [t.p, f])) });

  // qué elige, sin sonar nada
  const rel = await p.evaluate(() => libRelated([1, 2, 3, 4, 5].map(i => `Burial/Untrue/${i}.mp3`)).map(t => t.aa + '|' + t.al));
  const art = rel.map(x => x.split('|')[0]), elec = x => /^(Burial|Four Tet)$/.test(x);
  ok(`tras Untrue de Burial: primero electrónica (${art.slice(0, 4).join(', ')})`, art.length >= 6 && art.slice(0, 4).every(elec));
  ok(`el reggaetón queda después de toda la electrónica (desde la ${art.findIndex(x => !elec(x)) + 1}.ª)`, art.findIndex(x => !elec(x)) === art.filter(elec).length);
  ok('nada de Untrue (lo que acaba de sonar)', !rel.some(x => /\|Untrue$/.test(x)));
  const cnt = k => { const m = {}; for (const x of k) m[x] = (m[x] || 0) + 1; return Math.max(...Object.values(m)) };
  ok(`como mucho 3 por artista y 2 por disco (${cnt(art)} y ${cnt(rel)})`, cnt(art) <= 3 && cnt(rel) <= 2);
  ok('sin dos seguidas del mismo artista', art.every((a, i) => i === 0 || a !== art[i - 1]));
  // el azar (para que no salga siempre lo mismo) se fija en estas dos, así se compara solo el efecto de la lista
  const fijo = f => `(() => { const r = Math.random; Math.random = () => .5; try { return ${f} } finally { Math.random = r } })()`;
  const relR = await p.evaluate(fijo("libRelated([1, 2, 3, 4, 5].map(i => `HUNTR/Fuego/${i}.mp3`)).map(t => t.aa)"));
  ok(`tras HUNTR, primero Bad Bunny (mismo género): ${relR.slice(0, 2).join(', ')}`, relR[0] === 'Bad Bunny');
  // tus listas también cuentan: Four Tet junto a HUNTR en una lista tuya lo acerca, aunque no sea del mismo género
  const relL = await p.evaluate(() => { const BP = libByP(), L = { pl: 1, real: 1, n: 'Mía', tr: ['HUNTR/Fuego/1.mp3', 'Four Tet/Rounds/1.mp3'].map(p => BP.get(p)) }; ALB.push(L);
    const mr = Math.random; Math.random = () => .5; const r = libRelated([1, 2, 3, 4, 5].map(i => `HUNTR/Fuego/${i}.mp3`)).map(t => t.aa); Math.random = mr; ALB.splice(ALB.indexOf(L), 1); return r });
  ok(`una lista tuya acerca a Four Tet a HUNTR (${relL.indexOf('Four Tet')} vs ${relR.indexOf('Four Tet')})`, relL.indexOf('Four Tet') >= 0 && relL.indexOf('Four Tet') < relR.indexOf('Four Tet'));

  // de verdad: suena Untrue, al empezar la última se piden parecidas y al terminar sigue sonando
  const fw = () => p.evaluate(() => document.querySelector('#player iframe').contentWindow);
  const st = () => p.evaluate(() => { const w = document.querySelector('#player iframe').contentWindow, a = w.document.getElementById('audio');
    return { t: w.document.getElementById('title').textContent, paused: a.paused, qi: w.eval('qi'), q: w.eval('queue.map(x => (x.meta && x.meta.auto ? "+" : "") + (x.meta && x.meta.p))') } });
  const disco = n => p.evaluate(n => { const L = [1, 2, 3, 4, 5].slice(0, n).map(i => ({ id: `f:Burial/Untrue/${i}.mp3`, p: `Burial/Untrue/${i}.mp3`, t: `Untrue ${i}`, a: 'Burial', al: 'Untrue', d: 40 })); return libPlay(L, L[0].id) }, n);
  const ir = i => p.evaluate(i => document.querySelector('#player iframe').contentWindow.eval(`playIndex(${i})`), i);
  const fin = () => p.evaluate(() => { const a = document.querySelector('#player iframe').contentWindow.document.getElementById('audio'); a.currentTime = a.duration - .6 });
  await disco(5); await p.waitForFunction(() => { const w = document.querySelector('#player iframe'); const t = w && w.contentWindow.document.getElementById('title'); return t && t.textContent === 'Untrue 1' }, null, { timeout: 15000 }); await sleep(800);
  let s1 = await st();
  ok('mientras no es la última, no se pide nada (5 en la cola)', s1.q.length === 5 && !s1.q.some(x => x[0] === '+'));
  await ir(4); await sleep(1500); s1 = await st();
  const au = s1.q.filter(x => x[0] === '+');
  ok(`al empezar la última llegan parecidas al final de la cola (${au.length}: ${au.slice(0, 3).join(', ')}…)`, au.length >= 6 && s1.q.slice(0, 5).every(x => x[0] !== '+') && /^\+(Burial\/Rival|Four Tet)/.test(au[0]));
  await fin(); await sleep(3500); const s2 = await st();
  ok(`al terminar la última sigue sonando una parecida («${s2.t}», no se queda en pausa)`, !s2.paused && s2.qi === 5 && s2.t !== 'Untrue 1');
  const tst = await p.evaluate(() => [...document.querySelector('#player iframe').contentWindow.document.querySelectorAll('.toast,#toast')].map(e => e.textContent).join(' '));
  ok('lo dice una vez: «Sigue sonando música parecida…»', /parecida/.test(tst));

  // apagado en el menú: se detiene como antes
  await p.evaluate(() => document.querySelector('#player iframe').contentWindow.document.getElementById('optSeg').click()); await sleep(300);
  ok('el menú lo apaga y lo recuerda (musica.v2.seguir = 0)', await p.evaluate(() => localStorage.getItem('musica.v2.seguir') === '0' && document.querySelector('#player iframe').contentWindow.document.getElementById('sSeg').textContent === 'no'));
  await disco(3); await sleep(2500); await ir(2); await sleep(1500); s1 = await st();
  ok('apagado: en la última no se pide nada', s1.q.length === 3 && !s1.q.some(x => x[0] === '+'));
  await fin(); await sleep(2500); s1 = await st();
  ok('apagado: al terminar se queda en pausa en la primera, como antes', s1.paused && s1.qi === 0);
  await p.evaluate(() => document.querySelector('#player iframe').contentWindow.document.getElementById('optSeg').click()); await sleep(300);
  // con repetir todas no hace falta (nunca se acaba)
  await p.evaluate(() => document.querySelector('#player iframe').contentWindow.document.getElementById('optRep').click()); await sleep(200);
  await disco(3); await sleep(2500); await ir(2); await sleep(1500); s1 = await st();
  ok('con repetir todas no se pide nada', s1.q.length === 3 && !s1.q.some(x => x[0] === '+'));
  await p.evaluate(() => { const d = document.querySelector('#player iframe').contentWindow.document; d.getElementById('optRep').click(); d.getElementById('optRep').click() }); await sleep(300);
  ok('al apagar repetir, ya en la última, se piden', (await st()).q.some(x => x[0] === '+'));

  ok('sin errores de JavaScript ' + errs.join(' | '), !errs.length);
  await b.close(); srv.close();
  const mal = res.filter(r => !r[1]).length;
  console.log(mal ? `${mal} mal de ${res.length}` : `${res.length}/${res.length} OK`); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
