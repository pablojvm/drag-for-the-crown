// Nivel de jugadora: se sube con la experiencia (XP) que da jugar a cualquier cosa, y cada nivel nuevo trae premios.
// Lo usan la portada nueva y la versión clásica (historia y multijugador) sobre los mismos datos guardados.
import { premio, type Sobre } from "./cartas";

export const NIVEL_KEY = "dftc-nivel";
/** Donde se guarda (localStorage por debajo). */
export interface Guardado { get<T>(k: string, d: T): T; set(k: string, v: unknown): unknown }

/** XP de cada resultado de la semana (y de la final). */
const XP_LABEL: Record<string, number> = {
  WINNER: 300, "RUNNER-UP": 150, "3ª": 100, P3: 100, P4: 100, FINAL: 100, FINALISTA: 100, QOSD: 120, "FINAL-MISSC": 120, MISSC: 60,
  WIN: 60, BWIN: 60, TOP2: 45, BTOP: 45, HIGH: 40, SAFE: 25, RTRN: 25, LOW: 20, BTM2: 15, BTM3: 15, ELIM: 10, ELIMF: 10,
};
export const XP_LIPSYNC = 20;
export const XP_LOGRO = 50;
export const XP_ARCADE = 20;
export const XP_ARCADE_CORONA = 100;
export const xpDeLabel = (l: string) => XP_LABEL[l] ?? 20;
export const xpDeLabels = (ls: string[]) => ls.reduce((t, l) => t + xpDeLabel(l), 0);

/** Lo que cuesta pasar del nivel n al siguiente: cada vez un poco más, con tope. */
export const xpPara = (n: number) => Math.min(1000, 200 + 50 * (Math.max(1, n) - 1));

export interface Estado { xp: number; nivel: number; /** XP dentro del nivel */ lleva: number; pide: number; /** Niveles con premio por recoger */ pendientes: number[] }
export function nivelDe(xp: number): { nivel: number; lleva: number; pide: number } {
  let nivel = 1, lleva = Math.max(0, Math.floor(Number(xp) || 0));
  while (lleva >= xpPara(nivel)) { lleva -= xpPara(nivel); nivel++; }
  return { nivel, lleva, pide: xpPara(nivel) };
}

export interface PremioNivel { nivel: number; rudollars: number; lipsticks: number; sobre: "" | "reto" | "temporada" }
/** Premio de llegar a ese nivel: siempre dinero; en los pares, un sobre; cada cinco, uno de temporada. */
export const premioNivel = (n: number): PremioNivel => ({
  nivel: n,
  rudollars: Math.min(2000, 400 + 60 * n),
  lipsticks: Math.min(300, 60 + 10 * n),
  sobre: n % 5 === 0 ? "temporada" : n % 2 === 0 ? "reto" : "",
});
export const sobreTxt = (s: PremioNivel["sobre"]) => (s === "temporada" ? "🎁 Sobre especial (diamante o mejor)" : s === "reto" ? "🎁 Sobre (plata, oro o diamante)" : "");

interface Datos { xp: number; cobrado: number }
/** Quien ya jugaba antes de que hubiera niveles empieza con el que le toca por lo jugado (los premios, desde el siguiente). */
function previo(kv: Guardado): Datos {
  const n = (v: unknown) => Math.max(0, Number(v) || 0);
  const st = kv.get<Record<string, number>>("dftc-story-stats", {}) || {};
  const mp = kv.get<Record<string, number>>("dftc-mp-record", {}) || {};
  const xp = n(st.games) * 200 + n(st.challengeWins) * 35 + n(st.crowns) * 300 + n(mp.partidas) * 200 + n(mp.victorias) * 35 + n(mp.coronas) * 300;
  return { xp, cobrado: nivelDe(xp).nivel };
}
const datos = (kv: Guardado): Datos => {
  const d = kv.get<Partial<Datos> | null>(NIVEL_KEY, null);
  return d && typeof d === "object" && Number.isFinite(d.xp) ? { xp: Math.max(0, Number(d.xp)), cobrado: Math.max(1, Number(d.cobrado) || 1) } : previo(kv);
};
export function estado(kv: Guardado): Estado {
  const d = datos(kv), n = nivelDe(d.xp);
  return { xp: d.xp, ...n, pendientes: Array.from({ length: Math.max(0, n.nivel - d.cobrado) }, (_, i) => d.cobrado + 1 + i) };
}
/** Suma experiencia. `sube`: el nivel nuevo, si se ha subido. */
export function ganar(kv: Guardado, xp: number): { estado: Estado; sube: number } {
  const d = datos(kv), antes = nivelDe(d.xp).nivel, mas = Math.max(0, Math.round(Number(xp) || 0));
  if (mas) kv.set(NIVEL_KEY, { ...d, xp: d.xp + mas });
  const e = estado(kv);
  return { estado: e, sube: e.nivel > antes ? e.nivel : 0 };
}
/** Recoge los premios pendientes: rudollars, lipsticks y sobres (se abren en el centro de mejoras). */
export function recoger(kv: Guardado, rnd: () => number = Math.random): { rudollars: number; lipsticks: number; sobres: Sobre[] } {
  const e = estado(kv);
  const out = { rudollars: 0, lipsticks: 0, sobres: [] as Sobre[] };
  if (!e.pendientes.length) return out;
  // Primero se apunta como recogido: si algo falla después, no se puede cobrar dos veces
  kv.set(NIVEL_KEY, { xp: e.xp, cobrado: e.nivel });
  e.pendientes.map(premioNivel).forEach((p) => {
    out.rudollars += p.rudollars;
    out.lipsticks += p.lipsticks;
    if (p.sobre) out.sobres.push(premio(p.sobre, rnd));
  });
  const c = kv.get<{ money?: number; owned?: object } | null>("dftc-closet", null) || {};
  kv.set("dftc-closet", { ...c, owned: c.owned || {}, money: Math.round((c.money || 0) + out.rudollars) });
  kv.set("dftc-sequins", (Number(kv.get("dftc-sequins", 0)) || 0) + out.lipsticks);
  if (out.sobres.length) {
    const k = kv.get<{ sobres?: object[] } | null>("dftc-cartas", null) || {};
    kv.set("dftc-cartas", { ...k, sobres: [...(k.sobres || []), ...out.sobres.map((tipo) => ({ tipo }))] });
  }
  return out;
}
