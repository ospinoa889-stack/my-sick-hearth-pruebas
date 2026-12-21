// Pruebas de la barra premium (ondulada / forma de onda / línea), el ajuste «Estilo de la barra» y «Efectos visuales».
// Uso: node tests/barra.test.js   (desde la raíz del proyecto)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.env.BARRA_SHOTS || '';   // carpeta para capturas (opcional)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };
const serve = () => new Promise(res => {
  const s = http.createServer((req, rsp) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) { rsp.writeHead(404); return rsp.end(); }
    rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
  }).listen(0, '127.0.0.1', () => res(s));
});
const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube|cdnjs/i;
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; console.log('  ✓ ' + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
  const mp3 = path.join(ROOT, 'tests/fixtures/prueba1.mp3'), flac = path.join(ROOT, 'tests/fixtures/prueba2.flac');
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errores = [];
  const nuevo = async opts => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 }, opts || {}));
    const page = await ctx.newPage();
    page.on('pageerror', e => errores.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('console: ' + m.text()); });
    return { ctx, page };
  };
  const B = page => page.evaluate(() => window.__barra());
  const url = base + '/src/reproductor.html';
  const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };

  // ---------- 1) por defecto, sin análisis: ondulada ----------
  console.log('Modo por defecto:');
  let { ctx, page } = await nuevo();
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(800); await page.setInputFiles('#songInput', flac);   // este archivo no deja envolvente útil (niveles en 0): se queda sin forma de onda
  await page.waitForFunction(() => !document.getElementById('audio').paused, null, { timeout: 15000 });
  await page.waitForTimeout(400);
  let b = await B(page);
  ok(!b.hayEnv && b.modo === 'ondulada', 'sin análisis, el modo por defecto es ondulada (no la línea fina): ' + b.modo);
  ok(await page.evaluate(() => document.getElementById('bar').classList.contains('wave')), 'la barra usa el lienzo (clase wave)');

  // ---------- 2) amplitud y fase ----------
  console.log('Amplitud y fase:');
  await page.waitForTimeout(1100);
  b = await B(page);
  ok(b.amp > .9, 'al sonar la amplitud sube a ~1: ' + b.amp.toFixed(3));
  const f1 = b.fase; await page.waitForTimeout(300); const f2 = (await B(page)).fase;
  ok((((f2 - f1) % 28) + 28) % 28 > 1, 'la fase avanza mientras suena: ' + f1.toFixed(2) + ' → ' + f2.toFixed(2));
  await page.evaluate(() => { const a = document.getElementById('audio'); a.currentTime = a.duration * .55; wakeBar(); });
  await page.waitForTimeout(500);
  await shot(page, '1-ondulada-sonando');
  await page.evaluate(() => document.getElementById('audio').pause());
  await page.waitForTimeout(700);
  b = await B(page);
  ok(b.amp < .02, 'a los 700 ms de pausar la amplitud es ~0: ' + b.amp.toFixed(4));
  const f3 = b.fase; await page.waitForTimeout(300); const f4 = (await B(page)).fase;
  ok(f3 === f4, 'en pausa la fase no avanza: ' + f3 + ' = ' + f4);
  ok(!(await B(page)).corriendo, 'en pausa el bucle de dibujo se detiene (0 trabajo)');
  await shot(page, '2-ondulada-pausa');
  await page.evaluate(() => document.getElementById('audio').play());
  await page.waitForTimeout(1100);
  ok((await B(page)).amp > .9, 'al reanudar la amplitud vuelve a subir');

  // ---------- 3) arrastre: seek correcto ----------
  console.log('Arrastre:');
  const r = await page.evaluate(() => { const q = document.getElementById('bar').getBoundingClientRect(); return { x: q.left, w: q.width, y: q.top + q.height / 2 }; });
  await page.evaluate(() => { document.getElementById('prog').classList.remove('idle'); });
  await page.mouse.move(r.x + r.w * .2, r.y); await page.mouse.down(); await page.mouse.move(r.x + r.w * .4, r.y, { steps: 4 });
  await page.waitForTimeout(250);
  b = await B(page);
  ok(b.mag > .5, 'al arrastrar crece la lupa/pastilla: ' + b.mag.toFixed(2));
  await page.mouse.move(r.x + r.w * .5, r.y, { steps: 3 });
  await page.waitForTimeout(100);
  await shot(page, '3-arrastrando');
  await page.mouse.up(); await page.waitForTimeout(250);
  const s = await page.evaluate(() => { const a = document.getElementById('audio'); return a.currentTime / a.duration; });
  ok(Math.abs(s - .5) < .06, 'soltar en 50 % deja el audio cerca de 0,5: ' + s.toFixed(3));
  b = await B(page); ok(b.mag < .5, 'al soltar la lupa se relaja');

  // ---------- 4) ajuste de estilo ----------
  console.log('Ajuste Estilo de la barra:');
  await page.click('#menubtn'); await page.waitForTimeout(350); await page.click('#optAj'); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-barra="linea"]').scrollIntoView({ block: 'start' })); await page.waitForTimeout(200);
  await shot(page, '4-ajustes-estilo');
  await page.evaluate(() => document.querySelector('[data-efx="cine"]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
  await shot(page, '4b-ajustes-efectos');
  await page.click('[data-barra="linea"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => localStorage.getItem('musica.v2.barra')) === 'linea', 'elegir Línea guarda musica.v2.barra=linea');
  ok((await B(page)).modo === 'linea', 'el modo activo pasa a línea');
  ok(!(await page.evaluate(() => document.getElementById('bar').classList.contains('wave'))), 'en línea el lienzo se oculta');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('musica.ajustes')).onda === false), 'VER.onda queda coherente (false)');
  await page.click('[data-barra="ondulada"]'); await page.waitForTimeout(200);
  ok((await B(page)).modo === 'ondulada' && await page.evaluate(() => localStorage.getItem('musica.v2.barra')) === 'ondulada', 'elegir Ondulada se guarda y se aplica');
  ok(await page.evaluate(() => document.querySelector('[data-barra="ondulada"]').classList.contains('on')), 'el chip elegido sale marcado');
  await page.reload({ waitUntil: 'load' });
  ok((await B(page)).estilo === 'ondulada', 'tras recargar el estilo sigue guardado');

  // ---------- 5) ajuste de efectos ----------
  console.log('Ajuste Efectos visuales:');
  await page.evaluate(() => { localStorage.setItem('musica.ligeroAuto', '2'); });
  await page.click('#menubtn'); await page.waitForTimeout(350); await page.click('#optAj'); await page.waitForTimeout(800);
  await page.click('[data-efx="equi"]'); await page.waitForTimeout(200);
  let e = await page.evaluate(() => ({ k: localStorage.getItem('musica.v2.efectos'), a: localStorage.getItem('musica.ligeroAuto'), l: liteLvl, c: document.documentElement.classList.contains('lite') }));
  ok(e.k === 'equi' && e.l === 1 && e.c, 'Equilibrado escribe la clave y pone liteLvl=1: ' + JSON.stringify(e));
  ok(e.a === null, 'elegir a mano borra musica.ligeroAuto');
  await page.click('[data-efx="cine"]'); await page.waitForTimeout(150);
  e = await page.evaluate(() => ({ k: localStorage.getItem('musica.v2.efectos'), l: liteLvl, base: LITE_BASE, c: document.documentElement.classList.contains('lite') }));
  ok(e.k === 'cine' && e.l === 0 && e.base === 0 && !e.c, 'Cinematográfico → liteLvl=0, LITE_BASE=0: ' + JSON.stringify(e));
  await page.click('[data-efx="ligero"]'); await page.waitForTimeout(150);
  e = await page.evaluate(() => ({ k: localStorage.getItem('musica.v2.efectos'), a: localStorage.getItem('musica.ligeroAuto'), l: liteLvl, base: LITE_BASE }));
  ok(e.k === 'ligero' && e.l === 2 && e.base === 2 && e.a === null, 'Ligero → liteLvl=2, sin ligeroAuto: ' + JSON.stringify(e));
  ok(await page.evaluate(() => document.querySelector('[data-efx="ligero"]').classList.contains('on')), 'el chip de efectos elegido sale marcado');
  await ctx.close();

  // sin elección: se marca el nivel detectado
  ({ ctx, page } = await nuevo());
  await page.goto(url, { waitUntil: 'load' });
  await page.click('#menubtn'); await page.waitForTimeout(350); await page.click('#optAj'); await page.waitForTimeout(800);
  const det = await page.evaluate(() => ({ l: liteLvl, on: document.querySelector('[data-efx].on').dataset.efx, k: localStorage.getItem('musica.v2.efectos') }));
  ok(det.k === null && det.on === ['cine', 'equi', 'ligero'][det.l], 'sin haber elegido, se marca el nivel detectado: ' + JSON.stringify(det));
  await ctx.close();

  // ---------- 6) forma de onda con análisis ----------
  console.log('Forma de onda:');
  ({ ctx, page } = await nuevo());
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(800); await page.setInputFiles('#songInput', mp3);
  await page.waitForFunction(() => !document.getElementById('audio').paused, null, { timeout: 15000 });
  await page.waitForFunction(() => window.AudioEngine && AudioEngine.ready, null, { timeout: 40000 });
  await page.waitForTimeout(300);
  b = await B(page);
  ok(b.hayEnv && b.modo === 'forma', 'con análisis el modo por defecto es forma de onda: ' + b.modo);
  await page.waitForTimeout(900);
  await page.evaluate(() => { const a = document.getElementById('audio'); a.currentTime = a.duration * .45; });
  await page.evaluate(() => wakeBar());   // la barra se esconde sola a los 4,5 s: se despierta para medir
  await page.waitForTimeout(500);
  await shot(page, '5-forma-mitad');
  const p1 = (await B(page)).p;
  await page.waitForTimeout(500);
  const p2 = (await B(page)).p;
  ok(p2 > p1, 'el progreso dibujado avanza suave mientras suena: ' + p1.toFixed(4) + ' → ' + p2.toFixed(4));
  // forma elegida explícitamente sin análisis → ondulada (se comprueba cambiando de canción)
  await page.evaluate(() => window.__barraSet('forma'));
  ok((await B(page)).modo === 'forma', 'elegir Forma de onda con análisis lo aplica');
  await ctx.close();

  // ---------- 7) reduced motion ----------
  console.log('Movimiento reducido:');
  ({ ctx, page } = await nuevo({ reducedMotion: 'reduce' }));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(800); await page.setInputFiles('#songInput', mp3);
  await page.waitForFunction(() => !document.getElementById('audio').paused, null, { timeout: 15000 });
  await page.waitForTimeout(500);
  const g1 = (await B(page)).fase; await page.waitForTimeout(500); const g2 = (await B(page)).fase;
  ok(g1 === g2, 'con prefers-reduced-motion la fase no avanza: ' + g1 + ' = ' + g2);
  ok((await B(page)).amp > .99, 'con prefers-reduced-motion la onda sale estática ya con amplitud: ' + (await B(page)).amp);
  await ctx.close();

  // ---------- 8) costo por cuadro con CPU 4× ----------
  console.log('Rendimiento (CPU 4×):');
  ({ ctx, page } = await nuevo());
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(800); await page.setInputFiles('#songInput', mp3);
  await page.waitForFunction(() => !document.getElementById('audio').paused, null, { timeout: 15000 });
  await page.waitForFunction(() => window.AudioEngine && AudioEngine.ready, null, { timeout: 40000 });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const medir = async nombre => {
    await page.evaluate(() => { document.getElementById('prog').classList.remove('idle'); window.__barraReset(); });
    await page.waitForTimeout(2500); const m = await B(page);
    console.log(`    ${nombre}: ${m.cuadros} cuadros, medio ${m.msMedio.toFixed(3)} ms, máx ${m.msMax.toFixed(2)} ms`);
    return m;
  };
  await page.evaluate(() => window.__barraSet('forma'));
  const mf = await medir('forma de onda'); ok(mf.cuadros > 20 && mf.msMedio < 1, 'forma de onda < 1 ms por cuadro con CPU 4×: ' + mf.msMedio.toFixed(3));
  await page.evaluate(() => window.__barraSet('ondulada'));
  const mo = await medir('ondulada'); ok(mo.cuadros > 20 && mo.msMedio < 1, 'ondulada < 1 ms por cuadro con CPU 4×: ' + mo.msMedio.toFixed(3));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ctx.close();

  await browser.close(); srv.close();
  ok(errores.length === 0, 'cero errores JS' + (errores.length ? ': ' + errores.join(' | ') : ''));
  console.log(`\n${n} comprobaciones OK`);
})().catch(e => { console.error('FALLÓ:', e.message); process.exit(1); });
