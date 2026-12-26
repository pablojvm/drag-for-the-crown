// Issue 13: se cierra la pestaña de la anfitriona (corte sin avisar). Bea tiene que enterarse enseguida
// (mensaje "away") y recibir el mando en pocos segundos, no tras el minuto entero que se le guarda el sitio.
//   node tools/e2e-mp-anfitriona-caida.mjs [ws://localhost:2599]
import { Client } from "../server/node_modules/@colyseus/sdk/build/index.mjs";

const URL = process.argv[2] || "ws://localhost:2599";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rid = () => Math.random().toString(36).slice(2, 10);
const fail = (m) => { console.error("❌", m); process.exit(1); };
const bot = (name) => ({ name, id: rid(), secret: rid() + rid(), s: null, room: null, away: null });
const on = (b, room) => { b.room = room; room.onMessage("state", ({ s }) => { if (!b.s || s.v > b.s.v) b.s = s; }); room.onMessage("away", (m) => { b.away = m; }); };
const A = bot("Ana"), B = bot("Bea");
on(A, await new Client(URL).create("dftc", { id: A.id, secret: A.secret, name: A.name, create: { season: "es1", ritmo: "libre", fmt: "normal" } }));
await sleep(300);
on(B, await new Client(URL).joinById(A.room.roomId, { id: B.id, secret: B.secret, name: B.name }));
await sleep(300);
const cast = ["pupi", "carmenfarala", "killerqueen", "sagaz", "hugaceo", "dovima", "arantxa", "inti"];
A.room.send("op", { t: "pick", queen: cast[0] }); B.room.send("op", { t: "pick", queen: cast[1] });
await sleep(200);
A.room.send("op", { t: "start", cast });
await sleep(800);
if (B.s.phase === "lobby") fail("la temporada no empieza");
if (B.s.host !== A.id) fail("la anfitriona no es Ana");
// Corte sin avisar (código distinto del de salir a propósito)
A.room.connection.close(3001); A.room = null;
const t0 = Date.now();
while (Date.now() - t0 < 5000 && !B.away) await sleep(100);
if (!B.away || B.away.id !== A.id || !B.away.on) fail("Bea no ha recibido el aviso de que Ana se ha desconectado");
while (Date.now() - t0 < 20000 && B.s.host === A.id) await sleep(200);
if (B.s.host !== B.id) fail(`el mando no ha pasado a Bea en 20 s (${Math.round((Date.now() - t0) / 1000)} s)`);
console.log(`✓ aviso en ${"<5"} s y relevo a Bea en ${Math.round((Date.now() - t0) / 1000)} s`);
B.room.leave();
process.exit(0);
