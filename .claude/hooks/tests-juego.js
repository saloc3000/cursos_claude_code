// Hook PostToolUse: si Claude edita un archivo de juego/js/ o juego/tests/,
// corre los tests del juego. Si fallan, sale con código 2 para que Claude
// vea el error (stderr) y lo corrija.
const { spawnSync } = require("node:child_process");
const path = require("node:path");

let entrada = "";
process.stdin.on("data", (trozo) => (entrada += trozo));
process.stdin.on("end", () => {
  let datos;
  try {
    datos = JSON.parse(entrada);
  } catch {
    process.exit(0);
  }
  const archivo = (datos.tool_input && datos.tool_input.file_path) || "";
  const raiz = process.env.CLAUDE_PROJECT_DIR || datos.cwd || process.cwd();
  const relativo = path.relative(raiz, archivo).split(path.sep).join("/");
  if (!/^juego\/(js|tests)\/.+\.js$/.test(relativo)) process.exit(0);

  const resultado = spawnSync(
    process.execPath,
    ["--test", path.join(raiz, "juego", "tests", "generador.test.js")],
    { cwd: raiz, encoding: "utf8" }
  );
  if (resultado.status === 0) process.exit(0);

  const salida = (resultado.stdout || "") + (resultado.stderr || "");
  const lineas = salida.split(/\r?\n/);
  const resumen = lineas.slice(-60).join("\n");
  process.stderr.write(
    `Los tests del juego fallaron tras editar ${relativo}:\n${resumen}\n`
  );
  process.exit(2);
});
