// Configuración global de la partida (GDD: "configData").
const configData = {
  players: 4,
  language: 'SPANISH',
  // true: al tocar un área se pregunta "¿Quieres robar un evento para…?" antes de robar.
  confirmDraw: false,
  // true: al empezar la partida se abre directamente el evento de introducción (INTRO_EVENT_ID).
  intro: true,
  // Multiplicador Global de Dificultad de la sesión: se fija al empezar según DIFFICULTY_BY_PLAYERS.
  difficultyMultiplier: 1,
};

// Multiplicador Global de Dificultad según el número de jugadores (GDD: Dynamic Difficulty).
// Las dificultades escritas como [[X]] en los textos se muestran como X × multiplicador,
// redondeado al entero más cercano, mínimo 1.
const DIFFICULTY_BY_PLAYERS = { 1: 0.55, 2: 0.7, 3: 0.85, 4: 1.0, 5: 1.15, 6: 1.3, 7: 1.45, 8: 1.6 };

// Evento que se abre al empezar si la casilla "Intro" está marcada.
const INTRO_EVENT_ID = 'EV_VL_CR_SPEC_INTRO_0';

// Etiqueta de los eventos que salen en la lista de acceso directo del mapa.
// Se abren sin pasar por el robo aleatorio (ignoran Hidden, CanRepeat y tipos).
const SHORTCUT_TAG = 'SHORTCUT';

// Mapa: regiones y áreas. "tag" es la etiqueta de ubicación de los eventos (columna Tags de EventDefs).
const MAP_LAYOUT = [
  { region: 'VILLAGE', name: 'Pueblo', areas: [
    { tag: 'CRUCEIRO', name: 'Cruceiro' },
    { tag: 'ALLEYS', name: 'Callejas' },
    { tag: 'DOWNTOWN', name: 'Centro' },
  ]},
  { region: 'FOREST', name: 'Bosque', areas: [
    { tag: 'EARLYFOREST', name: 'Linde del bosque' },
    { tag: 'SWAMP', name: 'Pantano' },
    { tag: 'RIVER', name: 'Río' },
    { tag: 'ANCIENTFOREST', name: 'Bosque antiguo' },
  ]},
  { region: 'CASTLE', name: 'Castillo', areas: [
    { tag: 'HALL', name: 'Vestíbulo' },
    { tag: 'SALON', name: 'Salón' },
    { tag: 'COURTYARD', name: 'Patio' },
    { tag: 'LIBRARY', name: 'Biblioteca' },
    { tag: 'RELIQUARY', name: 'Relicario' },
  ]},
  { region: 'TOWER', name: 'Torre', areas: [
    { tag: 'TOWER', name: 'Torre' },
  ]},
  { region: 'DUNGEON', name: 'Mazmorra', areas: [
    { tag: 'OSSUARY', name: 'Osario' },
    { tag: 'WORMGATES', name: 'Puertas del Gusano' },
    { tag: 'ABYSSMOUTH', name: 'Boca del Abismo' },
  ]},
];
