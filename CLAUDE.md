# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Repositorio del curso **Claude Code 101**. El usuario escribe en español: responde y documenta en español.

## Qué hay aquí

Sitio estático en HTML/CSS/JS sin dependencias ni build. Se publica en GitHub Pages desde la raíz de `master`: https://saloc3000.github.io/cursos_claude_code/

- `index.html`: portada con enlaces a las dos apps.
- `app/`: lista de tareas en `localStorage` (clave `tareas`), con modo claro/oscuro.
- `juego/`: "Cálculo veloz", entrenador de cálculo mental inspirado en las mecánicas de Zetamac/TraderMath. No copies su contenido ni su aspecto.
- `README.md`: documentación y **bitácora** de pasos del curso.

## Comandos

- Tests (Node 24 exige la ruta del archivo; pasar el directorio falla):
  `node --test juego/tests/generador.test.js`
- Un solo test: `node --test --test-name-pattern="<texto del nombre>" juego/tests/generador.test.js`
- Ejecutar: abrir `juego/index.html` o `app/index.html` directamente en el navegador (`file://` debe seguir funcionando).

## Arquitectura del juego

Los scripts son **clásicos, no módulos ES**, para que funcionen con `file://`. Cada archivo publica un global (`window.Config`, `window.Generador`, `window.Puntajes`, `window.Estadisticas`) y también hace `module.exports`, para que los tests de Node los carguen. El orden de carga en `juego/index.html` importa: config → generador → puntajes → estadisticas → juego.

- `config.js`: parámetros y preajustes. Las dificultades fijan solo *tipos* y *números*. La *partida* (modo tiempo/preguntas, respuesta escrita/opciones, penalizar) se elige aparte. `claveDeConfig` serializa solo lo que afecta a la partida, y esa clave agrupa récords y estadísticas. Si añades un parámetro, inclúyelo en la clave únicamente cuando aplique.
- `generador.js`: aritmética **exacta** con enteros escalados ("unidades", valor × 10^-decimales); nunca uses floats para las respuestas.
  - Respuestas: `{tipo:"unidades",valor,decimales}` o `{tipo:"fraccion",num,den}` (reducida).
  - `esCorrecta` compara como racionales.
  - `generarOpciones` crea distractores creíbles. Tienen que respetar "sin negativos" y no añadir decimales si la respuesta es entera.
- `puntajes.js`: la **única capa de almacenamiento** (`localStorage`, clave `puntajes-calculo`), con interfaz asíncrona para poder cambiarla por una nube más adelante.
  - El ranking ordena por `ritmo` (neto por minuto).
  - `migrarRegistro` adapta los registros antiguos al leerlos.
  - Si guardar falla, se lanza un error que `juego.js` captura para mostrar igual los resultados.
- `estadisticas.js`: fichas y gráfica SVG hecha a mano (últimas 10 partidas), según el skill `dataviz`. Los colores salen de variables CSS (`--serie`, `--ok`…).
- `juego.js`: formulario, bucle de partida y pantallas. La duración en modo preguntas termina en `finRespuestas` (la última respuesta), no al acabar la pausa tras un fallo.

## Tema claro/oscuro (compartido)

- Variables CSS con `:root[data-theme="dark"]`.
- Script inline anti-parpadeo en el `<head>`.
- Clave común de `localStorage`: `tema`. Por defecto sigue `prefers-color-scheme`.
- Los colores nuevos deben cumplir WCAG AA en ambos temas: 4.5:1 para texto y 3:1 para marcas gráficas.

## Convenciones del proyecto

- **Commit y push solo con confirmación del usuario.**
  - Remoto `git@github-personal:saloc3000/cursos_claude_code.git` (alias SSH de la cuenta personal), rama `master`.
  - El `user.email` local del repo es el noreply de GitHub; no lo cambies, porque GitHub rechaza el email privado (GH007).
- No hay `gh` CLI. Crear repos y configurar Pages lo hace el usuario en la web.
- **No usar Supabase** para este proyecto (el Supabase conectado es del trabajo).
- **Bitácora del README:** después de cada paso relevante, añade una fila con el modo de Claude usado (auto mode, plan mode, skills). Los commits que solo actualizan la bitácora no se registran como paso propio.
