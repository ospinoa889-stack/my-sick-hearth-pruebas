// Prueba de "Tu resumen": género, calidad, formato, periodos, porcentajes y casos límite.
// Uso: node tests/resumen.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');

const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'tests', 'out'), FIX = path.join(ROOT, 'tests', 'fixtures');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.flac': 'audio/flac' };
const srv = () => new Promise(res => { const s = http.createServer((req, rsp) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(rsp);
}).listen(0, '127.0.0.1', () => res(s)); });
const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube/i;
let n = 0; const ok = (c, msg) => { assert.ok(c, msg); n++; console.log('  ✓ ' + msg); };
const eq = (a, b, msg) => { assert.deepStrictEqual(a, b, msg + ' (obtuvo ' + JSON.stringify(a) + ')'); n++; console.log('  ✓ ' + msg); };

const dayStr = off => { const t = new Date(), d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const prevYear = (new Date().getFullYear() - 1) + '-06-15';

(async () => {
  const server = await srv(), base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errores = [];
  const nuevaPagina = async (seed) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } }), page = await ctx.newPage();
    page.on('pageerror', e => errores.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push('console: ' + m.text()); });
    if (seed) await page.addInitScript(s => { if (!sessionStorage.getItem('sembrado')) { sessionStorage.setItem('sembrado', '1'); localStorage.setItem('musica.escuchas', s); } }, JSON.stringify(seed));
    await page.goto(base + '/src/reproductor.html', { waitUntil: 'load' });
    await page.waitForTimeout(600);
    return page;
  };
  const ticks = (page, segs) => page.evaluate(s => { const a = document.getElementById('audio'); const t0 = a.currentTime; stLastT = t0; for (let i = 1; i <= s; i++) { a.currentTime = Math.min(t0 + i, a.duration - 0.5); stTick(); stLastT = a.currentTime; } }, segs);
  const cargar = async (page, f) => { await page.setInputFiles('#songInput', path.join(FIX, f)); await page.waitForFunction(() => curInfo && curInfo.q && curInfo.g, null, { timeout: 8000 }); await page.waitForTimeout(300); };
  const abrir = async (page) => { await page.evaluate(() => document.getElementById('optRes').click()); await page.waitForTimeout(400); };
  const periodo = async (page, per) => { await page.evaluate(p => document.querySelector('[data-per="' + p + '"]').click(), per); await page.waitForTimeout(150); };
  const secciones = page => page.evaluate(() => {   // { titulo: [{nombre, texto}] } leyendo el DOM del panel
    const out = {}; let cur = null; for (const el of document.getElementById('psB').children) {
      if (el.classList.contains('eqh')) { cur = el.textContent.trim(); out[cur] = []; }
      else if (cur && el.classList.contains('rs-row')) out[cur].push(el.querySelector('em').textContent);
    } return out; });

  // ---------- 1. Unidad: normalización de género y lectura de TCON ----------
  console.log('1) Género: normalización');
  const pg0 = await nuevaPagina();
  const casos = await pg0.evaluate(() => ({
    a: normGenre('(17)'), b: normGenre('(17)Rock'), c: normGenre('Rock'), d: normGenre('17'), e: normGenre('Hip-Hop/Rap'),
    f: normGenre('Soul\0Funk'), g: normGenre('Pop; Rock'), h: normGenre('(RX)'), i: normGenre(''), j: normGenre('(255)'), k: normGenre('(7)Hip Hop'), l: normGenre(undefined) }));
  eq(casos.a, 'Rock', 'TCON "(17)" -> Rock'); eq(casos.b, 'Rock', '"(17)Rock" -> Rock'); eq(casos.c, 'Rock', '"Rock" se queda'); eq(casos.d, 'Rock', '"17" -> Rock');
  eq(casos.e, 'Hip-Hop/Rap', '"Hip-Hop/Rap" es un solo género'); eq(casos.f, 'Soul', 'varios valores con nulo -> el primero'); eq(casos.g, 'Pop', 'varios con ";" -> el primero');
  eq([casos.h, casos.i, casos.j, casos.l], ['', '', '', ''], '"(RX)", vacío, número fuera de lista y undefined -> sin género'); eq(casos.k, 'Hip Hop', '"(7)Hip Hop" usa el texto');
  // ID3v2.3 sintético con TCON "(17)" y TIT2
  const tcon = await pg0.evaluate(() => {
    const frame = (id, txt) => { const b = [...txt].map(c => c.charCodeAt(0)); const body = [0, ...b]; return [...id].map(c => c.charCodeAt(0)).concat([0, 0, 0, body.length, 0, 0], body); };
    const fr = [...frame('TIT2', 'Hola'), ...frame('TCON', '(17)')], sz = fr.length;
    const u8 = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, (sz >> 7) & 127, sz & 127, ...fr]);
    const t = readTags(u8.buffer); return { raw: t.genre, norm: normGenre(t.genre), title: t.title }; });
  eq(tcon, { raw: '(17)', norm: 'Rock', title: 'Hola' }, 'parseID3 lee TCON "(17)" y normGenre da Rock');
  // Etiquetas reales de los fixtures
  for (const [f, esperado] of [['prueba1.mp3', 'Hip-Hop/Rap'], ['prueba2.flac', 'Neo-Soul']]) {
    const b64 = fs.readFileSync(path.join(FIX, f)).toString('base64');
    const g = await pg0.evaluate(b => { const u = Uint8Array.from(atob(b), c => c.charCodeAt(0)); return normGenre(readTags(u.buffer).genre); }, b64);
    eq(g, esperado, f + ': readTags devuelve género ' + esperado);
  }
  await pg0.context().close();

  // ---------- 2. Escuchar de verdad, guardar en la clave nueva, no tocar la vieja ----------
  console.log('2) Escuchar prueba1 y prueba2 (>30 s simulados)');
  const hoy = dayStr(0), hace3 = dayStr(3), hace20 = dayStr(20);
  const sem = { v: 1, t: { 'Viejo|1': { n: 5, s: 900, first: 1, last: 2, ti: 'Canción vieja', ar: 'Artista viejo', m: { [hace20.slice(0, 7)]: 5 } } },
    d: { [hoy]: 600, [hace3]: 1200, [hace20]: 1800, [prevYear]: 4800 }, h: Array(24).fill(0) };
  sem.h[22] = 5000;
  const pg = await nuevaPagina(sem);
  const antes = await pg.evaluate(() => JSON.parse(localStorage.getItem('musica.escuchas')));
  eq(Object.keys(antes).sort(), ['d', 'h', 't', 'v'], 'clave original sembrada con 4 campos de primer nivel');
  await cargar(pg, 'prueba1.mp3'); await ticks(pg, 35);
  await cargar(pg, 'prueba2.flac'); await ticks(pg, 35);
  await pg.evaluate(() => stSave(true));
  const st = await pg.evaluate(() => JSON.parse(localStorage.getItem('musica.escuchas')));
  const inf = await pg.evaluate(() => JSON.parse(localStorage.getItem('musica.v2.escuchasInfo')));
  console.log('   musica.v2.escuchasInfo.s =', JSON.stringify(inf.s));
  const k1 = Object.keys(inf.s).find(k => k.startsWith('prueba1.mp3')), k2 = Object.keys(inf.s).find(k => k.startsWith('prueba2.flac'));
  ok(k1 && k2, 'hay registro de ambas canciones en musica.v2.escuchasInfo');
  eq(inf.s[k1], { g: 'Hip-Hop/Rap', q: 'lossy', f: 'MP3' }, 'prueba1: género Hip-Hop/Rap, calidad con pérdida, formato MP3');
  eq(inf.s[k2], { g: 'Neo-Soul', q: 'hires', f: 'FLAC' }, 'prueba2: género Neo-Soul, calidad Hi-Res, formato FLAC');
  ok(inf.d[hoy][k1] > 25 && inf.d[hoy][k2] > 25, 'segundos por día y canción registrados (' + inf.d[hoy][k1] + ' s y ' + inf.d[hoy][k2] + ' s)');
  ok(inf.p[hoy][k1] === 1 && inf.p[hoy][k2] === 1, 'una escucha contada por canción en el día de hoy');
  // la clave original conserva su estructura
  eq(Object.keys(st).sort(), Object.keys(antes).sort(), 'musica.escuchas: mismas claves de primer nivel');
  eq(st.t['Viejo|1'], antes.t['Viejo|1'], 'musica.escuchas: la canción sembrada queda idéntica');
  const permitidos = new Set(['n', 's', 'first', 'last', 'ti', 'ar', 'al', 'm']);
  ok(Object.values(st.t).every(e => Object.keys(e).every(c => permitidos.has(c))), 'musica.escuchas: las canciones nuevas solo tienen los campos de siempre (n,s,first,last,ti,ar,al,m)');
  ok(!('g' in st.t[k1]) && !('q' in st.t[k1]), 'ningún campo nuevo (género/calidad) en musica.escuchas');

  // ---------- 3. Panel ----------
  console.log('3) Panel "Tu resumen"');
  await abrir(pg);
  const botones = await pg.evaluate(() => [...document.querySelectorAll('[data-per]')].map(b => b.textContent));
  eq(botones, ['7 días', '30 días', 'Este año', 'Siempre'], 'periodos: 7 días, 30 días, Este año, Siempre');
  const titulos = await pg.evaluate(() => [...document.querySelectorAll('#psB .eqh')].map(e => e.textContent));
  ok(titulos.includes('Géneros') && titulos.includes('Calidad de sonido'), 'hay secciones Géneros y Calidad de sonido (' + titulos.join(' | ') + ')');
  ok(await pg.evaluate(() => document.querySelectorAll('#psB .rs-bars > div').length > 0), 'hay gráfico de barras de días recientes');
  const sec = await secciones(pg), pcts = a => a.map(t => +t.match(/(\d+)%/)[1]);
  const sg = pcts(sec['Géneros']), sq = pcts(sec['Calidad de sonido']);
  ok(Math.abs(sg.reduce((a, b) => a + b, 0) - 100) <= 1, 'géneros suman 100% (' + sg.join('+') + ')');
  ok(Math.abs(sq.reduce((a, b) => a + b, 0) - 100) <= 1, 'calidad suma 100% (' + sq.join('+') + ')');
  const txt = await pg.evaluate(() => document.getElementById('psB').innerText);
  ok(/Hip-Hop\/Rap/.test(txt) && /Neo-Soul/.test(txt) && /Hi-Res/.test(txt) && /Con pérdida/.test(txt) && /Sin pérdida \(CD\)/.test(txt), 'se ven los géneros y las tres calidades');
  ok(/Formato más escuchado/i.test(txt) && /(MP3|FLAC)/.test(txt), 'se ve "Formato más escuchado"');
  ok(/solo sobre las canciones cuyo género o calidad se conoce/.test(txt), 'nota: porcentajes solo sobre canciones con dato conocido');
  ok(!/NaN|undefined|Infinity/.test(txt), 'sin NaN/undefined en el panel');
  await pg.screenshot({ path: path.join(OUT, 'resumen-arriba.png') });
  await pg.evaluate(() => { const b = document.getElementById('psB'); b.scrollTop = b.scrollHeight; }); await pg.waitForTimeout(150);
  await pg.screenshot({ path: path.join(OUT, 'resumen-abajo.png') });
  await pg.evaluate(() => { document.getElementById('psB').scrollTop = 0; });

  // periodos con ST.d sembrado: la cifra del héroe debe coincidir con la suma independiente
  const dTot = await pg.evaluate(() => ST.d);
  const suma = ks => ks.reduce((a, k) => a + (dTot[k] || 0), 0);
  const yr = new Date().getFullYear() + '-';
  const esperado = {
    '7d': suma([0, 1, 2, 3, 4, 5, 6].map(dayStr)),
    '30d': suma(Array.from({ length: 30 }, (_, i) => dayStr(i))),
    'ano': suma(Object.keys(dTot).filter(k => k.startsWith(yr))),
    'todo': suma(Object.keys(dTot)) };
  const heroes = {};
  for (const per of ['7d', '30d', 'ano', 'todo']) {
    await periodo(pg, per);
    heroes[per] = await pg.evaluate(() => document.querySelector('.rs-hero b').textContent);
    const exp = await pg.evaluate(s => durTxt(s), esperado[per]);
    eq(heroes[per], exp, per + ': el tiempo total coincide con la suma de ST.d del periodo (' + exp + ')');
  }
  ok(esperado['7d'] < esperado['30d'] && esperado['30d'] < esperado['todo'] && esperado['ano'] < esperado['todo'] && (new Date().getMonth() === 0 || esperado['30d'] <= esperado['ano']), 'las cifras crecen de forma coherente: 7d < 30d < siempre, año < siempre y (salvo en enero, cuando los 30 días incluyen diciembre) 30d <= año');
  ok(heroes['7d'] !== heroes['30d'] && heroes['ano'] !== heroes['todo'] && heroes['30d'] !== heroes['todo'], 'las cifras mostradas cambian entre 7d/30d y entre año/siempre');
  // barras: 7 días en 7d; en "siempre" los últimos días con escucha
  await periodo(pg, '7d'); eq(await pg.evaluate(() => document.querySelectorAll('.rs-bars > div').length), 7, '7d: 7 barras');
  await periodo(pg, 'todo'); eq(await pg.evaluate(() => document.querySelectorAll('.rs-bars > div').length), 4, 'siempre: las 4 fechas con escucha sembradas');
  await pg.context().close();

  // ---------- 4. Casos límite ----------
  console.log('4) Casos límite');
  const vacia = await nuevaPagina(null); await abrir(vacia);
  let t0 = await vacia.evaluate(() => document.getElementById('psB').innerText);
  ok(/Todavía no hay escuchas/.test(t0) && !/NaN|undefined/.test(t0), 'ST vacío: mensaje en vez de secciones, sin NaN');
  for (const per of ['30d', 'ano', 'todo']) { await periodo(vacia, per); t0 = await vacia.evaluate(() => document.getElementById('psB').innerText); ok(!/NaN|undefined/.test(t0), 'ST vacío, ' + per + ': sin NaN'); }
  await vacia.context().close();
  const sinG = await nuevaPagina(sem); await abrir(sinG);
  for (const per of ['7d', '30d', 'ano', 'todo']) {
    await periodo(sinG, per); const t = await sinG.evaluate(() => document.getElementById('psB').innerText);
    ok(!/NaN|undefined|Infinity/.test(t), 'sin ningún género/calidad, ' + per + ': sin NaN');
    if (per === 'todo') ok(/Aún no hay géneros/.test(t) && /Aún no hay datos de calidad/.test(t) && !/%/.test((t.split(/géneros/i)[1] || '').split(/calidad de sonido/i)[0]), 'sin géneros: mensaje en vez de sección vacía ni porcentajes');
  }
  await sinG.screenshot({ path: path.join(OUT, 'resumen-sin-datos.png') });
  await sinG.context().close();
  // INF corrupta no rompe
  const mala = await browser.newPage({ viewport: { width: 412, height: 915 } });
  await mala.addInitScript(() => localStorage.setItem('musica.v2.escuchasInfo', '{no es json'));
  await mala.goto(base + '/src/reproductor.html'); await mala.waitForTimeout(500); await abrir(mala);
  ok(await mala.evaluate(() => document.getElementById('psB').innerText.length > 0), 'clave nueva corrupta: el panel abre igual');

  await browser.close(); server.close();
  if (errores.length) { console.log('ERRORES JS:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nOK: ' + n + ' comprobaciones, sin errores de JavaScript');
})().catch(e => { console.error('FALLÓ:', e.message || e); process.exit(1); });
