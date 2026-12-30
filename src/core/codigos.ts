// Abreviaturas de las temporadas (T1, AS2, AW...): la insignia con las letras de cada una (public/images/codigos).
import { TEMPORADAS_ES } from "./reinas";
const ESPECIALES: Record<string, string> = { esaw: "AW", escustom: "AS+", esbr: "ASB", espj: "ASP" };
/** Las que tienen insignia propia; el resto sale con sus letras. */
export const CON_INSIGNIA = ["es1", "es2", "es3", "es4", "es5", "es6", "es7", "esas1", "esas2", "esaw", "escustom", "esbr", "espj"];
export function codigoT(id: string): string {
  const m = /^es(as)?(\d+)$/.exec(id);
  return m ? `${m[1] ? "AS" : "T"}${m[2]}` : ESPECIALES[id] || "AS";
}
/** La insignia en HTML. `cls`: "grande" (esquina de una tarjeta) o vacío (dentro de un texto o un botón). */
export function codigoHTML(id: string, cls = ""): string {
  const c = codigoT(id);
  return CON_INSIGNIA.includes(id) ? `<img class="cod ${cls}" src="./images/codigos/${id}.webp" alt="${c}" width="40" height="40">` : `<span class="cod cod-t ${cls}">${c}</span>`;
}
const NOMBRES: Record<string, string> = { "All Winners": "esaw", "All Stars a tu gusto": "escustom", "All Stars por brackets": "esbr", "All Stars en parejas": "espj" };
/** De «Temporada 3» a su id (donde solo se guarda el nombre). */
export const idDeNombre = (n: string): string | null => TEMPORADAS_ES.find((t) => t.name === n)?.id || NOMBRES[n] || null;
