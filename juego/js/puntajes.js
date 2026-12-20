// Unico punto de acceso a los puntajes.
// Hoy guarda en el navegador (localStorage). Todas las funciones son asincronas para poder
// cambiar esta implementacion por una base de datos en la nube sin tocar el resto del juego.
(function (raiz) {
  "use strict";

  const CLAVE = "puntajes-calculo";

  function leer() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE));
      return Array.isArray(datos) ? datos : [];
    } catch {
      return [];
    }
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

  // Mayor puntaje primero; a igual puntaje, el mas antiguo primero.
  function ordenar(a, b) {
    return b.puntaje - a.puntaje || a.fecha.localeCompare(b.fecha);
  }

  // registro: { nombre, puntaje, fecha, dificultad, parametros, clave }
  async function guardarPuntaje(registro) {
    const nuevo = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...registro };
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

  // Una entrada por configuracion jugada: { clave, dificultad, parametros, partidas, mejor }.
  async function configuracionesJugadas() {
    const porClave = new Map();
    for (const r of leer()) {
      const actual = porClave.get(r.clave);
      if (actual) {
        actual.partidas += 1;
        actual.mejor = Math.max(actual.mejor, r.puntaje);
      } else {
        porClave.set(r.clave, { clave: r.clave, dificultad: r.dificultad, parametros: r.parametros, partidas: 1, mejor: r.puntaje });
      }
    }
    return [...porClave.values()].sort((a, b) => b.partidas - a.partidas);
  }

  raiz.Puntajes = { guardarPuntaje, obtenerPuntajes, mejorPuntaje, configuracionesJugadas };
})(typeof window !== "undefined" ? window : globalThis);
