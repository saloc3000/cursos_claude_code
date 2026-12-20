// Interfaz del juego: pantallas, temporizador, respuestas y tema.
(function () {
  "use strict";

  const { DIFICULTADES, PARAMETROS_INICIALES, normalizar, validar, usaAritmetica, usaMultDiv, usaCifrasSuma,
    usaNegativos, claveDeConfig, detectarDificultad, nombreDificultad, describirConfig } = window.Config;
  const { generarProblema, esCorrecta, generarOpciones, formatearRespuesta } = window.Generador;
  const { mostrarEstadisticas, formatoRitmo } = window.Estadisticas;
  const Puntajes = window.Puntajes;

  const CLAVE_PARAMETROS = "parametros-calculo";
  const CLAVE_NOMBRE = "nombre-jugador";
  const PAUSA_FALLO_MS = 700; // tiempo para ver la respuesta correcta tras un fallo

  const $ = (id) => document.getElementById(id);
  const form = $("form-config");
  const respuesta = $("respuesta");

  const pantallas = {
    config: $("pantalla-config"),
    partida: $("pantalla-partida"),
    resultados: $("pantalla-resultados"),
    records: $("pantalla-records"),
  };

  function mostrar(nombre) {
    for (const [id, nodo] of Object.entries(pantallas)) nodo.hidden = id !== nombre;
  }

  function leerLocal(clave) {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  }

  function guardarLocal(clave, valor) {
    try {
      localStorage.setItem(clave, valor);
    } catch {}
  }

  const radio = (nombre) => form.elements[nombre].value;
  const minutosSegundos = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  // ---------- Configuracion ----------

  function leerFormulario() {
    return normalizar({
      modo: radio("modo"),
      tiempo: radio("tiempo"),
      preguntas: radio("preguntas"),
      respuesta: radio("respuesta"),
      penalizar: $("penalizar").checked,
      ops: [...form.querySelectorAll('input[name="op"]:checked')].map((nodo) => nodo.value),
      porcentajes: $("porcentajes").checked,
      fracciones: $("fracciones").checked,
      huecos: $("huecos").checked,
      cifrasSuma: $("cifras-suma").value,
      cifrasGrande: $("cifras-grande").value,
      cifrasPequeno: $("cifras-pequeno").value,
      decimales: $("decimales").value,
      negativos: $("negativos").checked,
      cifrasDenominador: $("cifras-denominador").value,
    });
  }

  function escribirFormulario(p) {
    form.elements.modo.value = p.modo;
    form.elements.tiempo.value = String(p.tiempo);
    form.elements.preguntas.value = String(p.preguntas);
    form.elements.respuesta.value = p.respuesta;
    $("penalizar").checked = p.penalizar;
    for (const nodo of form.querySelectorAll('input[name="op"]')) nodo.checked = p.ops.includes(nodo.value);
    $("porcentajes").checked = p.porcentajes;
    $("fracciones").checked = p.fracciones;
    $("huecos").checked = p.huecos;
    $("cifras-suma").value = String(p.cifrasSuma);
    $("cifras-grande").value = String(p.cifrasGrande);
    $("cifras-pequeno").value = String(p.cifrasPequeno);
    $("decimales").value = String(p.decimales);
    $("negativos").checked = p.negativos;
    $("cifras-denominador").value = String(p.cifrasDenominador);
  }

  function activarCampo(id, activo) {
    const campo = $(id);
    campo.classList.toggle("desactivado", !activo);
    for (const nodo of campo.querySelectorAll("select, input")) nodo.disabled = !activo;
  }

  let consultaMejor = 0;

  async function actualizarConfig() {
    const p = leerFormulario();
    form.elements.dificultad.value = detectarDificultad(p);

    // Los campos que no afectan a la partida elegida se atenuan.
    activarCampo("campo-tiempo", p.modo === "tiempo");
    activarCampo("campo-preguntas", p.modo === "preguntas");
    activarCampo("campo-huecos", usaAritmetica(p));
    activarCampo("campo-suma", usaCifrasSuma(p));
    activarCampo("campo-grande", usaMultDiv(p));
    activarCampo("campo-pequeno", usaMultDiv(p));
    activarCampo("campo-decimales", usaAritmetica(p));
    activarCampo("campo-denominador", p.fracciones);
    activarCampo("campo-negativos", usaNegativos(p));

    const error = validar(p);
    $("error-config").textContent = error || "";
    $("empezar").disabled = Boolean(error);
    $("resumen-config").textContent = error ? "" : describirConfig(p);
    guardarLocal(CLAVE_PARAMETROS, JSON.stringify(p));

    const consulta = ++consultaMejor;
    let mejor = null;
    try {
      mejor = error ? null : await Puntajes.mejorPuntaje(claveDeConfig(p));
    } catch {}
    if (consulta !== consultaMejor) return; // llego una respuesta mas nueva
    $("mejor-config").textContent = mejor
      ? `Tu récord con esta configuración: ${formatoRitmo(mejor.ritmo)} por minuto (neto ${mejor.neto})`
      : "";
  }

  form.addEventListener("change", (event) => {
    if (event.target.name === "dificultad") {
      const id = event.target.value;
      if (DIFICULTADES[id]) {
        const actual = leerFormulario();
        const partida = { modo: actual.modo, tiempo: actual.tiempo, preguntas: actual.preguntas, respuesta: actual.respuesta, penalizar: actual.penalizar };
        escribirFormulario(normalizar({ ...DIFICULTADES[id].parametros, ...partida }));
      }
    }
    if (event.target.id === "nombre") return;
    actualizarConfig();
  });

  $("nombre").addEventListener("input", () => guardarLocal(CLAVE_NOMBRE, $("nombre").value.trim()));

  // ---------- Partida ----------

  let partida = null;

  function actualizarMarcador() {
    $("aciertos").textContent = String(partida.aciertos);
    $("fallos").textContent = String(partida.fallos);
  }

  function actualizarReloj() {
    if (!partida || partida.terminada) return;
    const ahora = Date.now();
    const p = partida.parametros;
    if (p.modo === "tiempo") {
      const restante = Math.max(0, partida.fin - ahora);
      $("progreso").textContent = `Tiempo: ${Math.ceil(restante / 1000)} s`;
      if (restante === 0) terminar();
    } else {
      const actual = Math.min(partida.respondidas + 1, p.preguntas);
      $("progreso").textContent = `Pregunta ${actual}/${p.preguntas} · ${minutosSegundos(ahora - partida.inicio)}`;
    }
  }

  function siguienteProblema() {
    if (!partida || partida.terminada) return;
    const p = partida.parametros;
    if (p.modo === "preguntas" && partida.respondidas >= p.preguntas) {
      terminar();
      return;
    }
    partida.bloqueada = false;
    partida.problema = generarProblema(p);
    $("problema").textContent = partida.problema.texto;
    $("aviso").textContent = "";
    actualizarReloj();

    if (p.respuesta === "opciones") {
      partida.opciones = generarOpciones(partida.problema);
      const zona = $("zona-opciones");
      zona.textContent = "";
      partida.opciones.opciones.forEach((texto, i) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "opcion";
        boton.dataset.indice = String(i);
        boton.innerHTML = `<span class="tecla">${i + 1}</span>`;
        boton.append(document.createTextNode(texto));
        boton.addEventListener("click", () => elegirOpcion(i));
        zona.appendChild(boton);
      });
    } else {
      respuesta.value = "";
      respuesta.focus();
    }
  }

  function acierto() {
    partida.aciertos += 1;
    partida.respondidas += 1;
    actualizarMarcador();
    siguienteProblema();
  }

  // Un fallo muestra la respuesta correcta un momento y luego pasa a la siguiente.
  function fallo() {
    partida.fallos += 1;
    partida.respondidas += 1;
    partida.bloqueada = true;
    // Si era la ultima pregunta, la partida acaba ahora: la pausa para ver la respuesta no cuenta.
    const p = partida.parametros;
    if (p.modo === "preguntas" && partida.respondidas >= p.preguntas) partida.finRespuestas = Date.now();
    actualizarMarcador();
    $("aviso").textContent = `Era ${formatearRespuesta(partida.problema.respuesta)}`;
    const actual = partida;
    setTimeout(() => {
      if (partida === actual && !actual.terminada) siguienteProblema();
    }, PAUSA_FALLO_MS);
  }

  function elegirOpcion(i) {
    if (!partida || partida.terminada || partida.bloqueada) return;
    if (i === partida.opciones.correcta) {
      acierto();
      return;
    }
    const botones = $("zona-opciones").querySelectorAll(".opcion");
    botones[i].classList.add("incorrecta");
    botones[i].insertAdjacentText("beforeend", " ✗");
    botones[partida.opciones.correcta].classList.add("correcta");
    botones[partida.opciones.correcta].insertAdjacentText("beforeend", " ✓");
    fallo();
  }

  respuesta.addEventListener("input", () => {
    if (!partida || partida.terminada || partida.bloqueada) return;
    if (esCorrecta(respuesta.value, partida.problema)) acierto();
  });

  $("saltar").addEventListener("click", () => {
    if (!partida || partida.terminada || partida.bloqueada) return;
    fallo();
    if (partida.parametros.respuesta === "escrita") respuesta.focus();
  });

  // Teclas 1-4 para elegir opcion.
  document.addEventListener("keydown", (event) => {
    if (pantallas.partida.hidden || !partida || partida.parametros.respuesta !== "opciones") return;
    const n = Number(event.key);
    if (n >= 1 && n <= 4) {
      event.preventDefault();
      elegirOpcion(n - 1);
    }
  });

  function empezar() {
    const p = leerFormulario();
    if (validar(p)) return;

    const ahora = Date.now();
    partida = {
      parametros: p,
      clave: claveDeConfig(p),
      dificultad: detectarDificultad(p),
      aciertos: 0,
      fallos: 0,
      respondidas: 0,
      inicio: ahora,
      fin: ahora + p.tiempo * 1000,
      finRespuestas: null, // momento de la ultima respuesta (modo preguntas)
      problema: null,
      opciones: null,
      bloqueada: false,
      intervalo: null,
      terminada: false,
    };

    const escrita = p.respuesta === "escrita";
    $("zona-escrita").hidden = !escrita;
    $("zona-opciones").hidden = escrita;
    // En moviles, el teclado numerico no siempre tiene "-" ni "/": en esos casos, teclado completo.
    respuesta.inputMode = p.fracciones || p.negativos ? "text" : "decimal";
    respuesta.disabled = false;
    actualizarMarcador();
    mostrar("partida");
    siguienteProblema();
    partida.intervalo = setInterval(actualizarReloj, 100);
  }

  function detener() {
    if (!partida) return;
    partida.terminada = true;
    clearInterval(partida.intervalo);
    respuesta.disabled = true;
  }

  async function terminar() {
    if (!partida || partida.terminada) return;
    detener();

    const { aciertos, fallos, clave, dificultad, parametros } = partida;
    const duracionMs = parametros.modo === "tiempo"
      ? parametros.tiempo * 1000
      : (partida.finRespuestas || Date.now()) - partida.inicio;
    const neto = parametros.penalizar ? aciertos - fallos : aciertos;

    $("titulo-final").textContent = parametros.modo === "tiempo" ? "¡Tiempo!" : "¡Terminado!";
    $("ritmo-final").textContent = formatoRitmo(Puntajes.calcularRitmo(neto, duracionMs));
    const plural = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
    $("detalle-final").textContent =
      `Neto ${neto} · ✓ ${plural(aciertos, "acierto", "aciertos")} · ✗ ${plural(fallos, "fallo", "fallos")} · ${minutosSegundos(duracionMs)}`;
    $("resumen-resultado").textContent = `${nombreDificultad(dificultad)} · ${describirConfig(parametros)}`;

    // Si guardar o leer los puntajes falla, los resultados se muestran igual.
    let mensaje;
    let lista = [];
    let stats = null;
    let idNuevo = null;
    try {
      const anterior = await Puntajes.mejorPuntaje(clave);
      const registro = await Puntajes.guardarPuntaje({
        nombre: $("nombre").value.trim() || "Anónimo",
        fecha: new Date().toISOString(),
        dificultad,
        parametros,
        clave,
        aciertos,
        fallos,
        neto,
        duracionMs,
      });
      idNuevo = registro.id;
      if (!anterior) mensaje = "Primera partida con esta configuración.";
      else if (registro.ritmo > anterior.ritmo) mensaje = `¡Nuevo récord! Antes: ${formatoRitmo(anterior.ritmo)} por minuto`;
      else mensaje = `Récord con esta configuración: ${formatoRitmo(anterior.ritmo)} por minuto`;
      lista = await Puntajes.obtenerPuntajes(clave, 10);
      stats = await Puntajes.estadisticas(clave);
    } catch (error) {
      console.warn(error);
      mensaje = "No se pudo guardar el puntaje en este navegador.";
    }

    $("mensaje-record").textContent = mensaje;
    mostrarEstadisticas($("estadisticas-resultado"), stats);
    renderTabla($("tabla-resultados"), lista, idNuevo);
    mostrar("resultados");
    $("otra-vez").focus();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    empezar();
  });

  $("salir").addEventListener("click", () => {
    detener();
    partida = null;
    mostrar("config");
    actualizarConfig();
  });

  $("otra-vez").addEventListener("click", empezar);

  $("cambiar-config").addEventListener("click", () => {
    mostrar("config");
    actualizarConfig();
  });

  // ---------- Records y estadisticas ----------

  function renderTabla(tbody, lista, idResaltado) {
    tbody.textContent = "";
    lista.forEach((r, i) => {
      const fila = document.createElement("tr");
      if (r.id === idResaltado) fila.className = "actual";
      const celdas = [i + 1, r.nombre, formatoRitmo(r.ritmo), r.neto, new Date(r.fecha).toLocaleDateString("es")];
      for (const valor of celdas) {
        const td = document.createElement("td");
        td.textContent = String(valor);
        fila.appendChild(td);
      }
      tbody.appendChild(fila);
    });
  }

  async function mostrarRecords() {
    let configs = [];
    try {
      configs = await Puntajes.configuracionesJugadas();
    } catch {}
    const select = $("records-config");
    select.textContent = "";
    for (const c of configs) {
      const opcion = document.createElement("option");
      opcion.value = c.clave;
      opcion.textContent = `${nombreDificultad(c.dificultad)} · ${describirConfig(c.parametros)} (${c.partidas} ${c.partidas === 1 ? "partida" : "partidas"})`;
      select.appendChild(opcion);
    }

    const hay = configs.length > 0;
    $("sin-records").hidden = hay;
    $("contenido-records").hidden = !hay;

    // Abrir en la configuracion actual si ya se jugo.
    const actual = claveDeConfig(leerFormulario());
    if (configs.some((c) => c.clave === actual)) select.value = actual;

    if (hay) await actualizarRecords();
    mostrar("records");
  }

  async function actualizarRecords() {
    const clave = $("records-config").value;
    renderTabla($("tabla-records"), await Puntajes.obtenerPuntajes(clave, 10));
    mostrarEstadisticas($("estadisticas-records"), await Puntajes.estadisticas(clave));
  }

  $("ver-records").addEventListener("click", mostrarRecords);
  $("records-config").addEventListener("change", actualizarRecords);
  $("volver-config").addEventListener("click", () => {
    mostrar("config");
    actualizarConfig();
  });

  // ---------- Tema claro / oscuro (igual que la app de tareas) ----------

  const THEME_KEY = "tema";
  const themeToggle = $("theme-toggle");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

  function savedTheme() {
    const value = leerLocal(THEME_KEY);
    return value === "dark" || value === "light" ? value : null;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeToggle.setAttribute("aria-checked", String(theme === "dark"));
  }

  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    guardarLocal(THEME_KEY, next);
  });

  systemDark.addEventListener("change", (event) => {
    if (!savedTheme()) applyTheme(event.matches ? "dark" : "light");
  });

  applyTheme(savedTheme() || (systemDark.matches ? "dark" : "light"));

  // ---------- Inicio ----------

  let guardados = null;
  try {
    guardados = JSON.parse(leerLocal(CLAVE_PARAMETROS));
  } catch {}
  // Primera visita: dificultad Normal. Con parametros guardados de la version anterior,
  // los tipos nuevos quedan apagados (normalizar los trata como "no elegidos").
  escribirFormulario(normalizar(guardados || PARAMETROS_INICIALES));
  $("nombre").value = leerLocal(CLAVE_NOMBRE) || "";
  actualizarConfig();
})();
