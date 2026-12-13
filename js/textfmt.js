// Formato de los textos que vienen de la base de datos (BodyText, textos de opción, textos de objeto).
//
// Convierte los códigos del texto en su forma final:
//   [[X]]      -> dificultad dinámica: X × Multiplicador Global de Dificultad, redondeado, mínimo 1, en negrita.
//   *texto*    -> cursiva.
// Para añadir un código nuevo, añade una entrada a TextFormat.CODES (regex con un grupo y una función
// que devuelve los segmentos a pintar).
const TextFormat = (() => {
  // Multiplicador Global de Dificultad de la sesión (lo fija la portada según el número de jugadores).
  function multiplier() {
    const m = Number(configData.difficultyMultiplier);
    return Number.isFinite(m) && m > 0 ? m : 1;
  }

  // Dificultad final: redondeo al entero más cercano, mínimo 1, sin máximo.
  function difficulty(base) {
    const n = parseFloat(String(base).replace(',', '.'));
    if (!Number.isFinite(n)) return String(base);
    return Math.max(1, Math.round(n * multiplier() + 1e-9));
  }

  // Cada código: re (con un grupo de captura) y render(captura) -> lista de segmentos.
  // Un segmento es { text, bold?, italic? }.
  const CODES = [
    { re: /\[\[\s*([0-9]+(?:[.,][0-9]+)?)\s*\]\]/, render: g => [{ text: String(difficulty(g)), bold: true }] },
    { re: /\*([^*]+)\*/, render: g => toSegments(g).map(s => ({ ...s, italic: true })) },
  ];

  // Texto -> segmentos con estilo, aplicando los códigos en orden de aparición.
  function toSegments(text) {
    const out = [];
    let rest = String(text ?? '');
    while (rest) {
      let best = null;
      for (const code of CODES) {
        const m = code.re.exec(rest);
        if (m && (!best || m.index < best.m.index)) best = { m, code };
      }
      if (!best) { out.push({ text: rest }); break; }
      if (best.m.index) out.push({ text: rest.slice(0, best.m.index) });
      out.push(...best.code.render(best.m[1]));
      rest = rest.slice(best.m.index + best.m[0].length);
    }
    return out.filter(s => s.text);
  }

  // Texto final sin estilos (p. ej. para atributos o registros).
  function plain(text) {
    return toSegments(text).map(s => s.text).join('');
  }

  // Pinta el texto dentro de el (sin innerHTML: los textos de la hoja nunca se interpretan como HTML).
  function render(el, text) {
    for (const s of toSegments(text)) {
      let node = document.createTextNode(s.text);
      if (s.italic) { const em = document.createElement('em'); em.appendChild(node); node = em; }
      if (s.bold) { const b = document.createElement('strong'); b.appendChild(node); node = b; }
      el.appendChild(node);
    }
    return el;
  }

  return { CODES, multiplier, difficulty, toSegments, plain, render };
})();
