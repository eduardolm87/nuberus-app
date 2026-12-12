# Nuberus – app de eventos

App web (HTML, CSS y JavaScript sin dependencias) que acompaña al juego de mesa NUBERUS. Muestra un evento aleatorio para el área del mapa donde está el personaje, siguiendo las reglas del GDD.

## Cómo funciona

- **Portada**: número de jugadores (1–8) e idioma (Español). "Nueva partida" descarga los eventos y empieza una sesión nueva (ShownTimes a 0).
- **Mapa**: arriba, la lista **Acceso directo** con los eventos que llevan la etiqueta `SHORTCUT`; al tocar uno se abre directamente, sin filtros ni robo (sí suma ShownTimes). Debajo, las áreas agrupadas por región; al tocar una se roba y se muestra un evento directamente (la pregunta "¿Quieres robar un evento para …?" sigue en el código y se activa con `configData.confirmDraw = true`).
- **Evento**: título, texto y opciones. Sin opciones aparece "Cerrar". `GoTo` abre el evento indicado; si no existe, se muestra el evento de error.

## Datos

Los eventos se leen de la pestaña **EventDefs** de la hoja "NUBERUS - CALCULOS", publicada en la web como CSV (`EVENTS_CSV_URL` en `js/eventdb.js`). Los cambios en la hoja tardan unos minutos en verse. Si no hay conexión, la app usa la última copia descargada.

## Archivos

- `js/config.js`: `configData` y la lista de regiones y áreas (nombre visible y etiqueta).
- `js/eventdb.js`: descarga, lectura del CSV y algoritmo de robo (filtrado, probabilidad por EventType y Weight).
- `js/app.js`: pantallas y acciones de las opciones (`ACTIONS`, para añadir acciones nuevas).

## Probar en local

Abre `index.html` en el navegador, o sirve la carpeta con `python3 -m http.server`.
