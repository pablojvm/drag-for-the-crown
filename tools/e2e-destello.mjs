// Opciones de los diálogos: el destello al pasar el ratón no se sale del botón y el texto largo cabe entero.
//   node tools/e2e-destello.mjs [http://localhost:4173/]      FOTO=/ruta.png
import { chromium } from "playwright";
import { seeded } from "./e2e-util.mjs";
const URL = process.argv[2] || "http://localhost:4173/";
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let mal = 0; const ok = (c, t, x = "") => { console.log(`${c ? "✔" : "✖"} ${t}${c ? "" : " · " + x}`); if (!c) mal++; };
for (const [w, h] of [[1280, 860], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); await seeded(p); await p.route(/supabase\.co/, (r) => r.abort());
  await p.goto(new globalThis.URL("clasico.html", URL).href); await p.waitForTimeout(900);
  await p.evaluate(() => { UI.show("story"); document.querySelector("#story-body").innerHTML = `<div class="dlg"><div class="dlg-box"><p class="dlg-name">Prueba</p><div class="dlg-choices">${["Mejor, así demostramos lo que valemos.", "Una respuesta larguísima, de esas que ocupan dos líneas enteras porque la reina tiene muchas cosas que decir y ninguna intención de callarse ahora mismo, que para eso ha venido.", "No."].map((t, i) => `<button class="btn btn-ghost" data-x="${i}"><b>${i + 1}</b> ${t}</button>`).join("")}</div></div></div>`; });
  await p.waitForTimeout(900);
  const r = await p.$$eval(".dlg-choices .btn", (e) => e.map((x) => ({ ov: getComputedStyle(x).overflow, cabe: x.scrollHeight <= x.clientHeight + 1 })));
  ok(r.every((x) => x.ov !== "visible"), `${w}px: el destello se queda dentro`, JSON.stringify(r));
  ok(r.every((x) => x.cabe), `${w}px: el texto cabe entero`, JSON.stringify(r));
  if (process.env.FOTO && w > 600) { const q = await p.locator('[data-x="0"]').boundingBox(); await p.mouse.move(q.x + 200, q.y + q.height / 2); await p.waitForTimeout(420); await p.screenshot({ path: process.env.FOTO, clip: { x: q.x - 60, y: q.y - 40, width: q.width + 120, height: 260 } }); }
  await p.close();
}
await b.close(); process.exit(mal ? 1 : 0);
