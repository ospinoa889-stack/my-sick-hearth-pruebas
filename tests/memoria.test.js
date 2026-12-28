// Recorrido completo con una carpeta de verdad (la privada del navegador hace de carpeta del celular): leer, cerrar, volver donde ibas,
// renombrar la carpeta sin perder nada, y volumen parejo con la pantalla apagada.
const { abrir, sleep } = require('./_app');
(async () => {
  const A = await abrir({ init: () => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(window.__dir || 'A'); } }), { ok } = A;
  const c = await A.ctx(); let p = await A.pagina(c);
  const N = [['Uno', 40, .8], ['Dos', 41, .05], ['Tres', 42, .5], ['Cuatro', 43, .5], ['Cinco', 44, .5], ['Seis', 45, .5]];
  await p.evaluate(async N => { const R = await navigator.storage.getDirectory(); for (const [d, s] of [['A', 'Album'], ['B', 'Album renombrado']]) { const D = await (await R.getDirectoryHandle(d, { create: true })).getDirectoryHandle(s, { create: true }); for (const [n, t, a] of N) { const w = await (await D.getFileHandle(n + '.wav', { create: true })).createWritable(); await w.write(await (await fetch(`/wav/${t}-220-${a}.wav`)).blob()); await w.close(); } } }, N);
  const conecta = async (p, d) => { await p.evaluate(d => { window.__dir = d; const i = ALB.findIndex(a => a.lib); setI(i, true); openSheet(i); }, d); await p.evaluate(() => document.querySelector('[data-act=connect]').click()); await p.waitForFunction(d => LIB.tracks.length === 6 && !LIB.scanning && LIB.root && LIB.root.name === d, d, { timeout: 15000 }); await sleep(400); };
  await conecta(p, 'A'); const X = n => `Album/${n}.wav`;
  await p.evaluate(async x => { favs.add('f:' + x); localStorage.setItem('msh.favs', JSON.stringify([...favs])); __ini.plNueva('Viaje'); __ini.plPon('viaje', 'Viaje', [x, 'Album/Uno.wav']); await __ini.edGuarda([x], () => ({ t: 'Mi título', a: 'Alguien' })); }, X('Dos'));
  let r = await A.rep(p); const Q = ['Cinco', 'Uno', 'Dos', 'Tres'].map(X); await A.tocar(p, Q, 1);
  await r.waitForFunction(() => audio.currentTime > 9, null, { timeout: 25000 });
  await r.waitForFunction(k => AudioEngine.rasgos[k] && AudioEngine.rasgos[k].pk, X('Uno'), { timeout: 15000 });
  /* pantalla apagada: pasa a una que nunca se midió */
  const g0 = await r.evaluate(() => AudioEngine.track.lufs);
  await r.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); playIndex(2); });
  await r.waitForFunction(k => AudioEngine.rasgos[k] && AudioEngine.rasgos[k].pk, X('Dos'), { timeout: 15000 }).catch(() => {});
  ok('pantalla apagada: mide la canción nueva', await r.evaluate(k => !!AudioEngine.track && !!AudioEngine.rasgos[k], X('Dos')), await r.evaluate(k => AudioEngine.rasgos[k] && AudioEngine.rasgos[k].lu, X('Dos')));
  await r.evaluate(() => playIndex(1)); await r.waitForFunction(() => audio.currentTime > .3, null, { timeout: 15000 }); await sleep(300);
  ok('y a una ya medida le pone su volumen sin volver a analizar', await r.evaluate(g0 => !!AudioEngine.lu0 && Math.abs(AudioEngine.lu0.lufs - g0) < .2, g0), await r.evaluate(() => AudioEngine.lu0));
  await r.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }); await r.waitForFunction(() => audio.currentTime > 7, null, { timeout: 20000 });
  /* el celular mata la app */
  const t0 = await r.evaluate(() => audio.currentTime); await p.close(); p = await A.pagina(c); await p.waitForFunction(() => LIB.tracks.length === 6); await sleep(500);
  ok('al volver: favorita, playlist y edición siguen', await p.evaluate(x => favs.has('f:' + x) && ALB.find(a => a.k === 'pl|viaje').tr.length === 2 && libByP().get(x).t === 'Mi título', X('Dos')));
  ok('la barra ofrece seguir', await p.evaluate(() => { const m = document.getElementById('mini'); return m.classList.contains('on') && m.innerText.includes('Uno'); }));
  await p.locator('#mini .mp').tap(); r = await A.rep(p); await r.waitForFunction(() => queue.length && audio.currentTime > 1, null, { timeout: 20000 });
  const v = await r.evaluate(() => ({ q: queue.map(x => x.meta.p), qi, t: audio.currentTime })); ok('sigue la misma canción, el mismo segundo y la misma cola', JSON.stringify(v.q) === JSON.stringify(Q) && v.qi === 1 && Math.abs(v.t - t0) < 8 && v.t > 4, { antes: t0.toFixed(1), ahora: v.t.toFixed(1), cola: v.q.length });
  /* la carpeta cambió de nombre: se vuelve a elegir */
  await conecta(p, 'B'); const Y = 'Album renombrado/Dos.wav';
  ok('carpeta renombrada: no se pierde nada', await p.evaluate(y => favs.has('f:' + y) && ALB.find(a => a.k === 'pl|viaje').tr.some(t => t.p === y) && ALB.find(a => a.k === 'pl|viaje').tr.length === 2 && libByP().get(y).t === 'Mi título', Y));
  ok('sus escuchas y su volumen medido también', await r.evaluate(() => !!AudioEngine.rasgos['Album renombrado/Uno.wav'] && !AudioEngine.rasgos['Album/Uno.wav']));
  await p.close(); p = await A.pagina(c); await p.waitForFunction(() => LIB.tracks.length === 6); await sleep(400);
  ok('y queda guardado', await p.evaluate(y => favs.has('f:' + y) && ALB.find(a => a.k === 'pl|viaje').tr.length === 2 && libByP().get(y).t === 'Mi título', Y));
  await A.fin();
})().catch(e => { console.error('FALLÓ', e); process.exit(1); });
