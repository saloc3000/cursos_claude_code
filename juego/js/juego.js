// Interfaz del juego: pantallas, temporizador, respuestas y tema.
(function () {
  "use strict";

  const { DIFICULTADES, PARAMETROS_INICIALES, normalizar, validar, usaSumaResta, usaMultDiv,
    claveDeConfig, detectarDificultad, nombreDificultad, describirConfig } = window.Config;
  const { generarProblema, esCorrecta } = window.Generador;
  const Puntajes = window.Puntajes;

  const CLAVE_PARAMETROS = "parametros-calculo";
  const CLAVE_NOMBRE = "nombre-jugador";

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
    for (const [id, el] of Object.entries(pantallas)) el.hidden = id !== nombre;
  }

  function leerLocal(clave) {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  }

  // ---------- Configuracion ----------

  function leerFormulario() {
    return normalizar({
      tiempo: form.elements.tiempo.value,
      ops: [...form.querySelectorAll('input[name="op"]:checked')].map((el) => el.value),
      cifrasSuma: $("cifras-suma").value,
      cifrasGrande: $("cifras-grande").value,
      cifrasPequeno: $("cifras-pequeno").value,
      decimales: $("decimales").value,
      negativos: $("negativos").checked,
    });
  }

  function escribirFormulario(p) {
    form.elements.tiempo.value = String(p.tiempo);
    for (const el of form.querySelectorAll('input[name="op"]')) el.checked = p.ops.includes(el.value);
    $("cifras-suma").value = String(p.cifrasSuma);
    $("cifras-grande").value = String(p.cifrasGrande);
    $("cifras-pequeno").value = String(p.cifrasPequeno);
    $("decimales").value = String(p.decimales);
    $("negativos").checked = p.negativos;
  }

  function activarCampo(id, activo) {
    const campo = $(id);
    campo.classList.toggle("desactivado", !activo);
    for (const el of campo.querySelectorAll("select, input")) el.disabled = !activo;
  }

  let consultaMejor = 0;

  async function actualizarConfig() {
    const p = leerFormulario();
    form.elements.dificultad.value = detectarDificultad(p);

    // Los campos que no afectan a las operaciones elegidas se atenuan.
    activarCampo("campo-suma", usaSumaResta(p));
    activarCampo("campo-grande", usaMultDiv(p));
    activarCampo("campo-pequeno", usaMultDiv(p));
    activarCampo("campo-negativos", p.ops.includes("-"));

    const error = validar(p);
    $("error-config").textContent = error || "";
    $("empezar").disabled = Boolean(error);
    $("resumen-config").textContent = error ? "" : describirConfig(p);

    try {
      localStorage.setItem(CLAVE_PARAMETROS, JSON.stringify(p));
    } catch {}

    const consulta = ++consultaMejor;
    const mejor = error ? null : await Puntajes.mejorPuntaje(claveDeConfig(p));
    if (consulta !== consultaMejor) return; // llego una respuesta mas nueva
    $("mejor-config").textContent = mejor
      ? `Tu récord con esta configuración: ${mejor.puntaje} aciertos`
      : "";
  }

  form.addEventListener("change", (event) => {
    if (event.target.name === "dificultad") {
      const id = event.target.value;
      if (DIFICULTADES[id]) {
        escribirFormulario({ ...DIFICULTADES[id].parametros, tiempo: leerFormulario().tiempo });
      }
    }
    if (event.target.id === "nombre") return;
    actualizarConfig();
  });

  $("nombre").addEventListener("input", () => {
    try {
      localStorage.setItem(CLAVE_NOMBRE, $("nombre").value.trim());
    } catch {}
  });

  // ---------- Partida ----------

  let partida = null;

  function siguienteProblema() {
    partida.problema = generarProblema(partida.parametros);
    $("problema").textContent = `${partida.problema.texto} =`;
    respuesta.value = "";
  }

  function actualizarReloj() {
    const restante = Math.max(0, partida.fin - Date.now());
    $("tiempo").textContent = Math.ceil(restante / 1000);
    if (restante === 0) terminar();
  }

  function empezar() {
    const p = leerFormulario();
    if (validar(p)) return;

    partida = {
      parametros: p,
      clave: claveDeConfig(p),
      dificultad: detectarDificultad(p),
      puntaje: 0,
      fin: Date.now() + p.tiempo * 1000,
      problema: null,
      intervalo: null,
      terminada: false,
    };

    // En moviles, el teclado numerico no siempre tiene "-": si hay negativos, teclado completo.
    respuesta.inputMode = p.ops.includes("-") && p.negativos ? "text" : "decimal";
    respuesta.disabled = false;
    $("puntaje").textContent = "0";
    mostrar("partida");
    siguienteProblema();
    actualizarReloj();
    partida.intervalo = setInterval(actualizarReloj, 100);
    respuesta.focus();
  }

  respuesta.addEventListener("input", () => {
    if (!partida || partida.terminada) return;
    if (esCorrecta(respuesta.value, partida.problema)) {
      partida.puntaje += 1;
      $("puntaje").textContent = String(partida.puntaje);
      siguienteProblema();
    }
  });

  function detener() {
    if (!partida) return;
    partida.terminada = true;
    clearInterval(partida.intervalo);
    respuesta.disabled = true;
  }

  async function terminar() {
    if (!partida || partida.terminada) return;
    detener();

    const { puntaje, clave, dificultad, parametros } = partida;
    $("puntaje-final").textContent = String(puntaje);
    $("resumen-resultado").textContent = `${nombreDificultad(dificultad)} · ${describirConfig(parametros)}`;

    // Si guardar o leer los puntajes falla, los resultados se muestran igual.
    let mensaje;
    let lista = [];
    let idNuevo = null;
    try {
      const anterior = await Puntajes.mejorPuntaje(clave);
      const registro = await Puntajes.guardarPuntaje({
        nombre: $("nombre").value.trim() || "Anónimo",
        puntaje,
        fecha: new Date().toISOString(),
        dificultad,
        parametros,
        clave,
      });
      idNuevo = registro.id;
      if (!anterior) mensaje = "Primera partida con esta configuración.";
      else if (puntaje > anterior.puntaje) mensaje = `¡Nuevo récord! Antes: ${anterior.puntaje}`;
      else mensaje = `Récord con esta configuración: ${anterior.puntaje}`;
      lista = await Puntajes.obtenerPuntajes(clave, 10);
    } catch (error) {
      console.warn(error);
      mensaje = "No se pudo guardar el puntaje en este navegador.";
    }

    $("mensaje-record").textContent = mensaje;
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

  // ---------- Records ----------

  function renderTabla(tbody, lista, idResaltado) {
    tbody.innerHTML = "";
    lista.forEach((r, i) => {
      const fila = document.createElement("tr");
      if (r.id === idResaltado) fila.className = "actual";
      const celdas = [i + 1, r.nombre, r.puntaje, new Date(r.fecha).toLocaleDateString("es")];
      for (const valor of celdas) {
        const td = document.createElement("td");
        td.textContent = String(valor);
        fila.appendChild(td);
      }
      tbody.appendChild(fila);
    });
  }

  async function mostrarRecords() {
    const configs = await Puntajes.configuracionesJugadas();
    const select = $("records-config");
    select.innerHTML = "";
    for (const c of configs) {
      const opcion = document.createElement("option");
      opcion.value = c.clave;
      opcion.textContent = `${nombreDificultad(c.dificultad)} · ${describirConfig(c.parametros)} (${c.partidas} ${c.partidas === 1 ? "partida" : "partidas"})`;
      select.appendChild(opcion);
    }

    const hay = configs.length > 0;
    $("sin-records").hidden = hay;
    $("campo-records").hidden = !hay;
    $("tabla-records-contenedor").hidden = !hay;

    // Abrir en la configuracion actual si ya se jugo.
    const actual = claveDeConfig(leerFormulario());
    if (configs.some((c) => c.clave === actual)) select.value = actual;

    if (hay) await actualizarTablaRecords();
    mostrar("records");
  }

  async function actualizarTablaRecords() {
    renderTabla($("tabla-records"), await Puntajes.obtenerPuntajes($("records-config").value, 10));
  }

  $("ver-records").addEventListener("click", mostrarRecords);
  $("records-config").addEventListener("change", actualizarTablaRecords);
  $("volver-config").addEventListener("click", () => mostrar("config"));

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
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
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
  escribirFormulario(normalizar(guardados || PARAMETROS_INICIALES));
  $("nombre").value = leerLocal(CLAVE_NOMBRE) || "";
  actualizarConfig();
})();
