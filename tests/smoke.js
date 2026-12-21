// Prueba de humo: abre la app y el reproductor, carga un audio y junta los errores.
// Uso: node tests/smoke.js [archivo de audio]   (desde la raíz del proyecto)
// Sale con código 1 si hay errores de JavaScript en la página.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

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

// Errores que vienen de la red bloqueada del entorno de pruebas, no de la app.
const RUIDO = /net::ERR_|Failed to load resource|ERR_PROXY|ERR_TUNNEL|fonts\.g|googleapis|lrclib|deezer|musicbrainz|lyrics\.ovh|youtube/i;

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const audioFile = path.resolve(process.argv[2] || path.join(ROOT, 'tests/fixtures/prueba1.mp3'));
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errores = [];
  const vigilar = (page, nombre) => {
    page.on('pageerror', e => errores.push(`[${nombre}] pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error' && !RUIDO.test(m.text())) errores.push(`[${nombre}] console: ${m.text()}`); });
  };

  // 1) La app completa (pantalla de inicio)
  const app = await browser.newPage({ viewport: { width: 412, height: 915 } });
  vigilar(app, 'inicio');
  await app.goto(base + '/index.html', { waitUntil: 'load' });
  await app.waitForTimeout(2500);
  await app.screenshot({ path: path.join(OUT, 'inicio.png') });

  // 2) El reproductor solo, con un archivo cargado
  const rep = await browser.newPage({ viewport: { width: 412, height: 915 } });
  vigilar(rep, 'reproductor');
  await rep.goto(base + '/src/reproductor.html', { waitUntil: 'load' });
  await rep.waitForTimeout(800);
  await rep.setInputFiles('#songInput', audioFile);
  await rep.waitForTimeout(3500);
  const estado = await rep.evaluate(() => {
    const a = document.getElementById('audio');
    return { suena: !!a && !a.paused, tiempo: a ? +a.currentTime.toFixed(2) : null, titulo: document.title };
  });
  await rep.screenshot({ path: path.join(OUT, 'reproductor.png') });
  console.log('estado del reproductor:', JSON.stringify(estado));

  await browser.close(); srv.close();
  if (errores.length) { console.log('ERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('OK: sin errores de JavaScript');
})().catch(e => { console.error(e); process.exit(2); });
