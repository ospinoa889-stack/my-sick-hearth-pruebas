// Listas inteligentes: cada lista contiene exactamente lo que dice su criterio (casos límite 29/31, 59/61 días, n=0, n=3),
// no salen con <5 canciones, y la vista «Listas» de Tu música pinta un mosaico por lista y abre la correcta.
// Uso: node tests/listas.test.js   (capturas en LISTAS_SHOTS o en tests/out)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.LISTAS_SHOTS || path.join(ROOT, 'tests', 'out');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube|cdnjs/i;

// Biblioteca falsa de 60 canciones en 12 discos de 5, con escuchas sintéticas. Se corre dentro de la página.
function monta(o) {
  const DAY = 864e5, now = Date.now(), LIB = window.LIB;
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const hoyMenos = n => { const h = new Date(); return ymd(new Date(h.getFullYear(), h.getMonth(), h.getDate() - n)); };
  const T = [];
  for (let i = 0; i < 60; i++) {
    const al = 'Disco ' + Math.floor(i / 5);
    T.push({ p: 'f/' + al + '/' + i + '.mp3', s: 1e6, m: now - 400 * DAY, t: 'Tema ' + i, a: 'Artista ' + Math.floor(i / 10), aa: 'Artista ' + Math.floor(i / 10), al, n: i % 5 + 1, dn: 1, d: 200, k: 'k' + Math.floor(i / 5), q: { c: 'MP3', kb: 320 }, ov: 2, cm: 3 });
  }
  const lossless = o.lossless || [0, 1, 2, 3, 4, 5, 6, 7];
  for (const i of lossless) T[i].q = { c: 'FLAC', l: 1, b: 16, sr: 44100 };
  if (!o.pocasAltas) { T[8].q = { c: 'FLAC', l: 1, b: 24, sr: 96000 }; T[9].q = { c: 'FLAC', l: 1, b: 24, sr: 192000 }; T[10].q = { c: 'ALAC', l: 1, b: 24, sr: 48000 }; }
  // fechas del archivo (Recién agregadas = últimos 90 días)
  const dias = o.pocasNuevas ? { 12: 1, 13: 30, 14: 89, 15: 91 } : { 12: 1, 13: 30, 14: 60, 15: 89, 16: 91, 17: 200, 19: 2 };
  for (const [i, d] of Object.entries(dias)) T[i].m = now - d * DAY;
  // escuchas: st[p] = {n,last}; inf.p[día][p] = escuchas ese día
  const st = {}, p = {}, add = (i, n, last) => { st[T[i].p] = { n, s: n * 100, first: now - 500 * DAY, ...(last === undefined ? {} : { last }) }; };
  const pl = (i, dia, c) => { (p[dia] = p[dia] || {})[T[i].p] = c; };
  add(20, 5, now - 1 * DAY); add(21, 4, now - 1 * DAY); add(22, 2, now - 1 * DAY); add(23, 1, now - 10 * DAY); add(24, 1, now - 20 * DAY); add(25, 1, now - 29 * DAY);
  add(26, 1, now - 30.5 * DAY); add(27, 1, now - 31 * DAY);
  if (!o.sinDia) {
    pl(20, hoyMenos(0), 5); pl(21, hoyMenos(1), 3); pl(21, hoyMenos(29), 1); pl(22, hoyMenos(29), 2); pl(23, hoyMenos(10), 1); pl(24, hoyMenos(20), 1); pl(25, hoyMenos(29), 1);
    pl(26, hoyMenos(30), 1); pl(27, hoyMenos(31), 1);
  }
  // Olvidadas: n>=3 y más de 60 días
  add(30, 3, now - 61 * DAY); add(31, 3, now - 59 * DAY); add(32, 2, now - 90 * DAY); add(33, 10, now - 100 * DAY); add(34, 3, now - 61 * DAY); add(35, 4, now - 200 * DAY); add(36, 5, now - 365 * DAY); add(37, 3);
  add(40, 0, now - 3 * DAY);   // entrada con n=0: cuenta como nunca escuchada
  localStorage.setItem('musica.escuchas', JSON.stringify({ v: 1, t: st, d: {}, h: Array(24).fill(0) }));
  localStorage.setItem('musica.v2.escuchasInfo', JSON.stringify({ v: 1, s: {}, d: {}, p }));
  LIB.tracks = T; LIB.covers.clear();
  const cols = ['#e63946', '#f4a261', '#2a9d8f', '#457b9d', '#9b5de5', '#f15bb5', '#00bbf9', '#80b918', '#ffbe0b', '#8338ec', '#fb5607', '#06d6a0'];
  return Promise.all(cols.map((c, j) => new Promise(r => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, c); g.addColorStop(1, '#111'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff8'; x.font = '28px sans-serif'; x.fillText(j, 18, 42); cv.toBlob(b => { LIB.covers.set('k' + j, b); r(); }); })))
    .then(() => { window.libRebuild(); return T.map(t => t.p); });
}
const leer = () => ({ lists: ALB.filter(a => a.smart).map(a => ({ k: a.k, n: a.n, sub: a.sub, ps: a.tr.map(t => t.p), cks: (a.cks || []).length })) });

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = [], res = [];
  const ok = (m, c) => res.push([m, !!c]);
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await page.waitForTimeout(800); await page.mouse.click(206, 300); await page.waitForTimeout(700); await page.mouse.click(206, 300);   // dos toques abren el inicio
  await page.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await page.waitForTimeout(600);
  const ids = i => (i || []);
  const setEq = (a, b) => a.length === b.length && a.every(x => b.includes(x));

  // ---- Escenario 1: con datos por día ----
  const P = await page.evaluate(monta, {}); const pp = idx => idx.map(i => P[i]);
  let { lists } = await page.evaluate(leer); const L = k => lists.find(x => x.k === 'smart:' + k);
  const pcs = (...a) => a.flatMap(x => Array.isArray(x) ? x : [x]);
  const rng = (a, z) => Array.from({ length: z - a + 1 }, (_, i) => a + i);
  ok('En repetición: exactamente t20..t25 (hoy-29 dentro; hoy-30 y hoy-31 fuera)', L('repeticion') && setEq(L('repeticion').ps, pp(rng(20, 25))));
  ok('En repetición ordenada por escuchas de 30 días: t20(5), t21(4), t22(2)', L('repeticion') && L('repeticion').ps.slice(0, 3).join() === pp([20, 21, 22]).join());
  ok('En repetición no es aproximada con datos por día', L('repeticion') && !/aprox/.test(L('repeticion').sub));
  ok('Olvidadas: t30,t33,t34,t35,t36 (61 días sí, 59 no, n=2 no, sin last no)', L('olvidadas') && setEq(L('olvidadas').ps, pp([30, 33, 34, 35, 36])));
  const nunca = P.filter((p, i) => ![20, 21, 22, 23, 24, 25, 26, 27, 30, 31, 32, 33, 34, 35, 36, 37].includes(i));
  ok('Nunca escuchadas: todas las de n=0 (incluye la de n=0 con entrada) = ' + nunca.length, L('nunca') && setEq(L('nunca').ps, nunca) && L('nunca').ps.includes(P[40]));
  ok('Nunca escuchadas no incluye n=3 ni n=1', L('nunca') && !L('nunca').ps.includes(P[31]) && !L('nunca').ps.includes(P[23]));
  ok('Recién agregadas: t12,t13,t14,t15,t19 (89 días sí, 91 no)', L('nuevas') && setEq(L('nuevas').ps, pp([12, 13, 14, 15, 19])));
  ok('Recién agregadas, la más nueva primero (t12 antes que t19 antes que t13)', L('nuevas') && L('nuevas').ps.slice(0, 3).join() === pp([12, 19, 13]).join());
  const altas = rng(0, 10);
  ok('Alta calidad: exactamente t0..t10 (FLAC/ALAC/Hi-Res), sin los MP3', L('alta') && setEq(L('alta').ps, pp(altas)));
  ok('Alta calidad ordenada: 24/192, 24/96, 24/48 primero', L('alta') && L('alta').ps.slice(0, 3).join() === pp([9, 8, 10]).join());
  ok('Olvidadas y Redescubre no comparten canciones', (() => { const a = new Set(L('redescubre').ps); return !L('olvidadas').ps.some(x => a.has(x)); })());
  ok('Se conservan Flow, Redescubre, Historial, Tu top y Descubrir', ['flow', 'redescubre', 'historial', 'top', 'descubrir'].every(k => L(k)));
  ok('Cada lista nueva tiene sub y al menos 5 canciones', ['repeticion', 'nuevas', 'olvidadas', 'nunca', 'alta'].every(k => L(k).sub && L(k).ps.length >= 5));
  ok('No hay listas por década ni género (no hay datos fiables)', !L('decada') && !L('genero'));
  const total = lists.length;

  // ---- Vista Listas ----
  await page.evaluate(() => { const j = ALB.findIndex(a => a.lib); setI(j); openSheet(j); });
  await page.waitForTimeout(900);
  await page.click('#tl [data-orda="lis"]'); await page.waitForTimeout(900);
  const v = await page.evaluate(() => {
    const m = [...document.querySelectorAll('#tl .lm')].filter(x => ALB[x.dataset.lst] && ALB[x.dataset.lst].smart);   // sin «Nueva playlist» ni las tuyas (mejoras.test.js)
    return { n: m.length, nombres: m.map(x => x.querySelector('b').textContent), q: m.map(x => x.querySelectorAll('.lc.q i').length), h: Math.min(...m.map(x => x.getBoundingClientRect().height)), w: Math.min(...m.map(x => x.getBoundingClientRect().width)),
      delays: m.slice(0, 4).map(x => getComputedStyle(x).animationDelay), anim: getComputedStyle(m[0]).animationName, ease: getComputedStyle(m[0]).animationTimingFunction.slice(0, 12), seg: [...document.querySelectorAll('#tl .seg.ord button')].map(x => x.textContent + (x.classList.contains('on') ? '*' : '')),
      sub: getComputedStyle(m[0].querySelector('span:not(.lc)')).color, pers: localStorage.getItem('msh.v2.ordenA'), vieja: localStorage.getItem('msh.ordenA') };
  });
  ok('Selector con 5 vistas, Listas activa: ' + v.seg.join('|'), v.seg.length === 5 && v.seg[3] === 'Listas*');
  ok(`Un mosaico por lista (${v.n} = ${total})`, v.n === total);
  ok('Mosaicos 2×2 con 4 portadas cuando hay: ' + v.q.join(','), v.q.some(x => x === 4));
  ok('Cada mosaico mide ≥44 px (alto mín ' + Math.round(v.h) + ', ancho mín ' + Math.round(v.w) + ')', v.h >= 44 && v.w >= 44);
  ok('Cascada: retardos ' + v.delays.join(' '), v.delays.join() === '0s,0.035s,0.07s,0.105s');
  ok('Animación lmIn con resorte linear()', v.anim === 'lmIn' && /linear\(/.test(v.ease));
  ok('Elección guardada en msh.v2.ordenA, la clave vieja no se toca (' + v.pers + '/' + v.vieja + ')', v.pers === 'lis' && v.vieja === null);
  await page.screenshot({ path: path.join(SHOTS, 'vista-listas.png') });
  // quedan solo transform/opacity en la animación
  const props = await page.evaluate(() => [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (e) { return []; } }).filter(r => r.name === 'lmIn').map(r => [...r.cssRules].map(k => [...k.style].join(',')).join('|')));
  ok('El keyframe solo anima opacity y transform: ' + props.join(), props.length === 1 && /^opacity,transform\|opacity,transform$/.test(props[0]));
  // reduced motion
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rm = await page.evaluate(() => getComputedStyle(document.querySelector('#tl .lm')).animationName);
  ok('Con prefers-reduced-motion no hay animación (' + rm + ')', rm === 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // tocar un mosaico: vibra 5 ms, cierra la hoja y salta a la lista
  const aoc = await page.evaluate(() => { window.__h = []; MOV.hap = ms => window.__h.push(ms); });
  for (const k of ['olvidadas', 'alta', 'nuevas']) {
    await page.evaluate(() => { const j = ALB.findIndex(a => a.lib); setI(j); openSheet(j); }); await page.waitForTimeout(450);
    await page.click('#tl [data-orda="lis"]'); await page.waitForTimeout(300);
    const idx = await page.evaluate(k => ALB.findIndex(a => a.k === 'smart:' + k), k);
    await page.click(`#tl .lm[data-lst="${idx}"]`); await page.waitForTimeout(700);
    const r = await page.evaluate(() => ({ k: ALB[I].k, on: document.getElementById('sheet').classList.contains('on'), h: window.__h.slice() }));
    ok(`Tocar «${k}» abre esa lista (I → ${r.k}), cierra la hoja y vibra 5`, r.k === 'smart:' + k && !r.on && r.h[r.h.length - 1] === 5);
  }
  // lista abierta: la hoja de canciones muestra exactamente las de la lista
  const abre = await page.evaluate(() => { const j = ALB.findIndex(a => a.k === 'smart:olvidadas'); setI(j); openSheet(j); return j; });
  await page.waitForTimeout(700);
  const filas = await page.evaluate(() => [...document.querySelectorAll('#tl .tr')].map(r => r.dataset.id));
  ok('La hoja de «Olvidadas» tiene sus 5 canciones (' + filas.length + ')', filas.length === 5 && setEq(filas.map(x => x.slice(2)), pp([30, 33, 34, 35, 36])));
  await page.screenshot({ path: path.join(SHOTS, 'lista-abierta.png') });
  await page.evaluate(() => closeSheet());

  // ---- Escenario 2: sin conteo por día → aproximación honesta ----
  const P2 = await page.evaluate(monta, { sinDia: 1 }); ({ lists } = await page.evaluate(leer));
  const r2 = lists.find(x => x.k === 'smart:repeticion');
  ok('Sin datos por día: En repetición aproximada (t20..t25 por last<30 d) y lo dice', r2 && /aprox/.test(r2.sub) && setEq(r2.ps, rng(20, 25).map(i => P2[i])));

  // ---- Escenario 3: <5 canciones ⇒ no aparece ----
  await page.evaluate(monta, { lossless: [0, 1, 2, 3], pocasAltas: 1, pocasNuevas: 1 }); ({ lists } = await page.evaluate(leer));
  ok('Con 4 de alta calidad y 4 recientes no salen esas listas', !lists.some(x => x.k === 'smart:alta' || x.k === 'smart:nuevas'));
  // sin escuchas ni nada: solo Flow/Redescubre/Nunca (todas n=0) y Descubrir
  await page.evaluate(() => { localStorage.removeItem('musica.escuchas'); localStorage.removeItem('musica.v2.escuchasInfo'); window.libRebuild(); }); ({ lists } = await page.evaluate(leer));
  ok('Sin escuchas: no hay En repetición, Olvidadas, Tu top ni Historial', !lists.some(x => ['repeticion', 'olvidadas', 'top', 'historial'].includes(x.k.slice(6))));
  ok('Sin escuchas: Nunca escuchadas = las 60', (lists.find(x => x.k === 'smart:nunca') || { ps: [] }).ps.length === 60);

  ok('sin errores de JS ' + errs.join(' | '), !errs.length);
  for (const [m, c] of res) console.log((c ? '✓ ' : '✗ ') + m);
  process.exitCode = res.every(x => x[1]) ? 0 : 1;
  await b.close(); srv.close();
})();
