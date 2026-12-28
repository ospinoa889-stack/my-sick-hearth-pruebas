// La cuenta de Google se pide solo cuando TÚ haces algo que la necesita, y una vez. Con Google y Drive simulados.
const { abrir, sleep, wav } = require('./_app.js');
(async () => {
  const A = await abrir({ init: () => {
    window.__gsi = { ventanas: 0, modo: 'cerrada', hints: [] };
    window.google = { accounts: { oauth2: { hasGrantedAllScopes: () => true, initTokenClient: c => ({ requestAccessToken: o => {
      __gsi.ventanas++; __gsi.hints.push((o && (o.login_hint || o.hint)) || c.login_hint || '');
      setTimeout(() => __gsi.modo === 'bien' ? c.callback({ access_token: 'nuevo', expires_in: 3600 }) : c.error_callback({ type: __gsi.modo === 'bloqueada' ? 'popup_failed_to_open' : 'popup_closed' }), 60); } }) } } };
    localStorage.setItem('msh.gdClient', '123-abc.apps.googleusercontent.com');
    localStorage.setItem('msh.gdTok', JSON.stringify({ t: 'viejo', exp: Date.now() + 61500 }));   // vale al abrir y vence enseguida
  } });
  const { ok } = A, W = wav(40), pedidos = [];
  const lista = c => c.route('**/www.googleapis.com/**', r => { const u = r.request().url(); pedidos.push(u);
    if (/\/about/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ user: { emailAddress: 'prueba@example.com' } }) });
    if (/alt=media/.test(u)) return r.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'access-control-allow-origin': '*' }, body: W });
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ files: [] }) }); });
  const nueva = async (modo, tok) => {
    const c = await A.ctx(); await lista(c); const p = await A.pagina(c);
    await p.evaluate(async ({ modo, tok }) => {
      __gsi.modo = modo; const b = await (await fetch('/wav/40-220-0.3.wav')).blob();
      LIB.drive = { id: 'carpetaX', name: 'Música' }; LIB.files = null;
      LIB.tracks = [1, 2, 3, 4].map(i => ({ p: 'drive:c' + i, vp: 'c' + i + '.wav', t: 'Drive ' + i, a: 'Prueba', aa: 'Prueba', al: 'Nube', k: 'a|prueba|nube', n: i, dn: 1, d: 40, s: b.size, m: 1, q: { c: 'WAV', l: 1 }, cm: 3 }));
      for (const t of LIB.tracks) __gdTest.GD.it.set(t.p.slice(6), { id: t.p.slice(6), name: t.vp, size: t.s, m: 1 });
      for (const i of [1, 2]) await __gdTest.put('c' + i, b, 'c' + i + '.wav');
      __gdTest.tok(tok === 'vencido' ? { t: 'viejo', exp: Date.now() - 60000 } : tok ? { t: 'bueno', exp: Date.now() + 3e6 } : null); libRebuild();
    }, { modo, tok });
    return [c, p];
  };
  const V = p => p.evaluate(() => __gsi.ventanas);
  for (const modo of ['cerrada', 'bloqueada']) {
    const [c, p] = await nueva(modo, 'vencido');
    await A.tocar(p, ['drive:c1', 'drive:c2']); const f = await A.rep(p); await f.waitForFunction(() => !audio.paused);
    for (let i = 0; i < 5; i++) { await f.evaluate(() => { dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }); await sleep(2100); }
    ok('sesión vencida, canción ya guardada y 5 toques (ventana ' + modo + '): Google no interrumpe', await V(p) === 0, { ventanas: await V(p) });
    ok('la música sigue sonando', await f.evaluate(() => !audio.paused && audio.currentTime > 5));
    await c.close();
  }
  { // la siguiente no está guardada: no abre ventana, salta a la que sí
    const [c, p] = await nueva('cerrada', 'vencido');
    await p.evaluate(async () => { const b = await __gdTest.get('c1'); await __gdTest.put('c4', b, 'c4.wav'); });
    await A.tocar(p, ['drive:c1', 'drive:c3', 'drive:c4']); const f = await A.rep(p); await f.waitForFunction(() => !audio.paused && audio.duration > 0);
    await f.evaluate(() => { audio.currentTime = audio.duration - .4; });
    const q = await f.waitForFunction(() => queue[qi].meta.p === 'drive:c4' && !audio.paused, null, { timeout: 12000 }).then(() => true, () => false);
    ok('al acabar, salta la que no está guardada y sigue con la próxima que sí', q, { ventanas: await V(p) }); ok('sin abrir Google', await V(p) === 0);
    await c.close();
  }
  { // al abrir la app
    const [c, p] = await nueva('cerrada', 'vencido');
    await p.evaluate(() => __gdTest.scan(LIB.drive, true)); await sleep(500);
    ok('la revisión automática al abrir no pide la cuenta', await V(p) === 0, { ventanas: await V(p) });
    const r1 = await p.evaluate(() => ({ on: document.getElementById('gdr').classList.contains('on'), err: LIB.err }));
    ok('avisa con un botón discreto, sin mensaje de error', r1.on && !r1.err, r1);
    await p.evaluate(() => { __gsi.modo = 'bien'; }); await p.click('#gdr .go'); await sleep(900);
    ok('tocar «Reconectar» abre Google una sola vez', await V(p) === 1); ok('y el botón se va', await p.evaluate(() => !document.getElementById('gdr').classList.contains('on')));
    await c.close();
  }
  { // el aviso se descarta y no vuelve
    const [c, p] = await nueva('cerrada', 'vencido');
    await p.evaluate(() => __gdTest.scan(LIB.drive, true)); await sleep(400); await p.click('#gdr .no'); await p.evaluate(() => __gdTest.scan(LIB.drive, true)); await sleep(400);
    ok('si lo cierras, no vuelve a salir mientras la app esté abierta', await p.evaluate(() => !document.getElementById('gdr').classList.contains('on')) && await V(p) === 0);
    await c.close();
  }
  { // tú tocas una que no está guardada
    const [c, p] = await nueva('bien', 'vencido');
    await A.tocar(p, ['drive:c3', 'drive:c4']); const f = await A.rep(p); const s = await f.waitForFunction(() => !audio.paused && queue[qi].meta.p === 'drive:c3', null, { timeout: 9000 }).then(() => true, () => false);
    ok('tocar una canción no guardada: una ventana y suena', s && await V(p) === 1, { ventanas: await V(p) });
    await sleep(800); const m = await p.evaluate(() => localStorage.getItem('msh.v2.gdMail'));
    ok('recuerda la cuenta', m === 'prueba@example.com', m);
    await p.evaluate(async () => { await __gdTest.auth(true); }); ok('la próxima vez entra directo a esa cuenta', (await p.evaluate(() => __gsi.hints)).pop() === 'prueba@example.com');
    await c.close();
  }
  { // sin wifi (datos móviles) y token bueno: adelanta en wifi, no en datos
    const [c, p] = await nueva('bien', 'bueno'); await p.evaluate(() => { window.__gdNet = 'wifi'; });
    await A.tocar(p, ['drive:c1', 'drive:c2', 'drive:c3', 'drive:c4']);
    const g = await p.waitForFunction(() => __gdTest.has('c3') && __gdTest.has('c4'), null, { timeout: 25000 }).then(() => true, () => false);
    ok('con Wi-Fi guarda por adelantado las que vienen', g); ok('sin pedir la cuenta', await V(p) === 0); await c.close();
    const [c2, p2] = await nueva('bien', 'bueno'); await p2.evaluate(() => { window.__gdNet = 'datos'; });
    await A.tocar(p2, ['drive:c1', 'drive:c2', 'drive:c3', 'drive:c4']); await sleep(12000);
    ok('con datos móviles no gasta de más', await p2.evaluate(() => !__gdTest.has('c3') && !__gdTest.has('c4'))); await c2.close();
  }
  await A.fin();
})().catch(e => { console.error(e); process.exit(1); });
