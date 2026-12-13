// NUBERUS – flujo de pantallas: Portada → Mapa → Evento → Mapa.
(() => {
  const $ = id => document.getElementById(id);

  const ERROR_EVENT = { ID: null, Title: 'Error', BodyText: 'Event cannot be found', Image: '', Options: [] };
  const ERROR_ITEM = { ID: null, Name: 'Error', Text: 'Item cannot be found', Valor: 0, Keywords: [], Image: '' };
  const CLOSE_DEFAULT = { Text: 'Cerrar', Action: 'Close', Parameter: '' };

  // Acciones de las opciones. Para añadir una nueva acción, añade una entrada aquí.
  const ACTIONS = {
    CLOSE: () => { renderMap(); showScreen('map'); },
    GOTO: opt => showEvent(EventDB.byId(opt.Parameter)),
    // Parámetro 1 = ID del objeto. Si está vacío, parámetro 2 = keywords separadas por comas
    // y se da un objeto al azar que las tenga TODAS.
    GRANTITEM: opt => showItem(ItemDB.grant(opt.Parameter, opt.Parameter2)),
  };

  function showScreen(name) {
    if (name !== 'event') stopAudio();
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
    window.scrollTo(0, 0);
  }

  // ---------- Portada ----------
  $('config-form').addEventListener('submit', async e => {
    e.preventDefault();
    configData.players = parseInt($('cfg-players').value, 10);
    configData.difficultyMultiplier = DIFFICULTY_BY_PLAYERS[configData.players] || 1;
    configData.language = $('cfg-language').value;
    configData.intro = $('cfg-intro').checked;
    const btn = $('btn-new-game');
    const status = $('title-status');
    btn.disabled = true;
    status.textContent = 'Descargando eventos y objetos…';
    try {
      // nueva sesión: recarga eventos (ShownTimes a 0) y objetos
      const [n] = await Promise.all([EventDB.load(), ItemDB.load()]);
      status.textContent = EventDB.fromCache || ItemDB.fromCache ? `Sin conexión: usando la última copia (${n} eventos).` : '';
      renderMap();
      if (configData.intro) showEvent(EventDB.byId(INTRO_EVENT_ID));
      else showScreen('map');
    } catch (err) {
      console.error(err);
      status.textContent = 'No se pudieron descargar los eventos. Revisa la conexión e inténtalo de nuevo.';
    } finally {
      btn.disabled = false;
    }
  });

  // ---------- Mapa ----------
  function renderMap() {
    renderShortcuts();
    renderItemsCount();
    const list = $('map-list');
    list.innerHTML = '';
    for (const region of MAP_LAYOUT) {
      const group = document.createElement('div');
      group.className = 'region region-' + region.region.toLowerCase();
      const h = document.createElement('h3');
      h.textContent = region.name;
      group.appendChild(h);
      for (const area of region.areas) {
        const count = EventDB.countFor({ language: configData.language, requiredTags: [area.tag] });
        const b = document.createElement('button');
        b.className = 'btn area';
        b.innerHTML = `<span></span><small>${count} ${count === 1 ? 'evento' : 'eventos'}</small>`;
        b.firstChild.textContent = area.name;
        b.addEventListener('click', () => (configData.confirmDraw ? askDraw(area) : drawFor(area)));
        group.appendChild(b);
      }
      list.appendChild(group);
    }
  }

  // Lista de acceso directo: abre el evento sin filtros ni robo (sí suma ShownTimes).
  function renderShortcuts() {
    const list = $('shortcut-list');
    list.innerHTML = '';
    const evs = EventDB.withTag(SHORTCUT_TAG, configData.language);
    $('shortcut-group').hidden = evs.length === 0;
    for (const ev of evs) {
      const b = document.createElement('button');
      b.className = 'btn area';
      b.textContent = ev.Title || ev.ID;
      b.addEventListener('click', () => showEvent(ev));
      list.appendChild(b);
    }
  }

  function drawFor(area) {
    showEvent(EventDB.draw({ language: configData.language, requiredTags: [area.tag] }));
  }

  // Confirmación antes de robar (desactivada con configData.confirmDraw = false).
  function askDraw(area) {
    $('modal-text').textContent = `¿Quieres robar un evento para ${area.name}?`;
    $('modal').hidden = false;
    $('modal-yes').onclick = () => {
      $('modal').hidden = true;
      drawFor(area);
    };
    $('modal-no').onclick = () => { $('modal').hidden = true; };
  }

  // X de la esquina del evento: cierra el evento (vuelve al mapa) tras confirmar.
  $('event-close').addEventListener('click', () => {
    $('modal-text').textContent = '¿Cerrar este evento y volver al mapa?';
    $('modal').hidden = false;
    $('modal-yes').onclick = () => { $('modal').hidden = true; ACTIONS.CLOSE(); };
    $('modal-no').onclick = () => { $('modal').hidden = true; };
  });

  $('btn-end-game').addEventListener('click', () => {
    $('modal-text').textContent = '¿Terminar la partida y volver a la portada?';
    $('modal').hidden = false;
    $('modal-yes').onclick = () => { $('modal').hidden = true; $('title-status').textContent = ''; showScreen('title'); };
    $('modal-no').onclick = () => { $('modal').hidden = true; };
  });

  // ---------- Audio del evento ----------
  // Si el evento tiene AudioURL se intenta reproducir; cualquier error se ignora.
  // Al cerrar el evento o cambiar a otro, el audio se detiene en el acto. Sin controles.
  let audio = null;
  function stopAudio() {
    if (!audio) return;
    try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (_) {}
    audio = null;
  }
  function playAudio(url) {
    stopAudio();
    if (!url) return;
    try {
      const a = new Audio();
      a.addEventListener('error', () => { if (audio === a) audio = null; });
      a.src = url;
      audio = a;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) { audio = null; }
  }


  // ---------- Evento ----------
  function showEvent(ev) {
    ev = ev || ERROR_EVENT;
    if (ev.ID) EventDB.markShown(ev.ID);
    playAudio(ev.AudioURL);

    $('event-title').textContent = ev.Title;
    const body = $('event-body');
    body.innerHTML = '';
    for (const para of String(ev.BodyText).split(/\n+/)) {
      const p = document.createElement('p');
      TextFormat.render(p, para);
      body.appendChild(p);
    }

    const img = $('event-image');
    if (ev.Image) { img.src = ev.Image; img.hidden = false; } else { img.removeAttribute('src'); img.hidden = true; }

    const opts = $('event-options');
    opts.innerHTML = '';
    const options = ev.Options && ev.Options.length ? ev.Options : [CLOSE_DEFAULT];
    for (const opt of options) {
      const b = document.createElement('button');
      b.className = 'btn option';
      TextFormat.render(b, opt.Text);
      b.addEventListener('click', () => {
        const action = ACTIONS[String(opt.Action).replace(/\s+/g, '').toUpperCase()] || ACTIONS.CLOSE;
        action(opt);
      });
      opts.appendChild(b);
    }
    showScreen('event');
  }

  // ---------- Lista de objetos (todos los objetos del juego) ----------
  function renderItemsCount() {
    const total = ItemDB.items.length;
    const out = ItemDB.items.filter(it => ItemDB.grantedTimes[it.ID] > 0).length;
    $('items-count').textContent = `${out} de ${total} han salido`;
  }

  function showItemsList() {
    const list = $('items-list');
    list.innerHTML = '';
    for (const it of ItemDB.items) {
      const b = document.createElement('button');
      const out = ItemDB.grantedTimes[it.ID] > 0;
      b.className = 'btn area item-row' + (out ? ' granted' : '');
      b.innerHTML = '<span></span><small></small>';
      b.firstChild.textContent = it.Name || it.ID;
      b.lastChild.textContent = out ? '✓' : '';
      b.lastChild.setAttribute('aria-label', out ? 'ha salido' : 'no ha salido');
      b.addEventListener('click', () => showItem(it, { fromList: true }));
      list.appendChild(b);
    }
    if (!ItemDB.items.length) list.innerHTML = '<p class="hint">No hay objetos cargados.</p>';
    showScreen('items');
  }

  $('btn-items').addEventListener('click', showItemsList);
  $('btn-items-back').addEventListener('click', () => { renderMap(); showScreen('map'); });

  // ---------- Objeto (visor de cartas de objeto) ----------
  // fromList: se abre desde la lista de objetos (consulta): no se ha dado, y "Cerrar" vuelve a la lista.
  let itemFromList = false;
  function showItem(item, { fromList = false } = {}) {
    itemFromList = fromList;
    item = item || ERROR_ITEM;
    $('item-name').textContent = item.Name;
    const body = $('item-text');
    body.innerHTML = '';
    for (const para of String(item.Text).split(/\n+/)) {
      const p = document.createElement('p');
      TextFormat.render(p, para);
      body.appendChild(p);
    }
    const img = $('item-image');
    if (item.Image) { img.src = item.Image; img.hidden = false; } else { img.removeAttribute('src'); img.hidden = true; }
    // En pantalla, un Valor de 0,5 se muestra como 0 (en la hoja sigue siendo 0,5).
    const valor = item.Valor === 0.5 ? 0 : item.Valor;
    $('item-valor').textContent = item.ID ? `${String(valor).replace('.', ',')} ${valor === 1 ? 'oro' : 'oros'}` : '';
    $('item-valor-row').hidden = !item.ID;
    $('item-kicker').hidden = !item.ID || fromList;
    $('item-close').textContent = fromList ? 'Volver a la lista' : 'Cerrar';
    showScreen('item');
  }

  $('item-close').addEventListener('click', () => {
    if (itemFromList) showItemsList();
    else { renderMap(); showScreen('map'); }
  });
})();
