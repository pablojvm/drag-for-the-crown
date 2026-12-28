// Modo historia en móvil vertical: los botones fijos (sonido y pausa) no deben tapar el título de la pantalla
// ni los avisos (por ejemplo el del logro "Debut"). Falla si algún rectángulo se solapa.
//   node tools/e2e-sonido-historia.mjs [http://localhost:4173/]
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";

const BASE = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [w, h] of [[375, 667], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await seeded(page);
  await page.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  await page.goto(new URL("clasico.html", BASE).href);
  await page.waitForSelector("#btn-story", { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.click("#btn-story");
  await page.waitForSelector(".franchise-card");
  await page.waitForTimeout(600);
  const malos = await page.evaluate(() => {
    const box = (r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom });
    const cruza = (a, b) => !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
    const botones = [...document.querySelectorAll("#hud-buttons button")].filter((e) => e.getClientRects().length).map((e) => box(e.getBoundingClientRect()));
    const rt = document.createRange();
    rt.selectNodeContents(document.querySelector("h1.title"));
    const titulo = box(rt.getBoundingClientRect());
    titulo.t += 10; // la caja del texto incluye espacio vacío sobre las letras
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = "<b>Debut</b><span>+50 rudollars</span>";
    let caja = document.getElementById("toasts");
    if (!caja) { caja = document.createElement("div"); caja.id = "toasts"; document.body.append(caja); }
    caja.append(t);
    const aviso = box(t.getBoundingClientRect());
    const out = [];
    for (const b of botones) { if (cruza(b, titulo)) out.push("titulo"); if (cruza(b, aviso)) out.push("aviso"); }
    return out;
  });
  if (malos.length) fallos++;
  console.log(`${malos.length ? "MAL" : "ok "} ${w}x${h} ${malos.join(",")}`);
  await page.screenshot({ path: `.agentes-tmp/evidencias/sonido-historia-${w}x${h}-${process.env.TAG || "ahora"}.png` });
  await page.close();
}
await browser.close();
if (fallos) { console.log(`FALLO: ${fallos} tamaños con los botones encima`); process.exit(1); }
console.log("OK: el sonido no tapa título ni avisos");
