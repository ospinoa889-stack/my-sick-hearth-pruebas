// Carrusel 3D del inicio: inercia, resorte, extremos, toques, hoja, virtualización y niveles de efectos.
// Uso: node tests/carrusel.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube|cdnjs/i;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// biblioteca falsa: n álbumes con carátula dibujada (1 de cada 9 sin carátula)
const fakeLib = (p, n) => p.evaluate(async n => {
  const tracks = [], A = ['Duki', 'Bad Bunny', 'Playboi Carti', 'Nirvana', 'Rosalía', 'Daft Punk', 'Radiohead'];
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < n; i++) {
    const aa = A[i % A.length], al = 'Disco ' + (i + 1), k = 'a|' + norm(aa) + '|' + norm(al);
    for (let j = 0; j < 3 + i % 5; j++) tracks.push({ p: `M/${aa}/${al}/${j + 1}.mp3`, s: 9, m: 1, t: 'Tema ' + (j + 1), a: aa, aa, al, n: j + 1, dn: 0, d: 120 + j, k, q: null, cm: 3, ov: 2 });
    if (i % 9 !== 8) { const c = new OffscreenCanvas(96, 96), g = c.getContext('2d'); g.fillStyle = `hsl(${i * 47 % 360} 80% 50%)`; g.fillRect(0, 0, 96, 96); g.fillStyle = `hsl(${(i * 47 + 150) % 360} 80% 60%)`; g.fillRect(20, 20, 40, 40);
      LIB.covers.set(k, await c.convertToBlob({ type: 'image/jpeg' })) }
  }
  LIB.tracks = tracks; libRebuild(); return ALB.length;
}, n);

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };

  for (const efx of ['equi', 'cine', 'ligero']) {
    console.log(`\n— nivel ${efx}`);
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.addInitScript(v => { localStorage.setItem('musica.v2.efectos', v); window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true }; }, efx);
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errs.push(m.text()); });
    // cada toque lleva su hora (como en el celular): el navegador sin pantalla entrega los eventos con 30–50 ms de retraso
    // y sin la hora la velocidad medida sería falsa. ts en segundos de época.
    const touch = (type, x, y, ts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], timestamp: ts ?? Date.now() / 1000 });
    const drag = async (x1, y1, x2, y2, steps, dt) => { const T = Date.now() / 1000; await touch('touchStart', x1, y1, T);
      for (let i = 1; i <= steps; i++) { await sleep(Math.min(dt, 20)); await touch('touchMove', x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, T + i * dt / 1000); }
      await touch('touchEnd', 0, 0, T + (steps * dt + 4) / 1000); };
    const tap = async (x, y) => { const T = Date.now() / 1000; await touch('touchStart', x, y, T); await sleep(40); await touch('touchEnd', 0, 0, T + .06); };
    const st = () => p.evaluate(() => ({ I, pos: CAR.pos, anim: CAR.anim, n: ALB.length, sheet: sheet.classList.contains('on'), openA, cy: CAR.cy, cw: CAR.cw, step: CAR.step }));
    const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(60); if (!(await st()).anim) return; } };
    await p.goto(base); await sleep(900);
    await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 });
    await sleep(800);
    const n = await fakeLib(p, 44); await sleep(300);
    ok(`biblioteca falsa: ${n} tarjetas (≥ 40)`, n >= 40);
    ok(`nivel activo ${efx}`, await p.evaluate(v => window.__efx() === v && CAR.flat === (v === 'ligero'), efx));
    const mid = await p.evaluate(() => { const j = ALB.findIndex(a => a.real) + 12; setI(j, true); return j; }); await sleep(400);
    let s0 = await st(); const cy = s0.cy;

    // 1) golpe rápido y corto: avanza varias tarjetas por inercia y se asienta en una entera
    await p.evaluate(() => { window.__vib.length = 0 });
    await drag(330, cy, 200, cy, 5, 10); await settle();
    let s1 = await st(), vib = await p.evaluate(() => window.__vib.length);
    ok(`golpe rápido 130 px: ${s0.I} → ${s1.I} (avanza ≥ 3) y queda en tarjeta entera (pos ${s1.pos})`, s1.I - s0.I >= 3 && s1.pos === s1.I);
    ok(`muescas: ${vib} vibraciones al pasar portadas`, vib >= 2);

    // 1b) golpe suave (50 px en 80 ms): pasa exactamente una
    s0 = s1; await drag(300, cy, 250, cy, 5, 16); await settle(); s1 = await st();
    ok(`golpe suave 50 px: ${s0.I} → ${s1.I} (avanza 1)`, s1.I === s0.I + 1 && s1.pos === s1.I);

    // 2) lento y corto (60 px en ~600 ms): vuelve; lento más largo (0,7 tarjeta): avanza una
    s0 = s1; await drag(300, cy, 240, cy, 12, 50); await settle(); s1 = await st();
    ok(`arrastre lento corto 60 px: ${s0.I} → ${s1.I} (vuelve)`, s1.I === s0.I && s1.pos === s1.I);
    const lng = Math.round(s0.step * .7); await drag(330, cy, 330 - lng, cy, 14, 50); await settle(); s1 = await st();
    ok(`arrastre lento de ${lng} px: ${s0.I} → ${s1.I} (avanza 1)`, s1.I === s0.I + 1);

    // 3) interrumpible: tocar durante la inercia la atrapa (no abre la hoja y se queda entre el inicio y el destino lejano)
    s0 = await st(); await drag(360, cy, 140, cy, 4, 8); await sleep(110);
    const vuelo = await st(); await tap(206, cy - 20); await settle(); s1 = await st();
    ok(`atrapar en vuelo: iba a ${vuelo.I}, quedó en ${s1.I} (desde ${s0.I}), sin abrir la hoja`, !s1.sheet && s1.I > s0.I && s1.I < vuelo.I && s1.pos === s1.I);

    // 4) extremos: resistencia elástica y sin salirse
    await p.evaluate(() => setI(0, true)); await sleep(200);
    let T = Date.now() / 1000; await touch('touchStart', 60, cy, T); for (let i = 1; i <= 15; i++) { await sleep(16); await touch('touchMove', 60 + i * 22, cy, T + i * .016); }
    await sleep(120); const over0 = await st(); await touch('touchEnd', 0, 0, T + .4); await settle(); s1 = await st();
    ok(`extremo inicial: arrastre 330 px → pos ${over0.pos.toFixed(3)} (entre −0,6 y 0) y vuelve a 0`, over0.pos < 0 && over0.pos > -0.6 && s1.I === 0 && s1.pos === 0);
    await p.evaluate(() => setI(ALB.length - 1, true)); await sleep(200);
    await drag(360, cy, 30, cy, 6, 10); await settle(); s1 = await st();
    ok(`extremo final: golpe hacia afuera → queda en la última (${s1.I} de ${s1.n - 1})`, s1.I === s1.n - 1 && s1.pos === s1.n - 1);

    // 5) tocar una portada lateral navega; tocar la del centro abre la hoja
    await p.evaluate(j => setI(j, true), mid); await sleep(300);
    await tap(404, cy); await settle(); s1 = await st();
    ok(`tocar la lateral derecha: ${mid} → ${s1.I}`, s1.I === mid + 1 && !s1.sheet);
    await tap(8, cy); await settle(); s1 = await st();
    ok(`tocar la lateral izquierda: → ${s1.I}`, s1.I === mid && !s1.sheet);
    await sleep(300); await tap(206, cy); await sleep(500); s1 = await st();
    ok(`tocar la del centro abre su hoja (openA ${s1.openA}, I ${s1.I})`, s1.sheet && s1.openA === s1.I);
    await p.evaluate(() => closeSheet()); await sleep(700);

    // 6) deslizar hacia arriba abre la hoja
    await drag(206, cy + 60, 206, cy - 90, 6, 16); await sleep(500); s1 = await st();
    ok('deslizar arriba abre la hoja', s1.sheet && s1.openA === s1.I);
    await p.evaluate(() => closeSheet()); await sleep(700);

    // 7) se dibujan las tarjetas a ±4,6 (las de más de ±3 casi transparentes, precargadas fuera de pantalla); las demás fuera del render
    const vis = await p.evaluate(() => { const ch = [...rail.children], on = ch.map((e, k) => [k, getComputedStyle(e).display !== 'none']).filter(x => x[1]).map(x => x[0]);
      const lejos = on.filter(k => Math.abs(k - CAR.pos) > 3.05).map(k => +getComputedStyle(ch[k].firstElementChild).opacity); return { on, pos: CAR.pos, total: ch.length, lejos }; });
    ok(`visibles ${vis.on.length} de ${vis.total}: [${vis.on.join(',')}] alrededor de ${vis.pos}`, vis.on.length <= 10 && vis.on.every(k => Math.abs(k - vis.pos) <= 4.65));
    ok(`las precargadas (más de ±3) no se ven: opacidades [${vis.lejos.join(',')}]`, vis.lejos.length > 0 && vis.lejos.every(o => o <= .01));

    // 8) teclado
    s0 = await st(); await p.keyboard.press('ArrowRight'); await settle(); s1 = await st();
    ok(`flecha derecha: ${s0.I} → ${s1.I}`, s1.I === s0.I + 1);

    // 9) la tarjeta de Favoritas y Tu música siguen funcionando (conteo .cn y botones)
    const fav = await p.evaluate(() => { const c = rail.querySelectorAll('.al')[ALB.length - 1]; return !!(c && c.querySelector('.cn')); });
    ok('Favoritas conserva su conteo (.cn) como última tarjeta', fav);
    const lib = await p.evaluate(() => { const j = ALB.findIndex(a => a.lib); setI(j, true); const e = rail.children[j]; return !!(e && e.classList.contains('cur') && e.querySelector('.libmsg')); });
    ok('Tu música en el centro con su mensaje', lib);

    ok(`sin errores de JS ${errs.slice(0, 3).join(' | ')}`, !errs.length);
    await ctx.close();
  }

  // reproductor precalentado en reposo: queda congelado (sin cuadros) y al tocar una canción suena y vuelve a dibujar a su tamaño
  {
    console.log('\n— reproductor precalentado');
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => localStorage.setItem('musica.v2.efectos', 'equi'));
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message || String(e)));
    p.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errs.push(m.text()); });
    await p.goto(base); await sleep(800); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 });
    await fakeLib(p, 12);
    const frio = await p.waitForFunction(() => document.getElementById('player').classList.contains('frio'), null, { timeout: 20000 }).then(() => true, () => false);
    const cuadros = () => p.evaluate(() => new Promise(r => { const w = document.querySelector('#player iframe').contentWindow; let n = 0; const t0 = performance.now();
      const f = () => { n++; if (performance.now() - t0 < 600) w.requestAnimationFrame(f); }; w.requestAnimationFrame(f); setTimeout(() => r(n), 800); }));
    const n0 = frio ? await cuadros() : -1;
    ok(`precalentado y congelado en reposo (cuadros del reproductor oculto en 0,6 s: ${n0})`, frio && n0 === 0);
    await p.evaluate(async () => { const bl = await (await fetch('tests/fixtures/prueba1.mp3')).blob(), t = LIB.tracks[0];
      LIB.files = new Map([[t.p, new File([bl], 'prueba1.mp3', { type: 'audio/mpeg' })]]);
      await libPlay([{ id: 'f:' + t.p, p: t.p, t: t.t, a: t.a, al: t.al, d: 5 }], 'f:' + t.p); });
    // espera a que avance el audio (con el contenedor cargado, un sleep fijo a veces se quedaba corto: t 0,00 s)
    await p.waitForFunction(() => { const w = document.querySelector('#player iframe').contentWindow, a = w && w.document.getElementById('audio');
      return !!a && a.currentTime > .5; }, null, { timeout: 12000, polling: 200 }).catch(() => {});
    await sleep(400);
    const r = await p.evaluate(() => { const w = document.querySelector('#player iframe').contentWindow, a = w.document.getElementById('audio');
      return { frio: document.getElementById('player').classList.contains('frio'), on: document.getElementById('player').classList.contains('on'), suena: !!a && !a.paused, t: a ? a.currentTime : 0, w: w.innerWidth, h: w.innerHeight }; });
    const n1 = await cuadros();
    ok(`al tocar una canción se descongela, abre y suena (suena ${r.suena}, t ${r.t.toFixed(2)} s, ${r.w}×${r.h}, cuadros en 0,6 s ${n1})`, !r.frio && r.on && r.suena && r.t > .5 && r.w === 412 && r.h === 915 && n1 > 10);
    ok(`sin errores de JS ${errs.slice(0, 3).join(' | ')}`, !errs.length);
    await ctx.close();
  }

  // movimiento reducido: sin animación de recorrido (cambio inmediato por fundido)
  {
    console.log('\n— movimiento reducido');
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, reducedMotion: 'reduce', isMobile: true, hasTouch: true });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message || String(e)));
    p.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errs.push(m.text()); });
    await p.goto(base); await sleep(800); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(500);
    await fakeLib(p, 20);
    const r = await p.evaluate(() => { setI(3, true); setI(8); return { pos: CAR.pos, anim: CAR.anim }; });
    ok(`setI con movimiento reducido llega sin recorrido (pos ${r.pos}, anim ${r.anim})`, r.pos === 8 && !r.anim);
    ok(`sin errores de JS ${errs.slice(0, 3).join(' | ')}`, !errs.length);
    await ctx.close();
  }
  await b.close(); srv.close();
  const fails = res.filter(x => !x[1]).length;
  console.log(`\n${res.length - fails}/${res.length} OK`); process.exitCode = fails ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2); });
