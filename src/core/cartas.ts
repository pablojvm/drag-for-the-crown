// Cartas coleccionables: con ellas se desbloquean las reinas del modo historia (y del multijugador) y se mejoran.
// Reglas puras (sin guardar nada): rarezas, sobres, niveles y puntos. El estado lo guarda js/cartas.js.
import { TEMPORADAS_ES } from "./reinas";
import { REGULARES, ALLSTARS } from "./temporada";

export type Rareza = "comun" | "rara" | "epica" | "legendaria";
export const RAREZAS: Record<Rareza, { n: string; icon: string; color: string }> = {
  comun: { n: "Común", icon: "🃏", color: "#8a8fa3" },
  rara: { n: "Rara", icon: "✨", color: "#3d8bff" },
  epica: { n: "Épica", icon: "💎", color: "#a23dff" },
  legendaria: { n: "Legendaria", icon: "👑", color: "#f5b700" },
};
export const ORDEN_RAREZA: Rareza[] = ["comun", "rara", "epica", "legendaria"];

/** La temporada normal de una reina (la de su puesto original). */
export function temporadaDe(id: string): string | null {
  const t = REGULARES().find((x) => x.cast.includes(id));
  return t ? t.id : null;
}
/** Puesto en una temporada (1 = ganadora). En una temporada en emisión, el top 4 aún no tiene puesto fijo. */
type Puesto = { puesto: number; de: number; emision: boolean; /** Cómo se escribe: «3º» o «3º/4º» si cayeron a la vez */ texto: string };
function puestoEn(t: { cast: string[]; enEmision?: boolean; empate?: string[][] }, id: string): Puesto {
  const de = t.cast.length, pos = (x: string) => de - t.cast.indexOf(x);
  const juntas = (t.empate || []).find((g) => g.includes(id)) || [id];
  return { puesto: pos(id), de, emision: !!t.enEmision, texto: juntas.map(pos).sort((a, b) => a - b).map((n) => `${n}º`).join("/") };
}
/** Su puesto en su temporada original. */
export function puestoDe(id: string): Puesto | null {
  const t = REGULARES().find((x) => x.cast.includes(id));
  return t ? puestoEn(t, id) : null;
}
/**
 * Rareza según el puesto: la ganadora, legendaria; del 2º al 4º, épica; del resto, la mitad alta rara y la otra
 * mitad común. En emisión, el top 4 es épico hasta que haya ganadora.
 */
function rarezaPorPuesto(p: { puesto: number; de: number; emision: boolean } | null): Rareza {
  if (!p) return "comun";
  if (p.puesto === 1 && !p.emision) return "legendaria";
  if (p.puesto <= 4) return "epica";
  const resto = p.de - 4;
  return p.puesto <= 4 + Math.ceil(resto / 2) ? "rara" : "comun";
}
/** Rareza de su carta normal (por su puesto en su temporada original). */
export const rarezaDe = (id: string): Rareza => rarezaPorPuesto(puestoDe(id));
/** Los All Stars en los que estuvo (tiene carta «versión All Stars»). */
export const allStarsDe = (id: string) => ALLSTARS().filter((t) => t.cast.includes(id)).map((t) => t.id);
/** Su mejor All Stars (el de mejor puesto) y su puesto ahí. */
export function puestoAS(id: string): ({ temporada: string } & Puesto) | null {
  const ps = ALLSTARS().filter((t) => t.cast.includes(id)).map((t) => ({ temporada: t.id, ...puestoEn(t, id) }));
  return ps.sort((a, b) => ORDEN_RAREZA.indexOf(rarezaPorPuesto(b)) - ORDEN_RAREZA.indexOf(rarezaPorPuesto(a)) || a.puesto - b.puesto)[0] || null;
}
/** Rareza de su carta versión All Stars: la misma regla, con su puesto en el All Stars (la ganadora, legendaria). */
export const rarezaAS = (id: string): Rareza => rarezaPorPuesto(puestoAS(id));
/** Rareza de una carta (normal o All Stars). */
/**
 * Si estuvo en más de una temporada normal (The Macarena: T1 y T3), cada una a partir de la segunda es otra carta
 * («versión T3»), con la rareza de su puesto en esa temporada.
 */
export const versionesDe = (id: string) => REGULARES().filter((t) => t.cast.includes(id)).slice(1).map((t) => t.id);
export function rarezaVersion(id: string, temporada: string): Rareza {
  const t = REGULARES().find((x) => x.id === temporada);
  return t && t.cast.includes(id) ? rarezaPorPuesto(puestoEn(t, id)) : rarezaDe(id);
}
export function puestoVersion(id: string, temporada: string) {
  const t = REGULARES().find((x) => x.id === temporada);
  return t && t.cast.includes(id) ? puestoEn(t, id) : null;
}
/** Rareza de una carta: la normal, la versión All Stars o la versión de otra temporada. */
export const rarezaCarta = (id: string, as?: boolean, v?: string): Rareza => (as ? rarezaAS(id) : v ? rarezaVersion(id, v) : rarezaDe(id));

// ------------------------------ Niveles (como Clash Royale) ------------------------------
// La reina entera sube de nivel: al mejorar se gastan copias y rudollars, y suben todas sus estadísticas a la vez.
export const NIVEL_MAX = 10;
/** Copias que se gastan para pasar del nivel N al N+1 (índice 0: del 1 al 2). Las raras necesitan menos. */
export const COPIAS: Record<Rareza, number[]> = {
  comun: [2, 4, 6, 10, 15, 20, 30, 40, 50],
  rara: [1, 2, 4, 6, 10, 15, 20, 25, 30],
  epica: [1, 1, 2, 4, 6, 8, 10, 15, 20],
  legendaria: [1, 1, 1, 2, 3, 4, 6, 8, 10],
};
/** Rudollars de cada mejora (igual para todas las rarezas). */
export const ORO = [50, 100, 250, 500, 1000, 1800, 3000, 5000, 8000];
/** Cuánto suben todas sus estadísticas por cada nivel por encima del 1. */
export const BONO_NIVEL = 0.05;
/** Rudollars por cada copia que llega cuando la carta ya está al máximo. */
export const SOBRANTE: Record<Rareza, number> = { comun: 40, rara: 80, epica: 160, legendaria: 320 };

/** Lo que pide la siguiente mejora (null si ya está al máximo o bloqueada). */
export function siguiente(rareza: Rareza, lv: number): { copias: number; oro: number } | null {
  if (lv <= 0 || lv >= NIVEL_MAX) return null;
  return { copias: COPIAS[rareza][lv - 1], oro: ORO[lv - 1] };
}
/** ¿Se puede mejorar ya? */
export const mejorable = (rareza: Rareza, lv: number, copias: number, oro: number) => { const n = siguiente(rareza, lv); return !!n && copias >= n.copias && oro >= n.oro; };
/** Multiplicador de sus estadísticas a ese nivel (nivel 1: tal cual). */
export const factor = (lv: number) => 1 + BONO_NIVEL * Math.max(0, Math.min(NIVEL_MAX, lv) - 1);
/** Sus estadísticas a ese nivel (todas a la vez, con un decimal). */
export function conNivel<T extends Record<string, number>>(attrs: T, lv: number): T {
  const f = factor(lv);
  if (f === 1) return { ...attrs };
  const out = { ...attrs } as Record<string, number>;
  Object.keys(out).forEach((k) => (out[k] = Math.round(out[k] * f * 10) / 10));
  return out as T;
}
/**
 * Del sistema de antes (copias acumuladas y niveles 1-5): el nivel que tenía se conserva y las copias que llevaba
 * hacia el siguiente siguen ahí.
 */
const COPIAS_ANTES: Record<Rareza, number[]> = { comun: [2, 4, 6, 10], rara: [2, 3, 5, 8], epica: [1, 2, 4, 6], legendaria: [1, 2, 3, 5] };
export function deAntes(rareza: Rareza, total: number): { nivel: number; copias: number } {
  if (total <= 0) return { nivel: 0, copias: 0 };
  let lv = 1, resto = total - 1;
  for (const c of COPIAS_ANTES[rareza]) { if (resto < c) break; resto -= c; lv++; }
  return { nivel: lv, copias: resto };
}

// ------------------------------ Sobres ------------------------------
export type Sobre = "bienvenida" | "plata" | "oro" | "diamante" | "corona" | "gigante";
export const SOBRES: Record<Sobre, { n: string; icon: string; cartas: number; minimo?: Rareza; color: string; color2: string; d: string }> = {
  bienvenida: { n: "Sobre de bienvenida", icon: "🎁", cartas: 6, minimo: "rara", color: "#ff3d9a", color2: "#ffb23d", d: "Seis cartas de la Temporada 1, con una rara o mejor." },
  plata: { n: "Sobre de plata", icon: "🥈", cartas: 3, color: "#9aa4b8", color2: "#e8edf5", d: "Tres cartas." },
  oro: { n: "Sobre de oro", icon: "🥇", cartas: 5, minimo: "rara", color: "#f5b700", color2: "#ffe680", d: "Cinco cartas, con una rara o mejor." },
  diamante: { n: "Sobre de diamante", icon: "💎", cartas: 8, minimo: "epica", color: "#3d8bff", color2: "#a8e4ff", d: "Ocho cartas, con una épica o mejor." },
  corona: { n: "Sobre corona", icon: "👑", cartas: 10, minimo: "legendaria", color: "#a23dff", color2: "#ffd84d", d: "Diez cartas, con una legendaria asegurada." },
  gigante: { n: "Pelucón gigante", icon: "💇", cartas: 15, minimo: "rara", color: "#ff3d9a", color2: "#ff9ad0", d: "Quince cartas, todas de la misma temporada." },
};
/** Orden de valor (para enseñarlos). */
export const ORDEN_SOBRE: Sobre[] = ["plata", "oro", "diamante", "corona", "gigante", "bienvenida"];
/** Horas entre sobres gratis. */
export const GRATIS_H = 8;
export type Origen = "gratis" | "minirreto" | "reto" | "temporada";
/** Qué sobre toca por cada cosa (con su azar, como los cofres). */
const PREMIOS: Record<Origen, [Sobre, number][]> = {
  gratis: [["plata", 0.7], ["oro", 0.25], ["diamante", 0.05]],
  minirreto: [["plata", 1]],
  reto: [["plata", 0.55], ["oro", 0.35], ["diamante", 0.1]],
  temporada: [["diamante", 0.5], ["corona", 0.3], ["gigante", 0.2]],
};
export function premio(origen: Origen, rnd: () => number): Sobre {
  let x = rnd();
  for (const [t, p] of PREMIOS[origen]) { x -= p; if (x < 0) return t; }
  return PREMIOS[origen][PREMIOS[origen].length - 1][0];
}
/** Los sobres de antes (diario, minirreto, reto, temporada) pasan a los tipos nuevos. */
export const sobreDeAntes = (t: string): Sobre => (({ diario: "plata", minirreto: "plata", reto: "oro", temporada: "diamante" }) as Record<string, Sobre>)[t] || (t in SOBRES ? (t as Sobre) : "plata");
/** Probabilidad de cada rareza al sacar una carta. */
export const PROB: Record<Rareza, number> = { comun: 0.6, rara: 0.28, epica: 0.1, legendaria: 0.02 };
/** Con tantos sobres seguidos sin épica, el siguiente la trae seguro. */
export const PIEDAD = 10;

export interface Carta { id: string; rareza: Rareza; as?: boolean; /** Versión de otra temporada normal (p. ej. "es3"). */ v?: string }

/** Una carta que puede salir: una reina, normal o en su versión All Stars. */
interface Entrada { id: string; as?: boolean; v?: string }
/** Las cartas que pueden salir: las de las temporadas abiertas, y las versiones All Stars de los All Stars abiertos. */
export function bolsa(abiertas: string[]): { reinas: string[]; as: Set<string> } {
  const ab = new Set(abiertas);
  const reinas = [...new Set(REGULARES().filter((t) => ab.has(t.id)).flatMap((t) => t.cast))];
  const as = new Set(ALLSTARS().filter((t) => ab.has(t.id)).flatMap((t) => t.cast).filter((q) => reinas.includes(q)));
  return { reinas, as };
}
function sacaRareza(rnd: () => number, minimo?: Rareza): Rareza {
  const desde = minimo ? ORDEN_RAREZA.indexOf(minimo) : 0;
  const ops = ORDEN_RAREZA.slice(desde);
  const tot = ops.reduce((t, r) => t + PROB[r], 0);
  let x = rnd() * tot;
  for (const r of ops) { x -= PROB[r]; if (x < 0) return r; }
  return ops[ops.length - 1];
}

export interface Abrir {
  /** Temporadas abiertas (normales y All Stars). */
  abiertas: string[];
  /** Sobres seguidos sin épica (para la piedad). */
  sinEpica: number;
  /** Solo de estas reinas (el de bienvenida: la Temporada 1). */
  solo?: string[];
  /** Una de estas reinas, asegurada (al abrirse una temporada nueva, para poder jugarla). */
  asegura?: string[];
  rnd: () => number;
}
/** Abre un sobre: las cartas que salen y cómo queda la piedad. */
export function abrirSobre(tipo: Sobre, o: Abrir): { cartas: Carta[]; sinEpica: number; temporada?: string } {
  const def = SOBRES[tipo];
  const B = bolsa(o.abiertas);
  // Cada reina en su temporada original; las que repitieron temporada, también su versión de esa otra (si está abierta)
  const ab = new Set(o.abiertas);
  const todas = (): Entrada[] => [...B.reinas.map((id) => ({ id })), ...B.reinas.flatMap((id) => versionesDe(id).filter((v) => ab.has(v)).map((v) => ({ id, v }))), ...[...B.as].map((id) => ({ id, as: true }))];
  let pool: Entrada[] = o.solo && o.solo.length ? o.solo.map((id) => ({ id })) : todas();
  // Pelucón gigante: todas de una misma temporada (de las abiertas, al azar; si es un All Stars, sus versiones All Stars)
  let temporada: string | undefined;
  if (tipo === "gigante" && !(o.solo && o.solo.length)) {
    const ts = [...REGULARES(), ...ALLSTARS()].filter((t) => o.abiertas.includes(t.id));
    if (ts.length) {
      const t = ts[Math.floor(o.rnd() * ts.length)];
      temporada = t.id;
      pool = t.franchise === "esas" ? t.cast.map((id) => ({ id, as: true })) : t.cast.map((id) => (versionesDe(id).includes(t.id) ? { id, v: t.id } : { id }));
    }
  }
  if (!pool.length) pool = todas().length ? todas() : REGULARES()[0].cast.map((id) => ({ id }));
  const porRareza = (r: Rareza) => pool.filter((e) => rarezaCarta(e.id, e.as, e.v) === r);
  // Si no hay cartas de esa rareza en la bolsa, se baja (o se sube) a la más cercana que haya
  const conRareza = (r: Rareza): Rareza => {
    if (porRareza(r).length) return r;
    const i = ORDEN_RAREZA.indexOf(r);
    for (let d = 1; d < ORDEN_RAREZA.length; d++) for (const j of [i - d, i + d]) if (j >= 0 && j < ORDEN_RAREZA.length && porRareza(ORDEN_RAREZA[j]).length) return ORDEN_RAREZA[j];
    return r;
  };
  const piedad = o.sinEpica + 1 >= PIEDAD && def.cartas > 1;
  const cartas: Carta[] = [];
  for (let i = 0; i < def.cartas; i++) {
    // La primera lleva el mínimo del sobre (o la piedad)
    // (la mayor de las dos garantías: la piedad no rebaja un sobre que ya promete legendaria)
    const minSobre = def.minimo ? ORDEN_RAREZA.indexOf(def.minimo) : -1;
    const min = i === 0 ? (piedad && ORDEN_RAREZA.indexOf("epica") > minSobre ? "epica" : def.minimo) : undefined;
    const r = conRareza(sacaRareza(o.rnd, min));
    const ops = porRareza(r);
    const e = ops[Math.floor(o.rnd() * ops.length)];
    cartas.push({ id: e.id, rareza: rarezaCarta(e.id, e.as, e.v), ...(e.as ? { as: true } : {}), ...(e.v ? { v: e.v } : {}) });
  }
  // Temporada recién abierta: una de sus reinas, asegurada (para poder jugarla)
  if (o.asegura && o.asegura.length) {
    const id = o.asegura[Math.floor(o.rnd() * o.asegura.length)];
    cartas[cartas.length - 1] = { id, rareza: rarezaDe(id) };
  }
  // El orden: de menos a más rara (lo mejor, al final)
  cartas.sort((a, b) => ORDEN_RAREZA.indexOf(a.rareza) - ORDEN_RAREZA.indexOf(b.rareza));
  const buena = cartas.some((c) => c.rareza === "epica" || c.rareza === "legendaria");
  return { cartas, sinEpica: buena ? 0 : o.sinEpica + 1, temporada };
}

/** Las reinas de una temporada (las de su reparto). */
export const repartoDe = (id: string) => TEMPORADAS_ES.find((t) => t.id === id)?.cast || [];
