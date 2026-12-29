// Temporadas y repartos: qué temporadas hay, cuándo se abre cada una y quién sale en las especiales.
import { TEMPORADAS_ES, REINAS_ES, type Temporada } from "./reinas";

// ---------- Temporadas y reparto ----------
/** Temporadas normales y All Stars jugables (en el orden en que se desbloquean). */
export const REGULARES = () => TEMPORADAS_ES.filter((t) => t.franchise === "es");
export const ALLSTARS = () => TEMPORADAS_ES.filter((t) => t.franchise === "esas" && t.cast.length);
/** ¿Está abierta una temporada en el modo historia? Se abren ganando: la 2 ganando la 1, el All Stars 1 ganando la 3...
 * Misma regla en la versión clásica y en el motor nuevo. `wins` son las temporadas que has ganado. */
export function desbloqueo(id: string, wins: string[]): { ok: boolean; why?: string } {
  const reg = REGULARES();
  const nombre = (x: string) => TEMPORADAS_ES.find((t) => t.id === x)?.name || x;
  const i = reg.findIndex((t) => t.id === id);
  if (i === 0) return { ok: true };
  if (i > 0) return wins.includes(reg[i - 1].id) ? { ok: true } : { ok: false, why: `Gana la ${nombre(reg[i - 1].id)}` };
  const need = ({ esas1: ["es3"], esas2: ["es5"] } as Record<string, string[]>)[id];
  if (need) return need.every((x) => wins.includes(x)) ? { ok: true } : { ok: false, why: `Gana la ${nombre(need[0])}` };
  if (id === "escustom") return reg.every((t) => wins.includes(t.id)) ? { ok: true } : { ok: false, why: "Gana todas las temporadas" };
  // All Winners, la última: hay que haber ganado todas las anteriores (las normales, los All Stars y los especiales)
  if (id === "esaw") {
    const antes = [...reg.map((t) => t.id), ...ALLSTARS().map((t) => t.id), "escustom", "esbr", "espj"];
    const falta = antes.find((x) => !wins.includes(x));
    const especial: Record<string, string> = { escustom: "All Stars a tu gusto", esbr: "All Stars por brackets", espj: "All Stars en parejas" };
    return falta ? { ok: false, why: `Gana todas las anteriores (te falta ${especial[falta] || nombre(falta)})` } : { ok: true };
  }
  // All Stars por brackets: se abre ganando un All Stars
  if (id === BRACKETS_ID) return wins.some((w) => /^esas/.test(w) || w === "escustom") ? { ok: true } : { ok: false, why: "Gana un All Stars" };
  // All Stars en parejas: igual, se abre ganando un All Stars
  if (id === PAREJAS_ID) return wins.some((w) => /^esas/.test(w) || w === "escustom") ? { ok: true } : { ok: false, why: "Gana un All Stars" };
  return { ok: true };
}
/** All Winners: las ganadoras de las temporadas ya emitidas (si una repite, entra su finalista). */
export function allWinnersCast(): string[] {
  const used = new Set<string>();
  TEMPORADAS_ES.filter((t) => !t.enEmision && t.cast.length > 1).forEach((t) => {
    const w = t.cast[t.cast.length - 1], r = t.cast[t.cast.length - 2];
    const id = !used.has(w) ? w : !used.has(r) ? r : null;
    if (id) used.add(id);
  });
  return [...used];
}
/** All Stars por brackets (como el All Stars 10 y 11): reinas sin corona de todas las temporadas, en tres grupos. */
export const BRACKETS_ID = "esbr";
/** All Stars en parejas (como el primer All Stars de Estados Unidos): seis parejas; la que pierde el lip sync se va entera. */
export const PAREJAS_ID = "espj";
/** Puntos de cada resultado en la fase de grupos (como en el programa). */
export { BRACKET_PTS } from "./alianzas";
export function bracketsCast(): string[] {
  const reg = TEMPORADAS_ES.filter((t) => t.franchise === "es" && !t.enEmision && t.cast.length > 6);
  const ganadoras = new Set(TEMPORADAS_ES.filter((t) => !t.enEmision && t.cast.length > 1).map((t) => t.cast[t.cast.length - 1]));
  const out: string[] = [];
  const max = Math.max(...reg.map((t) => t.cast.length));
  for (let back = 2; back <= max && out.length < 18; back++) reg.forEach((t) => { const id = t.cast[t.cast.length - back]; if (id && !ganadoras.has(id) && !out.includes(id) && REINAS_ES[id] && out.length < 18) out.push(id); });
  return out.slice(0, out.length - (out.length % 3));
}
/** All Stars a tu gusto: tú eliges el reparto (de 8 a 12 reinas de todas las temporadas). */
export const CUSTOM = { id: "escustom", min: 8, max: 12 };
/** Reinas que se pueden elegir para el All Stars a tu gusto (todas las que han pasado por una temporada). */
export const customPool = () => [...new Set(TEMPORADAS_ES.flatMap((t) => t.cast))].filter((id) => REINAS_ES[id]);
export function seasonById(id: string): Temporada | null {
  if (id === "esaw") return { franchise: "esaw", id, name: "All Winners", year: 2026, cast: allWinnersCast() };
  if (id === CUSTOM.id) return { franchise: "esas", id, name: "All Stars a tu gusto", year: 2026, cast: customPool() };
  if (id === BRACKETS_ID) return { franchise: "esas", id, name: "All Stars por brackets", year: 2026, cast: bracketsCast() };
  return TEMPORADAS_ES.find((t) => t.id === id) || null;
}

/** Con qué probabilidad el talent show abre la temporada (lo decidió Pablo, #43). Si no sale, esa temporada no lo tiene. */
export const TALENTO_ABRE = 0.6;
