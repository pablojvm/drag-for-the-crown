// Prueba de los perfiles en el multijugador (contra el servidor): en una sala personalizada, Ana juega con su drag
// y mete de rival la drag de una amiga; Bea las ve con su nombre y su foto y la temporada empieza sin errores.
//   cd server && npm run build && PORT=2599 node dist/index.js ; npm run build && npm run preview
//   node tools/e2e-mp-perfiles.mjs [http://localhost:4173/] [ws://localhost:2599]
import { chromium } from "playwright";

const URL = process.argv[2] || "http://localhost:4173/";
const WS = process.argv[3] || "ws://localhost:2599";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
const fail = async (m) => { console.error("❌", m, errors); await browser.close(); process.exit(1); };
const H = (v) => ({ maquillaje: v, baile: v, canto: v, costura: v, comedia: v, interpretacion: v, improvisacion: v, lipsync: v, carisma: v, moda: v });
const open = async (perfil) => {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
  await ctx.route(/supabase\.co|generativelanguage|groq\.com|openrouter|pollinations/, (r) => r.abort());
  if (perfil) await ctx.addInitScript((p) => localStorage.setItem("dftc-perfil", JSON.stringify(p)), perfil);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(new globalThis.URL(`clasico.html?mpserver=${encodeURIComponent(WS)}`, URL).href);
  await p.waitForTimeout(1500);
  for (let i = 0; i < 2; i++) { await p.evaluate(() => document.querySelector("#btn-mp").click()); await p.waitForTimeout(900); }
  return p;
};
const A = await open({ user_id: "u-me", username: "pablojvm", drag_name: "Paca Garla", frase: "Alguien ha pedido una travesti a domicilio", estilo: "Rara", ciudad: "Granada", color: "#7b3fc4", modelo: 2, habilidades: H(3), ropa: {} });
const B = await open(null);
// La drag de una amiga (como si ya fuera su amiga en el perfil)
await A.evaluate((h) => window.Perfil.registrarDrag({ user_id: "u-bea", username: "beatricia", drag_name: "Bea Tricia", frase: "Vengo a por todas", estilo: "Glamour", modelo: 1, color: "#1fa3a8", habilidades: h }, false), H(6));
const code = await A.evaluate(() => window.__mpRoom.create("Ana", "custom", "rapido", { fmt: "normal", ia: false, custom: { pick: "elegidas", size: 5, rivals: [] } }));
if (!/^[A-Z]{5}$/.test(code)) await fail("no se ha creado la sala: " + code);
await B.evaluate((c) => window.__mpRoom.join(c, "Bea"), code);
await B.waitForTimeout(1500);
// Ana elige su drag desde la sala (como lo haría con el ratón)
await A.locator('.queen-card[data-q="perfil-pablojvm"]').click();
await A.waitForTimeout(600);
// Y mete de rival a la de su amiga
await A.locator('.queen-card[data-q="perfil-beatricia"]').click();
await A.waitForTimeout(300);
await A.locator("#mp-addrival").click();
await A.waitForTimeout(600);
const lobbyNoPick = await A.evaluate(() => window.__mpRoom.state.players[0].queen);
if (lobbyNoPick !== "perfil-pablojvm") await fail("Ana no tiene su drag: " + lobbyNoPick);
// Bea no puede presentarse con una drag que no es suya
await B.evaluate(() => window.__mpRoom.pick("perfil-beatricia"));
await B.waitForTimeout(500);
if (await B.evaluate(() => window.__mpRoom.state.players[1].queen)) await fail("Bea ha cogido una drag ajena desde la sala ");
const real = await B.evaluate(() => window.Story.mp.allQueens()[3].id);
await B.evaluate((q) => window.__mpRoom.pick(q), real);
await A.waitForTimeout(600);
await A.locator("#mp-fillrival").click();
await A.waitForTimeout(800);
await A.screenshot({ path: "/home/claude/rev/mp-perfil-lobby.png" });
const vista = await B.evaluate(() => { const s = window.__mpRoom.state; return { drags: Object.keys(s.drags || {}), rivals: s.custom.rivals, nombre: document.querySelector(".mp-players")?.innerText || "" }; });
if (!vista.drags.includes("perfil-pablojvm") || !vista.drags.includes("perfil-beatricia")) await fail("faltan drags en la sala: " + JSON.stringify(vista));
if (!/Paca Garla/.test(vista.nombre)) await fail("Bea no ve el nombre de la drag de Ana: " + vista.nombre);
await A.locator("#mp-start").click();
await A.waitForTimeout(1500);
// Hasta las notas del primer reto (ahí puntúa el motor a las drags de rival)
let ph = "";
for (let i = 0; i < 240; i++) {
  ph = await A.evaluate(() => window.__mpRoom.state.phase);
  if (["resultados", "criticas", "veredicto", "untucked", "lipsync"].includes(ph)) break;
  if (ph === "maletas") { for (const p of [A, B]) await p.evaluate(() => window.__mpRoom.submit({ ready: true })); }
  else if (ph === "mini") { for (const p of [A, B]) await p.evaluate(() => window.__mpRoom.submit({ mini: 70 })); }
  else if (ph === "reto") { for (const p of [A, B]) await p.evaluate(() => window.__mpRoom.submit({ reto: 75 })); }
  else if (ph === "pasarela") { for (const p of [A, B]) await p.evaluate(() => window.__mpRoom.submit({ walk: 75, final: 75 })); }
  else if (ph === "equipos") await A.evaluate(() => window.__mpRoom.skip());
  else await A.evaluate(() => window.__mpRoom.next());
  await A.waitForTimeout(300);
}
const st = await B.evaluate(() => { const s = window.__mpRoom.state; return { phase: s.phase, cast: s.cast, scores: JSON.stringify(s.ranking || s.results || s.mini || null).slice(0, 400), keys: Object.keys(s).join(","), track: JSON.stringify(s.track) }; });
await B.screenshot({ path: "/home/claude/rev/mp-perfil-juego.png" });
await browser.close();
if (!st.cast?.includes("perfil-beatricia")) await fail("la amiga no está en el reparto: " + JSON.stringify(st));
if (/NaN/.test(st.scores + st.track)) await fail("puntuaciones raras: " + st.scores);
console.log("notas:", st.scores.slice(0, 300), st.keys); console.log("track:", st.track.slice(0, 400));
console.log(`Perfiles en el multijugador: sala ${code} · reparto ${st.cast.join(", ")} · fase ${st.phase} · errores: ${errors.length}`);
if (errors.length) { console.log(errors.slice(0, 5)); process.exit(1); }
