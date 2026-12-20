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

## Notas

_Agrega aquí tus apuntes a medida que avances en el curso._
