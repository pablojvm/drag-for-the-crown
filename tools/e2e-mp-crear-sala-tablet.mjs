// «Crear sala» debe poder pulsarse (sin que #stage intercepte el clic) en pantallas verticales altas y en las demás.
// Uso: node tools/e2e-mp-crear-sala-tablet.mjs http://localhost:4173/ ws://localhost:2599
import { chromium } from "playwright";
const base = process.argv[2] || "http://localhost:4173/";
const ws = process.argv[3] || "ws://localhost:2599";
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let fallos = 0;
for (const [W, H] of [[768, 1024], [820, 1180], [600, 900], [390, 800], [900, 700], [1024, 768], [1280, 800]]) {
  const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true });
  await c.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  const p = await c.newPage();
  await p.goto(base + "clasico.html?mpfast&mpserver=" + encodeURIComponent(ws));
  await p.waitForTimeout(1500);
  for (let i = 0; i < 8 && !(await p.$("#mp-create")); i++) { await p.evaluate(() => document.querySelector("#btn-mp")?.click()); await p.waitForTimeout(800); }
  await p.evaluate(() => document.querySelector("#mp-create").scrollIntoView({ block: "end" }));
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const e = document.querySelector("#mp-create"), q = e.getBoundingClientRect();
    const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
    return { dentro: q.bottom <= innerHeight && q.top >= 0, es: t === e || e.contains(t) };
  });
  const ok = r.dentro && r.es;
  if (!ok) fallos++;
  console.log(`${ok ? "OK   " : "FALLO"} ${W}x${H}`, JSON.stringify(r));
  await c.close();
}
await b.close();
process.exit(fallos ? 1 : 0);
