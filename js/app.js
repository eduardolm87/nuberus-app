// NUBERUS – flujo de pantallas: Portada → Mapa → Evento → Mapa.
(() => {
  const $ = id => document.getElementById(id);

  const ERROR_EVENT = { ID: null, Title: 'Error', BodyText: 'Event cannot be found', Image: '', Options: [] };
  const CLOSE_DEFAULT = { Text: 'Cerrar', Action: 'Close', Parameter: '' };

  // Acciones de las opciones. Para añadir una nueva acción, añade una entrada aquí.
  const ACTIONS = {
    CLOSE: () => showScreen('map'),
    GOTO: opt => showEvent(EventDB.byId(opt.Parameter)),
  };

  function showScreen(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + name));
    window.scrollTo(0, 0);
  }

  // ---------- Portada ----------
  $('config-form').addEventListener('submit', async e => {
    e.preventDefault();
    configData.players = parseInt($('cfg-players').value, 10);
    configData.language = $('cfg-language').value;
    const btn = $('btn-new-game');
    const status = $('title-status');
    btn.disabled = true;
    status.textContent = 'Descargando eventos…';
    try {
      const n = await EventDB.load();       // nueva sesión: recarga eventos y pone ShownTimes a 0
      status.textContent = EventDB.fromCache ? `Sin conexión: usando la última copia (${n} eventos).` : '';
      renderMap();
      showScreen('map');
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

  $('btn-end-game').addEventListener('click', () => {
    $('modal-text').textContent = '¿Terminar la partida y volver a la portada?';
    $('modal').hidden = false;
    $('modal-yes').onclick = () => { $('modal').hidden = true; $('title-status').textContent = ''; showScreen('title'); };
    $('modal-no').onclick = () => { $('modal').hidden = true; };
  });

  // ---------- Evento ----------
  function showEvent(ev) {
    ev = ev || ERROR_EVENT;
    if (ev.ID) EventDB.markShown(ev.ID);

    $('event-title').textContent = ev.Title;
    const body = $('event-body');
    body.innerHTML = '';
    for (const para of String(ev.BodyText).split(/\n+/)) {
      const p = document.createElement('p');
      p.textContent = para;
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
      b.textContent = opt.Text;
      b.addEventListener('click', () => {
        const action = ACTIONS[String(opt.Action).replace(/\s+/g, '').toUpperCase()] || ACTIONS.CLOSE;
        action(opt);
      });
      opts.appendChild(b);
    }
    showScreen('event');
  }
})();
