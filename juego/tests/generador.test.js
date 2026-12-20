// Tests del generador y de la configuracion. Ejecutar con: node --test juego/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const Config = require("../js/config.js");
const Generador = require("../js/generador.js");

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

// Lee un numero del texto del problema y lo pasa a unidades.
function aUnidades(texto, decimales) {
  const [ent, frac = ""] = texto.split(".");
  return Number(ent) * 10 ** decimales + Number(frac.padEnd(decimales, "0") || 0);
}

function partesDelTexto(texto) {
  const [a, simbolo, b] = texto.split(" ");
  return { a, simbolo, b };
}

const TODAS = ["+", "-", "x", "/"];

test("la respuesta coincide con la operacion mostrada", () => {
  const aleatorio = conSemilla(1);
  for (const decimales of [0, 1, 2]) {
    const p = Config.normalizar({ ops: TODAS, cifrasSuma: 3, cifrasGrande: 3, cifrasPequeno: 2, decimales, negativos: true });
    for (let i = 0; i < 2000; i++) {
      const problema = Generador.generarProblema(p, aleatorio);
      const { a, simbolo, b } = partesDelTexto(problema.texto);
      let esperado;
      if (simbolo === "+") esperado = aUnidades(a, decimales) + aUnidades(b, decimales);
      else if (simbolo === "−") esperado = aUnidades(a, decimales) - aUnidades(b, decimales);
      else if (simbolo === "×") {
        // Un factor (el grande) puede llevar decimales; el pequeño siempre es entero.
        const opciones = [[a, b], [b, a]]
          .filter(([, entero]) => !entero.includes("."))
          .map(([conDec, entero]) => aUnidades(conDec, decimales) * Number(entero));
        assert.ok(opciones.includes(problema.respuesta), problema.texto);
        esperado = problema.respuesta;
      } else {
        // a ÷ b = respuesta exacta  <=>  respuesta * b = a
        assert.equal(problema.respuesta * Number(b), aUnidades(a, decimales), problema.texto);
        continue;
      }
      assert.equal(problema.respuesta, esperado, problema.texto);
      assert.ok(Generador.esCorrecta(Generador.formatear(problema.respuesta, decimales), problema), problema.texto);
    }
  }
});

test("los operandos de suma y resta tienen las cifras pedidas", () => {
  const aleatorio = conSemilla(2);
  for (const cifras of [1, 2, 3, 4]) {
    const p = Config.normalizar({ ops: ["+", "-"], cifrasSuma: cifras, decimales: 0, negativos: true });
    const [min, max] = Generador.rangoCifras(cifras);
    for (let i = 0; i < 500; i++) {
      const { a, b } = partesDelTexto(Generador.generarProblema(p, aleatorio).texto);
      for (const n of [Number(a), Number(b)]) assert.ok(n >= min && n <= max, `${n} con ${cifras} cifras`);
    }
  }
});

test("la division siempre es exacta y el divisor tiene las cifras pedidas", () => {
  const aleatorio = conSemilla(3);
  const p = Config.normalizar({ ops: ["/"], cifrasGrande: 3, cifrasPequeno: 2, decimales: 0 });
  for (let i = 0; i < 1000; i++) {
    const problema = Generador.generarProblema(p, aleatorio);
    const { a, b } = partesDelTexto(problema.texto);
    assert.equal(Number(a) % Number(b), 0, problema.texto);
    assert.ok(Number(b) >= 10 && Number(b) <= 99, problema.texto);
    assert.ok(problema.respuesta >= 100 && problema.respuesta <= 999, problema.texto);
  }
});

test("sin negativos, la resta nunca da un resultado negativo", () => {
  const aleatorio = conSemilla(4);
  const p = Config.normalizar({ ops: ["-"], cifrasSuma: 2, decimales: 1, negativos: false });
  for (let i = 0; i < 2000; i++) assert.ok(Generador.generarProblema(p, aleatorio).respuesta >= 0);
});

test("con negativos, la resta a veces da resultados negativos", () => {
  const aleatorio = conSemilla(5);
  const p = Config.normalizar({ ops: ["-"], cifrasSuma: 2, decimales: 0, negativos: true });
  const negativos = Array.from({ length: 500 }, () => Generador.generarProblema(p, aleatorio).respuesta < 0);
  assert.ok(negativos.some(Boolean));
});

test("esCorrecta acepta formatos equivalentes y rechaza los incorrectos", () => {
  const problema = { respuesta: 1250, decimales: 2 }; // 12.5
  for (const ok of ["12.5", "12,5", "12.50", " 12.5 "]) assert.ok(Generador.esCorrecta(ok, problema), ok);
  for (const mal of ["12", "12.", "125", "12.55", "1 2.5", "abc", "", "-12.5"]) assert.ok(!Generador.esCorrecta(mal, problema), mal);

  const negativo = { respuesta: -7, decimales: 0 };
  assert.ok(Generador.esCorrecta("-7", negativo));
  assert.ok(Generador.esCorrecta("−7", negativo));
  assert.ok(!Generador.esCorrecta("7", negativo));

  const medio = { respuesta: 5, decimales: 1 }; // 0.5
  assert.ok(Generador.esCorrecta(".5", medio));
  assert.ok(Generador.esCorrecta("0,5", medio));
});

test("formatear quita ceros sobrantes", () => {
  assert.equal(Generador.formatear(1250, 2), "12.5");
  assert.equal(Generador.formatear(1200, 2), "12");
  assert.equal(Generador.formatear(5, 2), "0.05");
  assert.equal(Generador.formatear(-35, 1), "-3.5");
  assert.equal(Generador.formatear(42, 0), "42");
});

test("la clave es estable e ignora parametros que no afectan", () => {
  const base = { tiempo: 60, ops: ["x", "+"], cifrasSuma: 2, cifrasGrande: 2, cifrasPequeno: 1, decimales: 0, negativos: false };
  assert.equal(Config.claveDeConfig(base), "t60|ops:+x|d0|s2|m2x1");
  // El orden de las operaciones no importa.
  assert.equal(Config.claveDeConfig({ ...base, ops: ["+", "x"] }), Config.claveDeConfig(base));
  // "negativos" no cuenta si no hay restas.
  assert.equal(Config.claveDeConfig({ ...base, negativos: true }), Config.claveDeConfig(base));
  // Las cifras de suma no cuentan si solo hay multiplicacion.
  const soloX = { ...base, ops: ["x"] };
  assert.equal(Config.claveDeConfig({ ...soloX, cifrasSuma: 4 }), Config.claveDeConfig(soloX));
  // El tiempo si cuenta.
  assert.notEqual(Config.claveDeConfig({ ...base, tiempo: 120 }), Config.claveDeConfig(base));
});

test("detecta la dificultad con cualquier tiempo y 'personalizado' si se cambia algo", () => {
  for (const [id, { parametros }] of Object.entries(Config.DIFICULTADES)) {
    for (const tiempo of Config.TIEMPOS) assert.equal(Config.detectarDificultad({ ...parametros, tiempo }), id);
  }
  const normal = Config.DIFICULTADES.normal.parametros;
  assert.equal(Config.detectarDificultad({ ...normal, tiempo: 60, decimales: 1 }), "personalizado");
});

test("normalizar corrige valores fuera de rango y validar exige una operacion", () => {
  const p = Config.normalizar({ tiempo: 999, ops: ["/", "?", "+"], cifrasSuma: 9, cifrasGrande: 0, cifrasPequeno: 5, decimales: -1 });
  assert.deepEqual(p.ops, ["+", "/"]);
  assert.equal(p.tiempo, Config.PARAMETROS_INICIALES.tiempo);
  assert.equal(p.cifrasSuma, 4);
  assert.equal(p.cifrasGrande, 1);
  assert.equal(p.cifrasPequeno, 2);
  assert.equal(p.decimales, 0);
  assert.equal(Config.validar(Config.normalizar({ ops: [] })), "Elige al menos una operación.");
});
