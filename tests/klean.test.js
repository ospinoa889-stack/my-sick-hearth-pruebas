// Pruebas de la corrección medida de los Kefine Klean (AutoEq) y de la perilla de bajos.
// Uso: node tests/klean.test.js   (desde la raíz del proyecto)
//  - sin elección guardada suenan los Klean con el filtro plateado; la clave vieja 'musica.audifono' (la usa la app real) no se toca
//  - la cadena que de verdad suena se aparta < 0,35 dB del promedio de las 4 mediciones publicadas (20 Hz a 10 kHz), en los dos filtros
//  - la perilla de bajos sube los graves lo que dice, el preamp baja justo eso (nada satura) y se guarda en musica.v2.bajos
//  - el A/B deja solo la perilla (compara la corrección sola); todo sigue igual al recargar
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'tests', 'out'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.mp3': 'audio/mpeg', '.flac': 'audio/flac' };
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
// Las 4 mediciones de cada filtro, tal como las publica AutoEq (github.com/jaakkopasanen/AutoEq, MIT): [tipo, Hz, Q, dB]
const AE = {"plata":[{"src":"Regan Cipher","f":[["LSC",105,0.7,-2.0],["PK",193,0.97,-1.7],["PK",673,1.42,1.6],["PK",3187,2.24,1.4],["PK",63,1.64,1.3],["HSC",10000,0.7,-3.0],["PK",8550,1.15,1.6],["PK",5008,4.88,-1.3],["PK",1335,6.0,-0.7],["PK",177,5.92,0.3]]},{"src":"Fahryst","f":[["LSC",105,0.7,-2.7],["PK",6779,1.22,2.6],["PK",158,0.85,-2.2],["PK",71,0.88,2.5],["PK",620,1.9,1.2],["HSC",10000,0.7,-3.3],["PK",1536,1.63,-1.0],["PK",9295,2.2,1.5],["PK",3147,2.79,0.6],["PK",870,3.01,0.5]]},{"src":"Hi End Portable","f":[["LSC",105,0.7,-2.2],["PK",176,1.09,-2.6],["PK",727,1.75,1.7],["PK",6425,4.36,3.2],["PK",2964,2.33,1.7],["HSC",10000,0.7,-3.1],["PK",67,1.76,0.6],["PK",1472,2.51,-0.4],["PK",26,2.73,-0.6],["PK",116,2.66,-0.4]]},{"src":"ToneDeafMonk","f":[["LSC",105,0.7,-2.1],["PK",169,0.97,-2.0],["PK",657,1.51,1.5],["PK",3121,2.45,1.7],["PK",65,1.27,1.5],["HSC",10000,0.7,-5.0],["PK",9650,0.78,1.9],["PK",4979,3.73,-2.3],["PK",6115,2.72,1.5],["PK",1533,2.24,-0.4]]}],"negra":[{"src":"Regan Cipher","f":[["LSC",105,0.7,-0.5],["PK",654,1.1,2.0],["PK",2078,2.97,-1.9],["PK",184,1.57,-1.1],["PK",5384,5.3,-3.0],["HSC",10000,0.7,-3.3],["PK",3529,3.13,1.8],["PK",71,1.73,0.6],["PK",122,2.65,-0.5],["PK",2518,4.98,-0.9]]},{"src":"Fahryst","f":[["LSC",105,0.7,-0.4],["PK",626,1.11,1.8],["PK",1981,2.03,-2.6],["PK",8012,1.5,1.8],["PK",177,1.79,-1.2],["HSC",10000,0.7,-2.9],["PK",85,1.78,1.0],["PK",3551,3.38,1.4],["PK",115,2.79,-1.3],["PK",95,1.66,0.5]]},{"src":"Hi End Portable","f":[["LSC",105,0.7,-1.2],["PK",728,1.01,2.3],["PK",171,1.23,-1.9],["PK",2008,1.31,-2.4],["PK",3307,2.78,2.2],["HSC",10000,0.7,-3.0],["PK",6556,4.2,4.2],["PK",5098,5.12,-2.9],["PK",63,1.97,0.5],["PK",28,2.38,-0.5]]},{"src":"ToneDeafMonk","f":[["LSC",105,0.7,-0.8],["PK",695,0.96,2.3],["PK",173,1.62,-1.5],["PK",2524,0.67,-2.1],["PK",3327,3.58,3.8],["HSC",10000,0.7,-3.6],["PK",9392,3.02,2.2],["PK",5103,5.75,-3.0],["PK",6478,5.44,2.9],["PK",65,2.03,0.6]]}]};

(async () => {
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errores = [];
  const page = await browser.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errores.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('console: ' + m.text()); });
  const url = base + '/src/reproductor.html';
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (/audifono|bajos/.test(k)) localStorage.removeItem(k); localStorage.setItem('musica.audifono', 'klean-negra'); });
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(400);
  const abrir = async id => { await page.click('#menubtn'); await page.waitForTimeout(350); await page.click('#' + id); await page.waitForTimeout(700); };

  console.log('Sin elección guardada:');
  const d0 = await page.evaluate(() => ({ hp: AudioEngine.hp, b: AudioEngine.bajos }));
  ok(d0.hp === 'klean-plata' && d0.b === 0, `arranca con los Klean de filtro plateado y bajos en 0 (${d0.hp}, ${d0.b})`);

  await page.setInputFiles('#songInput', path.join(ROOT, 'tests/fixtures/prueba1.mp3'));
  await page.waitForFunction(() => window.AudioEngine && window.AudioEngine.nodes, null, { timeout: 15000 }); await page.waitForTimeout(1200);

  // la curva que suena de verdad (los filtros conectados) contra el promedio de las 4 mediciones
  const mide = k => page.evaluate(async ([k, AE]) => {
    await new Promise(z => setTimeout(z, 600));   // que terminen las rampas
    const E = AudioEngine, ctx = E.nodes.wet.context, N = 200, fr = new Float32Array(N); for (let i = 0; i < N; i++) fr[i] = 20 * Math.pow(500, i / (N - 1));   // 20 Hz a 10 kHz
    const suma = filtros => { const tot = new Float32Array(N), mag = new Float32Array(N), ph = new Float32Array(N);
      for (const b of filtros) { b.getFrequencyResponse(fr, mag, ph); for (let i = 0; i < N; i++) tot[i] += 20 * Math.log10(mag[i]); } return tot };
    const vivo = suma(E.nodes.hpf);
    const ref = new Float32Array(N);
    if (k) for (const m of AE[k]) { const fs = m.f.map(([t, f, q, g]) => { const b = ctx.createBiquadFilter(); b.type = t === 'PK' ? 'peaking' : t === 'LSC' ? 'lowshelf' : 'highshelf'; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; });
      const c = suma(fs); for (let i = 0; i < N; i++) ref[i] += c[i] / AE[k].length; }
    let mx = 0, rms = 0; for (let i = 0; i < N; i++) { const d = vivo[i] - ref[i]; mx = Math.max(mx, Math.abs(d)); rms += d * d; }
    const at = hz => { let j = 0; for (let i = 0; i < N; i++) if (Math.abs(fr[i] - hz) < Math.abs(fr[j] - hz)) j = i; return vivo[j]; };
    const f14 = new Float32Array([14000]), a14 = suma.call(null, E.nodes.hpf) && (() => { let t = 0; const m = new Float32Array(1), q = new Float32Array(1); for (const x of E.nodes.hpf) { x.getFrequencyResponse(f14, m, q); t += 20 * Math.log10(m[0]); } return t })();
    return { mx, rms: Math.sqrt(rms / N), pico: Math.max(...vivo), a40: at(40), a1k: at(1000), a10k: at(9500), a14k: a14, pre: 20 * Math.log10(E.nodes.preamp.gain.value), peq: E.eqPeakDb() };
  }, [k, AE]);
  const p = await mide('plata');
  ok(p.mx < .35, `la cadena que suena sigue al promedio de las 4 mediciones del filtro plateado (máx. ${p.mx.toFixed(2)} dB, RMS ${p.rms.toFixed(2)} dB)`);
  ok(p.a14k < -2, `ya no sube los agudos: a 14 kHz baja ${p.a14k.toFixed(1)} dB, como piden las mediciones (el perfil viejo, sacado de reviews, subía +2)`);

  console.log('En el panel:');
  await abrir('optEq'); await page.screenshot({ path: path.join(OUT, 'klean-panel.png') });
  ok(await page.evaluate(() => !!document.querySelector('[data-hp="klean-plata"].on') && !!document.getElementById('bajR')), 'el panel marca «Klean · filtro plateado» y muestra la perilla de Bajos');
  await page.click('[data-hp="klean-negra"]'); await page.waitForTimeout(200);
  const n = await mide('negra');
  ok(n.mx < .35, `con el filtro negro sigue a sus 4 mediciones (máx. ${n.mx.toFixed(2)} dB, RMS ${n.rms.toFixed(2)} dB)`);
  ok(await page.evaluate(() => localStorage.getItem('musica.v2.audifono') === 'klean-negra'), 'la elección se guarda en musica.v2.audifono');

  const b0 = await mide('negra');
  await page.evaluate(() => { const r = document.getElementById('bajR'); r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); });
  const b4 = await mide(null);
  ok(Math.abs((b4.a40 - b0.a40) - 4) < .35, `la perilla en +4 dB sube los graves ${(b4.a40 - b0.a40).toFixed(1)} dB a 40 Hz`);
  ok(Math.abs(b4.a1k - b0.a1k) < .3, `y no toca las voces (1 kHz cambia ${(b4.a1k - b0.a1k).toFixed(2)} dB)`);
  ok(b4.pico + b4.pre < .1 && Math.abs(b4.peq - b4.pico) < .5, `el preamp baja ${(-b4.pre).toFixed(1)} dB para que la curva (pico +${b4.pico.toFixed(1)} dB) no sature`);
  ok(await page.evaluate(() => localStorage.getItem('musica.v2.bajos') === '4' && document.querySelector('#bajR + em').textContent === '+4 dB'), 'la perilla se guarda en musica.v2.bajos y muestra +4 dB');

  await page.click('#hpAB'); const ab = await mide(null);
  ok(Math.abs(ab.a1k) < .3 && Math.abs(ab.a10k) < .3 && Math.abs(ab.a40 - 4) < .5, `en el lado B queda solo la perilla: 1 kHz ${ab.a1k.toFixed(2)}, 9,5 kHz ${ab.a10k.toFixed(2)}, 40 Hz +${ab.a40.toFixed(1)} dB`);
  ok(Math.abs(ab.pre - b4.pre) < .05, 'y los dos lados suenan con la misma base de volumen (mismo preamp)');
  await page.click('#hpAB'); const a2 = await mide(null);
  ok(Math.abs(a2.a10k - b4.a10k) < .2, 'al volver a A regresa la corrección');

  console.log('Camino del sonido:');
  const sn = await page.evaluate(() => { const q = document.getElementById('qual'), v = q.textContent; q.textContent = 'Alta resolución · FLAC 24 bit / 192 kHz'; const d = document.createElement('div'); d.innerHTML = senal(); q.textContent = v;
    return { t: d.textContent, sr: ac && ac.state === 'running' && AudioEngine.enhanced ? qKHz(ac.sampleRate) : '' } });
  ok(/FLAC 24 bit \/ 192 kHz/.test(sn.t) && (sn.sr ? sn.t.includes('Salida a ' + sn.sr) && sn.t.includes('de 192 kHz a ' + sn.sr) : /Directo al sistema/.test(sn.t)), `dice el archivo, la salida real y si se convierte (${sn.sr || 'directo'})`);

  console.log('Klean → Astral:');
  // diferencia Astral - Klean (mediciones de Jaytiss en AutoEq, niveladas entre 300 Hz y 3 kHz) en puntos sueltos
  const AST = { 30: .1, 60: .3, 100: -.4, 200: -.8, 500: 1, 1000: .6, 2000: -1.6, 3000: -1.1, 4000: -2, 5000: -3.4, 6000: -2.8 };
  const antes = await page.evaluate(() => AudioEngine.bajos);
  await page.evaluate(() => { const r = document.getElementById('bajR'); r.value = 0; r.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('[data-hp="klean-astral"]'); await page.waitForTimeout(900);
  const as = await page.evaluate(hz => { const E = AudioEngine, fr = new Float32Array(hz), t = hz.map(() => 0), m = new Float32Array(hz.length), q = new Float32Array(hz.length);
    for (const b of E.nodes.hpf) { b.getFrequencyResponse(fr, m, q); for (let i = 0; i < hz.length; i++) t[i] += 20 * Math.log10(m[i]); }
    return { t, nota: document.getElementById('psB').textContent, on: !!document.querySelector('[data-hp="klean-astral"].on') }; }, Object.keys(AST).map(Number));
  const peor = Math.max(...Object.values(AST).map((v, i) => Math.abs(v - as.t[i])));
  ok(peor < .4, `lo que suena lleva los Klean a la curva de los Astral (peor punto ${peor.toFixed(2)} dB entre 30 Hz y 6 kHz)`);
  ok(as.on && /Kiwi Ears Astral/.test(as.nota) && !/promedio de 4/.test(as.nota), 'el panel lo marca y explica qué hace');
  await page.screenshot({ path: path.join(OUT, 'klean-astral.png') });
  await page.click('[data-hp="klean-negra"]'); await page.evaluate(v => { const r = document.getElementById('bajR'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, antes); await page.waitForTimeout(200);

  console.log('Al recargar:');
  await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(400);
  const r = await page.evaluate(() => ({ hp: AudioEngine.hp, b: AudioEngine.bajos, viejo: localStorage.getItem('musica.audifono') }));
  ok(r.hp === 'klean-negra' && r.b === 4, `recuerda el filtro y la perilla (${r.hp}, +${r.b} dB)`);
  ok(r.viejo === 'klean-negra', 'la clave vieja musica.audifono (de la app real) quedó como estaba');
  await page.evaluate(() => { localStorage.removeItem('musica.v2.audifono'); localStorage.removeItem('musica.v2.bajos'); });

  await browser.close(); srv.close();
  if (errores.length) { console.log('ERRORES DE JS:\n' + errores.join('\n')); process.exit(1); }
  console.log(`\nOK: ${pasadas} comprobaciones, sin errores de JavaScript`);
})().catch(e => { console.error('FALLÓ:', e.message); process.exit(1); });
