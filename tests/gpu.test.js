// GPU y fluidez del inicio: lo que no se ve no se dibuja.
//  - reproductor cerrado con música: sus partículas 3D no dibujan (0 cuadros, 0 dibujos WebGL) y al abrirlo vuelven;
//    la música sigue y el paso a la siguiente con «Fundido largo» baja, cambia y vuelve al volumen
//  - capas escondidas con desenfoque en vivo (aviso, voz, carga, mini) no cuentan: pasadas de GPU por cuadro al arrastrar ≤ 4,5
//    en equilibrado y en cinematográfico (antes 8 y 13)
//  - cinematográfico: sin -webkit-box-reflect; el reflejo es una tira (.rfw) que se oscurece con su tarjeta
//  - fotos de muestra: la cara usa una copia del tamaño de la tarjeta (se ve igual que la foto entera); el fondo usa la foto entera y
//    se decodifica antes de llegar al centro; carátulas puestas de −6 a +6, también en las tarjetas ocultas
//  - un solo carTick por cuadro (y las partículas se dibujan una vez por cuadro) al arrastrar y al frenar
// Uso: node tests/gpu.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };
// cuenta cuadros y dibujos WebGL en cada ventana (página y reproductor)
const CONTAR = `(()=>{ if (window.__pr) return; const P = window.__pr = { raf: 0, gl: 0 };
  const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => r(t => { P.raf++; f(t) });
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) for (const m of ['drawArrays', 'drawElements']) { const o = C.prototype[m]; C.prototype[m] = function (...a) { P.gl++; return o.apply(this, a) } } })();`;
const fakeLib = (p, n) => p.evaluate(async n => {
  const tracks = [], norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  for (let i = 0; i < n; i++) { const aa = 'Artista ' + (i % 5), al = 'Disco ' + (i + 1), k = 'a|' + norm(aa) + '|' + norm(al);
    for (let j = 0; j < 5; j++) tracks.push({ p: `M/${aa}/${al}/${j + 1}.mp3`, s: 9, m: 1, t: 'Tema ' + (j + 1), a: aa, aa, al, n: j + 1, dn: 0, d: 150, k, q: null, cm: 3, ov: 2 });
    const S = 320, c = new OffscreenCanvas(S, S), g = c.getContext('2d'); g.fillStyle = `hsl(${i * 47 % 360} 70% 45%)`; g.fillRect(0, 0, S, S);
    g.fillStyle = `hsl(${(i * 47 + 150) % 360} 80% 60%)`; g.beginPath(); g.arc(S * .4, S * .6, S * .25, 0, 7); g.fill();
    LIB.covers.set(k, await c.convertToBlob({ type: 'image/jpeg', quality: .85 })) }
  LIB.tracks = tracks; libRebuild(); return ALB.length;
}, n);

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  const boot = async (ctx, efx) => { await ctx.addInitScript(v => { try { localStorage.setItem('musica.v2.efectos', v) } catch (e) {} }, efx);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message || String(e)));
    await p.goto(base); await sleep(900); await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on'), null, { timeout: 15000 }); await sleep(700); return { p, errs }; };

  // 1) reproductor cerrado con música
  {
    console.log('\n— reproductor cerrado con música');
    const ctx = await b.newContext({ viewport: { width: 393, height: 873 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(CONTAR);
    await ctx.addInitScript(() => { try { const o = JSON.parse(localStorage.getItem('musica.ajustes') || '{}'); o.transicion = 'larga'; localStorage.setItem('musica.ajustes', JSON.stringify(o)) } catch (e) {} });
    const { p, errs } = await boot(ctx, 'cine'); await fakeLib(p, 4); await sleep(400);
    await p.evaluate(async () => { const t = LIB.tracks;
      const f1 = new File([await (await fetch('tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' }), f2 = new File([await (await fetch('tests/fixtures/prueba2.flac')).blob()], 'prueba2.flac', { type: 'audio/flac' });
      LIB.files = new Map([[t[0].p, f1], [t[1].p, f2]]);
      await libPlay([{ id: 'f:' + t[0].p, p: t[0].p, t: 'Uno', a: 'A', al: 'X', d: 60 }, { id: 'f:' + t[1].p, p: t[1].p, t: 'Dos', a: 'A', al: 'X', d: 60 }], 'f:' + t[0].p); });
    await p.waitForFunction(() => { const w = document.querySelector('#player iframe').contentWindow, a = w && w.document.getElementById('audio'); return a && a.currentTime > .3 }, null, { timeout: 15000 }).catch(() => {});
    const A = () => p.evaluate(() => { const w = document.querySelector('#player iframe').contentWindow, a = w.document.getElementById('audio');
      return { t: a.currentTime, vol: a.volume, paused: a.paused, title: w.document.getElementById('title').textContent, oc: !!w.__oculto, pr: { ...w.__pr } } });
    const a0 = await A(); await sleep(1000); const a1 = await A();
    ok(`abierto dibuja (cuadros ${a1.pr.raf - a0.pr.raf} en 1 s)`, a1.pr.raf - a0.pr.raf > 5 && !a1.oc);
    await p.evaluate(() => document.getElementById('pBack').click()); await sleep(700);
    const c0 = await A(); await sleep(1500); const c1 = await A();
    ok(`cerrado no dibuja nada (cuadros ${c1.pr.raf - c0.pr.raf}, WebGL ${c1.pr.gl - c0.pr.gl}) y la música sigue (+${(c1.t - c0.t).toFixed(2)} s)`, c1.oc && c1.pr.raf === c0.pr.raf && c1.pr.gl === c0.pr.gl && !c1.paused && c1.t - c0.t > 1);
    await p.evaluate(() => { const a = document.querySelector('#player iframe').contentWindow.document.getElementById('audio'); a.currentTime = Math.max(0, a.duration - 5) });
    let minV = 1, dos = null; for (let i = 0; i < 24; i++) { await sleep(400); const s = await A(); if (s.title === 'Uno') minV = Math.min(minV, s.vol); else if (s.title === 'Dos' && !dos) dos = s; if (dos && s.title === 'Dos' && Math.abs(s.vol - .8) < .02) { dos = s; break } }
    ok(`cerrado, «Fundido largo»: baja (mín ${minV.toFixed(2)}), pasa a la siguiente y vuelve al volumen (${dos ? dos.vol.toFixed(2) : '—'})`, minV < .2 && dos && Math.abs(dos.vol - .8) < .02 && !dos.paused);
    await p.evaluate(() => document.getElementById('mini').click()); await sleep(300);
    const o0 = await A(); await sleep(1000); const o1 = await A();
    ok(`al abrirlo vuelve a dibujar (cuadros ${o1.pr.raf - o0.pr.raf})`, !o1.oc && o1.pr.raf - o0.pr.raf > 5);
    ok(`sin errores de JS ${errs.slice(0, 3).join(' | ')}`, !errs.length);
    await ctx.close();
  }

  // 2) pasadas de GPU por cuadro al arrastrar, y el reflejo
  for (const efx of ['equi', 'cine']) {
    console.log(`\n— pasadas de GPU (${efx})`);
    const ctx = await b.newContext({ viewport: { width: 393, height: 873 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const { p, errs } = await boot(ctx, efx); const cdp = await ctx.newCDPSession(p);
    await fakeLib(p, 24); await sleep(300); await p.evaluate(() => setI(ALB.findIndex(a => a.real && !a.pl) + 5, true)); await sleep(1800);
    const hid = await p.evaluate(() => ['toast', 'voz', 'ldp', 'mini'].map(id => [id, getComputedStyle(document.getElementById(id)).visibility]));
    ok(`capas con desenfoque escondidas no se dibujan: ${hid.map(x => x.join(' ')).join(', ')}`, hid.every(x => x[1] === 'hidden'));
    const evs = []; cdp.on('Tracing.dataCollected', e => evs.push(...e.value)); const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', { categories: 'viz', transferMode: 'ReportEvents' });
    const T = Date.now() / 1000; const touch = (type, x, y, ts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], timestamp: ts });
    await touch('touchStart', 330, 400, T); for (let i = 1; i <= 24; i++) { await sleep(16); await touch('touchMove', 330 - i * 9, 400, T + i * .016) } await touch('touchEnd', 0, 0, T + .4); await sleep(800);
    await cdp.send('Tracing.end'); await done;
    const fr = evs.filter(e => e.name === 'DirectRenderer::DrawFrame' && e.ph === 'X').length, rp = evs.filter(e => e.name === 'DirectRenderer::DrawRenderPass' && e.ph === 'X').length;
    ok(`pasadas por cuadro al arrastrar: ${(rp / Math.max(1, fr)).toFixed(2)} (${fr} cuadros)`, fr > 20 && rp / fr <= 4.5);
    const rf = await p.evaluate(() => { const any = [...document.querySelectorAll('*')].some(e => { const s = getComputedStyle(e); return s.webkitBoxReflect && s.webkitBoxReflect !== 'none' });
      const c = rail.children[I].querySelector('.card'), l = rail.children[I + 1].querySelector('.card'), op = e => +getComputedStyle(e.querySelector('.rfw')).opacity, vis = e => getComputedStyle(e.querySelector('.rfw')).display !== 'none';
      return { any, vc: vis(c), oc: op(c), ol: op(l), bg: getComputedStyle(c.querySelector('.rf')).backgroundImage.slice(0, 12) } });
    ok(`sin -webkit-box-reflect (${rf.any ? 'queda alguno' : 'ninguno'})`, !rf.any);
    if (efx === 'cine') ok(`reflejo: tira visible con la carátula (${rf.bg}…), centro ${rf.oc.toFixed(3)} y lateral más oscura ${rf.ol.toFixed(3)}`, rf.vc && /url\(/.test(rf.bg) && rf.oc > .18 && rf.ol < rf.oc);
    else ok('reflejo apagado fuera de cinematográfico', !rf.vc);
    ok(`sin errores de JS ${errs.slice(0, 3).join(' | ')}`, !errs.length);
    await ctx.close();
  }

  // 3) fotos de muestra: la cara usa una copia del tamaño de la tarjeta, idéntica a la vista; el fondo usa la foto entera.
  //    Carátulas preparadas ±6 (las ocultas no cuestan); la foto del fondo se decodifica antes de llegar al centro.
  {
    console.log('\n— fotos de muestra y carátulas');
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 });
    const { p, errs } = await boot(ctx, 'cine'); const cdp = await ctx.newCDPSession(p);
    await p.waitForFunction(() => Object.keys(PHC.u).length === Object.keys(IMG).length, null, { timeout: 20000 }).catch(() => {});
    const st = await p.evaluate(async () => { const S = Math.min(1080, Math.ceil(CAR.cw * devicePixelRatio / 16) * 16), out = [];
      for (const [k, u] of Object.entries(PHC.u)) { const im = new Image(); im.src = u; await im.decode(); out.push([k, im.naturalWidth, im.naturalHeight]) }
      const ph = ALB.map((a, i) => a.img && !a.real && !a.lib ? i : -1).filter(i => i >= 0);
      return { S, PS: PHC.S, n: Object.keys(IMG).length, out, warm: [...PHW.keys()], ck: CAR.ck, ph, near: ph.filter(i => Math.abs(i - CAR.ck) <= 2).map(i => ALB[i].img) } });
    ok(`copias de las ${st.n} fotos listas, ${st.S}×${st.S} px (tarjeta ${st.S} px reales; la foto es 1080×1920): ${st.out.map(x => x[0] + ' ' + x[1] + '×' + x[2]).join(', ')}`,
      st.out.length === st.n && st.PS === st.S && st.out.every(x => x[1] === st.S && x[2] === st.S));
    ok(`la foto entera del fondo se decodifica antes de llegar: ${st.warm.join(', ')} (centro ${st.ck})`, st.near.length > 0 && st.near.every(k => st.warm.includes(k)));
    // la cara con la copia se ve igual que con la foto entera (mismo encuadre: cover al 50 % / 26 %)
    for (const j of [st.ph[0], st.ph[3]]) {
      await p.evaluate(j => { setI(j, true); document.getElementById('cpt').style.visibility = 'hidden' }, j); await sleep(1200);
      const r = await p.evaluate(j => { const b = rail.children[j].querySelector('.face').getBoundingClientRect(); return { x: b.x + 10, y: b.y + 10, width: b.width - 20, height: b.height - 20, bg: getComputedStyle(rail.children[j].querySelector('.face')).backgroundImage.slice(0, 9) } }, j);
      const shot = async () => (await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 } })).data;
      const con = await shot(); await p.evaluate(() => { PHC.st.disabled = true }); await sleep(900); const sin = await shot(); await p.evaluate(() => { PHC.st.disabled = false }); await sleep(300);
      const d = await p.evaluate(async ([a, c]) => { const px = async s => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const cv = new OffscreenCanvas(im.width, im.height), g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data };
        const A = await px(a), C = await px(c); let s = 0, n = 0; for (let i = 0; i < Math.min(A.length, C.length); i += 4) { s += Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2]); n += 3 } return s / n }, [con, sin]);
      ok(`tarjeta ${j}: con la copia (${r.bg}…) se ve igual que con la foto entera, diferencia media ${d.toFixed(2)} de 255`, r.bg.startsWith('url("blob') && d < 3);
    }
    // carátulas ±6: las que se ven y las ocultas de más allá ya la tienen; nada cambia en pleno vuelo
    await fakeLib(p, 30); await sleep(300);
    const j0 = await p.evaluate(() => { const j = ALB.findIndex(a => a.real && !a.pl) + 8; setI(j, true); return j }); await sleep(1500);
    const lz = await p.evaluate(j => { const r = []; for (let x = j - 6; x <= j + 6; x++) { const a = ALB[x], s = rail.children[x]; if (!a || !a.real || !libCk(a)) continue; r.push([x - j, !!s.querySelector('.face.cv'), s.classList.contains('vw')]) } return r }, j0);
    ok(`carátulas puestas de −6 a +6 (${lz.filter(x => x[1]).length}/${lz.length}), también en las ocultas (${lz.filter(x => !x[2] && x[1]).length} de ${lz.filter(x => !x[2]).length})`, lz.length >= 10 && lz.every(x => x[1]) && lz.some(x => !x[2]));
    // un solo carTick por cuadro (antes, al cambiar la del centro, la paleta nueva pedía otro cuadro y quedaban 2-3 por cuadro,
    // con las partículas dibujadas dos veces)
    await p.evaluate(() => { const t0 = carTick, F = window.__F = new Map(); carTick = function (now) { const e = F.get(now) || F.set(now, { t: 0, pt: 0 }).get(now); e.t++; t0(now) };
      const c0 = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas === PT.cv) { const e = F.get(document.timeline.currentTime); if (e) e.pt++ } return c0.apply(this, a) } });
    { const T = Date.now() / 1000, cy = await p.evaluate(() => CAR.cy), touch = (type, x, ts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: cy }], timestamp: ts });
      await touch('touchStart', 330, T); for (let i = 1; i <= 30; i++) { await sleep(16); await touch('touchMove', 330 - i * 7, T + i * .016) } await touch('touchEnd', 0, T + .5); await sleep(1500);
      const T2 = Date.now() / 1000; await touch('touchStart', 330, T2); for (let i = 1; i <= 5; i++) { await sleep(10); await touch('touchMove', 330 - i * 40, T2 + i * .01) } await touch('touchEnd', 0, T2 + .06); await sleep(2200); }
    const tk = await p.evaluate(() => { const F = [...__F.values()]; return { n: F.length, max: Math.max(...F.map(x => x.t)), dup: F.filter(x => x.t > 1).length, pt: Math.max(...F.map(x => x.pt)) } });
    ok(`un solo carTick por cuadro al arrastrar y al frenar (${tk.n} cuadros, máx ${tk.max}, con repetidos ${tk.dup}; partículas máx ${tk.pt} por cuadro)`, tk.n > 60 && tk.max === 1 && tk.pt <= 1);
    ok(`sin errores de JS ${errs.slice(0, 3).join(' | ')}`, !errs.length);
    await ctx.close();
  }

  await b.close(); srv.close();
  const bad = res.filter(x => !x[1]).length; console.log(`\n${res.length - bad}/${res.length} OK`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
