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

**Cómo se juega:** aparece una operación y escribes la respuesta. Al acertar pasa sola a la siguiente, sin pulsar Enter. Puedes usar punto o coma para los decimales. Cuando se acaba el tiempo, el puntaje es el número de aciertos.

**Parámetros:**

| Parámetro | Opciones |
|-----------|----------|
| Dificultad | Fácil, Normal, Difícil o Personalizado (se marca solo al cambiar cualquier parámetro) |
| Tiempo | 30, 60, 120 o 180 segundos |
| Operaciones | Suma, resta, multiplicación y división (al menos una) |
| Cifras en sumas y restas | 1 a 4 por número |
| Multiplicación y división | Factor grande de 1 a 4 cifras y factor pequeño de 1 o 2 |
| Decimales | 0, 1 o 2 (en × y ÷ los lleva solo el factor grande; la división siempre es exacta) |
| Negativos | Permitir o no resultados negativos en restas |

**Récords por configuración:** cada partida se guarda con su configuración, y los récords solo comparan partidas jugadas con los mismos parámetros. Los parámetros que no afectan a las operaciones elegidas no cuentan; por ejemplo, las cifras de suma no importan si solo juegas multiplicaciones.

**Dónde se guardan:** por ahora en el navegador (`localStorage`), así que cada dispositivo y navegador tiene sus propios récords. Todo el acceso a los datos está en `juego/js/puntajes.js`, con funciones asíncronas, para poder cambiarlo más adelante por una base de datos en la nube sin tocar el resto del juego.

**Archivos:**

- `juego/js/config.js`: dificultades, validación y la clave que identifica cada configuración.
- `juego/js/generador.js`: genera los problemas y comprueba las respuestas (funciones puras).
- `juego/js/puntajes.js`: guardar y leer puntajes.
- `juego/js/juego.js`: pantallas, temporizador y tema claro/oscuro.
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

## Notas

_Agrega aquí tus apuntes a medida que avances en el curso._
