// NUBERUS – lector de eventos desde la hoja EventDefs publicada como CSV.
// Uso:
//   await EventDB.load();   // al empezar una partida
//   const ev = EventDB.draw({ requiredTags: ['EARLYFOREST'] });
//   EventDB.markShown(ev.ID);
// Si no hay conexión, usa la última copia guardada en localStorage.

// Pestaña EventDefs publicada en la web (CSV).
const EVENTS_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQO4jPgTxXzi_uMYxe3K480rOA1aa_JpPsJFCGcqF2NxD5dqgbeKQKLIx2xU3EnAx8X37FPwe1r5Cu_/pub?gid=574741173&single=true&output=csv';

const EventDB = (() => {
  const CACHE_KEY = 'nuberus.events.csv';

  // Probabilidades de EventType (GDD). Las claves coinciden con la columna EventType de EventDefs.
  const TYPE_WEIGHTS = {
    'COMBAT(VERY EASY)': 0.06, 'COMBAT(EASY)': 0.11, 'COMBAT(NORMAL)': 0.16,
    'COMBAT(HARD)': 0.11, 'COMBAT(VERY HARD)': 0.06,
    'TRIAL(GUARANTEED)': 0.025, 'TRIAL(EASY)': 0.0375, 'TRIAL(NORMAL)': 0.125,
    'TRIAL(HARD)': 0.05, 'TRIAL(VERY HARD)': 0.0125,
    'AMBIENT': 0.15, 'SPECIAL': 0.10, 'NONE': 0,
  };

  let events = [];
  let fromCache = false;
  const shownTimes = {};

  // CSV con comillas, comas y saltos de línea dentro de celdas.
  function parseCSV(text) {
    const rows = []; let row = []; let cell = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  const bool = (v, def) => {
    const s = String(v || '').trim().toUpperCase();
    if (s === 'TRUE' || s === 'VERDADERO') return true;
    if (s === 'FALSE' || s === 'FALSO') return false;
    return def;
  };

  function rowsToEvents(rows) {
    const head = rows[0].map(h => h.trim());
    const col = name => head.indexOf(name);
    return rows.slice(1).filter(r => (r[col('ID')] || '').trim()).map(r => {
      const get = n => (col(n) >= 0 ? (r[col(n)] || '').trim() : '');
      const options = [];
      for (let k = 1; k <= 4; k++) {   // hasta 4 opciones (Opt4_* va al final de la hoja)
        const text = get(`Opt${k}_Text`);
        if (text) options.push({ Text: text, Action: get(`Opt${k}_Action`) || 'Close',
          Parameter: get(`Opt${k}_Param`), Parameter2: get(`Opt${k}_Param2`) });
      }
      return {
        ID: get('ID'),
        EventType: get('EventType').toUpperCase(),
        Region: get('Region').toUpperCase(),
        Area: get('Area').toUpperCase(),
        Tags: get('Tags').toUpperCase().split(',').map(t => t.trim()).filter(Boolean),
        Title: get('Title'),
        BodyText: get('BodyText'),
        Hidden: bool(get('Hidden'), false),
        Image: get('Image'),
        AudioURL: get('AudioURL'),
        CanRepeat: bool(get('CanRepeat'), true),
        Weight: parseFloat(get('Weight')) || 1,
        Options: options,
      };
    });
  }

  async function load(url = EVENTS_CSV_URL) {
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
      console.warn('EventDB: sin conexión, uso copia local', err);
    }
    events = rowsToEvents(parseCSV(csv));
    for (const k in shownTimes) delete shownTimes[k];
    return events.length;
  }

  function weightedPick(items, w) {
    const total = items.reduce((s, it) => s + w(it), 0);
    if (total <= 0) return null;
    let r = Math.random() * total;
    for (const it of items) { r -= w(it); if (r < 0) return it; }
    return items[items.length - 1];
  }

  // Filtrado del GDD. Una lista allowedTypes vacía acepta todos los tipos.
  function candidates({ language = 'SPANISH', requiredTags = [], excludedTags = [], allowedTypes = [] } = {}) {
    return events.filter(e =>
      e.Tags.includes(language) && !e.Hidden &&
      !(e.CanRepeat === false && shownTimes[e.ID] > 0) &&
      requiredTags.every(t => e.Tags.includes(t)) &&
      !excludedTags.some(t => e.Tags.includes(t)) &&
      (!allowedTypes || !allowedTypes.length || allowedTypes.includes(e.EventType)));
  }

  // Algoritmo de robo del GDD: filtrar, elegir EventType por probabilidad, elegir evento por Weight.
  function draw(params) {
    const pool = candidates(params);
    const types = [...new Set(pool.map(e => e.EventType))];
    const type = weightedPick(types, t => TYPE_WEIGHTS[t] || 0);
    if (!type) return null;
    return weightedPick(pool.filter(e => e.EventType === type), e => e.Weight);
  }

  const countFor = params => candidates(params).length;

  // Eventos de acceso directo: solo se filtran por idioma y por la etiqueta indicada.
  const withTag = (tag, language = 'SPANISH') => events.filter(e => e.Tags.includes(tag) && e.Tags.includes(language));

  const byId = id => events.find(e => e.ID === id) || null;  // para opciones GoTo
  const markShown = id => { shownTimes[id] = (shownTimes[id] || 0) + 1; };

  return { load, draw, countFor, withTag, byId, markShown, parseCSV, rowsToEvents,
    get events() { return events; }, get fromCache() { return fromCache; }, shownTimes };
})();

if (typeof module !== 'undefined') module.exports = EventDB;
