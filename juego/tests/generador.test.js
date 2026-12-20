// Tests del generador, la configuracion y la migracion de puntajes.
// Ejecutar con: node --test juego/tests/generador.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const Config = require("../js/config.js");
const Generador = require("../js/generador.js");
const Puntajes = require("../js/puntajes.js");

// Generador aleatorio con semilla, para que los tests sean reproducibles.
function conSemilla(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TODAS = ["+", "-", "x", "/"];
const solo = (extra) => Config.normalizar({ ops: [], ...extra });

// Racional exacto desde un texto como "12.5" o "3/4".
const R = (texto) => Generador.leerNumero(texto);
const igual = (x, y) => x.num * y.den === y.num * x.den;
const mult = (x, y) => ({ num: x.num * y.num, den: x.den * y.den });
const sumar = (x, y) => ({ num: x.num * y.den + y.num * x.den, den: x.den * y.den });
const restar = (x, y) => sumar(x, { num: -y.num, den: y.den });
const dividir = (x, y) => ({ num: x.num * y.den, den: x.den * y.num });
const aplicar = { "+": sumar, "−": restar, "×": mult, "÷": dividir };

// Comprueba "a op b = r" con a, b o r como incognita ("?").
function comprobarAritmetica(problema) {
  const m = problema.texto.match(/^(\S+) ([+−×÷]) (\S+) = ?(\S*)$/);
  assert.ok(m, `formato inesperado: ${problema.texto}`);
  const [, a, s, b, r] = m;
  const resp = Generador.leerNumero(Generador.formatearRespuesta(problema.respuesta));
  const valor = (t) => (t === "?" ? resp : R(t));
  if (r === "") assert.ok(igual(aplicar[s](valor(a), valor(b)), resp), problema.texto);
  else assert.ok(igual(aplicar[s](valor(a), valor(b)), R(r)), problema.texto);
}

test("aritmetica: la respuesta coincide con la operacion, con y sin huecos", () => {
  const aleatorio = conSemilla(1);
  for (const decimales of [0, 1, 2]) {
    for (const huecos of [false, true]) {
      const p = Config.normalizar({ ops: TODAS, cifrasSuma: 3, cifrasGrande: 3, cifrasPequeno: 2, decimales, negativos: true, huecos });
      let conHueco = 0;
      for (let i = 0; i < 1500; i++) {
        const problema = Generador.generarProblema(p, aleatorio);
        if (problema.texto.includes("?")) conHueco += 1;
        comprobarAritmetica(problema);
        assert.ok(Generador.esCorrecta(Generador.formatearRespuesta(problema.respuesta), problema), problema.texto);
      }
      if (huecos) assert.ok(conHueco > 500, "con huecos deberian salir muchos problemas con '?'");
      else assert.equal(conHueco, 0);
    }
  }
});

test("los operandos de suma y resta tienen las cifras pedidas", () => {
  const aleatorio = conSemilla(2);
  for (const cifras of [1, 2, 3, 4]) {
    const p = Config.normalizar({ ops: ["+", "-"], cifrasSuma: cifras, decimales: 0, negativos: true });
    const [min, max] = Generador.rangoCifras(cifras);
    for (let i = 0; i < 500; i++) {
      const [a, , b] = Generador.generarProblema(p, aleatorio).texto.split(" ");
      for (const n of [Number(a), Number(b)]) assert.ok(n >= min && n <= max, `${n} con ${cifras} cifras`);
    }
  }
});

test("la division siempre es exacta y el divisor tiene las cifras pedidas", () => {
  const aleatorio = conSemilla(3);
  const p = Config.normalizar({ ops: ["/"], cifrasGrande: 3, cifrasPequeno: 2, decimales: 0 });
  for (let i = 0; i < 1000; i++) {
    const problema = Generador.generarProblema(p, aleatorio);
    const [a, , b] = problema.texto.split(" ");
    assert.equal(Number(a) % Number(b), 0, problema.texto);
    assert.ok(Number(b) >= 10 && Number(b) <= 99, problema.texto);
    assert.ok(problema.respuesta.valor >= 100 && problema.respuesta.valor <= 999, problema.texto);
  }
});

test("sin negativos, ni la resta ni las fracciones dan resultados negativos", () => {
  const aleatorio = conSemilla(4);
  const p = Config.normalizar({ ops: ["-"], fracciones: true, cifrasSuma: 2, decimales: 1, negativos: false });
  for (let i = 0; i < 3000; i++) {
    const { respuesta } = Generador.generarProblema(p, aleatorio);
    assert.ok((respuesta.tipo === "fraccion" ? respuesta.num : respuesta.valor) >= 0);
  }
});

test("porcentajes: las dos formas son exactas", () => {
  const aleatorio = conSemilla(5);
  const formas = { de: 0, que: 0 };
  for (const cifrasSuma of [1, 2, 3]) {
    const p = solo({ porcentajes: true, cifrasSuma });
    for (let i = 0; i < 2000; i++) {
      const problema = Generador.generarProblema(p, aleatorio);
      let m = problema.texto.match(/^(\d+)% de (\d+) =$/);
      if (m) {
        formas.de += 1;
        assert.ok(igual(R(Generador.formatearRespuesta(problema.respuesta)), { num: Number(m[1]) * Number(m[2]), den: 100 }), problema.texto);
        continue;
      }
      m = problema.texto.match(/^¿Qué % es (\d+) de (\d+)\?$/);
      assert.ok(m, problema.texto);
      formas.que += 1;
      const pct = problema.respuesta.valor;
      assert.equal(problema.respuesta.decimales, 0);
      assert.ok(pct >= 1 && pct <= 99);
      assert.equal(Number(m[1]) * 100, pct * Number(m[2]), problema.texto); // A/B = P/100 exacto
      assert.ok(Generador.esCorrecta(`${pct}%`, problema), "acepta el signo %");
    }
  }
  assert.ok(formas.de > 1000 && formas.que > 1000);
});

test("fracciones: respuesta reducida, correcta y con el denominador pedido", () => {
  const aleatorio = conSemilla(6);
  for (const cifrasDenominador of [1, 2]) {
    const [min, max] = cifrasDenominador === 1 ? [2, 9] : [10, 20];
    const p = solo({ fracciones: true, cifrasDenominador, negativos: true });
    for (let i = 0; i < 2000; i++) {
      const problema = Generador.generarProblema(p, aleatorio);
      const m = problema.texto.match(/^(\d+)\/(\d+) ([+−×]) (\d+)\/(\d+) =$/);
      assert.ok(m, problema.texto);
      const x = { num: Number(m[1]), den: Number(m[2]) };
      const y = { num: Number(m[4]), den: Number(m[5]) };
      for (const f of [x, y]) assert.ok(f.den >= min && f.den <= max && f.num >= 1 && f.num < f.den, problema.texto);
      const { num, den } = problema.respuesta;
      assert.equal(Generador.mcd(num, den), 1, "reducida");
      assert.ok(den > 0);
      assert.ok(igual({ num, den }, aplicar[m[3]](x, y)), problema.texto);
    }
  }
});

test("esCorrecta acepta formatos equivalentes y rechaza los incorrectos", () => {
  const decimal = { respuesta: { tipo: "unidades", valor: 1250, decimales: 2 } }; // 12.5
  for (const ok of ["12.5", "12,5", "12.50", " 12.5 ", "25/2"]) assert.ok(Generador.esCorrecta(ok, decimal), ok);
  for (const mal of ["12", "12.", "125", "12.55", "1 2.5x", "abc", "", "-12.5", "-", ".", "1/0"]) {
    assert.ok(!Generador.esCorrecta(mal, decimal), mal);
  }

  const negativo = { respuesta: { tipo: "unidades", valor: -7, decimales: 0 } };
  assert.ok(Generador.esCorrecta("-7", negativo));
  assert.ok(Generador.esCorrecta("−7", negativo));
  assert.ok(!Generador.esCorrecta("7", negativo));

  const medio = { respuesta: { tipo: "fraccion", num: 3, den: 4 } };
  for (const ok of ["3/4", "6/8", "0.75", ",75"]) assert.ok(Generador.esCorrecta(ok, medio), ok);
  for (const mal of ["3/", "4/3", "0.7", "3"]) assert.ok(!Generador.esCorrecta(mal, medio), mal);
});

test("formatear y formatearRespuesta quitan ceros sobrantes", () => {
  assert.equal(Generador.formatear(1250, 2), "12.5");
  assert.equal(Generador.formatear(1200, 2), "12");
  assert.equal(Generador.formatear(5, 2), "0.05");
  assert.equal(Generador.formatear(-35, 1), "-3.5");
  assert.equal(Generador.formatearRespuesta({ tipo: "fraccion", num: 5, den: 1 }), "5");
  assert.equal(Generador.formatearRespuesta({ tipo: "fraccion", num: -1, den: 6 }), "-1/6");
});

test("opcion multiple: 4 opciones distintas, una sola correcta y en la posicion indicada", () => {
  const aleatorio = conSemilla(7);
  const p = Config.normalizar({ ops: TODAS, porcentajes: true, fracciones: true, huecos: true, decimales: 1, negativos: true });
  const posiciones = [0, 0, 0, 0];
  for (let i = 0; i < 3000; i++) {
    const problema = Generador.generarProblema(p, aleatorio);
    const { opciones, correcta } = Generador.generarOpciones(problema, aleatorio);
    assert.equal(opciones.length, 4, problema.texto);
    assert.equal(new Set(opciones).size, 4, `${problema.texto} -> ${opciones}`);
    opciones.forEach((o, j) => assert.equal(Generador.esCorrecta(o, problema), j === correcta, `${problema.texto} -> ${opciones}`));
    posiciones[correcta] += 1;
  }
  for (const n of posiciones) assert.ok(n > 500, `la correcta debe repartirse entre las 4 posiciones: ${posiciones}`);
});

test("opcion multiple: sin negativos, ninguna opcion es negativa (tambien en fracciones)", () => {
  const aleatorio = conSemilla(8);
  // Caso de la revision: 2/4 − 1/2 = 0 ofrecia "-1".
  const cero = { texto: "2/4 − 1/2 =", respuesta: { tipo: "fraccion", num: 0, den: 1 } };
  for (let i = 0; i < 200; i++) {
    for (const o of Generador.generarOpciones(cero, aleatorio).opciones) assert.ok(!o.startsWith("-"), o);
  }
  const p = Config.normalizar({ ops: ["-"], fracciones: true, negativos: false, decimales: 1 });
  for (let i = 0; i < 3000; i++) {
    const problema = Generador.generarProblema(p, aleatorio);
    const { opciones } = Generador.generarOpciones(problema, aleatorio);
    for (const o of opciones) assert.ok(!o.startsWith("-"), `${problema.texto} -> ${opciones}`);
  }
});

test("opcion multiple: una respuesta entera no se rodea de decimales que la delaten", () => {
  const aleatorio = conSemilla(9);
  // Caso de la revision: "50% de 40" = 20 (guardado como 2000 con 2 decimales).
  const veinte = { texto: "50% de 40 =", respuesta: { tipo: "unidades", valor: 2000, decimales: 2 } };
  for (let i = 0; i < 200; i++) {
    const { opciones } = Generador.generarOpciones(veinte, aleatorio);
    for (const o of opciones) assert.ok(!o.includes("."), `${opciones}`);
  }
  // En general: si la respuesta es entera, todas las opciones lo son.
  const p = solo({ porcentajes: true, cifrasSuma: 2 });
  for (let i = 0; i < 3000; i++) {
    const problema = Generador.generarProblema(p, aleatorio);
    const correcta = Generador.formatearRespuesta(problema.respuesta);
    if (correcta.includes(".")) continue;
    const { opciones } = Generador.generarOpciones(problema, aleatorio);
    for (const o of opciones) assert.ok(!o.includes("."), `${problema.texto} -> ${opciones}`);
  }
});

test("la clave es estable e ignora parametros que no afectan", () => {
  const base = { modo: "tiempo", tiempo: 60, ops: ["x", "+"], cifrasSuma: 2, cifrasGrande: 2, cifrasPequeno: 1, decimales: 0 };
  assert.equal(Config.claveDeConfig(base), "t60|re|pen0|ops:+x|d0|s2|m2x1");
  assert.equal(Config.claveDeConfig({ ...base, ops: ["+", "x"] }), Config.claveDeConfig(base), "orden de operaciones");
  assert.equal(Config.claveDeConfig({ ...base, negativos: true }), Config.claveDeConfig(base), "negativos sin restas ni fracciones");
  assert.equal(Config.claveDeConfig({ ...base, preguntas: 50 }), Config.claveDeConfig(base), "preguntas en modo tiempo");
  assert.equal(Config.claveDeConfig({ ...base, cifrasDenominador: 2 }), Config.claveDeConfig(base), "denominador sin fracciones");
  assert.equal(Config.claveDeConfig({ ...base, ops: [], porcentajes: true, huecos: true, decimales: 2 }),
    Config.claveDeConfig({ ...base, ops: [], porcentajes: true }), "huecos y decimales sin aritmetica");

  assert.notEqual(Config.claveDeConfig({ ...base, tiempo: 120 }), Config.claveDeConfig(base));
  assert.notEqual(Config.claveDeConfig({ ...base, respuesta: "opciones" }), Config.claveDeConfig(base));
  assert.notEqual(Config.claveDeConfig({ ...base, penalizar: true }), Config.claveDeConfig(base));
  assert.notEqual(Config.claveDeConfig({ ...base, porcentajes: true }), Config.claveDeConfig(base));
  assert.equal(Config.claveDeConfig({ ...base, modo: "preguntas", preguntas: 20 }), "q20|re|pen0|ops:+x|d0|s2|m2x1");
});

test("detecta la dificultad con cualquier partida y 'personalizado' si se cambia algo", () => {
  for (const [id, { parametros }] of Object.entries(Config.DIFICULTADES)) {
    for (const tiempo of Config.TIEMPOS) assert.equal(Config.detectarDificultad({ ...parametros, tiempo }), id);
    assert.equal(Config.detectarDificultad({ ...parametros, modo: "preguntas", preguntas: 10, respuesta: "opciones", penalizar: true }), id);
  }
  const normal = Config.DIFICULTADES.normal.parametros;
  assert.equal(Config.detectarDificultad({ ...normal, decimales: 1 }), "personalizado");
  assert.equal(Config.detectarDificultad({ ...normal, fracciones: true }), "personalizado");
});

test("normalizar corrige valores fuera de rango y validar exige un tipo de pregunta", () => {
  const p = Config.normalizar({ tiempo: 999, modo: "x", respuesta: "y", ops: ["/", "?", "+"], cifrasSuma: 9, cifrasGrande: 0, cifrasPequeno: 5, decimales: -1, cifrasDenominador: 7 });
  assert.deepEqual(p.ops, ["+", "/"]);
  assert.equal(p.tiempo, 120);
  assert.equal(p.modo, "tiempo");
  assert.equal(p.respuesta, "escrita");
  assert.equal(p.cifrasSuma, 4);
  assert.equal(p.cifrasGrande, 1);
  assert.equal(p.cifrasPequeno, 2);
  assert.equal(p.decimales, 0);
  assert.equal(p.cifrasDenominador, 2);
  assert.equal(p.porcentajes, false, "los interruptores que faltan quedan apagados");
  assert.equal(Config.validar(solo({})), "Elige al menos un tipo de pregunta.");
  assert.equal(Config.validar(solo({ fracciones: true })), null);
});

test("migracion: los registros antiguos se completan y caen en su configuracion equivalente", () => {
  // Registro de la version anterior: partida "Normal" de 120 s sin porcentajes.
  const antiguo = {
    id: "a1", nombre: "Ana", puntaje: 30, fecha: "2026-12-20T10:00:00.000Z", dificultad: "normal",
    clave: "t120|ops:+-x/|d0|s2|m2x1|neg0",
    parametros: { tiempo: 120, ops: ["+", "-", "x", "/"], cifrasSuma: 2, cifrasGrande: 2, cifrasPequeno: 1, decimales: 0, negativos: false },
  };
  const r = Puntajes.migrarRegistro(antiguo, Config);
  assert.equal(r.aciertos, 30);
  assert.equal(r.fallos, 0);
  assert.equal(r.neto, 30);
  assert.equal(r.duracionMs, 120000);
  assert.equal(r.ritmo, 15);
  assert.equal(r.puntaje, undefined);
  assert.equal(r.clave, "t120|re|pen0|ops:+-x/|d0|s2|m2x1|neg0");
  // "Normal" ahora incluye porcentajes, asi que esta partida antigua es "Personalizado".
  assert.equal(r.dificultad, "personalizado");
  // La misma configuracion jugada hoy tiene la misma clave.
  assert.equal(Config.claveDeConfig({ ...antiguo.parametros, modo: "tiempo", respuesta: "escrita" }), r.clave);

  // Un registro nuevo no cambia sus numeros.
  const nuevo = { ...r, aciertos: 9, fallos: 2, neto: 7, duracionMs: 30000, ritmo: 14 };
  assert.equal(Puntajes.migrarRegistro(nuevo, Config).ritmo, 14);
  assert.equal(Puntajes.migrarRegistro(null, Config), null);
});

test("ritmo: neto por minuto con un decimal", () => {
  assert.equal(Puntajes.calcularRitmo(10, 60000), 10);
  assert.equal(Puntajes.calcularRitmo(10, 45000), 13.3);
  assert.equal(Puntajes.calcularRitmo(-3, 60000), -3);
  assert.equal(Puntajes.calcularRitmo(5, 0), 0);
});
