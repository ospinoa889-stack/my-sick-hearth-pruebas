// Vista del inicio (ronda 7):
//  - botón plano/3D al lado de la brújula: cambia las portadas con una transición (no de golpe), se guarda (musica.v2.carrusel) y
//    al volver a abrir la app sigue como lo dejaste; al final de la transición las tarjetas quedan exactamente en su lugar
//  - ola de la barra de abajo: con música, una ola de los colores del disco corre de lado por la parte de abajo; en el coro es más
//    alta, más rápida y más visible que en la parte suave; cambia en calma (sin saltos); el título de la barra sigue en su lugar;
//    en pausa, con el reproductor abierto o la barra escondida se apaga, se queda quieta y deja de leer
//  - sin saltos al abrir: si las barras del sistema aparecen y se van en menos de medio segundo, las portadas no se mueven; si se
//    quedan, las portadas se deslizan a su nuevo centro (no saltan)
//  - pantalla completa tras el panel de notificaciones: Android la suelta (barras a la vista, la de arriba blanca); al siguiente toque
//    (en el inicio o en el reproductor) vuelve, también si la app es de pantalla completa de fábrica o Chrome cree que sigue en ella.
//    Sin barras no se pide nada; con el teclado abierto o en el navegador normal tampoco. (Se simula: Chromium sin pantalla no tiene
//    barras del sistema; la API de pantalla completa y el modo de la app se reemplazan por versiones que anotan lo que se pide.)
// Uso: node tests/vista.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };
// canción de prueba con partes: verso (0-10 s), parte suave (10-15 s), coro fuerte (15-30 s); bombo cada medio segundo
function ritmo() {
  const sr = 22050, dur = 30, n = sr * dur, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) { const t = i / sr, bt = t % .5, quiet = t > 10 && t < 15, ch = t >= 15;
    let v = .55 * Math.exp(-bt * 9) * Math.sin(2 * Math.PI * (55 + 60 * Math.exp(-bt * 30)) * bt) + (quiet ? .06 : ch ? .3 : .16) * Math.sin(2 * Math.PI * 110 * t) * (.6 + .4 * Math.sin(2 * Math.PI * .25 * t)) + (ch ? .12 : .05) * Math.sin(2 * Math.PI * 440 * t + Math.sin(2 * Math.PI * 3 * t));
    if (quiet) v *= .35; b.writeInt16LE(Math.max(-32767, Math.min(32767, v * 26000 | 0)), 44 + i * 2) }
  return b;
}

(async () => {
  const WAV = ritmo();
  const srv = http.createServer((q, r) => { if (q.url === '/ritmo.wav') { r.writeHead(200, { 'Content-Type': 'audio/wav' }); return r.end(WAV); }
    const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('musica.v2.efectos', 'equi') } catch (e) {} });
  const errs = [];
  const abrir = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message || String(e)));
    await p.goto(base); await sleep(900); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(600);
    await p.evaluate(async () => { const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(), tracks = [];
      for (let i = 0; i < 8; i++) { const aa = 'Artista ' + i, al = 'Álbum ' + i, k = 'a|' + norm(aa) + '|' + norm(al); for (let j = 0; j < 4; j++) tracks.push({ p: `V/${i}/${j + 1}.wav`, s: 9, m: 1, t: 'Pista ' + (j + 1) + ' de ' + al, a: aa, aa, al, n: j + 1, dn: 0, d: 30, k, q: null, cm: 3, ov: 2 }) }
      LIB.tracks = tracks; libRebuild(); const f = new File([await (await fetch('/ritmo.wav')).blob()], 'ritmo.wav', { type: 'audio/wav' }); LIB.files = new Map(tracks.map(t => [t.p, f])) });
    await p.evaluate(() => setI(3, true)); await sleep(500); return p };
  const p = await abrir();
  const tr = () => p.evaluate(() => document.querySelectorAll('#rail .al')[4].firstElementChild.style.transform);

  // ---- plano / 3D ----
  const g = await p.evaluate(() => { const v = document.getElementById('vistaGo').getBoundingClientRect(), r = document.getElementById('recGo'), q = r.getBoundingClientRect();
    return { v: [v.x, v.y, v.width], r: r.hidden ? null : [q.x, q.y], flat: CAR.flat, lbl: document.getElementById('vistaGo').getAttribute('aria-label') } });
  ok(`el botón está arriba, al lado de la brújula (x ${g.v[0]}, brújula ${g.r ? g.r[0] : 'escondida'})`, g.v[2] >= 40 && g.v[1] < 80 && (!g.r || (g.r[1] === g.v[1] && Math.abs(g.r[0] - g.v[0] - 45) < 2)));
  const t3 = await tr();
  ok('empieza en 3D (con Equilibrado) y lo dice', !g.flat && /rotateY/.test(t3) && /planas/.test(g.lbl));
  await p.tap('#vistaGo'); await sleep(110);
  const mid = await p.evaluate(() => ({ fm: CAR.fm, t: document.querySelectorAll('#rail .al')[4].firstElementChild.style.transform }));
  ok(`cambia con una transición: a los 110 ms va a medio camino (${mid.fm.toFixed(2)})`, mid.fm > .1 && mid.fm < .9 && /rotateY/.test(mid.t) && /scale/.test(mid.t));
  await sleep(800); const tp = await tr();
  ok(`al final quedan planas y de frente (${tp})`, /^translate3d\([\d.]+px, 0px, 0px\) scale\(0\.88\)$/.test(tp) && await p.evaluate(() => CAR.fm === 1 && !CAR.fmA && document.getElementById('vistaGo').classList.contains('pl')));
  ok('se guarda: musica.v2.carrusel = plano', await p.evaluate(() => localStorage.getItem('musica.v2.carrusel') === 'plano'));
  const p2 = await abrir();
  ok('al volver a abrir la app sigue plana (sin transición)', await p2.evaluate(() => CAR.flat && CAR.fm === 1 && document.getElementById('vistaGo').classList.contains('pl') && !/rotateY/.test(document.querySelectorAll('#rail .al')[4].firstElementChild.style.transform)));
  await p2.close();
  await p.tap('#vistaGo'); await sleep(900);
  ok('otra vez el botón: vuelve exacto al 3D', (await tr()) === t3 && await p.evaluate(() => localStorage.getItem('musica.v2.carrusel') === '3d'));
  const sw = await p.evaluate(async () => { const d = CAR.step; CAR.flat || vistaSet(true); await new Promise(r => setTimeout(r, 800)); const f = CAR.step; vistaSet(false); await new Promise(r => setTimeout(r, 800)); return [d, f, CAR.step] });
  ok(`deslizar sigue al dedo en las dos vistas (px por tarjeta: 3D ${sw[0].toFixed(0)}, plano ${sw[1].toFixed(0)})`, sw[0] === sw[2] && sw[1] > sw[0]);

  // ---- brillo de la barra de abajo ----
  await p.evaluate(() => { const a = ALB.find(a => a.real && !a.pl && a.tr.length >= 3); return libPlay(a.tr.map(t => ({ id: 'f:' + t.p, p: t.p, t: t.t, a: t.a, al: t.al, d: 30 })), 'f:' + a.tr[0].p) });
  await p.waitForFunction(() => { const f = document.querySelector('#player iframe'), t = f && f.contentWindow.document.getElementById('title'); return t && /^Pista 1/.test(t.textContent) }, null, { timeout: 15000 });
  await sleep(600);
  ok('con el reproductor abierto la barra no brilla (está escondida)', await p.evaluate(() => !document.getElementById('mini').classList.contains('glw') && __glow.GL.t === 0));
  await p.evaluate(() => document.getElementById('pBack').click()); await sleep(400);
  const au = () => p.evaluate(() => document.querySelector('#player iframe').contentWindow.document.getElementById('audio'));
  const seek = t => p.evaluate(t => { document.querySelector('#player iframe').contentWindow.document.getElementById('audio').currentTime = t }, t);
  const muestras = async (ms) => { const o = []; for (let i = 0; i < ms / 100; i++) { await sleep(100); o.push(await p.evaluate(() => +(document.querySelector('#mini .mgl').style.opacity || 0))) } return o };
  await seek(11); const suave = await muestras(3000); await seek(16.5); const coro = await muestras(3000);
  const st = await p.evaluate(() => ({ glw: document.getElementById('mini').classList.contains('glw'), g1: document.querySelector('#mini .mgl').style.getPropertyValue('--g1'), t: __glow.GL.t }));
  ok(`suena: la barra se ilumina con los colores del disco (${st.g1})`, st.glw && st.t && /^hsl\(/.test(st.g1));
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length, fin = a => avg(a.slice(-10));
  ok(`la parte suave brilla menos que el coro (${fin(suave).toFixed(2)} vs ${fin(coro).toFixed(2)})`, fin(coro) > fin(suave) + .05);
  const todo = suave.concat(coro), salto = Math.max(...todo.slice(1).map((x, i) => Math.abs(x - todo[i])));
  ok(`en calma: la capa entre 0,3 y 0,74 (la máscara la deja tenue y sin borde) y sin saltos bruscos (el mayor, ${salto.toFixed(2)} en 0,1 s)`, Math.min(...todo.filter(x => x > 0)) >= .3 && Math.max(...todo) <= .74 && salto < .12);
  const ola = () => p.evaluate(() => ({ sy: +(/scaleY\(([\d.]+)\)/.exec(document.querySelector('#mini .mw').style.transform) || [0, 0])[1], pr: __glow.OLA.map(a => a.playbackRate), run: __glow.OLA.map(a => a.playState),
    x: [...document.querySelectorAll('#mini .mw s')].map(e => new DOMMatrix(getComputedStyle(e).transform).m41) }));
  const o1 = await ola(); await sleep(400); const o2 = await ola();
  ok(`la ola corre de lado (${o1.x.map(v => v.toFixed(0)).join('/')} → ${o2.x.map(v => v.toFixed(0)).join('/')} px)`, o1.run.every(r => r === 'running') && o2.x.every((v, i) => v !== o1.x[i]));
  await seek(11.5); await sleep(2600); const os = await ola(); await seek(17); await sleep(2600); const oc = await ola();
  ok(`en el coro la ola es más alta (${os.sy} → ${oc.sy}) y más rápida (${os.pr[0].toFixed(2)} → ${oc.pr[0].toFixed(2)}) que en la parte suave`, oc.sy > os.sy + .1 && oc.pr[0] > os.pr[0] + .2);
  ok('el título de la barra sigue en su lugar (la ola no lo pisa)', await p.evaluate(() => /^Pista 1/.test(document.querySelector('#mini b').textContent) && [...document.querySelectorAll('#mini .mw s')].every(e => !e.textContent)));
  await p.evaluate(() => document.querySelector('#mini .mp').click()); await sleep(1300);
  ok('en pausa se apaga, la ola se queda quieta y deja de leer', await p.evaluate(() => !document.getElementById('mini').classList.contains('glw') && __glow.GL.t === 0 && +getComputedStyle(document.querySelector('#mini .mgl')).opacity < .05 && __glow.OLA.every(a => a.playState === 'paused')));

  // ---- sin saltos cuando las barras del sistema aparecen y se van ----
  const y = () => p.evaluate(() => Math.round(document.querySelectorAll('#rail .al')[3].firstElementChild.getBoundingClientRect().top));
  const y0 = await y(), ys = [];
  await p.setViewportSize({ width: 412, height: 845 }); for (let i = 0; i < 4; i++) { await sleep(80); ys.push(await y()) }
  await p.setViewportSize({ width: 412, height: 915 }); for (let i = 0; i < 8; i++) { await sleep(100); ys.push(await y()) }
  ok(`barras que aparecen y se van en 0,3 s: las portadas no se mueven (${[...new Set(ys)].join(', ')})`, ys.every(v => v === y0));
  await p.setViewportSize({ width: 412, height: 845 }); const yq = []; for (let i = 0; i < 14; i++) { await sleep(60); yq.push(await y()) }
  const fy = yq[yq.length - 1], medio = yq.filter(v => v !== y0 && v !== fy);
  ok(`barras que se quedan: las portadas se deslizan a su nuevo centro (${y0} → ${fy}, pasando por ${medio.slice(0, 3).join(', ')})`, fy < y0 && medio.length >= 1);


  // ---- pantalla completa después del panel de notificaciones (simulado) ----
  {
    const c2 = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
    await c2.addInitScript(() => {
      try { localStorage.setItem('musica.v2.efectos', 'equi') } catch (e) {}
      const mmo = window.matchMedia.bind(window); window.__dm = 'standalone';
      window.matchMedia = q => { const m = /display-mode:\s*([a-z-]+)/.exec(q); if (m) return { matches: m[1] === window.__dm, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }; return mmo(q) };
      window.__fsLog = []; let fe = null;
      Object.defineProperty(Document.prototype, 'fullscreenElement', { get: () => fe, configurable: true });
      Element.prototype.requestFullscreen = function () { __fsLog.push('pedir'); fe = this; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve() };
      Document.prototype.exitFullscreen = function () { __fsLog.push('salir'); fe = null; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve() };
      window.__fsSuelta = () => { fe = null; document.dispatchEvent(new Event('fullscreenchange')) };   // Chrome la suelta (panel de notificaciones)
      window.__fsMarca = () => { fe = document.documentElement };
      addEventListener('DOMContentLoaded', () => { const m = document.querySelector('meta[name="theme-color"]'); window.__tinta = []; if (m) new MutationObserver(() => __tinta.push(m.content)).observe(m, { attributes: true }) });
    });
    const q = await c2.newPage(); q.on('pageerror', e => errs.push(e.message || String(e)));
    await q.goto(base); await sleep(900); await q.mouse.click(206, 457); await sleep(1100); await q.mouse.click(206, 457);
    await q.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(500);
    const toque = () => q.evaluate(() => { const n = __fsLog.length; document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return new Promise(r => setTimeout(() => r(__fsLog.slice(n)), 60)) });
    const alto = async h => { await q.setViewportSize({ width: 412, height: h }); await sleep(250) };
    ok('app con barras: el primer toque pide pantalla completa (como antes)', await q.evaluate(() => __fsLog[0] === 'pedir'));
    ok('ya en pantalla completa, más toques no piden nada', (await toque()).length === 0);
    await q.evaluate(() => __fsSuelta()); await alto(845);
    ok('bajas el panel: Chrome la suelta y aparecen las barras; el siguiente toque la devuelve', (await toque()).join() === 'pedir');
    await alto(915);
    await q.evaluate(() => { __dm = 'fullscreen'; __fsSuelta() });
    ok('app de pantalla completa de fábrica, sin barras: no se pide nada', (await toque()).length === 0);
    await alto(845);
    ok('… pero si tras el panel quedan las barras a la vista, el toque la devuelve', (await toque()).join() === 'pedir');
    ok('mientras las barras se ven, se le recuerda a Chrome que la de arriba es negra', await q.evaluate(() => __tinta.includes('#010101') && document.querySelector('meta[name="theme-color"]').content === '#000000'));
    await q.evaluate(() => __fsMarca());
    ok('si Chrome cree que sigue en pantalla completa pero se ven las barras: sale y la pide otra vez', (await toque()).join() === 'salir,pedir');
    await q.evaluate(() => { __fsSuelta(); const i = document.createElement('input'); i.id = 'tecla'; document.body.appendChild(i); i.focus() });
    ok('con el teclado abierto no se toca nada', (await toque()).length === 0);
    await q.evaluate(() => { const i = document.getElementById('tecla'); i.blur(); i.remove() });
    await q.evaluate(() => window.libWarm && libWarm()); await q.waitForFunction(() => { const f = document.querySelector('#player iframe'); return f && f.contentWindow && f.contentWindow.document.getElementById('title') }, null, { timeout: 15000 }); await sleep(800);
    const n0 = await q.evaluate(() => __fsLog.length);
    await q.evaluate(() => document.querySelector('#player iframe').contentWindow.eval("parent.postMessage({ type: 'msh-tap' }, '*')")); await sleep(200);
    ok('un toque dentro del reproductor también la devuelve', (await q.evaluate(n => __fsLog.slice(n), n0)).join() === 'pedir');
    await q.evaluate(() => { __dm = 'browser'; __fsSuelta() });
    ok('en el navegador normal no se pide nada', (await toque()).length === 0);
    await c2.close();
  }
  ok('sin errores de JavaScript ' + errs.join(' | '), !errs.length);
  await b.close(); srv.close();
  const mal = res.filter(r => !r[1]).length;
  console.log(mal ? `${mal} mal de ${res.length}` : `${res.length}/${res.length} OK`); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
