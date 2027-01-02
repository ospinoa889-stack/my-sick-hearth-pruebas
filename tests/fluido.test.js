// Fluidez (ronda 11) y el toque del corazón. Uso: node tests/fluido.test.js
//  - tocar el corazón no abre la tarjeta que está detrás; con el inicio ya visible, la tarjeta sí responde
//  - las fotos de muestra van como blob (no como texto de 100 mil letras en el estilo)
//  - con una hoja abierta las partículas del inicio no dibujan; al cerrarla vuelven
//  - jalar la tarjeta hacia arriba y soltarla sigue rebotando; quieta no lleva transición
//  - rearmar la biblioteca conserva la dirección de las carátulas que no cambiaron
const { abrir, sleep } = require('./_app');
(async () => {
  const A = await abrir(), ok = A.ok, c = await A.ctx(), q = await c.newPage(); q.on('pageerror', e => A.errs.push(e.message));
  const puerto = await A.pagina(await A.ctx()), url = puerto.url();
  await q.goto(url); await sleep(1000);
  for (let i = 0; i < 4; i++) { await q.touchscreen.tap(206, 457); await sleep(i ? 420 : 1100); }
  await q.waitForFunction(() => document.getElementById('home').classList.contains('on')); await sleep(150); await q.touchscreen.tap(206, 400); await sleep(700);
  ok('tocar el corazón varias veces no abre la primera tarjeta', await q.evaluate(() => !document.getElementById('sheet').classList.contains('on') && !document.querySelector('.fly')));
  await q.touchscreen.tap(206, 400); await sleep(700);
  ok('con el inicio a la vista, tocarla sí la abre', await q.evaluate(() => document.getElementById('sheet').classList.contains('on')));
  const p = puerto;
  ok('fotos como blob', await p.evaluate(() => Object.values(IMG).every(u => u.startsWith('blob:')) && getComputedStyle(document.querySelector('.ph-yankee')).getPropertyValue('--ph').length < 200));
  const pinta = () => p.evaluate(async () => { const g = PT.g, o = g.clearRect; let n = 0; g.clearRect = function (...a) { n++; return o.apply(this, a) }; await new Promise(r => setTimeout(r, 700)); delete g.clearRect; return n; });
  const a = await pinta(); await p.evaluate(() => openSheet(0)); await sleep(900); const b = await pinta(); await p.evaluate(() => closeSheet()); await sleep(500); const d = await pinta();
  ok('partículas: vivas, quietas con la hoja abierta y vivas al cerrar', a > 5 && b === 0 && d > 5, [a, b, d]);
  const t = () => p.evaluate(() => getComputedStyle(document.querySelector('.al.cur .card')).transitionProperty + ' ' + getComputedStyle(document.querySelector('.al.cur .card')).transitionDuration);
  const t0 = await t(); await p.mouse.move(206, 380); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(206, 380 - i * 4); await sleep(25); } await sleep(150);
  const alza = await p.evaluate(() => getComputedStyle(document.querySelector('.al.cur .card')).translate); await p.mouse.up(); await sleep(60); const t1 = await t(); await sleep(900);
  ok('al jalarla sube y al soltarla vuelve con resorte', /0s$/.test(t0) && /-\d/.test(alza) && /translate 0\.46s/.test(t1) && /0s$/.test(await t()), [t0, alza, t1]);
  await p.evaluate(() => closeSheet()); await A.poner(p, [1, 2, 3].map(i => ({ p: 'M/' + i + '.mp3', t: 'T' + i, a: 'A' + i, al: 'D' + i })));
  ok('carátulas: solo cambia la dirección de la que cambió', await p.evaluate(() => { const B = n => new Blob([n], { type: 'image/png' }), R = () => ALB.filter(a => a.real && !a.pl && a.k), [x, y] = R().map(a => a.k), u = k => libCoverFor(R().find(a => a.k === k));
    LIB.covers.set(x, B('1')); LIB.covers.set(y, B('2')); libRebuild(); const ux = u(x), uy = u(y); LIB.covers.set(y, B('3')); libRebuild(); return !!ux && !!uy && u(x) === ux && u(y) !== uy; }));
  // ritmo de las partículas del reproductor: se le pasan las horas de los cuadros de una pantalla de 120 y de 90 Hz (un segundo de cada una)
  await A.tocar(p, ['M/1.mp3', 'M/2.mp3']); const r = await A.rep(p); await r.waitForFunction(() => audio.currentTime > 1);
  const ritmo = (hz, niv) => r.evaluate(([hz, niv]) => { const o = vizFrameInner, ra = window.requestAnimationFrame, l = liteLvl, u = PERF.last; let n = 0; vizFrameInner = () => { n++ }; window.requestAnimationFrame = () => 0; liteLvl = niv; PERF.last = 0;
    for (let i = 1; i <= hz; i++) vizFrame(1e6 + i * 1000 / hz); vizFrameInner = o; window.requestAnimationFrame = ra; liteLvl = l; PERF.last = u; return n; }, [hz, niv]);
  const R = [await ritmo(120, 1), await ritmo(90, 1), await ritmo(60, 1), await ritmo(120, 0)];
  ok('partículas por segundo: 120 Hz → 60, 90 → 90, 60 → 60; cinematográfico a todo', JSON.stringify(R) === '[60,90,60,120]', R);
  await A.fin();
})().catch(e => { console.error('FALLÓ', e.message); process.exit(1); });
