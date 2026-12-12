// NUBERUS – lector de objetos desde la hoja ItemDefs publicada como CSV.
// Los objetos son cartas físicas; la app solo dice cuál se lleva el personaje (acción GrantItem).
// Uso:
//   await ItemDB.load();                    // al empezar una partida, junto con los eventos
//   ItemDB.byId('IT_FOUCE_0');              // objeto concreto
//   ItemDB.randomWith(['WEAPON']);          // objeto al azar que tenga TODAS las keywords

// Pestaña ItemDefs publicada en la web (CSV). Mismo documento publicado que EventDefs.
const ITEMS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQO4jPgTxXzi_uMYxe3K480rOA1aa_JpPsJFCGcqF2NxD5dqgbeKQKLIx2xU3EnAx8X37FPwe1r5Cu_/pub?gid=1597887396&single=true&output=csv';

const ItemDB = (() => {
  const CACHE_KEY = 'nuberus.items.csv';
  let items = [];
  let fromCache = false;

  const splitList = s => String(s || '').toUpperCase().split(',').map(t => t.trim()).filter(Boolean);

  function rowsToItems(rows) {
    const head = rows[0].map(h => h.trim());
    const col = name => head.indexOf(name);
    return rows.slice(1).filter(r => (r[col('ID')] || '').trim()).map(r => {
      const get = n => (col(n) >= 0 ? (r[col(n)] || '').trim() : '');
      return {
        ID: get('ID'),
        Name: get('Name'),
        Text: get('Text'),
        Valor: parseFloat(get('Valor').replace(',', '.')) || 0,
        Keywords: splitList(get('Keywords')),
        Image: get('Image'),
      };
    });
  }

  async function load(url = ITEMS_CSV_URL) {
    let csv;
    try {
      const res = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      csv = await res.text();
      fromCache = false;
      try { localStorage.setItem(CACHE_KEY, csv); } catch (_) {}
    } catch (err) {
      csv = (typeof localStorage !== 'undefined') && localStorage.getItem(CACHE_KEY);
      if (!csv) throw err;
      fromCache = true;
      console.warn('ItemDB: sin conexión, uso copia local', err);
    }
    items = rowsToItems(EventDB.parseCSV(csv));
    return items.length;
  }

  const byId = id => items.find(it => it.ID === String(id || '').trim()) || null;

  // Objeto al azar entre los que tienen TODAS las keywords pedidas (lista o texto separado por comas).
  function randomWith(keywords) {
    const wanted = Array.isArray(keywords) ? keywords.map(k => String(k).trim().toUpperCase()).filter(Boolean) : splitList(keywords);
    const pool = items.filter(it => wanted.every(k => it.Keywords.includes(k)));
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  }

  // Regla de GrantItem: si hay ID, ese objeto; si el ID está vacío, uno al azar con las keywords del 2º parámetro.
  const grant = (id, keywords) => (String(id || '').trim() ? byId(id) : randomWith(keywords));

  return { load, byId, randomWith, grant, rowsToItems,
    get items() { return items; }, get fromCache() { return fromCache; } };
})();

if (typeof module !== 'undefined') module.exports = ItemDB;
