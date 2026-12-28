// Ayudas compartidas por las pruebas nuevas: servidor local, abrir la app hasta el inicio, música de prueba y archivos WAV hechos al vuelo.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
/* WAV mono de 8 kHz: s segundos, tono hz, amplitud amp (0..1) */
function wav(s, hz = 220, amp = .3) {
  const n = s * 8000, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * hz * i / 8000) * amp * 32767 * (i % 4000 < 400 ? 1 : .5)), 44 + i * 2);
  return b;
}
async function abrir(opts = {}) {
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'), w = u.pathname.match(/^\/wav\/(\d+)-(\d+)-([\d.]+)\.wav$/);
    if (w) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); return r.end(wav(+w[1], +w[2], +w[3])); }
    const p = path.join(ROOT, decodeURIComponent(u.pathname).replace(/\/$/, '/index.html'));
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [], res = [];
  const ctx = async () => { const c = await browser.newContext(Object.assign({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }, opts.ctx)); if (opts.init) await c.addInitScript(opts.init); return c; };
  const pagina = async c => {
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(base); await sleep(900);
    await p.mouse.click(206, 457); await sleep(1100); await p.mouse.click(206, 457);
    await p.waitForFunction(() => document.getElementById('home').classList.contains('on')); return p;
  };
  /* canciones de prueba en Tu música: [{p,t,a,al,url,...}] (archivos de verdad, sin carpeta) */
  const poner = (p, L) => p.evaluate(async L => {
    const F = new Map(); for (const x of L) F.set(x.p, new File([await (await fetch(x.url || '/wav/40-220-0.3.wav')).blob()], x.p.split('/').pop(), { type: 'audio/wav', lastModified: x.m || 1000 }));
    LIB.tracks = L.map((x, i) => Object.assign({ aa: x.a || '', al: '', n: 0, dn: 0, d: 40, s: F.get(x.p).size, m: 1000, cm: 3, k: 'a|' + (x.a || '').toLowerCase() + '|' + (x.al || 'sueltas').toLowerCase() }, x)); LIB.files = F; libRebuild();
  }, L);
  const tocar = (p, ps, i = 0) => p.evaluate(({ ps, i }) => { const B = libByP(); return libPlay(ps.map(x => { const t = B.get(x); return { id: 'f:' + x, p: x, t: t.t, a: t.a, al: t.al, d: t.d }; }), 'f:' + ps[i]); }, { ps, i });
  const rep = async p => { for (let i = 0; i < 100; i++) { const f = p.frames().find(f => f.name() === 'msh-embed'); if (f && await f.evaluate(() => typeof queue !== 'undefined' && !!window.AudioEngine).catch(() => false)) return f; await sleep(100); } throw new Error('sin reproductor'); };
  const ok = (m, v, extra) => { res.push(!!v); console.log((v ? '✓ ' : '✗ ') + m + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); };
  const fin = async () => { ok('sin errores de JS', !errs.length, errs.length ? errs : undefined); await browser.close(); srv.close(); console.log(res.filter(Boolean).length + '/' + res.length); process.exit(res.every(Boolean) ? 0 : 1); };
  return { browser, base, ctx, pagina, poner, tocar, rep, ok, fin, sleep, errs };
}
module.exports = { abrir, sleep, wav };
