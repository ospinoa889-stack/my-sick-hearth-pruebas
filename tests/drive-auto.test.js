// Revisión automática de Drive al abrir: se llama gdScan(drive, true) una vez, y no se repite antes de 30 min.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, q.url.split('?')[0]); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 412, height: 915 } }), errs = [], res = [];
  page.on('pageerror', e => errs.push(e.message));
  const url = `http://127.0.0.1:${srv.address().port}/index.html`;
  await page.goto(url); await page.waitForTimeout(1500);
  const tipos = await page.evaluate(() => typeof window.__gdTest);
  // el carrusel 3D ya no mueve #deck: se compara su posición (CAR.pos e I)
  const corrida = () => page.evaluate(async () => {
    const llamadas = []; window.__gdScanSpy = (f, auto) => { llamadas.push({ id: f && f.id, auto }); };
    localStorage.setItem('msh.gdClient', '123-abc.apps.googleusercontent.com');
    await __gdTest.save({ id: 'carpetaX', name: 'My Sick Hearth' });
    __gdTest.lib().drive = null; await __gdTest.boot();
    await new Promise(r => setTimeout(r, 6600));
    window.__gdScanSpy = null; return { llamadas, I: (typeof CAR !== 'undefined' ? 'pos ' + CAR.pos + ', I ' + I : document.querySelector('#deck') ? document.querySelector('#deck').style.transform || '' : '') };
  });
  const i0 = await page.evaluate(() => (typeof CAR !== 'undefined' ? 'pos ' + CAR.pos + ', I ' + I : document.querySelector('#deck') ? document.querySelector('#deck').style.transform || '' : ''));
  const r1 = await corrida();
  res.push(['enganche de pruebas: ' + tipos, tipos === 'object']);
  res.push(['1ª apertura: una revisión automática ' + JSON.stringify(r1.llamadas), r1.llamadas.length === 1 && r1.llamadas[0].auto === true && r1.llamadas[0].id === 'carpetaX']);
  const r2 = await corrida();
  res.push(['2ª apertura antes de 30 min: no revisa ' + JSON.stringify(r2.llamadas), r2.llamadas.length === 0]);
  await page.evaluate(() => localStorage.setItem('msh.v2.gdAutoAt', String(Date.now() - 31 * 60e3)));
  const r3 = await corrida();
  res.push(['pasados 31 min: vuelve a revisar', r3.llamadas.length === 1]);
  res.push(['no movió el carrusel (I ' + i0 + ' → ' + r3.I + ')', i0 === r3.I]);
  res.push(['sin errores de JS ' + errs.join(' | '), !errs.length]);
  for (const [m, ok] of res) console.log((ok ? '✓ ' : '✗ ') + m);
  process.exitCode = res.every(x => x[1]) ? 0 : 1;
  await b.close(); srv.close();
})();
