# Claude Code 101

> 📚 **Estado:** estamos realizando este curso actualmente.

Este directorio sirve para seguir el curso **Claude Code 101**. Aquí guardamos los ejercicios, notas y pruebas que vamos haciendo mientras aprendemos a usar Claude Code.

Repositorio en GitHub: https://github.com/saloc3000/cursos_claude_code

Página publicada (GitHub Pages): https://saloc3000.github.io/cursos_claude_code/

## Objetivos

- Aprender a usar Claude Code desde la terminal.
- Practicar la creación y edición de archivos con ayuda de Claude.
- Documentar lo aprendido en cada lección.

## La app: lista de tareas

En la carpeta [`app/`](app/) hay una app web sencilla hecha con HTML, CSS y JavaScript, sin dependencias:

- Agregar tareas, marcarlas como completadas y eliminarlas.
- Contador de tareas pendientes y botón para borrar las completadas.
- Las tareas se guardan en el navegador (`localStorage`), así que no se pierden al recargar.
- **Modo claro y oscuro:** un interruptor (☀️/🌙) en el encabezado cambia el tema de toda la app. La primera vez sigue el tema del sistema; después recuerda lo que elijas.

**Cómo abrirla:** haz doble clic en `app/index.html` o ábrelo con tu navegador.

### Paleta de colores

Los colores están en variables CSS al principio de `app/styles.css`. El tema oscuro usa la misma familia gris/azul que el claro, y todo el texto cumple el contraste WCAG AA (mínimo 4.5:1):

| Uso | Claro | Oscuro | Contraste (oscuro) |
|-----|-------|--------|--------------------|
| Fondo | `#f3f4f6` | `#111827` | — |
| Tarjeta | `#ffffff` | `#1f2937` | — |
| Texto | `#1f2937` | `#f3f4f6` | 13.34:1 |
| Texto secundario | `#6b7280` | `#9ca3af` | 5.78:1 |
| Acento (enlaces, botón) | `#2563eb` | `#60a5fa` | 5.77:1 |
| Texto sobre el acento | `#ffffff` | `#111827` | 6.98:1 |
| Eliminar (hover) | `#dc2626` | `#f87171` | 5.31:1 |

En oscuro el botón "Agregar" lleva texto oscuro, porque el blanco sobre el azul claro solo daría 2.5:1.

## El juego: Cálculo veloz

En la carpeta [`juego/`](juego/) hay un juego de cálculo mental contrarreloj. Se juega en https://saloc3000.github.io/cursos_claude_code/juego/ o abriendo `juego/index.html` en el navegador.

Está inspirado en las mecánicas de entrenadores de cálculo mental como Zetamac y TraderMath, pero no copia su contenido ni su aspecto.

**Cómo se juega:**

- **Respuesta escrita:** escribes la respuesta y, al acertar, pasa sola a la siguiente, sin pulsar Enter. Puedes usar punto o coma para los decimales, fracciones como `3/4` y el signo `%`. Con **Saltar** pasas a la siguiente, pero cuenta como fallo.
- **Opción múltiple:** eliges entre 4 respuestas con el ratón o con las teclas 1 a 4. Si fallas, se marca la correcta un momento antes de seguir.
- La partida termina al acabarse el tiempo o al responder todas las preguntas, según el modo.

**Parámetros:**

| Grupo | Parámetro | Opciones |
|-------|-----------|----------|
| | Dificultad | Fácil, Normal, Difícil o Personalizado (se marca solo al cambiar un tipo de pregunta o un número) |
| Tipos de pregunta | Operaciones | Suma, resta, multiplicación y división |
| | Porcentajes | "15% de 80" y "¿Qué % es 12 de 48?" (siempre con resultado exacto) |
| | Fracciones | Sumas, restas y productos de fracciones; la respuesta se acepta en cualquier forma equivalente (`3/4`, `6/8`, `0.75`) |
| | Huecos | En + − × ÷, a veces falta un operando: `? × 7 = 56` |
| Números | Cifras | De 1 a 4 en +, − y %; en × y ÷, factor grande de 1 a 4 y pequeño de 1 o 2 |
| | Decimales | 0, 1 o 2 en + − × ÷ (en × y ÷ los lleva solo el factor grande; la división siempre es exacta) |
| | Denominadores | 1 cifra (2–9) o 2 cifras (10–20) |
| | Negativos | Permitir o no resultados negativos en restas y fracciones |
| Partida | Duración | Por tiempo (30 s, 1, 2, 3, 5 o 10 min) o por número de preguntas (10, 20, 30 o 50) |
| | Respuesta | Escrita u opción múltiple |
| | Penalizar | Restar 1 punto por cada fallo |

La dificultad solo cambia los tipos de pregunta y los números. La partida se elige aparte:

- **Fácil:** + − ×, con números de 1 cifra.
- **Normal:** + − × ÷ y porcentajes.
- **Difícil:** suma fracciones, huecos, 1 decimal y negativos.

**Puntaje:** es el **neto por minuto**, es decir, los aciertos (menos los fallos, si se penalizan) divididos por la duración. Así se pueden comparar partidas por tiempo y por número de preguntas. En las partidas por preguntas, terminar antes da más puntaje.

**Récords y estadísticas por configuración:** cada partida se guarda con su configuración, y solo se comparan partidas jugadas con los mismos parámetros. Los que no afectan no cuentan; por ejemplo, las cifras de suma no importan si solo juegas multiplicaciones. Para cada configuración se muestran:

- El número de partidas, la última, la mejor y el promedio.
- Una gráfica de las últimas 10 partidas, con línea de promedio, detalle al pasar el cursor y vista de tabla.
- El top 10.

**Dónde se guardan:** por ahora en el navegador (`localStorage`), así que cada dispositivo y navegador tiene sus propios récords. Todo el acceso a los datos está en `juego/js/puntajes.js`, con funciones asíncronas, para poder cambiarlo más adelante por una base de datos en la nube sin tocar el resto del juego. Las partidas guardadas con la versión anterior se convierten solas al nuevo formato.

**Archivos:**

- `juego/js/config.js`: dificultades, validación y la clave que identifica cada configuración.
- `juego/js/generador.js`: genera los problemas y las opciones, y comprueba las respuestas (funciones puras).
- `juego/js/puntajes.js`: guardar y leer puntajes, estadísticas y conversión de registros antiguos.
- `juego/js/estadisticas.js`: cifras resumen y gráfica SVG.
- `juego/js/juego.js`: pantallas, temporizador, respuestas y tema claro/oscuro.
- `juego/tests/generador.test.js`: tests; se ejecutan con `node --test juego/tests/generador.test.js`.

El juego comparte con la app de tareas la paleta de colores y el interruptor de tema, y recuerdan el mismo tema.

## Bitácora paso a paso

Usamos **Claude Code con el modelo Opus 5.5**, en estos modos:

- **Auto mode (modo automático):** Claude ejecuta las acciones seguras sin pedir permiso, y pregunta antes de las que son difíciles de deshacer o salen hacia afuera (por ejemplo, subir a GitHub).
- **Modo plan:** Claude solo lee y analiza; no cambia archivos. Escribe un plan, lo aprobamos, y recién entonces lo implementa.

| # | Qué hicimos | Modo de Claude |
|---|-------------|----------------|
| 1 | Creamos `README.md` y ampliamos `readme.txt` para indicar que estamos haciendo el curso. | Auto mode (Opus 5.5) |
| 2 | Revisamos qué cuenta de Git se usaría y luego inicializamos el repositorio con `git init`. | Auto mode (Opus 5.5) |
| 3 | Hicimos el primer commit con `README.md` y `readme.txt`. | Auto mode (Opus 5.5) |
| 4 | Subimos el repositorio a GitHub (cuenta personal, por SSH). GitHub rechazó el primer intento por la protección de email privado, así que configuramos el email anónimo `@users.noreply.github.com` solo para este repositorio y rehicimos el commit. | Auto mode (Opus 5.5) |
| 5 | Creamos un `.gitignore` (archivos del sistema, editores, secretos `.env`, configuración local de Claude, Node.js y Python). | Auto mode (Opus 5.5) |
| 6 | Creamos la app de lista de tareas en `app/` (sin modo oscuro). | Auto mode (Opus 5.5) |
| 7 | Hicimos commit (`7e6afef`) del `.gitignore`, la app y el README, y lo subimos a GitHub. | Auto mode (Opus 5.5) |
| 8 | Agregamos modo oscuro con un interruptor en el encabezado. Primero Claude exploró el código, calculó el contraste de la paleta y escribió un plan que aprobamos; después lo implementó. | **Modo plan** para planificar, luego auto mode para implementar (Opus 5.5) |
| 9 | Hicimos commit (`675e63f`) del modo oscuro y el README, y lo subimos a GitHub. | Auto mode (Opus 5.5) |
| 10 | Preguntamos si convenía usar SQLite y subir la base a GitHub para ver las tareas nuevas. Conclusión: no sirve en una página estática; decidimos no cambiar nada. | **Modo plan** (Opus 5.5) |
| 11 | Probamos el interruptor de modo oscuro en el navegador: funciona bien. | — (prueba manual) |
| 12 | Creamos el juego de cálculo mental en `juego/`, con récords por configuración guardados en el navegador, tests y una portada (`index.html`) para GitHub Pages. Claude lo probó en Edge sin ventana: partidas, récords, cambio de tema. | **Modo plan** para planificar, luego auto mode para implementar (Opus 5.5) |
| 13 | Revisamos el código del juego con `/code-review`. Encontró un fallo: si el navegador no dejaba guardar, el juego se congelaba al acabar el tiempo. Lo corregimos para que los resultados se muestren igual, con un aviso de que no se guardó. | Auto mode con el skill `/code-review` (Opus 5.5) |
| 14 | Hicimos commit (`138bff2`) del juego, la portada y el README, y lo subimos a GitHub. Activamos GitHub Pages (rama `master`, carpeta raíz) y Claude comprobó que la página publicada funciona, repitiendo la prueba completa en Edge sobre la dirección en línea. | Auto mode (Opus 5.5); GitHub Pages activado a mano en la web |
| 15 | Preguntamos si Claude había revisado TraderMath antes de hacer el juego: no lo había hecho. Lo investigó en la web y comparó sus funciones con las del juego. Elegimos agregar cuatro: más tipos de pregunta, opción múltiple, partidas por número de preguntas con puntaje por minuto, y estadísticas por configuración. | **Modo plan** (Opus 5.5), con búsqueda web |
| 16 | Implementamos esas cuatro funciones. La gráfica sigue las pautas del skill `dataviz`; su validador obligó a usar un azul un paso más oscuro en modo oscuro. Las partidas antiguas se convierten solas al nuevo formato. Claude lo probó con 14 tests y una partida completa de cada modo en Edge sin ventana. | Auto mode con el skill `dataviz` (Opus 5.5) |
| 17 | Revisamos el código con `/code-review`. Encontró tres fallos, y los corregimos con tests nuevos. 1) Un fallo en la última pregunta sumaba la pausa de 700 ms a la duración y bajaba el puntaje. 2) La opción múltiple podía ofrecer fracciones negativas con los negativos desactivados. 3) En porcentajes con resultado entero, las opciones incorrectas llevaban decimales y delataban la correcta. | Auto mode con el skill `/code-review` (Opus 5.5) |
| 18 | Hicimos commit (`1f2e209`) de las funciones nuevas del juego, los arreglos y el README, y lo subimos a GitHub. Claude esperó a que GitHub Pages publicara la versión nueva y repitió la prueba completa en Edge sobre la página en línea, sin errores. | Auto mode (Opus 5.5) |

## Notas

_Agrega aquí tus apuntes a medida que avances en el curso._
