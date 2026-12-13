# Nuberus – app de eventos

App web (HTML, CSS y JavaScript sin dependencias) que acompaña al juego de mesa NUBERUS. Muestra un evento aleatorio para el área del mapa donde está el personaje, siguiendo las reglas del GDD.

## Cómo funciona

- **Portada**: número de jugadores (1–8) e idioma (Español). "Nueva partida" descarga los eventos y empieza una sesión nueva (ShownTimes a 0).
- **Mapa**: arriba, la lista **Acceso directo** con los eventos que llevan la etiqueta `SHORTCUT`; al tocar uno se abre directamente, sin filtros ni robo (sí suma ShownTimes). Debajo, las áreas agrupadas por región; al tocar una se roba y se muestra un evento directamente (la pregunta "¿Quieres robar un evento para …?" sigue en el código y se activa con `configData.confirmDraw = true`).
- **Evento**: título, texto y opciones. Sin opciones aparece "Cerrar". `GoTo` abre el evento indicado; si no existe, se muestra el evento de error.
- **Objetos (lista)**: al final del mapa, la sección Objetos abre la lista de todos los objetos del juego; los que han salido al menos una vez en la partida llevan ✓. Al tocar uno se ve su carta (solo consulta: no cuenta como dado) y "Volver a la lista" regresa.
- **Objeto**: la acción `GrantItem` abre el visor de objetos (nombre, texto, valor en oro y keywords) para que el jugador coja esa carta. Parámetro 1 = ID del objeto; si está vacío, el parámetro 2 lleva keywords separadas por comas y se da un objeto al azar que las tenga **todas**, saltando los que tienen `CanRepeat` = FALSE (por defecto) y ya han salido en la partida. Un ID concreto se da siempre. Si no hay ninguno, sale "Item cannot be found".

## Datos

Los objetos se leen igual de la pestaña **ItemDefs** (`ITEMS_CSV_URL` en `js/itemdb.js`; columnas ID, Name, Text, Valor, Keywords, CanRepeat, Image, Notes). En el visor, el Valor se redondea a la baja (0,5 se muestra como 0 y 1,5 como 1). En EventDefs cada evento tiene hasta 4 opciones (Opt1..Opt4; las columnas de Opt4 están al final de la hoja) y cada opción tiene `OptN_Param` y `OptN_Param2`.

### Formato de textos y dificultad dinámica

Los textos de la hoja (BodyText, textos de opción y textos de objeto) pasan por `TextFormat` (`js/textfmt.js`) antes de mostrarse:

- `[[X]]`: dificultad dinámica. Se muestra en negrita como X × Multiplicador Global de Dificultad, redondeado al entero más cercano (mínimo 1, sin máximo). El multiplicador se fija al empezar la partida según el número de jugadores (`DIFFICULTY_BY_PLAYERS` en `js/config.js`: 1 = 0,55 … 4 = 1 … 8 = 1,6).
- `*texto*`: cursiva.

Para añadir más códigos, añade una entrada a `TextFormat.CODES`.

Los eventos se leen de la pestaña **EventDefs** de la hoja "NUBERUS - CALCULOS", publicada en la web como CSV (`EVENTS_CSV_URL` en `js/eventdb.js`). Los cambios en la hoja tardan unos minutos en verse. Si no hay conexión, la app usa la última copia descargada.

## Archivos

- `js/config.js`: `configData` y la lista de regiones y áreas (nombre visible y etiqueta).
- `js/eventdb.js`: descarga, lectura del CSV y algoritmo de robo (filtrado, probabilidad por EventType y Weight).
- `js/itemdb.js`: descarga de objetos y elección por ID o por keywords.
- `js/app.js`: pantallas y acciones de las opciones (`ACTIONS`, para añadir acciones nuevas).

## Probar en local

Abre `index.html` en el navegador, o sirve la carpeta con `python3 -m http.server`.
