// Pulido del reproductor.
//  - título largo: se desliza (Web Animations, pausas fijas) en vez de cortarse; corto: quieto; con «reducir movimiento»: cortado
//  - sin el recuadro gris de Chrome al tocar
//  - paso entre canciones: seguidas del mismo disco (3 → 4) sin el fundido de salida; de discos distintos o salteadas, con fundido
// Uso: node tests/pulido.test.js   (desde la raíz del proyecto). Sale con 1 si algo falla.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.lrc': 'text/plain' };

(async () => {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (q.url === '/host.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><body style="margin:0"><iframe id="f" src="/src/reproductor.html" allow="autoplay" style="width:412px;height:915px;border:0"></iframe>'); }   // el reproductor dentro de un marco, como en la app
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${srv.address().port}/src/reproductor.html`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), res = [];
  const ok = (m, c) => { res.push([m, !!c]); console.log((c ? '✓ ' : '✗ ') + m); };
  const estado = p => p.evaluate(() => { const w = document.getElementById('ttlw'), t = document.getElementById('title'), a = t.getAnimations();
    return { mq: w.classList.contains('mq'), n: a.length, dur: a.length ? a[0].effect.getComputedTiming().duration : 0, x: t.scrollWidth - w.clientWidth, el: getComputedStyle(t).textOverflow } });

  for (const reduce of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, reducedMotion: reduce ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url); await sleep(600);
    await p.setInputFiles('#songInput', path.join(ROOT, 'tests/fixtures/prueba1.mp3')); await sleep(1800);
    if (!reduce) {
      const c = await estado(p);
      ok(`título corto («${await p.textContent('#title')}»): quieto, sin animación`, !c.mq && c.n === 0);
      await p.evaluate(() => { document.getElementById('title').textContent = 'Tema 1 de Eclipse Total de Corazón (Versión extendida en vivo)' }); await sleep(250);
      const l = await estado(p);
      const esperado = (2.4 + 1.6 + 2 * l.x / 36) * 1000;
      ok(`título largo: se desliza ${l.x} px, ciclo ${(l.dur / 1000).toFixed(1)} s (36 px/s + pausas de 2,4 y 1,6 s)`, l.mq && l.n === 1 && Math.abs(l.dur - esperado) < 60);
      const t0 = await p.evaluate(() => getComputedStyle(document.getElementById('title')).transform); await sleep(3600);
      const t1 = await p.evaluate(() => getComputedStyle(document.getElementById('title')).transform);
      ok(`tras la pausa inicial el título se mueve (${t0} → ${t1})`, t0 !== t1 && /matrix\(1, 0, 0, 1, -\d/.test(t1));
      await p.evaluate(() => { document.getElementById('title').textContent = 'Corto' }); await sleep(250);
      const c2 = await estado(p);
      ok('al volver a un título corto se detiene y vuelve a su lugar', !c2.mq && c2.n === 0);
      const th = await p.evaluate(() => getComputedStyle(document.getElementById('menubtn')).webkitTapHighlightColor);
      ok(`sin recuadro gris de Chrome al tocar (${th})`, th === 'rgba(0, 0, 0, 0)');
    } else {
      await p.evaluate(() => { document.getElementById('title').textContent = 'Tema 1 de Eclipse Total de Corazón (Versión extendida en vivo)' }); await sleep(250);
      const r = await estado(p);
      ok(`con «reducir movimiento» el título largo no se mueve: se corta con «…» (${r.el})`, !r.mq && r.n === 0 && r.el === 'ellipsis');
    }
    ok('sin errores de JavaScript ' + errs.join(' | '), !errs.length);
    await ctx.close();
  }
  // paso entre canciones, con el reproductor dentro de un marco (así recibe la cola por mensaje, como desde el inicio)
  {
    const ctx = await b.newContext({ viewport: { width: 412, height: 915 } }); const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(url.replace('/src/reproductor.html', '/host.html')); await sleep(1500);
    const fr = p.frames().find(f => /reproductor/.test(f.url()));
    const paso = async (m1, m2) => {
      await p.evaluate(async ([m1, m2]) => { const f = new File([await (await fetch('/tests/fixtures/prueba1.mp3')).blob()], 'prueba1.mp3', { type: 'audio/mpeg' });
        document.getElementById('f').contentWindow.postMessage({ type: 'msh-play', files: [f, f], meta: [Object.assign({ p: 'x/1.mp3', t: 'Una' }, m1), Object.assign({ p: 'x/2.mp3', t: 'Otra' }, m2)], index: 0, shuffle: false }, '*') }, [m1, m2]);
      await fr.waitForFunction(() => !audio.paused && audio.duration > 2 && document.getElementById('title').textContent === 'Una', null, { timeout: 10000 });
      await fr.evaluate(() => { audio.currentTime = audio.duration - .8 }); await sleep(450);
      const r = await fr.evaluate(() => ({ cae: tailFading, vol: +audio.volume.toFixed(2), peg: pegadas() }));
      await fr.evaluate(() => { audio.pause(); document.getElementById('title').textContent = '' }); return r };
    const d1 = await paso({ k: 'a|x|disco', n: 3, dn: 1 }, { k: 'a|x|disco', n: 4, dn: 1 });
    ok(`pista 3 → 4 del mismo disco: a 0,8 s del final todavía no se apaga (volumen ${d1.vol})`, d1.peg && !d1.cae && d1.vol > .5);
    const d2 = await paso({ k: 'a|x|disco', n: 3 }, { k: 'a|x|otro', n: 4 });
    ok(`de un disco a otro: se apaga como siempre (volumen ${d2.vol})`, !d2.peg && d2.cae && d2.vol < .9);
    const d3 = await paso({ k: 'a|x|disco', n: 3 }, { k: 'a|x|disco', n: 7 });
    ok('mismo disco pero salteada (3 → 7): con fundido', !d3.peg && d3.cae);
    const d4 = await paso({ k: 'a|x|disco', n: 12, dn: 1 }, { k: 'a|x|disco', n: 1, dn: 2 });
    ok('última del disco 1 → primera del disco 2: sin fundido', d4.peg && !d4.cae);
    const d5 = await paso({ k: 'a|x|disco' }, { k: 'a|x|disco' });
    ok('sin número de pista: con fundido, como antes', !d5.peg && d5.cae);
    ok('sin errores de JavaScript (marco) ' + errs.join(' | '), !errs.length);
    await ctx.close();
  }
  await b.close(); srv.close();
  const bad = res.filter(x => !x[1]).length;
  console.log(`\n${res.length - bad}/${res.length} OK`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
