// Al abrir un panel distinto, debe empezar arriba (no heredar el scroll del anterior).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, q.url.split('?')[0]); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': p.endsWith('.mp3') ? 'audio/mpeg' : 'text/html' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 412, height: 915 } }), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/src/reproductor.html`);
  await page.setInputFiles('#songInput', path.join(ROOT, 'tests/fixtures/prueba1.mp3'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('optEq').click());
  await page.waitForTimeout(300);
  const eq = await page.evaluate(() => { const b = document.getElementById('psB'); b.scrollTop = 600; return b.scrollTop; });
  await page.evaluate(() => document.getElementById('pv').click());   // cerrar el ecualizador
  await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById('optRes').click());
  await page.waitForTimeout(300);
  const res = await page.evaluate(() => document.getElementById('psB').scrollTop);
  const ok = eq > 0 && res === 0 && !errs.length;
  console.log(`eq scrollTop ${eq} -> resumen scrollTop ${res}; errores: ${errs.length}`);
  console.log(ok ? 'OK' : 'FALLA'); process.exitCode = ok ? 0 : 1;
  await b.close(); srv.close();
})();
