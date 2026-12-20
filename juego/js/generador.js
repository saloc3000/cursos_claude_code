// Generador de problemas: funciones puras, sin acceso a la pagina.
// Los numeros se manejan como enteros en "unidades" de 10^-decimales para evitar errores de redondeo.
(function (raiz) {
  "use strict";

  function enteroAleatorio(min, max, aleatorio) {
    return min + Math.floor(aleatorio() * (max - min + 1));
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

  // Devuelve { texto, op, respuesta (en unidades), decimales }.
  function generarProblema(p, aleatorio = Math.random) {
    const op = p.ops[enteroAleatorio(0, p.ops.length - 1, aleatorio)];
    const d = p.decimales;

    if (op === "+" || op === "-") {
      let a = numeroAleatorio(p.cifrasSuma, d, aleatorio);
      let b = numeroAleatorio(p.cifrasSuma, d, aleatorio);
      if (op === "-" && !p.negativos && b > a) [a, b] = [b, a];
      const respuesta = op === "+" ? a + b : a - b;
      const simbolo = op === "+" ? "+" : "−";
      return { texto: `${formatear(a, d)} ${simbolo} ${formatear(b, d)}`, op, respuesta, decimales: d };
    }

    // Multiplicacion y division: los decimales van solo en el factor grande.
    const grande = numeroAleatorio(p.cifrasGrande, d, aleatorio);
    const pequeno = numeroAleatorio(p.cifrasPequeno, 0, aleatorio);

    if (op === "x") {
      const factores = aleatorio() < 0.5
        ? [formatear(grande, d), String(pequeno)]
        : [String(pequeno), formatear(grande, d)];
      return { texto: `${factores[0]} × ${factores[1]}`, op, respuesta: grande * pequeno, decimales: d };
    }

    // Division exacta: se construye desde el producto.
    const dividendo = grande * pequeno;
    return { texto: `${formatear(dividendo, d)} ÷ ${pequeno}`, op, respuesta: grande, decimales: d };
  }

  // Acepta "12.5", "12,5", "12.50", "-3", ".5". Compara en unidades, sin coma flotante.
  function esCorrecta(entrada, problema) {
    const limpio = String(entrada).trim().replace(",", ".").replace("−", "-");
    if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(limpio)) return false;
    const negativo = limpio.startsWith("-");
    const [parteEntera, fraccion = ""] = limpio.replace("-", "").split(".");
    const fraccionUtil = fraccion.replace(/0+$/, "");
    if (fraccionUtil.length > problema.decimales) return false;
    const escala = 10 ** problema.decimales;
    const unidades = Number(parteEntera || 0) * escala
      + Number(fraccionUtil.padEnd(problema.decimales, "0") || 0);
    return (negativo ? -unidades : unidades) === problema.respuesta;
  }

  const Generador = { enteroAleatorio, rangoCifras, numeroAleatorio, formatear, generarProblema, esCorrecta };

  raiz.Generador = Generador;
  if (typeof module !== "undefined" && module.exports) module.exports = Generador;
})(typeof window !== "undefined" ? window : globalThis);
