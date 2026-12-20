# Claude Code 101

> 📚 **Estado:** estamos realizando este curso actualmente.

Este directorio sirve para seguir el curso **Claude Code 101**. Aquí guardamos los ejercicios, notas y pruebas que vamos haciendo mientras aprendemos a usar Claude Code.

Repositorio en GitHub: https://github.com/saloc3000/cursos_claude_code

## Objetivos

- Aprender a usar Claude Code desde la terminal.
- Practicar la creación y edición de archivos con ayuda de Claude.
- Documentar lo aprendido en cada lección.

## La app: lista de tareas

En la carpeta [`app/`](app/) hay una app web sencilla hecha con HTML, CSS y JavaScript, sin dependencias:

- Agregar tareas, marcarlas como completadas y eliminarlas.
- Contador de tareas pendientes y botón para borrar las completadas.
- Las tareas se guardan en el navegador (`localStorage`), así que no se pierden al recargar.

**Cómo abrirla:** haz doble clic en `app/index.html` o ábrelo con tu navegador.

Por ahora solo tiene tema claro. El modo oscuro se agregará más adelante como parte del curso; los colores ya están en variables CSS (`app/styles.css`) para facilitarlo.

## Bitácora paso a paso

Modo de Claude usado en la sesión: **Claude Code con el modelo Opus 5.5, en modo automático (auto mode)**. En este modo Claude ejecuta las acciones seguras sin pedir permiso, y pregunta antes de las que son difíciles de deshacer o salen hacia afuera (por ejemplo, subir a GitHub).

| # | Qué hicimos | Modo de Claude |
|---|-------------|----------------|
| 1 | Creamos `README.md` y ampliamos `readme.txt` para indicar que estamos haciendo el curso. | Auto mode (Opus 5.5) |
| 2 | Revisamos qué cuenta de Git se usaría y luego inicializamos el repositorio con `git init`. | Auto mode (Opus 5.5) |
| 3 | Hicimos el primer commit con `README.md` y `readme.txt`. | Auto mode (Opus 5.5) |
| 4 | Subimos el repositorio a GitHub (cuenta personal, por SSH). GitHub rechazó el primer intento por la protección de email privado, así que configuramos el email anónimo `@users.noreply.github.com` solo para este repositorio y rehicimos el commit. | Auto mode (Opus 5.5) |
| 5 | Creamos un `.gitignore` (archivos del sistema, editores, secretos `.env`, configuración local de Claude, Node.js y Python). | Auto mode (Opus 5.5) |
| 6 | Creamos la app de lista de tareas en `app/` (sin modo oscuro). | Auto mode (Opus 5.5) |

## Notas

_Agrega aquí tus apuntes a medida que avances en el curso._
