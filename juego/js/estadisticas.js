// Estadisticas por configuracion: cifras resumen y grafica SVG de las ultimas partidas.
// Sin librerias. Los colores salen de las variables CSS del tema (claro u oscuro).
(function (raiz) {
  "use strict";

  const SVG = "http://www.w3.org/2000/svg";

  const formatoRitmo = (n) => n.toLocaleString("es", { maximumFractionDigits: 1 });
  const formatoFecha = (iso) => new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short" });

  function el(etiqueta, atributos = {}, texto) {
    const nodo = document.createElement(etiqueta);
    for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  function svg(etiqueta, atributos = {}, texto) {
    const nodo = document.createElementNS(SVG, etiqueta);
    for (const [k, v] of Object.entries(atributos)) nodo.setAttribute(k, v);
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  // Marcas del eje con pasos "redondos" (1, 2 o 5 por potencia de 10).
  function marcasEje(min, max) {
    if (min === max) max = min + 1;
    const bruto = (max - min) / 4;
    const potencia = 10 ** Math.floor(Math.log10(bruto));
    const paso = [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= bruto);
    const desde = Math.floor(min / paso) * paso;
    const hasta = Math.ceil(max / paso) * paso;
    const marcas = [];
    for (let v = desde; v <= hasta + paso / 2; v += paso) marcas.push(Math.round(v * 1000) / 1000);
    return marcas;
  }

  // Columna con la punta redondeada (4 px) y la base recta sobre la linea del cero.
  function rutaColumna(x0, x1, yBase, yPunta) {
    const alto = Math.abs(yBase - yPunta);
    const r = Math.min(4, (x1 - x0) / 2, alto);
    if (yPunta <= yBase) {
      return `M${x0},${yBase} V${yPunta + r} Q${x0},${yPunta} ${x0 + r},${yPunta} H${x1 - r} Q${x1},${yPunta} ${x1},${yPunta + r} V${yBase} Z`;
    }
    return `M${x0},${yBase} V${yPunta - r} Q${x0},${yPunta} ${x0 + r},${yPunta} H${x1 - r} Q${x1},${yPunta} ${x1},${yPunta - r} V${yBase} Z`;
  }

  function grafica(partidas, promedio) {
    const W = 560;
    const H = 210;
    const m = { arriba: 22, derecha: 92, abajo: 28, izquierda: 40 };
    const anchoPlot = W - m.izquierda - m.derecha;
    const altoPlot = H - m.arriba - m.abajo;
    const valores = partidas.map((p) => p.ritmo);
    const marcas = marcasEje(Math.min(0, ...valores), Math.max(0, promedio, ...valores));
    const yMin = marcas[0];
    const yMax = marcas[marcas.length - 1];
    const y = (v) => m.arriba + ((yMax - v) / (yMax - yMin)) * altoPlot;
    const banda = anchoPlot / partidas.length;
    const anchoColumna = Math.min(24, banda * 0.6);
    const centro = (i) => m.izquierda + banda * (i + 0.5);

    const figura = el("figure", { class: "grafica" });
    const titulo = el("figcaption", {}, `Puntaje por minuto en las últimas ${partidas.length} partidas, de la más antigua a la más reciente`);
    const lienzo = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": titulo.textContent });

    // Rejilla y eje Y.
    for (const v of marcas) {
      lienzo.append(svg("line", { class: v === 0 ? "base" : "rejilla", x1: m.izquierda, x2: m.izquierda + anchoPlot, y1: y(v), y2: y(v) }));
      lienzo.append(svg("text", { class: "eje", x: m.izquierda - 8, y: y(v) + 4, "text-anchor": "end" }, formatoRitmo(v)));
    }

    // Columnas.
    const columnas = partidas.map((p, i) => {
      const x0 = centro(i) - anchoColumna / 2;
      const columna = svg("path", { class: "barra", d: rutaColumna(x0, x0 + anchoColumna, y(0), y(p.ritmo)) });
      lienzo.append(columna);
      lienzo.append(svg("text", { class: "eje", x: centro(i), y: H - 8, "text-anchor": "middle" }, String(i + 1)));
      return columna;
    });

    // Linea de promedio: discontinua, color secundario, con nombre y valor al final.
    lienzo.append(svg("line", { class: "referencia", x1: m.izquierda, x2: m.izquierda + anchoPlot, y1: y(promedio), y2: y(promedio) }));
    lienzo.append(svg("text", { class: "etiqueta-ref", x: m.izquierda + anchoPlot + 6, y: y(promedio) + 4 }, `promedio ${formatoRitmo(promedio)}`));

    // Etiquetas directas solo en la ultima partida y en la mejor.
    const ultima = partidas.length - 1;
    const mejor = valores.indexOf(Math.max(...valores));
    for (const i of new Set([ultima, mejor])) {
      const v = valores[i];
      const yEtiqueta = v >= 0 ? y(v) - 6 : y(v) + 14;
      lienzo.append(svg("text", { class: "valor", x: centro(i), y: yEtiqueta, "text-anchor": "middle" }, formatoRitmo(v)));
    }

    // Capa de interaccion: zonas mas grandes que la columna, con tooltip al pasar o enfocar.
    const tooltip = el("div", { class: "tooltip", role: "status" });
    tooltip.hidden = true;
    partidas.forEach((p, i) => {
      const zona = svg("rect", {
        class: "zona", x: m.izquierda + banda * i, y: m.arriba, width: banda, height: altoPlot, tabindex: "0",
        "aria-label": `Partida ${i + 1}: ${formatoRitmo(p.ritmo)} por minuto, neto ${p.neto}, ${formatoFecha(p.fecha)}`,
      });
      const mostrar = () => {
        columnas.forEach((c, j) => c.classList.toggle("atenuada", j !== i));
        tooltip.textContent = "";
        tooltip.append(
          el("strong", {}, `${formatoRitmo(p.ritmo)} por minuto`),
          el("span", {}, `Partida ${i + 1} · ${formatoFecha(p.fecha)}`),
          el("span", {}, `Neto ${p.neto} · ✓ ${p.aciertos} · ✗ ${p.fallos}`),
        );
        tooltip.style.left = `${(centro(i) / W) * 100}%`;
        tooltip.style.top = `${(Math.min(y(p.ritmo), y(0)) / H) * 100}%`;
        tooltip.hidden = false;
      };
      const ocultar = () => {
        columnas.forEach((c) => c.classList.remove("atenuada"));
        tooltip.hidden = true;
      };
      zona.addEventListener("mouseenter", mostrar);
      zona.addEventListener("focus", mostrar);
      zona.addEventListener("mouseleave", ocultar);
      zona.addEventListener("blur", ocultar);
      lienzo.append(zona);
    });

    const contenedor = el("div", { class: "lienzo" });
    contenedor.append(lienzo, tooltip);
    figura.append(titulo, contenedor, tablaPartidas(partidas));
    return figura;
  }

  // Vista de tabla de los mismos datos (accesible y sin depender del color).
  function tablaPartidas(partidas) {
    const detalles = el("details", { class: "como-tabla" });
    detalles.append(el("summary", {}, "Ver como tabla"));
    const tabla = el("table", { class: "tabla" });
    const cabecera = el("tr");
    for (const t of ["Partida", "Fecha", "Por min", "Neto", "Aciertos", "Fallos"]) cabecera.append(el("th", {}, t));
    const thead = el("thead");
    thead.append(cabecera);
    const tbody = el("tbody");
    partidas.forEach((p, i) => {
      const fila = el("tr");
      for (const v of [i + 1, formatoFecha(p.fecha), formatoRitmo(p.ritmo), p.neto, p.aciertos, p.fallos]) fila.append(el("td", {}, String(v)));
      tbody.append(fila);
    });
    tabla.append(thead, tbody);
    detalles.append(tabla);
    return detalles;
  }

  function cifra(etiqueta, valor, nota) {
    const caja = el("div", { class: "cifra" });
    caja.append(el("span", { class: "cifra-etiqueta" }, etiqueta), el("strong", { class: "cifra-valor" }, valor));
    if (nota) caja.append(el("span", { class: "cifra-nota" }, nota));
    return caja;
  }

  // Pinta en `contenedor` las cifras y la grafica de una configuracion.
  function mostrarEstadisticas(contenedor, stats) {
    contenedor.textContent = "";
    if (!stats || !stats.partidas) return;
    const bloque = el("div", { class: "estadisticas" });
    const cifras = el("div", { class: "cifras" });
    cifras.append(
      cifra("Partidas", String(stats.partidas)),
      cifra("Última", formatoRitmo(stats.ultima.ritmo), "por minuto"),
      cifra("Mejor", formatoRitmo(stats.mejor.ritmo), "por minuto"),
      cifra("Promedio", formatoRitmo(stats.promedio), "por minuto"),
    );
    bloque.append(cifras);
    if (stats.ultimas10.length >= 2) bloque.append(grafica(stats.ultimas10, stats.promedio));
    else bloque.append(el("p", { class: "nota" }, "Juega otra partida con esta configuración para ver la gráfica de tu progreso."));
    contenedor.append(bloque);
  }

  raiz.Estadisticas = { mostrarEstadisticas, formatoRitmo, marcasEje };
})(window);
