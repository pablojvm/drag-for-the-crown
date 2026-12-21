// La anfitriona cierra la pestaña (corte sin avisar, corte no voluntario) en el anuncio del episodio 1.
// El relevo tiene que llegar rápido (no a los 60 s de la reserva de sitio) y la sala no puede perder
// las marcas de lista ni el punto del guion.
//   node tools/e2e-mp-host-cae.mjs [ws://localhost:2599]
import { Client } from "../server/node_modules/@colyseus/sdk/build/index.mjs";

const URL = process.argv[2] || "ws://localhost:2599";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rid = () => Math.random().toString(36).slice(2, 10);
const fail = (m) => { console.error("❌", m); process.exit(1); };
const bot = (name) => { const b = { name, id: rid(), secret: rid() + rid(), s: null, room: null }; b.on = (r) => { b.room = r; r.onMessage("state", ({ s }) => { if (!b.s || s.v > b.s.v) b.s = s; }); }; b.op = (op) => b.room.send("op", op); return b; };
const A = bot("Ana"), B = bot("Bea");
A.on(await new Client(URL).create("dftc", { id: A.id, secret: A.secret, name: A.name, create: { season: "es1", ritmo: "libre", fmt: "normal", content: { names: { x: "y" } } } }));
await sleep(300);
B.on(await new Client(URL).joinById(A.room.roomId, { id: B.id, secret: B.secret, name: B.name }));
await sleep(300);
const cast = ["pupi", "carmenfarala", "killerqueen", "sagaz", "hugaceo", "dovima", "arantxa", "inti"];
A.op({ t: "pick", queen: cast[0] }); B.op({ t: "pick", queen: cast[1] });
A.op({ t: "start", cast, names: {} });
for (let i = 0; i < 100 && B.s.phase !== "anuncio"; i++) {
  for (const b of [A, B]) b.op({ t: "submit", ep: B.s.ep, phase: B.s.phase, data: { ready: true, pick: cast[0] } });
  if (B.s.phase !== "anuncio") A.op({ t: "skip" });
  await sleep(100);
}
if (B.s.phase !== "anuncio") fail("no se llega al anuncio: " + B.s.phase);
A.op({ t: "script", key: `${B.s.ep}:anuncio:0`, lines: [["host", "a"], ["host", "b"], ["host", "c"]] });
A.op({ t: "next" });
await sleep(300);
const antes = { i: B.s.script?.i, ep: B.s.ep, subs: JSON.stringify(B.s.subs) };
if (antes.i !== 1) fail("el guion no avanza: " + antes.i);
A.room.connection.close(3001); A.room = null; // corte sin avisar (como cerrar la pestaña: no es una salida voluntaria)
const t0 = Date.now();
while (Date.now() - t0 < 30000 && B.s.host === A.id) await sleep(200);
const dt = (Date.now() - t0) / 1000;
if (B.s.host === A.id) fail("nadie coge el relevo en 30 s");
if (dt > 15) fail("el relevo tarda demasiado: " + dt + " s");
if (B.s.script?.i !== antes.i || B.s.ep !== antes.ep) fail("el relevo pierde el punto del guion: " + JSON.stringify(B.s.script));
if (JSON.stringify(B.s.subs) !== antes.subs) fail("el relevo pierde las marcas: " + JSON.stringify(B.s.subs));
console.log("✓ relevo en", dt, "s; el guion y las marcas siguen igual");
process.exit(0);
