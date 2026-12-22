// Logros del motor nuevo: los mismos que en el juego de siempre (se guardan en "dftc-achievements" y dan rudollars).
import { LOGROS, revisaLogros, avisosLogros } from "../../core/logros";
import { cantidad } from "../../core/monedas";
import { estado, ganar as ganarNivel, recoger, XP_LOGRO, type Guardado } from "../../core/nivel";
import { get, set } from "../store";
import { touch } from "./cuenta";

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
let toastId = 0;

/** Avisos que salen arriba a la derecha y se van solos. */
export function toast(title: string, sub = "") {
  const id = ++toastId;
  set({ toasts: [...get().toasts, { id, title, sub }].slice(-4) });
  setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 4200);
}
/** Desbloquea los logros que falten (con su aviso y sus rudollars). */
export function unlock(ids: string[]) {
  const done = read<Record<string, string>>("dftc-achievements", {});
  const antes = new Set(Object.keys(done));
  ids.forEach((id) => {
    const l = LOGROS.find((x) => x.id === id);
    if (!l || done[id]) return;
    done[id] = new Date().toISOString();
    const c = read<{ money?: number; owned?: Record<string, number> }>("dftc-closet", { money: 0, owned: {} });
    write("dftc-closet", { ...c, owned: c.owned || {}, money: Math.max(0, Math.round((c.money || 0) + l.reward)) });
    toast(`${l.icon} Logro: ${l.name}`, `💵 +${cantidad(l.reward)}`);
  });
  const nuevos = ids.filter((id) => done[id] && !antes.has(id)).length;
  write("dftc-achievements", done);
  if (nuevos) ganarNivel(kv, nuevos * XP_LOGRO);
  touch();
}
export const logrosDone = () => read<Record<string, string>>("dftc-achievements", {});
/** Lipsticks: la moneda del multijugador. */
export const sequins = () => read<number>("dftc-sequins", 0);
/** Rudollars: la moneda del modo normal. */
export const rudollars = () => Math.round(read<{ money?: number }>("dftc-closet", {}).money || 0);

// ------------------------------ Nivel de jugadora (src/core/nivel.ts) ------------------------------
const kv: Guardado = { get: read, set: write };
export const nivelInfo = () => estado(kv);
/** Suma experiencia (con su aviso) y la manda a la nube. */
export function ganarXP(xp: number) {
  const { estado: e, sube } = ganarNivel(kv, xp);
  if (sube) toast(`⭐ ¡Subes al nivel ${sube}!`, "Tienes un premio por recoger");
  else toast(`⭐ +${xp} XP`, `Nivel ${e.nivel} · ${e.lleva}/${e.pide}`);
  touch();
}
export function recogerNivel() {
  const r = recoger(kv);
  touch();
  return r;
}
/** Los logros que se consiguen juntando cosas: se miran al llegar al menú (ya con la partida de la nube traída). */
export function revisaMenu() {
  const ls = revisaLogros(kv);
  avisosLogros(ls).forEach(([t, s]) => toast(t, s));
  if (ls.length) touch();
}
