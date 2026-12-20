// Parametros del juego: dificultades, validacion y "clave" que identifica una configuracion.
// Script clasico: en el navegador queda en window.Config; en Node se exporta para los tests.
(function (raiz) {
  "use strict";

  const ORDEN_OPS = ["+", "-", "x", "/"];
  const SIMBOLOS = { "+": "+", "-": "−", x: "×", "/": "÷" };
  const TIEMPOS = [30, 60, 120, 180];

  // Las dificultades fijan todo menos el tiempo, que se elige aparte.
  const DIFICULTADES = {
    facil: {
      nombre: "Fácil",
      parametros: { ops: ["+", "-", "x"], cifrasSuma: 1, cifrasGrande: 1, cifrasPequeno: 1, decimales: 0, negativos: false },
    },
    normal: {
      nombre: "Normal",
      parametros: { ops: ["+", "-", "x", "/"], cifrasSuma: 2, cifrasGrande: 2, cifrasPequeno: 1, decimales: 0, negativos: false },
    },
    dificil: {
      nombre: "Difícil",
      parametros: { ops: ["+", "-", "x", "/"], cifrasSuma: 3, cifrasGrande: 2, cifrasPequeno: 2, decimales: 1, negativos: true },
    },
  };

  const PARAMETROS_INICIALES = { tiempo: 120, ...DIFICULTADES.normal.parametros };

  function entero(valor, min, max, porDefecto) {
    const n = Number(valor);
    if (!Number.isInteger(n)) return porDefecto;
    return Math.min(max, Math.max(min, n));
  }

  // Deja los parametros en una forma unica: valores en rango y operaciones en orden fijo.
  function normalizar(p) {
    const base = PARAMETROS_INICIALES;
    const ops = Array.isArray(p && p.ops) ? p.ops : base.ops;
    return {
      tiempo: TIEMPOS.includes(Number(p && p.tiempo)) ? Number(p.tiempo) : base.tiempo,
      ops: ORDEN_OPS.filter((op) => ops.includes(op)),
      cifrasSuma: entero(p && p.cifrasSuma, 1, 4, base.cifrasSuma),
      cifrasGrande: entero(p && p.cifrasGrande, 1, 4, base.cifrasGrande),
      cifrasPequeno: entero(p && p.cifrasPequeno, 1, 2, base.cifrasPequeno),
      decimales: entero(p && p.decimales, 0, 2, base.decimales),
      negativos: Boolean(p && p.negativos),
    };
  }

  function validar(p) {
    if (!p.ops.length) return "Elige al menos una operación.";
    return null;
  }

  const usaSumaResta = (p) => p.ops.includes("+") || p.ops.includes("-");
  const usaMultDiv = (p) => p.ops.includes("x") || p.ops.includes("/");

  // Texto unico por configuracion. Solo incluye los parametros que afectan a las operaciones
  // elegidas, asi dos partidas con los mismos problemas posibles comparten clave.
  function claveDeConfig(entrada) {
    const p = normalizar(entrada);
    const partes = [`t${p.tiempo}`, `ops:${p.ops.join("")}`, `d${p.decimales}`];
    if (usaSumaResta(p)) partes.push(`s${p.cifrasSuma}`);
    if (usaMultDiv(p)) partes.push(`m${p.cifrasGrande}x${p.cifrasPequeno}`);
    if (p.ops.includes("-")) partes.push(`neg${p.negativos ? 1 : 0}`);
    return partes.join("|");
  }

  // Devuelve "facil", "normal", "dificil" o "personalizado".
  function detectarDificultad(entrada) {
    const p = normalizar(entrada);
    const clave = claveDeConfig(p);
    for (const [id, dificultad] of Object.entries(DIFICULTADES)) {
      if (claveDeConfig({ ...dificultad.parametros, tiempo: p.tiempo }) === clave) return id;
    }
    return "personalizado";
  }

  function nombreDificultad(id) {
    return DIFICULTADES[id] ? DIFICULTADES[id].nombre : "Personalizado";
  }

  const plural = (n, palabra) => `${n} ${palabra}${n === 1 ? "" : "s"}`;

  // Resumen legible, p. ej. "120 s · + − × ÷ · +/−: 2 cifras · ×/÷: 2 × 1 cifras · sin decimales".
  function describirConfig(entrada) {
    const p = normalizar(entrada);
    const partes = [`${p.tiempo} s`, p.ops.map((op) => SIMBOLOS[op]).join(" ")];
    if (usaSumaResta(p)) partes.push(`+/−: ${plural(p.cifrasSuma, "cifra")}`);
    if (usaMultDiv(p)) partes.push(`×/÷: ${p.cifrasGrande} × ${p.cifrasPequeno} cifras`);
    if (!p.decimales) partes.push("sin decimales");
    else partes.push(`${p.decimales} ${p.decimales === 1 ? "decimal" : "decimales"}`);
    if (p.ops.includes("-")) partes.push(p.negativos ? "con negativos" : "sin negativos");
    return partes.join(" · ");
  }

  const Config = {
    ORDEN_OPS,
    SIMBOLOS,
    TIEMPOS,
    DIFICULTADES,
    PARAMETROS_INICIALES,
    normalizar,
    validar,
    usaSumaResta,
    usaMultDiv,
    claveDeConfig,
    detectarDificultad,
    nombreDificultad,
    describirConfig,
  };

  raiz.Config = Config;
  if (typeof module !== "undefined" && module.exports) module.exports = Config;
})(typeof window !== "undefined" ? window : globalThis);
