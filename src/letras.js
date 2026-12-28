/* letras.js — letras para My Sick Hearth.
 *
 * Orden de búsqueda de cada canción:
 *   1. .lrc o .txt con el mismo nombre que el audio, en su carpeta
 *   2. letra pegada a mano (guardarLetraManual)
 *   3. caché en IndexedDB
 *   4. LRCLIB (lrclib.net): artista + título limpio + duración, luego búsqueda,
 *      luego datos sacados del nombre del archivo
 * Lo que no aparece se vuelve a buscar a los 30 días. Lo manual nunca se pisa.
 *
 * API (window.Letras):
 *   obtenerLetra(cancion, {forzar})  -> Promise<resultado>
 *   guardarLetraManual(cancion, texto) -> Promise<resultado>
 *   borrarLetraManual(cancion)        -> Promise<void>
 *   encolar(canciones, {alProgresar}) -> Promise<resumen>   (toda la biblioteca)
 *   priorizar(cancion)                -> pone esa canción primero en la cola
 *   lineaEn(resultado, segundos)      -> índice de la línea que suena
 *   parsearLRC(texto), limpiarTitulo(t), datosDeArchivo(nombre)
 *
 * cancion = { id?, titulo, artista, album?, duracion? (s), archivo?, carpeta? }
 *   archivo: nombre del audio ("01 - HUNTR - tonta.mp3"), File o FileSystemFileHandle
 *   carpeta: FileSystemDirectoryHandle de la carpeta donde está el audio
 *
 * resultado = { estado: 'sincronizada'|'texto'|'instrumental'|'sin-letra',
 *               lineas: [{t, texto}] (t en s; null si no está sincronizada),
 *               texto, lrc, fuente: 'lrc-local'|'txt-local'|'manual'|'lrclib'|null,
 *               clave, fecha }
 */
(function () {
  'use strict';

  const API = 'https://lrclib.net/api';
  const DB_NOMBRE = 'musica-letras';
  const STORE = 'letras';
  const PAUSA_MS = 400;            // entre peticiones: LRCLIB falla si se le va rápido
  const REINTENTAR_DIAS = 30;      // para las que no aparecieron
  const TOLERANCIA_DURACION = 3;   // s; si difiere más, la sincronía no es fiable
  const CLIENTE = 'MySickHearth/1.0';   // encabezado Lrclib-Client: identifica la app ante LRCLIB

  /* ---------- texto ---------- */

  const quitarTildes = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const normalizar = s => quitarTildes(s).toLowerCase()
    .replace(/&/g, ' y ').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

  function limpiarTitulo(t) {
    return (t || '')
      .replace(/\.(mp3|flac|m4a|aac|ogg|opus|wav|wma)$/i, '')
      .replace(/^\s*\d{1,3}\s*[-._)]\s*/, '')                       // "01 - ", "3. "
      .replace(/\s*[\(\[][^\)\]]*\b(feat|ft|with|prod|official|oficial|video|audio|lyric|letra|visuali[sz]er|remaster|album version|explicit|special version|clean|hq|hd)\b[^\)\]]*[\)\]]/gi, '')
      .replace(/\s+[-–]\s+(official|oficial|lyric|letra|video|audio)\b.*$/i, '')
      .replace(/\s+(feat|ft)\.?\s.*$/i, '')
      .replace(/\*+$/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // "01 - HUNTR - tonta (Official Video).mp3" -> {artista:'HUNTR', titulo:'tonta'}
  function datosDeArchivo(nombre) {
    const base = (nombre || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ')
      .replace(/^\s*\d{1,3}\s*[-._)]\s*/, '').replace(/^\s*0\d\s+/, '');   // "07 Lithium", pero no "21 Guns"
    const partes = base.split(/\s+[-–]\s+/);
    if (partes.length >= 2) return { artista: partes[0].trim(), titulo: limpiarTitulo(partes.slice(1).join(' - ')) };
    return { artista: '', titulo: limpiarTitulo(base) };
  }

  function nombreArchivo(a) {
    if (!a) return '';
    return typeof a === 'string' ? a.split(/[\\/]/).pop() : (a.name || '');
  }

  function claveDe(c) {
    if (c.id != null) return 'id:' + c.id;
    return 'k:' + normalizar(c.artista) + '|' + normalizar(limpiarTitulo(c.titulo || nombreArchivo(c.archivo))) +
      '|' + (c.duracion ? Math.round(c.duracion) : '');
  }

  /* ---------- LRC ---------- */

  function parsearLRC(texto) {
    const lineas = [];
    let desfase = 0;
    for (const cruda of (texto || '').split(/\r?\n/)) {
      const off = cruda.match(/^\[offset:\s*([+-]?\d+)\]/i);
      if (off) { desfase = parseInt(off[1], 10) / 1000; continue; }
      const marcas = [...cruda.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
      if (!marcas.length) continue;
      const letra = cruda.replace(/\[[^\]]*\]/g, '').replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim();
      for (const m of marcas) {
        const t = parseInt(m[1], 10) * 60 + parseFloat(m[2].replace(':', '.')) + desfase;
        lineas.push({ t: Math.max(0, t), texto: letra });
      }
    }
    return lineas.sort((a, b) => a.t - b.t);
  }

  const esLRC = texto => /^\s*\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]/m.test(texto || '');

  function desdeTexto(texto, fuente) {
    texto = (texto || '').replace(/^﻿/, '').trim();
    if (esLRC(texto)) {
      const lineas = parsearLRC(texto);
      return { estado: 'sincronizada', lineas, lrc: texto, texto: lineas.map(l => l.texto).join('\n'), fuente };
    }
    return {
      estado: texto ? 'texto' : 'sin-letra',
      lineas: texto.split(/\r?\n/).map(l => ({ t: null, texto: l.trim() })),
      lrc: null, texto, fuente
    };
  }

  // Índice de la línea que suena (búsqueda binaria). -1 antes de la primera.
  function lineaEn(resultado, s) {
    const L = resultado && resultado.estado === 'sincronizada' ? resultado.lineas : null;
    if (!L || !L.length) return -1;
    let lo = 0, hi = L.length - 1, r = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (L[m].t <= s) { r = m; lo = m + 1; } else hi = m - 1; }
    return r;
  }

  /* ---------- IndexedDB ---------- */

  let dbPromesa = null;
  function db() {
    if (!dbPromesa) dbPromesa = new Promise((ok, mal) => {
      const req = indexedDB.open(DB_NOMBRE, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'clave' });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    return dbPromesa;
  }
  async function leer(clave) {
    const d = await db();
    return new Promise((ok, mal) => {
      const r = d.transaction(STORE).objectStore(STORE).get(clave);
      r.onsuccess = () => ok(r.result || null); r.onerror = () => mal(r.error);
    });
  }
  async function escribir(reg) {
    const d = await db();
    return new Promise((ok, mal) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(reg);
      tx.oncomplete = () => ok(reg); tx.onerror = () => mal(tx.error);
    });
  }
  async function borrar(clave) {
    const d = await db();
    return new Promise((ok, mal) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(clave);
      tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error);
    });
  }

  /* ---------- archivos junto al audio ---------- */

  async function leerVecino(carpeta, archivo) {
    const nombre = nombreArchivo(archivo);
    if (!carpeta || !nombre || !carpeta.getFileHandle) return null;
    const base = nombre.replace(/\.[^.]+$/, '');
    for (const [ext, fuente] of [['.lrc', 'lrc-local'], ['.txt', 'txt-local']]) {
      try {
        const fh = await carpeta.getFileHandle(base + ext);
        const texto = await (await fh.getFile()).text();
        if (texto.trim()) return desdeTexto(texto, fuente);
      } catch (e) { /* no existe o sin permiso: seguir */ }
    }
    return null;
  }

  /* ---------- LRCLIB ---------- */

  const espera = ms => new Promise(r => setTimeout(r, ms));
  let ultimaPeticion = 0;

  async function pedir(ruta) {
    for (let intento = 0; intento < 4; intento++) {
      if (!navigator.onLine) await new Promise(r => addEventListener('online', r, { once: true }));
      const falta = ultimaPeticion + PAUSA_MS - Date.now();
      if (falta > 0) await espera(falta);
      ultimaPeticion = Date.now();
      let r;
      try { r = await fetch(API + ruta, { headers: { 'Lrclib-Client': CLIENTE } }); } catch (e) { await espera(2000 * 2 ** intento); continue; }
      if (r.status === 404) return null;
      if (r.ok) return r.json();
      await espera(2000 * 2 ** intento);   // 429 / 5xx: esperar cada vez más
    }
    throw new Error('LRCLIB no responde');
  }

  const qs = o => '?' + Object.entries(o).filter(([, v]) => v !== '' && v != null)
    .map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');

  // artistas: nombres que deben estar en el artista del resultado (o en el título, para los feat.).
  // soloArtista: nombres que solo valen contra el artista (la carpeta): si no, una carpeta "Vos y yo" casaría con cualquier "Vos y yo".
  // Nunca se acepta un resultado sin artista que coincida: mejor sin letra que con la de otra canción.
  function elegir(lista, titulo, artistas, duracion, soloArtista) {
    if (!Array.isArray(lista)) return null;
    const nt = normalizar(titulo);
    const nas = [].concat(artistas || []).map(x => normalizar(x)).filter(Boolean);
    const nca = [].concat(soloArtista || []).map(x => normalizar(x)).filter(Boolean);
    const dist = x => duracion && x.duration ? Math.abs(x.duration - duracion) : 0;
    const tiene = (a, n) => a.includes(n) || n.split(' ').every(w => (' ' + a + ' ').includes(' ' + w + ' '));
    const okTitulo = x => { const t = normalizar(x.trackName); return t === nt || (' ' + t + ' ').includes(' ' + nt + ' '); };   // palabras enteras: "Sky" ya no casa con "Skyfall"
    const okArtista = x => {
      const a = normalizar(x.artistName), t = normalizar(x.trackName);
      return nas.some(n => tiene(a, n) || (/\b(feat|ft|featuring|with|con)\b/.test(t) && t.includes(n))) || nca.some(n => tiene(a, n));   // el artista en el título solo vale si es un feat.
    };
    const candidatos = lista.filter(x => okTitulo(x) && okArtista(x));
    if (!candidatos.length) return null;
    // la de duración más cercana (±3 s); entre las que quedan, primero la sincronizada
    const cerca = candidatos.filter(x => dist(x) <= TOLERANCIA_DURACION).sort((a, b) => dist(a) - dist(b));
    const pool = cerca.length ? cerca : candidatos;
    return pool.find(x => x.syncedLyrics) || pool.find(x => x.plainLyrics) || pool.find(x => x.instrumental) || pool[0];
  }

  // "HUNTR y Perswave", "A & B", "A x B", "A con B", "A feat. B", "A, B" -> [A, B]
  const partirArtistas = a => (a || '').split(/\s*(?:,|;|\/|&|\+|\s(?:y|x|con|feat\.?|ft\.?|featuring|with|vs\.?)\s)\s*/i).map(x => x.trim()).filter(x => x.length > 1);
  // título sin nada entre paréntesis o corchetes ni lo que va tras " - "
  const tituloDesnudo = t => { const s = limpiarTitulo(t).replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').trim(), m = s.match(/^(.+?)\s+[-–]\s+(.+)$/); return m ? m[2].trim() : s; };   // "Artista - Título": antes quedaba el artista como título
  const carpetaDe = c => { const r = (c.ruta || (typeof c.archivo === 'string' ? c.archivo : '') || '').split(/[\\/]/); r.pop(); return r.length ? r[r.length - 1] : ''; };

  function desdeLrclib(x, duracion) {
    if (x.instrumental) return { estado: 'instrumental', lineas: [], texto: '', lrc: null, fuente: 'lrclib' };
    const fiable = !duracion || !x.duration || Math.abs(x.duration - duracion) <= TOLERANCIA_DURACION;
    if (x.syncedLyrics && fiable) return { ...desdeTexto(x.syncedLyrics, 'lrclib'), lrclibId: x.id };
    const texto = x.plainLyrics || (x.syncedLyrics ? parsearLRC(x.syncedLyrics).map(l => l.texto).join('\n') : '');
    if (!texto.trim()) return null;
    return { ...desdeTexto(texto, 'lrclib'), lrclibId: x.id };
  }

  /* Respaldo cuando LRCLIB no tiene la letra: lyrics.ovh. Da solo el texto (sin sincronizar) y necesita artista y título.
     (Genius no sirve para esto: su API da los datos de la canción y el enlace, pero no el texto de la letra.) */
  async function buscarEnOvh(c) {
    const a = partirArtistas(c.artista)[0] || (c.artista || '').trim(), t = tituloDesnudo(c.titulo);
    if (!a || !t) return null;
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch('https://api.lyrics.ovh/v1/' + encodeURIComponent(a) + '/' + encodeURIComponent(t), { signal: ctl.signal });
      if (!r.ok) return null;
      const j = await r.json(), tx = String((j && j.lyrics) || '').replace(/^Paroles de la chanson[^\n]*\n/i, '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
      return tx.length > 40 ? desdeTexto(tx, 'lyricsovh') : null;
    } catch (e) { return null; } finally { clearTimeout(tm); }
  }
  async function buscarEnLrclib(c) {
    const dur = c.duracion ? Math.round(c.duracion) : null;
    const delArchivo = datosDeArchivo(nombreArchivo(c.archivo));
    const carpeta = carpetaDe(c);
    const uniq = arr => [...new Map(arr.filter(Boolean).map(x => [normalizar(x), x.trim()])).values()].filter(x => normalizar(x));
    const titulos = uniq([limpiarTitulo(c.titulo), tituloDesnudo(c.titulo), delArchivo.titulo, tituloDesnudo(delArchivo.titulo)]);
    const artistaTag = (c.artista || '').trim();
    const partes = uniq([...partirArtistas(artistaTag), ...partirArtistas(delArchivo.artista)]);
    const artistas = uniq([artistaTag, delArchivo.artista, ...partes]);
    const enTitulo = n => titulos.some(t => normalizar(t).includes(normalizar(n)));
    const carpetas = uniq([carpeta]).filter(n => !enTitulo(n));   // la carpeta vale como artista, salvo que sea el propio título
    const hechas = new Set();
    const probar = async (ruta, t, arts) => {
      if (hechas.has(ruta)) return null; hechas.add(ruta);
      const res = await pedir(ruta);
      if (ruta.startsWith('/get')) return res && desdeLrclib(res, dur);
      const x = elegir(res, t, arts, dur, carpetas); return x && desdeLrclib(x, dur);
    };
    let r;
    // 1) exacto con etiquetas (lo más rápido); luego con cada artista por separado
    for (const a of artistas) for (const t of titulos.slice(0, 2)) {
      if (r = await probar('/get' + qs({ track_name: t, artist_name: a, album_name: c.album, duration: dur }), t, [a])) return r;
      if (a !== artistaTag) break;                              // con las partes basta el primer título
    }
    // 2) búsqueda por título y artista (tal cual y cada uno)
    for (const a of artistas) if (r = await probar('/search' + qs({ track_name: titulos[0], artist_name: a }), titulos[0], artistas)) return r;
    // 3) solo el título (y el título desnudo); el artista del resultado tiene que ser uno de los nuestros o la carpeta
    for (const t of titulos) if (r = await probar('/search' + qs({ track_name: t }), t, artistas)) return r;
    // 4) búsqueda libre título + artista / carpeta / álbum
    for (const extra of uniq([artistaTag, ...partes, ...carpetas, c.album])) if (r = await probar('/search' + qs({ q: titulos[0] + ' ' + extra }), titulos[0], artistas)) return r;
    return null;
  }

  /* ---------- API ---------- */

  const vacio = fuente => ({ estado: 'sin-letra', lineas: [], texto: '', lrc: null, fuente });

  async function obtenerLetra(c, { forzar = false } = {}) {
    const clave = claveDe(c);
    const local = await leerVecino(c.carpeta, c.archivo);
    if (local) return { ...local, clave, fecha: Date.now() };

    const guardado = await leer(clave);
    if (guardado && guardado.fuente === 'manual') return guardado;
    if (guardado && !forzar && (guardado.v || 0) >= 2) {
      const viejo = Date.now() - guardado.fecha > REINTENTAR_DIAS * 864e5;
      if (guardado.estado !== 'sin-letra' || !viejo) return guardado;
    }

    let r;
    try { r = await buscarEnLrclib(c); if (!r) r = await buscarEnOvh(c); }
    catch (e) { return guardado || { ...vacio(null), clave, fecha: Date.now(), error: e.message }; } // sin guardar: se reintenta luego
    const reg = { ...(r || vacio(null)), clave, fecha: Date.now(), v: 2,
      titulo: c.titulo || '', artista: c.artista || '' };
    return escribir(reg);
  }

  async function guardarLetraManual(c, texto) {
    const clave = claveDe(c);
    if (!(texto || '').trim()) { await borrar(clave); return { ...vacio(null), clave, fecha: Date.now() }; }
    return escribir({ ...desdeTexto(texto, 'manual'), clave, fecha: Date.now(),
      titulo: c.titulo || '', artista: c.artista || '' });
  }

  async function borrarLetraManual(c) {
    const clave = claveDe(c);
    const g = await leer(clave);
    if (g && g.fuente === 'manual') await borrar(clave);
  }

  /* ---------- cola para toda la biblioteca ---------- */

  let cola = [];
  let trabajando = null;
  const resumen = () => ({ sincronizada: 0, texto: 0, instrumental: 0, 'sin-letra': 0, hechas: 0, total: 0 });
  let cuenta = resumen();

  function encolar(canciones, { alProgresar } = {}) {
    for (const c of canciones) cola.push(c);
    cuenta.total += canciones.length;
    if (!trabajando) trabajando = (async () => {
      while (cola.length) {
        while (document.hidden) await new Promise(r => document.addEventListener('visibilitychange', r, { once: true }));   // oculta: no buscar letras (no robar CPU/red al audio)
        const c = cola.shift();
        let r;
        try { r = await obtenerLetra(c); } catch (e) { r = vacio(null); }
        cuenta[r.estado] = (cuenta[r.estado] || 0) + 1;
        cuenta.hechas++;
        if (alProgresar) try { alProgresar({ ...cuenta }, c, r); } catch (e) {}
      }
      const fin = { ...cuenta };
      cuenta = resumen(); trabajando = null;
      return fin;
    })();
    return trabajando;
  }

  /* la canción cambió de ruta (moviste o renombraste la carpeta): su letra se va con ella */
  async function mover(pares) {
    for (const [a, b] of pares) try { const g = await leer('id:' + a); if (g && !(await leer('id:' + b))) { await escribir({ ...g, clave: 'id:' + b }); await borrar('id:' + a); } } catch (e) {}
  }

  /* las letras que pegaste a mano: van en la copia de seguridad */
  const manuales = async () => { const d = await db(); return new Promise((ok, mal) => { const r = d.transaction(STORE).objectStore(STORE).getAll(); r.onsuccess = () => ok(r.result.filter(x => x.fuente === 'manual')); r.onerror = () => mal(r.error); }); };
  const ponManuales = async L => { for (const x of L) if (x && x.clave && x.fuente === 'manual') await escribir(x); };

  function priorizar(c) {
    const k = claveDe(c);
    const i = cola.findIndex(x => claveDe(x) === k);
    if (i > 0) cola.unshift(cola.splice(i, 1)[0]);
  }

  window.Letras = {
    obtenerLetra, guardarLetraManual, borrarLetraManual, encolar, priorizar, mover, manuales, ponManuales,
    lineaEn, parsearLRC, limpiarTitulo, datosDeArchivo, claveDe
  };
})();
