// Comprueba que musica.v2.escuchasInfo junta los días viejos por mes sin perder segundos.
// Uso: node tests/compactar.test.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, q.url.split('?')[0]); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': 'text/html' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(), page = await b.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const ymd = d => d.toISOString().slice(0, 10), hoy = new Date();
  const viejo = ymd(new Date(hoy - 100 * 864e5)), viejo2 = ymd(new Date(hoy - 101 * 864e5)), nuevo = ymd(new Date(hoy - 2 * 864e5));
  const semilla = { v: 1, s: { a: { g: 'Rock', q: 'cd', f: 'FLAC' } }, d: { [viejo]: { a: 60 }, [viejo2]: { a: 30, b: 5 }, [nuevo]: { a: 10 } }, p: { [viejo]: { a: 1 }, [nuevo]: { a: 2 } } };
  await page.addInitScript(s => { if (!sessionStorage.getItem('sem')) { sessionStorage.setItem('sem', '1'); localStorage.setItem('musica.v2.escuchasInfo', s); } }, JSON.stringify(semilla));
  await page.goto(`http://127.0.0.1:${srv.address().port}/src/reproductor.html`);
  await page.evaluate(() => infoSave());
  const o = await page.evaluate(() => JSON.parse(localStorage.getItem('musica.v2.escuchasInfo')));
  const suma = x => Object.values(x.d).reduce((t, dd) => t + Object.values(dd).reduce((a, v) => a + v, 0), 0);
  const ok = [];
  const chk = (c, m) => { ok.push((c ? '✓ ' : '✗ ') + m); if (!c) process.exitCode = 1; };
  const mo = viejo.slice(0, 7), mo2 = viejo2.slice(0, 7);
  chk(!o.d[viejo] && !o.d[viejo2], 'los días de hace 100 días ya no están sueltos');
  chk(!!o.d[mo] && !!o.d[mo2], 'quedaron en su mes ' + mo + (mo2 !== mo ? ' y ' + mo2 : ''));
  chk(o.d[nuevo] && o.d[nuevo].a === 10, 'el día reciente sigue igual');
  chk(Math.abs(suma(o) - suma(semilla)) < 1e-6, 'no se perdió ni un segundo (' + suma(o) + ' = ' + suma(semilla) + ')');
  chk(!o.p[viejo] && o.p[nuevo] && o.p[nuevo].a === 2, 'los conteos por día viejos se borraron y los recientes siguen');
  chk(o.s.a.g === 'Rock', 'los datos de la canción siguen');
  chk(!errs.length, 'sin errores de JavaScript ' + errs.join(' | '));
  console.log(ok.join('\n'));
  await b.close(); srv.close();
})();
