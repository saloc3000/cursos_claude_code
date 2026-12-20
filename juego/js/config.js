// Parametros del juego: dificultades, validacion y "clave" que identifica una configuracion.
// Script clasico: en el navegador queda en window.Config; en Node se exporta para los tests.
(function (raiz) {
  "use strict";

  const ORDEN_OPS = ["+", "-", "x", "/"];
  const SIMBOLOS = { "+": "+", "-": "−", x: "×", "/": "÷" };
  const TIEMPOS = [30, 60, 120, 180, 300, 600];
  const PREGUNTAS = [10, 20, 30, 50];
  const MODOS = ["tiempo", "preguntas"];
  const RESPUESTAS = ["escrita", "opciones"];

  // Las dificultades fijan los numeros y los tipos de pregunta.
  // La partida (modo, tiempo, preguntas, respuesta, penalizar) se elige aparte.
  const DIFICULTADES = {
    facil: {
      nombre: "Fácil",
      parametros: {
        ops: ["+", "-", "x"], porcentajes: false, fracciones: false, huecos: false,
        cifrasSuma: 1, cifrasGrande: 1, cifrasPequeno: 1, decimales: 0, negativos: false, cifrasDenominador: 1,
      },
    },
    normal: {
      nombre: "Normal",
      parametros: {
        ops: ["+", "-", "x", "/"], porcentajes: true, fracciones: false, huecos: false,
        cifrasSuma: 2, cifrasGrande: 2, cifrasPequeno: 1, decimales: 0, negativos: false, cifrasDenominador: 1,
      },
    },
    dificil: {
      nombre: "Difícil",
      parametros: {
        ops: ["+", "-", "x", "/"], porcentajes: true, fracciones: true, huecos: true,
        cifrasSuma: 3, cifrasGrande: 2, cifrasPequeno: 2, decimales: 1, negativos: true, cifrasDenominador: 1,
      },
    },
  };

  const PARTIDA_INICIAL = { modo: "tiempo", tiempo: 120, preguntas: 20, respuesta: "escrita", penalizar: false };
  const PARAMETROS_INICIALES = { ...PARTIDA_INICIAL, ...DIFICULTADES.normal.parametros };

  function entero(valor, min, max, porDefecto) {
    const n = Number(valor);
    if (!Number.isInteger(n)) return porDefecto;
    return Math.min(max, Math.max(min, n));
  }

  const deLista = (lista, valor, porDefecto) => (lista.includes(valor) ? valor : porDefecto);

  // Deja los parametros en una forma unica: valores en rango y operaciones en orden fijo.
  // Los interruptores que faltan cuentan como apagados (asi los registros antiguos,
  // anteriores a porcentajes, fracciones, etc., conservan su significado).
  function normalizar(p) {
    const e = p || {};
    const base = PARAMETROS_INICIALES;
    const ops = Array.isArray(e.ops) ? e.ops : base.ops;
    return {
      modo: deLista(MODOS, e.modo, base.modo),
      tiempo: deLista(TIEMPOS, Number(e.tiempo), base.tiempo),
      preguntas: deLista(PREGUNTAS, Number(e.preguntas), base.preguntas),
      respuesta: deLista(RESPUESTAS, e.respuesta, base.respuesta),
      penalizar: Boolean(e.penalizar),
      ops: ORDEN_OPS.filter((op) => ops.includes(op)),
      porcentajes: Boolean(e.porcentajes),
      fracciones: Boolean(e.fracciones),
      huecos: Boolean(e.huecos),
      cifrasSuma: entero(e.cifrasSuma, 1, 4, base.cifrasSuma),
      cifrasGrande: entero(e.cifrasGrande, 1, 4, base.cifrasGrande),
      cifrasPequeno: entero(e.cifrasPequeno, 1, 2, base.cifrasPequeno),
      decimales: entero(e.decimales, 0, 2, base.decimales),
      negativos: Boolean(e.negativos),
      cifrasDenominador: entero(e.cifrasDenominador, 1, 2, base.cifrasDenominador),
    };
  }

  function validar(p) {
    if (!p.ops.length && !p.porcentajes && !p.fracciones) return "Elige al menos un tipo de pregunta.";
    return null;
  }

  // Que parametros afectan a las preguntas, segun los tipos elegidos.
  const usaAritmetica = (p) => p.ops.length > 0;
  const usaSumaResta = (p) => p.ops.includes("+") || p.ops.includes("-");
  const usaMultDiv = (p) => p.ops.includes("x") || p.ops.includes("/");
  const usaCifrasSuma = (p) => usaSumaResta(p) || p.porcentajes; // los porcentajes usan este tamaño
  const usaNegativos = (p) => p.ops.includes("-") || p.fracciones;

  // Texto unico por configuracion. Solo incluye lo que afecta a la partida, asi dos partidas
  // con las mismas preguntas posibles y las mismas reglas comparten clave.
  function claveDeConfig(entrada) {
    const p = normalizar(entrada);
    const partes = [
      p.modo === "tiempo" ? `t${p.tiempo}` : `q${p.preguntas}`,
      `r${p.respuesta === "opciones" ? "o" : "e"}`,
      `pen${p.penalizar ? 1 : 0}`,
      `ops:${p.ops.join("")}`,
    ];
    if (usaAritmetica(p)) partes.push(`d${p.decimales}`);
    if (usaCifrasSuma(p)) partes.push(`s${p.cifrasSuma}`);
    if (usaMultDiv(p)) partes.push(`m${p.cifrasGrande}x${p.cifrasPequeno}`);
    if (usaNegativos(p)) partes.push(`neg${p.negativos ? 1 : 0}`);
    if (p.porcentajes) partes.push("pct");
    if (p.fracciones) partes.push(`frac${p.cifrasDenominador}`);
    if (p.huecos && usaAritmetica(p)) partes.push("hue");
    return partes.join("|");
  }

  // Devuelve "facil", "normal", "dificil" o "personalizado". La partida no cuenta.
  function detectarDificultad(entrada) {
    const p = normalizar(entrada);
    const partida = { modo: p.modo, tiempo: p.tiempo, preguntas: p.preguntas, respuesta: p.respuesta, penalizar: p.penalizar };
    const clave = claveDeConfig(p);
    for (const [id, dificultad] of Object.entries(DIFICULTADES)) {
      if (claveDeConfig({ ...dificultad.parametros, ...partida }) === clave) return id;
    }
    return "personalizado";
  }

  function nombreDificultad(id) {
    return DIFICULTADES[id] ? DIFICULTADES[id].nombre : "Personalizado";
  }

  const plural = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;

  // Resumen legible de toda la configuracion.
  function describirConfig(entrada) {
    const p = normalizar(entrada);
    const partes = [
      p.modo === "tiempo" ? `${p.tiempo} s` : `${p.preguntas} preguntas`,
      p.respuesta === "opciones" ? "opción múltiple" : "respuesta escrita",
    ];
    if (p.penalizar) partes.push("penaliza fallos");

    const tipos = p.ops.map((op) => SIMBOLOS[op]);
    if (p.porcentajes) tipos.push("%");
    if (p.fracciones) tipos.push("fracciones");
    if (p.huecos && usaAritmetica(p)) tipos.push("huecos");
    partes.push(tipos.join(" "));

    if (usaCifrasSuma(p)) partes.push(`+/−: ${plural(p.cifrasSuma, "cifra", "cifras")}`);
    if (usaMultDiv(p)) partes.push(`×/÷: ${p.cifrasGrande} × ${p.cifrasPequeno} cifras`);
    if (p.fracciones) partes.push(`denominador de ${plural(p.cifrasDenominador, "cifra", "cifras")}`);
    if (usaAritmetica(p)) partes.push(p.decimales ? plural(p.decimales, "decimal", "decimales") : "sin decimales");
    if (usaNegativos(p)) partes.push(p.negativos ? "con negativos" : "sin negativos");
    return partes.join(" · ");
  }

  const Config = {
    ORDEN_OPS,
    SIMBOLOS,
    TIEMPOS,
    PREGUNTAS,
    DIFICULTADES,
    PARTIDA_INICIAL,
    PARAMETROS_INICIALES,
    normalizar,
    validar,
    usaAritmetica,
    usaSumaResta,
    usaMultDiv,
    usaCifrasSuma,
    usaNegativos,
    claveDeConfig,
    detectarDificultad,
    nombreDificultad,
    describirConfig,
  };

  raiz.Config = Config;
  if (typeof module !== "undefined" && module.exports) module.exports = Config;
})(typeof window !== "undefined" ? window : globalThis);
