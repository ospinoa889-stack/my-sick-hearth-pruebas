// Pruebas de los controles de audio nuevos (velocidad, tono, balance, compresor, ecualizador de 10 bandas).
// Uso: node tests/audio.test.js   (desde la raíz del proyecto)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'tests', 'out');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };
function serve() {
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!p.startsWith(ROOT) || !fs.existsSync(p)) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(s));
  });
}
const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube|cdnjs/i;
let pasadas = 0;
const ok = (c, m) => { assert.ok(c, m); pasadas++; console.log('  ✓ ' + m); };
const eq = (a, b, m) => { assert.strictEqual(a, b, m + ` (obtuve ${JSON.stringify(a)}, esperaba ${JSON.stringify(b)})`); pasadas++; console.log('  ✓ ' + m); };
const near = (a, b, m, tol = .02) => { assert.ok(Math.abs(a - b) <= tol, m + ` (obtuve ${a}, esperaba ${b})`); pasadas++; console.log('  ✓ ' + m); };

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const mp3 = path.join(ROOT, 'tests/fixtures/prueba1.mp3'), flac = path.join(ROOT, 'tests/fixtures/prueba2.flac');
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errores = [];
  const page = await browser.newPage({ viewport: { width: 412, height: 915 } });
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('console: ' + m.text()); });
  const url = base + '/src/reproductor.html';
  const nodos = () => page.waitForFunction(() => window.AudioEngine && window.AudioEngine.nodes, null, { timeout: 15000 });
  const abrir = async id => { await page.click('#menubtn'); await page.waitForTimeout(350); await page.click('#' + id); await page.waitForTimeout(700); };

  // ---- 4) camino de error: sin AudioContext (nada ha sonado) las funciones nuevas no lanzan ----
  console.log('Sin AudioContext:');
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const sin = await page.evaluate(() => {
    const E = window.AudioEngine, r = { nodos: E.nodes, err: [] };
    const t = (n, f) => { try { f(); } catch (e) { r.err.push(n + ': ' + e.message); } };
    t('rate', () => E.setRate(1.25)); t('pitch', () => E.setKeepPitch(false)); t('pan', () => E.setPan(.3)); t('comp', () => E.setCompressor(true));
    t('band', () => E.setBand10(2, 3)); t('gains', () => E.setGains10([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])); t('save', () => E.savePreset10('x')); t('apply', () => E.applyPreset10('x')); t('del', () => E.deletePreset10('x'));
    t('curve', () => E.curve10([100, 1000]));
    E.setRate(1); E.setKeepPitch(true); E.setPan(0); E.setCompressor(false); E.setGains10(new Array(10).fill(0));
    return r;
  });
  eq(sin.nodos, null, 'el motor de audio aún no existe');
  eq(sin.err.length, 0, 'ninguna función nueva lanza excepción sin AudioContext ' + sin.err.join('; '));

  // ---- claves viejas: se siembran y no deben cambiar ----
  await page.evaluate(() => { localStorage.setItem('musica.eq', 'rock'); localStorage.setItem('musica.eqPropio', '[1,2,3,4,5]'); localStorage.setItem('musica.sonidoMejorado', '1'); });
  const viejas = () => page.evaluate(() => ['musica.eq', 'musica.eqPropio', 'musica.sonidoMejorado'].map(k => localStorage.getItem(k)));
  const v0 = await viejas();
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(500);

  console.log('Con el motor andando:');
  await page.setInputFiles('#songInput', mp3);
  await nodos(); await page.waitForTimeout(1500);

  // ---- velocidad ----
  await abrir('optVelAud');
  await page.screenshot({ path: path.join(OUT, 'panel-velocidad-0.png') });
  await page.click('#velChips [data-vr="1.5"]'); await page.waitForTimeout(200);
  eq(await page.evaluate(() => document.getElementById('audio').playbackRate), 1.5, 'tras elegir 1,5× audio.playbackRate === 1.5');
  eq(await page.evaluate(() => document.querySelector('#sVelAud').textContent), '1,5×', 'el menú muestra 1,5×');
  // tono
  eq(await page.evaluate(() => document.getElementById('audio').preservesPitch), true, 'por defecto se mantiene el tono');
  await page.click('#tonoT'); await page.waitForTimeout(150);
  eq(await page.evaluate(() => document.getElementById('audio').preservesPitch), false, 'el interruptor apaga preservesPitch');
  eq(await page.evaluate(() => localStorage.getItem('musica.v2.tono')), '0', 'el tono se guarda en musica.v2.tono');
  // deslizador de velocidad
  await page.evaluate(() => { const r = document.getElementById('velR'); r.value = '0.5'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  eq(await page.evaluate(() => document.getElementById('audio').playbackRate), .5, 'el deslizador llega a 0,5×');
  await page.evaluate(() => { const r = document.getElementById('velR'); r.value = '2'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  eq(await page.evaluate(() => document.getElementById('audio').playbackRate), 2, 'el deslizador llega a 2×');
  await page.click('#velChips [data-vr="1.5"]');
  // balance
  await page.evaluate(() => { const r = document.getElementById('balR'); r.value = '-0.6'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(500);
  near(await page.evaluate(() => AudioEngine.nodes.pan.pan.value), -.6, 'el balance cambia pan.value del StereoPannerNode');
  eq(await page.evaluate(() => AudioEngine.nodes.pan.constructor.name), 'StereoPannerNode', 'el nodo es un StereoPannerNode');
  // compresor
  const r0 = await page.evaluate(() => AudioEngine.nodes.comp.ratio.value);
  await page.click('#compT'); await page.waitForTimeout(600);
  const r1 = await page.evaluate(() => AudioEngine.nodes.comp.ratio.value);
  ok(r0 === 1 && r1 > 3, `el compresor pasa de neutro (${r0}:1) a activo (${r1.toFixed(1)}:1)`);
  await page.screenshot({ path: path.join(OUT, 'panel-velocidad.png') });
  // sobrevive al cambio de canción
  await page.click('#pv', { position: { x: 10, y: 10 } }).catch(() => {});
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.__src0 = document.getElementById('audio').src; });
  await page.setInputFiles('#songInput', flac);
  await page.waitForFunction(() => document.getElementById('audio').src !== window.__src0 && document.getElementById('audio').readyState >= 1, null, { timeout: 15000 });
  await page.waitForTimeout(1200);
  const tr = await page.evaluate(() => { const a = document.getElementById('audio'); return { r: a.playbackRate, d: a.defaultPlaybackRate, p: a.preservesPitch, src: /flac/i.test(a.src) || a.src !== window.__src0 }; });
  eq(tr.src, true, 'se cargó otra canción (prueba2.flac)');
  eq(tr.r, 1.5, 'tras cargar prueba2.flac sigue audio.playbackRate === 1.5');
  eq(tr.p, false, 'y preservesPitch sigue apagado');

  // ---- ecualizador de 10 bandas ----
  await abrir('optEq');
  await page.evaluate(() => document.getElementById('e10c').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'panel-eq10.png') });
  const box = await page.locator('#e10c').boundingBox();
  const bx = i => box.x + (i + .5) / 10 * box.width, yd = d => box.y + 14 + (12 - d) / 24 * (box.height - 22 - 14);
  await page.mouse.move(bx(3), yd(0)); await page.mouse.down(); await page.mouse.move(bx(3), yd(6), { steps: 5 }); await page.mouse.up();
  await page.waitForTimeout(500);
  const g3 = await page.evaluate(() => ({ nodo: AudioEngine.nodes.eq10[3].gain.value, f: AudioEngine.nodes.eq10[3].frequency.value, otro: AudioEngine.nodes.eq10[4].gain.value }));
  near(g3.nodo, 6, 'arrastrar la banda de 250 Hz sube su BiquadFilter a +6 dB', .6);
  eq(g3.f, 250, 'ese filtro es el de 250 Hz');
  near(g3.otro, 0, 'la banda vecina no cambia');
  // botones − y + sobre la banda elegida
  await page.click('[data-e10="+"]'); await page.waitForTimeout(400);
  near(await page.evaluate(() => AudioEngine.nodes.eq10[3].gain.value), 6.5, 'el botón + sube medio dB', .6);
  // preset propio
  await page.evaluate(() => AudioEngine.setBand10(0, 4));
  await page.fill('#e10n', 'Mi grave');
  await page.click('[data-e10="save"]'); await page.waitForTimeout(200);
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem('musica.v2.eqPresets')));
  ok(guardado.length === 1 && guardado[0].n === 'Mi grave' && guardado[0].g[0] === 4 && guardado[0].g.length === 10, 'guardar un preset lo deja en localStorage musica.v2.eqPresets');
  await page.screenshot({ path: path.join(OUT, 'panel-eq10-preset.png') });

  // ---- recargar: todo se restaura ----
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(600);
  const r = await page.evaluate(() => { const a = document.getElementById('audio'), E = AudioEngine; return { pre: E.userPresets.map(p => p.n), rate: a.playbackRate, pitch: a.preservesPitch, pan: E.pan, comp: E.compOn, g10: E.g10.slice() }; });
  eq(JSON.stringify(r.pre), '["Mi grave"]', 'tras recargar el preset "Mi grave" se restaura');
  eq(r.rate, 1.5, 'tras recargar la velocidad es 1,5×'); eq(r.pitch, false, 'el tono libre se recuerda'); near(r.pan, -.6, 'el balance se recuerda'); eq(r.comp, true, 'el compresor se recuerda');
  eq(r.g10[0], 4, 'la curva de 10 bandas se recuerda');
  // aplicar y borrar desde la interfaz
  await page.setInputFiles('#songInput', mp3); await nodos(); await page.waitForTimeout(1200);
  near(await page.evaluate(() => AudioEngine.nodes.eq10[0].gain.value), 4, 'la cadena nueva arranca con la curva guardada', .6);
  await abrir('optEq');
  await page.click('[data-e10="flat"]'); await page.waitForTimeout(400);
  near(await page.evaluate(() => AudioEngine.nodes.eq10[0].gain.value), 0, 'Plano deja la banda en 0 dB', .3);
  await page.click('[data-e10p="Mi grave"]'); await page.waitForTimeout(400);
  near(await page.evaluate(() => AudioEngine.nodes.eq10[0].gain.value), 4, 'aplicar el preset devuelve +4 dB', .6);
  await page.click('[data-e10d="Mi grave"]'); await page.waitForTimeout(200);
  eq(await page.evaluate(() => localStorage.getItem('musica.v2.eqPresets')), '[]', 'borrar el preset lo quita de localStorage');

  // ---- margen del ecualizador: se baja lo que de verdad sube la curva sumada (bandas vecinas se pisan) ----
  const pk = await page.evaluate(async () => { const E = AudioEngine, ctx = E.nodes.wet.context, a = document.getElementById('audio'), r = {};
    const pico = async () => { a.currentTime = 0; await a.play(); await new Promise(z => setTimeout(z, 300)); const o = ctx.createAnalyser(), s = ctx.createAnalyser(); o.fftSize = s.fftSize = 2048; E.nodes.wet.connect(o); E.nodes.pre.connect(s);
      const bo = new Float32Array(2048), bs = new Float32Array(2048); let mo = 0, ms = 0; const t0 = performance.now();
      while (performance.now() - t0 < 2000) { o.getFloatTimeDomainData(bo); s.getFloatTimeDomainData(bs); for (let i = 0; i < 2048; i++) { mo = Math.max(mo, Math.abs(bo[i])); ms = Math.max(ms, Math.abs(bs[i])) } await new Promise(z => setTimeout(z, 20)) }
      E.nodes.wet.disconnect(o); E.nodes.pre.disconnect(s); return 20 * Math.log10(mo / ms) };
    E.setHp('ninguno'); E.setBajos(0);   // sin perfil de audífono: aquí se mide solo el ecualizador (los Klean, que ahora vienen puestos, tienen su prueba en klean.test.js)
    E.setEnhanced(true); E.setPreset('plano');
    E.setGains10(new Array(10).fill(0)); r.plano = E.eqPeakDb();
    E.setGains10(new Array(10).fill(12)); r.todo = E.eqPeakDb(); await new Promise(z => setTimeout(z, 400)); r.sube = await pico();
    E.setGains10([12, 12, 12, 0, 0, 0, 0, 0, 0, 0]); r.graves = E.eqPeakDb();
    E.setGains10([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); E.setPreset('rock'); r.rock = E.eqPeakDb();
    E.setPreset('plano'); E.setGains10(new Array(10).fill(0)); return r });
  near(pk.plano, 0, 'con todo plano no se baja nada', .05);
  ok(pk.todo > 16 && pk.todo < 20, `las 10 bandas a +12 suben ${pk.todo.toFixed(1)} dB de verdad (antes se compensaban 12)`);
  ok(pk.sube < 1, `con las 10 bandas a +12 el pico de salida queda a ${pk.sube.toFixed(1)} dB del de la fuente (antes unos +6)`);
  ok(pk.graves > 14 && pk.graves < 18.5, `tres bandas graves vecinas a +12 suben ${pk.graves.toFixed(1)} dB juntas`);
  ok(pk.rock >= 0 && pk.rock < 12, `el preset Rock compensa ${pk.rock.toFixed(1)} dB`);

  // ---- claves viejas intactas ----
  const v1 = await viejas();
  eq(JSON.stringify(v1), JSON.stringify(v0), 'musica.eq, musica.eqPropio y musica.sonidoMejorado no cambiaron');
  ok(await page.evaluate(() => Object.keys(localStorage).filter(k => /^musica\.v2\./.test(k)).length >= 5), 'lo nuevo vive en claves musica.v2.*');

  await browser.close(); srv.close();
  if (errores.length) { console.log('ERRORES DE JS:\n' + errores.join('\n')); process.exit(1); }
  console.log(`\nOK: ${pasadas} comprobaciones, sin errores de JavaScript`);
})().catch(e => { console.error('FALLÓ:', e.message); process.exit(1); });
