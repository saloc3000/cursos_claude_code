// Unico punto de acceso a los puntajes.
// Hoy guarda en el navegador (localStorage). Todas las funciones son asincronas para poder
// cambiar esta implementacion por una base de datos en la nube sin tocar el resto del juego.
//
// Registro: { id, nombre, fecha, dificultad, parametros, clave,
//             aciertos, fallos, neto, duracionMs, ritmo }
//   neto  = aciertos - fallos si se penalizan los fallos; si no, = aciertos
//   ritmo = neto por minuto (es lo que se usa para ordenar los records)
(function (raiz) {
  "use strict";

  const CLAVE = "puntajes-calculo";

  function calcularRitmo(neto, duracionMs) {
    return duracionMs > 0 ? Math.round((neto / (duracionMs / 60000)) * 10) / 10 : 0;
  }

  // Completa registros de versiones anteriores (solo tenian "puntaje") y recalcula su clave
  // y dificultad con las reglas actuales. Funcion pura, exportada para los tests.
  function migrarRegistro(r, Config) {
    if (!r || typeof r !== "object") return null;
    const parametros = Config.normalizar(r.parametros);
    const actual = { ...r, parametros, clave: Config.claveDeConfig(parametros), dificultad: Config.detectarDificultad(parametros) };
    if (typeof r.ritmo === "number") return actual;

    const aciertos = Number(r.puntaje) || 0;
    const duracionMs = parametros.tiempo * 1000; // las partidas antiguas siempre eran por tiempo
    const { puntaje, ...resto } = actual;
    return { ...resto, aciertos, fallos: 0, neto: aciertos, duracionMs, ritmo: calcularRitmo(aciertos, duracionMs) };
  }

  function leer() {
    let datos;
    try {
      datos = JSON.parse(localStorage.getItem(CLAVE));
    } catch {
      return [];
    }
    if (!Array.isArray(datos)) return [];
    return datos.map((r) => migrarRegistro(r, raiz.Config)).filter(Boolean);
  }

  // Lanza un error claro si el navegador no deja guardar (almacenamiento lleno o bloqueado).
  // Quien llama decide que hacer; el juego muestra los resultados igualmente.
  function escribir(lista) {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(lista));
    } catch (causa) {
      throw new Error("No se pudo guardar el puntaje en este navegador.", { cause: causa });
    }
  }

  // Mejor ritmo primero; a igual ritmo, mas neto; despues, el mas antiguo.
  function ordenar(a, b) {
    return b.ritmo - a.ritmo || b.neto - a.neto || a.fecha.localeCompare(b.fecha);
  }

  // registro: { nombre, fecha, dificultad, parametros, clave, aciertos, fallos, neto, duracionMs }
  async function guardarPuntaje(registro) {
    const nuevo = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ...registro,
      ritmo: calcularRitmo(registro.neto, registro.duracionMs),
    };
    const lista = leer();
    lista.push(nuevo);
    escribir(lista);
    return nuevo;
  }

  async function obtenerPuntajes(clave, limite = 10) {
    return leer().filter((r) => r.clave === clave).sort(ordenar).slice(0, limite);
  }

  async function mejorPuntaje(clave) {
    const [mejor] = await obtenerPuntajes(clave, 1);
    return mejor || null;
  }

  // { partidas, ultima, mejor, promedio (ritmo), ultimas10 (de la mas antigua a la mas nueva) }
  async function estadisticas(clave) {
    const lista = leer()
      .filter((r) => r.clave === clave)
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (!lista.length) return { partidas: 0, ultima: null, mejor: null, promedio: 0, ultimas10: [] };
    const promedio = lista.reduce((s, r) => s + r.ritmo, 0) / lista.length;
    return {
      partidas: lista.length,
      ultima: lista[lista.length - 1],
      mejor: [...lista].sort(ordenar)[0],
      promedio: Math.round(promedio * 10) / 10,
      ultimas10: lista.slice(-10),
    };
  }

  // Una entrada por configuracion jugada: { clave, dificultad, parametros, partidas, mejor }.
  async function configuracionesJugadas() {
    const porClave = new Map();
    for (const r of leer()) {
      const actual = porClave.get(r.clave);
      if (actual) {
        actual.partidas += 1;
        actual.mejor = Math.max(actual.mejor, r.ritmo);
      } else {
        porClave.set(r.clave, { clave: r.clave, dificultad: r.dificultad, parametros: r.parametros, partidas: 1, mejor: r.ritmo });
      }
    }
    return [...porClave.values()].sort((a, b) => b.partidas - a.partidas);
  }

  const Puntajes = { guardarPuntaje, obtenerPuntajes, mejorPuntaje, estadisticas, configuracionesJugadas, migrarRegistro, calcularRitmo };

  raiz.Puntajes = Puntajes;
  if (typeof module !== "undefined" && module.exports) module.exports = Puntajes;
})(typeof window !== "undefined" ? window : globalThis);
