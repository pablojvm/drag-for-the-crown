// Envía el resumen de los agentes a Telegram.
// Uso: node .github/agentes/telegram.mjs <archivo-resumen>
// Variables: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, y opcionales ESTADO y TITULO.
import { readFileSync, existsSync } from "node:fs";

const token = process.env.TELEGRAM_BOT_TOKEN;
const chat = process.env.TELEGRAM_CHAT_ID;
const archivo = process.argv[2] ?? ".agentes-tmp/resumen.md";
const { GITHUB_SERVER_URL: srv, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: run } = process.env;
const enlace = srv && repo && run ? `${srv}/${repo}/actions/runs/${run}` : "";
const estado = process.env.ESTADO ?? "";

let cuerpo = existsSync(archivo)
  ? readFileSync(archivo, "utf8").trim()
  : "Los agentes terminaron sin dejar resumen. Probablemente algo falló: revisa la ejecución.";

const cabecera = [
  `🤖 ${process.env.TITULO ?? "Grupo agéntico"}${estado && estado !== "success" ? ` (estado: ${estado})` : ""}`,
  repo ? `📦 ${repo}` : "",
].filter(Boolean).join("\n");

const texto = `${cabecera}\n\n${cuerpo}${enlace ? `\n\n🔗 Ejecución y evidencias: ${enlace}` : ""}`;

if (!token || !chat) {
  console.log("Sin TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID: no envío nada. Texto:\n\n" + texto);
  process.exit(0);
}

// Telegram admite 4096 caracteres por mensaje: se trocea si hace falta.
const trozos = [];
for (let i = 0; i < texto.length; i += 4000) trozos.push(texto.slice(i, i + 4000));

for (const trozo of trozos) {
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text: trozo, disable_web_page_preview: true }),
  });
  if (!r.ok) {
    console.error(`Telegram respondió ${r.status}: ${await r.text()}`);
    process.exit(0); // no hacemos fallar el workflow por el aviso
  }
}
console.log(`Enviado a Telegram (${trozos.length} mensaje/s).`);
