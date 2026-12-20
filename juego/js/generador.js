// Generador de problemas: funciones puras, sin acceso a la pagina.
// Las respuestas son exactas:
//   { tipo: "unidades", valor, decimales }  -> numero = valor / 10^decimales (sin coma flotante)
//   { tipo: "fraccion", num, den }          -> siempre reducida, den > 0
(function (raiz) {
  "use strict";

  // ---------- Utilidades numericas ----------

  function enteroAleatorio(min, max, aleatorio) {
    return min + Math.floor(aleatorio() * (max - min + 1));
  }

  function mcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1;
  }

  function reducir(num, den) {
    if (den < 0) [num, den] = [-num, -den];
    const g = mcd(num, den);
    return { num: num / g, den: den / g };
  }

  // Rango de la parte entera segun el numero de cifras (con 1 cifra se evitan el 0 y el 1).
  function rangoCifras(cifras) {
    return cifras === 1 ? [2, 9] : [10 ** (cifras - 1), 10 ** cifras - 1];
  }

  // Numero con `cifras` en la parte entera y `decimales` decimales, en unidades.
  function numeroAleatorio(cifras, decimales, aleatorio) {
    const [min, max] = rangoCifras(cifras);
    const escala = 10 ** decimales;
    const parteEntera = enteroAleatorio(min, max, aleatorio);
    const fraccion = decimales ? enteroAleatorio(0, escala - 1, aleatorio) : 0;
    return parteEntera * escala + fraccion;
  }

  // Unidades -> texto, sin ceros sobrantes a la derecha: (1250, 2) -> "12.5".
  function formatear(unidades, decimales) {
    const signo = unidades < 0 ? "-" : "";
    const abs = Math.abs(unidades);
    if (!decimales) return signo + abs;
    const escala = 10 ** decimales;
    const parteEntera = Math.floor(abs / escala);
    const fraccion = String(abs % escala).padStart(decimales, "0").replace(/0+$/, "");
    return signo + parteEntera + (fraccion ? "." + fraccion : "");
  }

  function aRacional(respuesta) {
    return respuesta.tipo === "fraccion"
      ? { num: respuesta.num, den: respuesta.den }
      : { num: respuesta.valor, den: 10 ** respuesta.decimales };
  }

  function formatearRespuesta(respuesta) {
    if (respuesta.tipo === "unidades") return formatear(respuesta.valor, respuesta.decimales);
    return respuesta.den === 1 ? String(respuesta.num) : `${respuesta.num}/${respuesta.den}`;
  }

  const unidades = (valor, decimales) => ({ tipo: "unidades", valor, decimales });

  // ---------- Tipos de problema ----------

  // Devuelve los tres terminos de "a op b = r", cada uno con sus decimales.
  function terminosAritmetica(op, p, aleatorio) {
    const d = p.decimales;
    if (op === "+" || op === "-") {
      let a = numeroAleatorio(p.cifrasSuma, d, aleatorio);
      let b = numeroAleatorio(p.cifrasSuma, d, aleatorio);
      if (op === "-" && !p.negativos && b > a) [a, b] = [b, a];
      return { a: unidades(a, d), b: unidades(b, d), r: unidades(op === "+" ? a + b : a - b, d) };
    }
    // Multiplicacion y division: los decimales van solo en el factor grande.
    const grande = numeroAleatorio(p.cifrasGrande, d, aleatorio);
    const pequeno = numeroAleatorio(p.cifrasPequeno, 0, aleatorio);
    if (op === "x") {
      const g = unidades(grande, d);
      const q = unidades(pequeno, 0);
      const [a, b] = aleatorio() < 0.5 ? [g, q] : [q, g];
      return { a, b, r: unidades(grande * pequeno, d) };
    }
    // Division exacta: se construye desde el producto.
    return { a: unidades(grande * pequeno, d), b: unidades(pequeno, 0), r: unidades(grande, d) };
  }

  function problemaAritmetica(op, p, aleatorio) {
    const { a, b, r } = terminosAritmetica(op, p, aleatorio);
    const f = formatearRespuesta;
    const s = { "+": "+", "-": "−", x: "×", "/": "÷" }[op];

    // Con huecos, la mitad de las veces se oculta un operando: "? × 7 = 56".
    if (p.huecos && aleatorio() < 0.5) {
      if (aleatorio() < 0.5) return { texto: `? ${s} ${f(b)} = ${f(r)}`, tipo: op, respuesta: a };
      return { texto: `${f(a)} ${s} ? = ${f(r)}`, tipo: op, respuesta: b };
    }
    return { texto: `${f(a)} ${s} ${f(b)} =`, tipo: op, respuesta: r };
  }

  function problemaPorcentaje(p, aleatorio) {
    const cifras = Math.max(2, p.cifrasSuma);
    const porcentaje = enteroAleatorio(1, 99, aleatorio);
    if (aleatorio() < 0.5) {
      // "P% de N": P·N/100, como mucho 2 decimales.
      const n = numeroAleatorio(cifras, 0, aleatorio);
      return { texto: `${porcentaje}% de ${n} =`, tipo: "%", respuesta: unidades(porcentaje * n, 2) };
    }
    // "¿Que % es A de B?": B multiplo de 100/mcd(P,100) para que el porcentaje sea entero.
    const g = mcd(porcentaje, 100);
    const paso = 100 / g;
    const kMax = Math.max(1, Math.floor((10 ** cifras - 1) / paso));
    const k = enteroAleatorio(1, kMax, aleatorio);
    const total = paso * k;
    const parte = (porcentaje / g) * k;
    return { texto: `¿Qué % es ${parte} de ${total}?`, tipo: "%", respuesta: unidades(porcentaje, 0) };
  }

  function fraccionAleatoria(p, aleatorio) {
    const [min, max] = p.cifrasDenominador === 1 ? [2, 9] : [10, 20];
    const den = enteroAleatorio(min, max, aleatorio);
    return { num: enteroAleatorio(1, den - 1, aleatorio), den };
  }

  function problemaFraccion(p, aleatorio) {
    const ops = ["+", "-", "x"];
    const op = ops[enteroAleatorio(0, ops.length - 1, aleatorio)];
    let x = fraccionAleatoria(p, aleatorio);
    let y = fraccionAleatoria(p, aleatorio);
    if (op === "-" && !p.negativos && x.num * y.den < y.num * x.den) [x, y] = [y, x];

    let resultado;
    if (op === "+") resultado = reducir(x.num * y.den + y.num * x.den, x.den * y.den);
    else if (op === "-") resultado = reducir(x.num * y.den - y.num * x.den, x.den * y.den);
    else resultado = reducir(x.num * y.num, x.den * y.den);

    const s = { "+": "+", "-": "−", x: "×" }[op];
    return {
      texto: `${x.num}/${x.den} ${s} ${y.num}/${y.den} =`,
      tipo: "fraccion",
      respuesta: { tipo: "fraccion", ...resultado },
    };
  }

  // Devuelve { texto, tipo, respuesta }. El texto ya incluye "=" o "?".
  function generarProblema(p, aleatorio = Math.random) {
    const tipos = [...p.ops];
    if (p.porcentajes) tipos.push("%");
    if (p.fracciones) tipos.push("fraccion");
    const tipo = tipos[enteroAleatorio(0, tipos.length - 1, aleatorio)];
    if (tipo === "%") return problemaPorcentaje(p, aleatorio);
    if (tipo === "fraccion") return problemaFraccion(p, aleatorio);
    return problemaAritmetica(tipo, p, aleatorio);
  }

  // ---------- Respuestas ----------

  // Texto escrito -> { num, den }, o null si no es un numero valido.
  // Acepta "12.5", "12,5", ".5", "-3", "3/4", "15%".
  function leerNumero(entrada) {
    const limpio = String(entrada).trim().replace(",", ".").replace("−", "-").replace(/\s*%$/, "").replace(/\s+/g, "");
    let m = limpio.match(/^(-?)(\d+)\/(\d+)$/);
    if (m) {
      const den = Number(m[3]);
      if (den === 0) return null;
      return { num: (m[1] ? -1 : 1) * Number(m[2]), den };
    }
    m = limpio.match(/^(-?)(\d*)(?:\.(\d*))?$/);
    if (!m || !(m[2] || m[3])) return null;
    const fraccion = m[3] || "";
    const num = Number((m[2] || "0") + fraccion);
    return { num: (m[1] ? -1 : 1) * num, den: 10 ** fraccion.length };
  }

  // Compara como fracciones: "12.50" = "12.5" = "25/2".
  function esCorrecta(entrada, problema) {
    const escrito = leerNumero(entrada);
    if (!escrito) return false;
    const esperado = aRacional(problema.respuesta);
    return escrito.num * esperado.den === esperado.num * escrito.den;
  }

  // ---------- Opcion multiple ----------

  function mezclar(lista, aleatorio) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = enteroAleatorio(0, i, aleatorio);
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    return lista;
  }

  // Respuestas incorrectas creibles: cerca de la correcta y con el mismo signo
  // (no se ofrece un negativo si la respuesta no lo es, por si los negativos estan desactivados).
  function candidatosIncorrectos(respuesta) {
    if (respuesta.tipo === "fraccion") {
      const { num, den } = respuesta;
      const lista = [];
      for (const [n, d] of [[num + 1, den], [num - 1, den], [num, den + 1], [num, den - 1], [num + den, den], [den, num], [num * 2, den]]) {
        if (d > 0 && n !== 0 && (num < 0 || n > 0)) lista.push({ tipo: "fraccion", ...reducir(n, d) });
      }
      return lista;
    }

    // Trabajar con la precision real de la respuesta: 20.00 se trata como 20, para no
    // ofrecer 20.01 o 19.99 junto a un 20 entero (delataria la correcta).
    let { valor: v, decimales: d } = respuesta;
    while (d > 0 && v % 10 === 0) {
      v /= 10;
      d -= 1;
    }
    const uno = 10 ** d; // una unidad entera
    const lista = [v + uno, v - uno, v + 10 * uno, v - 10 * uno, v + 2 * uno, v - 2 * uno];
    if (d > 0) lista.push(v + 1, v - 1, v * 10, Math.trunc(v / 10));
    // Cambiar en 5 el ultimo digito distinto de cero (p. ej. 340 -> 390, 7.2 -> 7.7).
    if (v !== 0) {
      let resto = Math.abs(v);
      let posicion = 1;
      while (resto % 10 === 0) {
        resto /= 10;
        posicion *= 10;
      }
      lista.push(v + (resto % 10 >= 5 ? -5 : 5) * posicion);
    }
    return lista
      .filter((x) => v < 0 || x >= 0)
      .map((x) => unidades(x, d));
  }

  // Devuelve { opciones: [4 textos distintos], correcta: indice }.
  function generarOpciones(problema, aleatorio = Math.random) {
    const correctaTexto = formatearRespuesta(problema.respuesta);
    const vistos = new Set([correctaTexto]);
    const incorrectas = [];
    for (const c of mezclar(candidatosIncorrectos(problema.respuesta), aleatorio)) {
      const texto = formatearRespuesta(c);
      if (vistos.has(texto) || esCorrecta(texto, problema)) continue;
      vistos.add(texto);
      incorrectas.push(texto);
      if (incorrectas.length === 3) break;
    }
    // Respaldo: si faltan, sumar unidades enteras hasta completar (en el mismo formato).
    const r = problema.respuesta;
    for (let k = 3; incorrectas.length < 3; k++) {
      const texto = r.tipo === "unidades"
        ? formatear(r.valor + k * 10 ** r.decimales, r.decimales)
        : formatearRespuesta({ tipo: "fraccion", ...reducir(r.num + k * r.den, r.den) });
      if (!vistos.has(texto)) {
        vistos.add(texto);
        incorrectas.push(texto);
      }
    }
    const opciones = mezclar([correctaTexto, ...incorrectas], aleatorio);
    return { opciones, correcta: opciones.indexOf(correctaTexto) };
  }

  const Generador = {
    enteroAleatorio,
    mcd,
    reducir,
    rangoCifras,
    numeroAleatorio,
    formatear,
    formatearRespuesta,
    generarProblema,
    leerNumero,
    esCorrecta,
    generarOpciones,
  };

  raiz.Generador = Generador;
  if (typeof module !== "undefined" && module.exports) module.exports = Generador;
})(typeof window !== "undefined" ? window : globalThis);
