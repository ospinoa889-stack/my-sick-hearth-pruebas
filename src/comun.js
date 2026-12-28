/* === COMUN === lo que usan por igual el inicio y el reproductor: género, juntar datos de dos apps abiertas y mover datos si cambió la ruta. */
/* Género: ID3v1 (lista básica) y normalización de lo que traen las etiquetas.
   Reglas: "(17)" y "17" -> Rock; "(17)Rock" -> Rock; "(RX)", "(CR)" -> sin género.
   Varios valores separados por nulo (ID3v2.4) o por ";" -> se usa el PRIMERO (el principal).
   "/" NO separa: "Hip-Hop/Rap" es un solo género, como en Apple Music. */
const ID3_GEN = ['Blues','Classic Rock','Country','Dance','Disco','Funk','Grunge','Hip-Hop','Jazz','Metal','New Age','Oldies','Other','Pop','R&B','Rap','Reggae','Rock','Techno','Industrial','Alternative','Ska','Death Metal','Pranks','Soundtrack','Euro-Techno','Ambient','Trip-Hop','Vocal','Jazz+Funk','Fusion','Trance','Classical','Instrumental','Acid','House','Game','Sound Clip','Gospel','Noise','Alternative Rock','Bass','Soul','Punk','Space','Meditative','Instrumental Pop','Instrumental Rock','Ethnic','Gothic','Darkwave','Techno-Industrial','Electronic','Pop-Folk','Eurodance','Dream','Southern Rock','Comedy','Cult','Gangsta','Top 40','Christian Rap','Pop/Funk','Jungle','Native American','Cabaret','New Wave','Psychedelic','Rave','Showtunes','Trailer','Lo-Fi','Tribal','Acid Punk','Acid Jazz','Polka','Retro','Musical','Rock & Roll','Hard Rock'];
function normGenre(raw) {
  let g = String(raw == null ? '' : raw).split(/[\0;]/).map(x => x.trim()).find(x => x) || '';
  let m;
  if ((m = g.match(/^\((\d{1,3})\)\s*(.*)$/))) g = m[2].trim() || ID3_GEN[+m[1]] || '';
  else if (/^\d{1,3}$/.test(g)) g = ID3_GEN[+g] || '';
  else if (/^\((RX|CR)\)/i.test(g)) g = '';
  return g.slice(0, 40);
}
const COMUN = {
  /* Dos apps abiertas escriben los mismos conteos. m: lo mío, b: lo último que leí o escribí, o: lo que hay guardado ahora (lo puso la otra).
     Los números se suman por diferencia (o + lo que yo sumé); 'first' es el menor y 'last' el mayor; lo que yo borré se borra. */
  fusion(m, b, o, k) {
    if (typeof m === 'number' && typeof o === 'number') return k === 'last' ? Math.max(m, o) : k === 'first' ? Math.min(m, o) : k === 'v' ? m : Math.round((o + m - (typeof b === 'number' ? b : 0)) * 100) / 100;
    if (m === undefined) return b === undefined ? o : undefined;
    if (o === undefined) return m;
    if (!m || !o || typeof m !== 'object' || typeof o !== 'object') return m;
    if (Array.isArray(m)) return m.map((x, i) => COMUN.fusion(x, b && b[i], o[i]));
    const r = {}; for (const x of new Set([...Object.keys(o), ...Object.keys(m)])) { const y = COMUN.fusion(m[x], b && b[x], o[x], x); if (y !== undefined) r[x] = y; }
    return r;
  },
  /* pasa los datos de una canción de su ruta vieja a la nueva dentro de { ruta: dato }. Si la nueva ya tenía, se juntan. */
  pasa(obj, pares) { if (!obj) return; for (const [a, b] of pares) if (obj[a] !== undefined) { obj[b] = COMUN.fusion(obj[a], undefined, obj[b]); delete obj[a]; } },
  mover(pares, st, inf, ras) {
    if (st) COMUN.pasa(st.t, pares);
    if (inf) { COMUN.pasa(inf.s, pares); for (const g of [inf.d, inf.p]) for (const d in g || {}) COMUN.pasa(g[d], pares); }
    if (ras) for (const [a, b] of pares) if (ras[a]) { ras[b] = ras[a]; delete ras[a]; }
  }
};
