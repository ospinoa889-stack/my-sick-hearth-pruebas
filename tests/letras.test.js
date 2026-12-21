// Pruebas de la vista de letras: tamaño, pantalla encendida, verso en la pantalla de bloqueo y palabra por palabra.
// Uso: node tests/letras.test.js   (desde la raíz del proyecto). Sale con código 1 si falla algo.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'tests', 'out');
const FIX = path.join(ROOT, 'tests', 'fixtures');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };
const LRC1 = fs.readFileSync(path.join(FIX, 'prueba1.lrc'), 'utf8'), LRC2 = fs.readFileSync(path.join(FIX, 'prueba2.lrc'), 'utf8');

// El reproductor de antes de este cambio (primer commit de la rama), para comparar que las letras normales no cambian.
let ORIG = null;
try { ORIG = execSync('git show 3c3de96:src/reproductor.html', { cwd: ROOT, maxBuffer: 64 << 20 }).toString(); } catch (e) { console.log('(sin git: se salta la comparación con la versión anterior)'); }

// Página "padre" mínima que hace de inicio: mete el reproductor en un iframe msh-embed y le manda la canción con su .lrc al lado.
const PADRE = `<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe name="msh-embed" src="/src/reproductor.html" style="border:0;width:412px;height:915px" allow="autoplay"></iframe>
<script>
window.__media = [];
const fr = document.querySelector('iframe');
addEventListener('message', async e => {
  const d = e.data || {};
  if (d.type === 'msh-media') window.__media.push({ title: d.meta.title, artist: d.meta.artist, t: performance.now() });
  if (d.type === 'msh-ready' && !window.__sent) { window.__sent = 1;
    const f = new File([await (await fetch('/tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' });
    const s = new File([await (await fetch('/tests/fixtures/prueba1.lrc')).blob()], 'prueba1.lrc', { type: 'text/plain' });
    fr.contentWindow.postMessage({ type: 'msh-play', files: [f], side: [s], meta: [{}], index: 0 }, '*');
  }
});
</script>`;

function serve() {
  return new Promise(res => {
    const s = http.createServer((req, rsp) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      if (u === '/__padre.html') { rsp.writeHead(200, { 'Content-Type': 'text/html' }); return rsp.end(PADRE); }
      if (u === '/__orig.html' && ORIG) { rsp.writeHead(200, { 'Content-Type': 'text/html' }); return rsp.end(ORIG); }
      const p = path.join(ROOT, u.replace(/\/$/, '/index.html'));
      if (!p.startsWith(ROOT) || !fs.existsSync(p)) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(s));
  });
}

// Espía de Wake Lock y de la metadata (corre en todas las páginas y marcos antes que la app).
const ESPIA = () => {
  window.__wl = [];
  const fake = { request: async type => { window.__wl.push('request:' + type);
    const ls = []; return window.__wlLast = { released: false, type, addEventListener: (n, f) => ls.push(f), release: async function () { if (this.released) return; this.released = true; window.__wl.push('release'); ls.forEach(f => f()); } }; } };
  try { Object.defineProperty(Navigator.prototype, 'wakeLock', { configurable: true, get: () => fake }); } catch (e) {}
  window.__metaN = 0;
  if (window.MediaMetadata) { const MM = window.MediaMetadata; window.MediaMetadata = class extends MM { constructor(o) { super(o); window.__metaN++; (window.__metaLog = window.__metaLog || []).push(o.title + ' @' + (document.getElementById('audio') || {}).currentTime + ' ' + new Error().stack.split('\n').slice(2, 5).join(' | ')); } }; }
};

const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube|cdnjs/i;
let fallos = 0, oks = 0;
const ok = (c, msg, extra) => { if (c) { oks++; console.log('  ✔ ' + msg); } else { fallos++; console.log('  ✘ ' + msg + (extra !== undefined ? '  →  ' + JSON.stringify(extra) : '')); } };

(async () => {
  const srv = await serve(), base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errores = [];
  const nueva = async (nombre, espia = true) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
    if (espia) await ctx.addInitScript(ESPIA);
    // sin internet en este entorno: LRCLIB y lyrics.ovh responden "no está" al instante (si no, la app reintenta ~30 s); lo demás se corta
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => /lrclib|lyrics\.ovh/.test(r.request().url()) ? r.fulfill({ status: 404, contentType: 'application/json', body: '{}', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', e => errores.push(`[${nombre}] pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
    return { ctx, page };
  };
  const cargar = async (page, url, audio) => {
    await page.goto(base + url, { waitUntil: 'load' });
    await page.waitForTimeout(600);
    await page.setInputFiles('#songInput', path.join(FIX, audio));
    // la demo de arranque también tiene duración: se espera a que el título ya sea el del archivo y la búsqueda de letra haya terminado
    await page.waitForFunction(() => { const t = document.getElementById('title').textContent; return document.getElementById('audio').duration > 0 && t && t !== 'Canción de prueba' && document.getElementById('sLyr').textContent !== 'buscando…'; }, null, { timeout: 30000 });
    await page.waitForTimeout(1000);   // y que no arranque otra búsqueda detrás (la demo de arranque puede terminar tarde)
    await page.waitForFunction(() => document.getElementById('sLyr').textContent !== 'buscando…', null, { timeout: 30000 });
  };
  const abrir = page => page.evaluate(() => window.letrasAbrir(true));
  const menu = async page => { if (!(await page.$('#lyrMenu.open'))) await page.click('#lyrMenuBtn'); await page.waitForTimeout(300); };
  const pegar = async (page, texto) => {
    await menu(page); await page.click('#lyrEdit');
    await page.fill('#lyrText', texto); await page.click('#lyrSave');
    const primera = texto.split('\n').map(l => l.replace(/\[[^\]]*\]|<[^>]*>/g, '').trim()).find(Boolean);
    await page.waitForFunction(p => !document.getElementById('lyr').classList.contains('edit') && document.querySelector('#lyrList p') && document.querySelector('#lyrList p:not(.dots)').textContent === p, primera);
  };
  const ir = (page, t) => page.evaluate(t => new Promise(r => { const a = document.getElementById('audio'); a.addEventListener('seeked', () => r(), { once: true }); a.currentTime = t; }), t);
  const esperarT = (page, t) => page.waitForFunction(t => document.getElementById('audio').currentTime >= t, t, { timeout: 15000 });
  const vista = page => page.evaluate(() => [...document.querySelectorAll('#lyrList p')].map(p => ({ t: p.textContent, c: p.className, w: p.querySelectorAll('.w').length })));
  const fs0 = page => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#lyrList p:not(.sp):not(.dots)')).fontSize));

  /* ---------- 1. Letra normal (prueba1.lrc): igual que antes, tamaño y pantalla encendida ---------- */
  console.log('1) Letra normal, tamaño y pantalla encendida (modo independiente)');
  const A = await nueva('independiente');
  await cargar(A.page, '/src/reproductor.html', 'prueba1.mp3');
  await A.page.evaluate(() => document.getElementById('audio').pause());
  await abrir(A.page); await A.page.waitForTimeout(500);
  await pegar(A.page, LRC1);
  await ir(A.page, 5.5); await A.page.waitForTimeout(400);
  const v1 = await vista(A.page);
  ok(v1.map(x => x.t).join('|') === 'Primera línea de prueba|Segunda línea de prueba|Tercera línea|Cuarta línea', 'las 4 líneas de prueba1.lrc, sin cambios', v1);
  ok(v1.every(x => x.w === 0), 'sin trozos palabra por palabra en una letra normal');
  ok(v1.filter(x => /\bon\b/.test(x.c)).map(x => x.t).join() === 'Segunda línea de prueba', 'a los 5,5 s la línea activa es la segunda', v1);
  if (ORIG) {
    const O = await nueva('original', false);
    await cargar(O.page, '/__orig.html', 'prueba1.mp3');
    await O.page.evaluate(() => document.getElementById('audio').pause());
    await abrir(O.page); await O.page.waitForTimeout(500);
    await pegar(O.page, LRC1); await ir(O.page, 5.5); await O.page.waitForTimeout(400);
    const vo = await vista(O.page), html = p => p.evaluate(() => document.getElementById('lyrList').innerHTML.replace(/ class=""/g, ''));   // class="" vacío = sin clase
    ok(JSON.stringify(vo) === JSON.stringify(v1) && await html(O.page) === await html(A.page), 'mismo HTML de la letra que la versión anterior', { antes: vo, ahora: v1 });
    const [fo, fa] = [await fs0(O.page), await fs0(A.page)];
    ok(fo === fa, 'mismo tamaño de letra por defecto que antes (' + fa + ' px)', { antes: fo, ahora: fa });
    await O.ctx.close();
  }
  await A.page.screenshot({ path: path.join(OUT, 'letra-normal.png') });

  // tamaño
  const f100 = await fs0(A.page);
  await menu(A.page);
  for (let i = 0; i < 3; i++) await A.page.click('#lyrTamMas');
  const f130 = await fs0(A.page);
  ok(Math.abs(f130 / f100 - 1.3) < .01, `A+ ×3 → 130 %: ${f100}px → ${f130}px`, { f100, f130 });
  ok(await A.page.textContent('#lyrTamTxt') === '130 %', 'el menú dice 130 %');
  await A.page.screenshot({ path: path.join(OUT, 'letra-menu.png') });
  for (let i = 0; i < 12; i++) await A.page.click('#lyrTamMas', { force: true });
  ok(await A.page.textContent('#lyrTamTxt') === '160 %' && await A.page.isDisabled('#lyrTamMas'), 'tope en 160 % (A+ desactivado)');
  await A.page.screenshot({ path: path.join(OUT, 'letra-160.png') });
  for (let i = 0; i < 12; i++) await A.page.click('#lyrTamMenos', { force: true });
  ok(await A.page.textContent('#lyrTamTxt') === '70 %' && Math.abs(await fs0(A.page) / f100 - .7) < .01, 'mínimo 70 %');
  await A.page.screenshot({ path: path.join(OUT, 'letra-70.png') });
  await A.page.click('#lyrTamRst');
  ok(Math.abs(await fs0(A.page) - f100) < .01, 'Restablecer vuelve a 100 %');
  for (let i = 0; i < 3; i++) await A.page.click('#lyrTamMas');
  ok(await A.page.evaluate(() => localStorage.getItem('musica.v2.letraTam')) === '1.3', 'se guarda en musica.v2.letraTam');

  // pantalla encendida: activar con la letra abierta pide el bloqueo; cerrar lo suelta; reabrir lo vuelve a pedir
  await A.page.evaluate(() => { window.__wl.length = 0; });
  await A.page.click('#lyrPant');
  await A.page.waitForTimeout(100);
  ok(JSON.stringify(await A.page.evaluate(() => window.__wl)) === '["request:screen"]', "activar la opción con la letra abierta llama wakeLock.request('screen')", await A.page.evaluate(() => window.__wl));
  await A.page.click('#lyrClose'); await A.page.waitForTimeout(100);
  ok((await A.page.evaluate(() => window.__wl)).slice(-1)[0] === 'release', 'cerrar la letra llama release()', await A.page.evaluate(() => window.__wl));
  await abrir(A.page); await A.page.waitForTimeout(100);
  ok(JSON.stringify(await A.page.evaluate(() => window.__wl)) === '["request:screen","release","request:screen"]', 'abrir otra vez lo vuelve a pedir', await A.page.evaluate(() => window.__wl));
  // el sistema lo suelta al ocultar la pestaña: al volver se pide de nuevo (simulado)
  await A.page.evaluate(async () => {
    window.__wl.length = 0;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));   // con el bloqueo vivo no se pide otro
  });
  await A.page.waitForTimeout(50);
  ok((await A.page.evaluate(() => window.__wl)).length === 0, 'volver a la pestaña con el bloqueo vivo no pide otro');
  await A.page.evaluate(async () => { await window.__wlLast.release(); window.__wl.length = 0; document.dispatchEvent(new Event('visibilitychange')); });   // el sistema lo soltó (pestaña oculta) y se vuelve
  await A.page.waitForTimeout(50);
  ok(JSON.stringify(await A.page.evaluate(() => window.__wl)) === '["request:screen"]', 'si el sistema lo soltó, al volver a la pestaña con la letra abierta se pide otra vez', await A.page.evaluate(() => window.__wl));

  // persistencia tras recargar (la letra pegada vuelve desde IndexedDB)
  await cargar(A.page, '/src/reproductor.html', 'prueba1.mp3');
  await A.page.evaluate(() => document.getElementById('audio').pause());
  await abrir(A.page); await A.page.waitForTimeout(400);
  ok(await A.page.textContent('#lyrTamTxt') === '130 %' && Math.abs(await fs0(A.page) / f100 - 1.3) < .01, 'tras recargar sigue en 130 % (font-size ' + await fs0(A.page) + ' px)');
  ok(await A.page.evaluate(() => window.__wl.join()) === 'request:screen', 'tras recargar, abrir la letra pide el bloqueo (opción guardada)', await A.page.evaluate(() => window.__wl));

  /* ---------- 2. Verso en la pantalla de bloqueo (modo independiente: navigator.mediaSession) ---------- */
  console.log('2) Letra en la pantalla de bloqueo (modo independiente)');
  const titulo = await A.page.textContent('#title'), artista = await A.page.textContent('#artist');
  const meta = () => A.page.evaluate(() => { const m = navigator.mediaSession.metadata; return { title: m && m.title, artist: m && m.artist, n: window.__metaN }; });
  await A.page.evaluate(() => window.letrasAbrir(false));
  await ir(A.page, 3.6);
  await A.page.evaluate(() => document.getElementById('audio').play());
  await A.page.waitForTimeout(300);
  ok((await meta()).title === titulo, 'con la opción apagada la notificación muestra la canción (' + titulo + ')', await meta());
  await abrir(A.page); await menu(A.page); await A.page.click('#lyrBloq'); await A.page.evaluate(() => window.letrasAbrir(false));
  ok(await A.page.evaluate(() => localStorage.getItem('musica.v2.letraBloqueo')) === '1', 'se guarda en musica.v2.letraBloqueo');
  let m = await meta();
  ok(m.title === 'Primera línea de prueba' && m.artist === titulo + (artista ? ' · ' + artista : ''), 'al activarla: verso actual como título y "Canción · Artista"', m);
  await esperarT(A.page, 5.2);
  await A.page.waitForTimeout(150);
  m = await meta();
  ok(m.title === 'Segunda línea de prueba', 'al cruzar 0:05 pasa al segundo verso', m);
  const n0 = m.n;
  await esperarT(A.page, 8.6);
  ok((await meta()).n === n0, 'entre 0:05 y 0:08,6 no se manda nada más (una vez por línea)', { antes: n0, despues: (await meta()).n });
  await esperarT(A.page, 9.25);
  m = await meta();
  ok(m.title === 'Tercera línea' && m.n === n0 + 1, 'al cruzar 0:09: tercer verso, una sola actualización', m);
  await abrir(A.page); await menu(A.page); await A.page.click('#lyrBloq'); await A.page.evaluate(() => window.letrasAbrir(false));
  m = await meta();
  ok(m.title === titulo && m.artist === artista, 'al apagarla vuelve al título y artista de la canción', m);

  // caso límite: letra sin sincronizar con la opción activa
  await abrir(A.page); await menu(A.page); await A.page.click('#lyrBloq');
  await pegar(A.page, 'Una letra sin tiempos\nSegunda línea\n\nTercera');
  await A.page.evaluate(() => window.letrasAbrir(false));
  const nA = (await meta()).n;
  await A.page.waitForTimeout(1500);
  m = await meta();
  ok(m.title === titulo && m.n === nA, 'letra sin sincronizar + opción activa: la notificación sigue con la canción y no se reenvía', m);
  ok(await A.page.evaluate(() => window.letrasVerso()) === '', 'letrasVerso() da vacío con texto plano');

  /* ---------- 3. Palabra por palabra (prueba2.lrc) ---------- */
  console.log('3) Palabra por palabra');
  const B = await nueva('palabras');
  await cargar(B.page, '/src/reproductor.html', 'prueba2.flac');
  await B.page.evaluate(() => document.getElementById('audio').pause());
  await abrir(B.page); await B.page.waitForTimeout(400);
  await pegar(B.page, LRC2);
  const palabraEn = async t => { await ir(B.page, t); await B.page.waitForTimeout(250); return B.page.evaluate(() => {
    const on = document.querySelector('#lyrList p.on');
    return { linea: on && on.textContent, on: [...document.querySelectorAll('#lyrList p.on .w-on')].map(s => s.textContent), ya: [...document.querySelectorAll('#lyrList p.on .w-ya')].map(s => s.textContent),
      cls: on && on.querySelector('.w-on') ? on.querySelector('.w-on').className : '', op: on && on.querySelector('.w-on') ? [getComputedStyle(on.querySelector('.w-on')).opacity, getComputedStyle(on.querySelector('.w:not(.w-on):not(.w-ya)') || on).opacity] : null,
      todo: document.getElementById('lyrList').textContent };
  }); };
  let w = await palabraEn(1.7);
  ok(w.linea === 'Palabra por palabra' && w.on.join() === 'por ' && w.ya.join() === 'Palabra ', 'a 1,7 s suena "por" (w-on) y "Palabra" ya pasó (w-ya)', w);
  ok(/w-on/.test(w.cls) && w.op && w.op[0] === '1' && parseFloat(w.op[1]) < 1, 'la palabra que suena tiene su clase y se ve distinta de las que faltan', w.op);
  await B.page.waitForTimeout(300);
  await B.page.screenshot({ path: path.join(OUT, 'letra-palabras.png') });
  w = await palabraEn(6.5);
  ok(w.linea === 'Segunda línea sincronizada' && w.on.join() === 'sincronizada', 'a 6,5 s: segunda línea, palabra "sincronizada"', w);
  ok(!/<\d+:/.test(w.todo), 'ninguna línea muestra marcas "<00:"', w.todo);
  ok(await B.page.evaluate(() => window.letrasActual().lineas.every(l => !/<\d+:/.test(l.texto))), 'el texto de las líneas (lo que lee la app real) tampoco lleva marcas');
  ok(await B.page.evaluate(() => window.letrasActual().lrc.includes('<00:01.60>')), 'lo guardado sigue siendo el .lrc tal cual (con sus marcas)');
  await B.ctx.close();

  /* ---------- 4. Dentro de la app (iframe msh-embed): .lrc junto al audio y mensaje msh-media al padre ---------- */
  console.log('4) Dentro de un iframe msh-embed');
  const C = await nueva('iframe');
  await C.page.goto(base + '/__padre.html', { waitUntil: 'load' });
  const fr = await (await C.page.waitForSelector('iframe')).contentFrame();
  await fr.waitForFunction(() => document.getElementById('sLyr').textContent === 'sincronizada', null, { timeout: 20000 });
  ok(true, 'la letra llega del .lrc vecino (sincronizada)');
  await fr.evaluate(() => { const a = document.getElementById('audio'); a.pause(); a.currentTime = 3.5; });
  await fr.evaluate(() => window.letrasAbrir(true)); await fr.click('#lyrMenuBtn'); await C.page.waitForTimeout(300); await fr.click('#lyrBloq');
  await fr.evaluate(() => window.letrasAbrir(false));
  await C.page.evaluate(() => { window.__media.length = 0; });
  await fr.evaluate(() => document.getElementById('audio').play());
  await fr.waitForFunction(() => document.getElementById('audio').currentTime >= 5.3, null, { timeout: 15000 });
  const med = await C.page.evaluate(() => window.__media.map(x => x.title));
  const tit = await fr.textContent('#title');
  ok(med[0] === 'Primera línea de prueba' && med[med.length - 1] === 'Segunda línea de prueba', 'el padre recibe msh-media con el verso al cruzar 0:05', med);
  ok(med.filter(x => x === 'Segunda línea de prueba').length === 1, 'un solo mensaje para la segunda línea', med);
  await fr.evaluate(() => window.letrasAbrir(true)); await C.page.waitForTimeout(200);
  if (!(await fr.$('#lyrMenu.open'))) await fr.click('#lyrMenuBtn');
  await C.page.waitForTimeout(300); await fr.click('#lyrBloq');
  await C.page.waitForTimeout(100);
  const ult = await C.page.evaluate(() => window.__media.slice(-1)[0]);
  ok(ult.title === tit, 'al apagarla el padre recibe otra vez el título de la canción', ult);
  ok(await fr.evaluate(() => navigator.mediaSession.metadata && navigator.mediaSession.metadata.title) === tit, 'y la metadata del propio iframe también vuelve a la canción');
  await C.page.screenshot({ path: path.join(OUT, 'letra-iframe.png') });
  await C.ctx.close();
  await A.ctx.close();

  /* ---------- 5. Wake Lock de verdad (sin espía): no debe romper nada ---------- */
  console.log('5) Wake Lock real de Chromium');
  const D = await nueva('wakelock-real', false);
  try { await D.ctx.grantPermissions(['screen-wake-lock'], { origin: base }); } catch (e) { console.log('   (no se pudo conceder el permiso:', e.message + ')'); }
  await D.page.goto(base + '/src/reproductor.html', { waitUntil: 'load' });
  const warns = []; D.page.on('console', m => { if (/pantalla/.test(m.text())) warns.push(m.text()); });
  await D.page.evaluate(() => { localStorage.setItem('musica.v2.letraPantalla', '1'); });
  await D.page.reload({ waitUntil: 'load' }); await D.page.waitForTimeout(500);
  const real = await D.page.evaluate(async () => {
    const R = navigator.wakeLock.request.bind(navigator.wakeLock), log = window.__real = [];
    navigator.wakeLock.request = async t => { const l = await R(t); log.push('obtenido'); l.addEventListener('release', () => log.push('soltado')); return l; };
    window.letrasAbrir(true); await new Promise(r => setTimeout(r, 500));
    window.letrasAbrir(false); await new Promise(r => setTimeout(r, 200));
    if (log.join() !== '' ) return { soporta: true, real: log.join() };
    let s = null; try { s = await navigator.wakeLock.request('screen'); await s.release(); } catch (e) { return { soporta: 'wakeLock' in navigator, err: e.name + ': ' + e.message }; }
    return { soporta: 'wakeLock' in navigator, err: null };
  });
  console.log('   Chromium headless:', JSON.stringify(real), warns.length ? 'aviso: ' + warns[0] : '');
  ok(!real.real || real.real === 'obtenido,soltado', 'con la API real: se obtiene al abrir y se suelta al cerrar', real);
  await D.ctx.close();

  await browser.close(); srv.close();
  if (errores.length) { fallos++; console.log('ERRORES DE JS:\n' + errores.join('\n')); }
  console.log(`\n${oks} bien, ${fallos} mal`);
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
