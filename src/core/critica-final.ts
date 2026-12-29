// Las valoraciones de la final por reto: siempre en positivo. A cada finalista le hablan del reto, de la pasarela y de su
// camino en la temporada (según su track record). Lo usan la historia y el multijugador.
import { JURADO, bancoReto } from "./textos";
import type { Habla } from "./criticas";

/** Lo que se dice de su camino. {w}: retos ganados; {b}: veces en el bottom; {h}: veces entre las mejores. */
export const TRAYECTORIA: Record<"dominio" | "remontada" | "ganadora" | "limpia" | "alta" | "constante", [Habla, string][]> = {
  dominio: [["host", "{yo}, {w} retos ganados. Eso no es suerte, eso es una temporada."], ["ambrossi", "{w} victorias, {yo}. Has puesto el listón y las demás han ido detrás."]],
  remontada: [["judge", "{b} veces en el bottom, {yo}, y aquí estás. Cada vez que te han dado por perdida has vuelto mejor."], ["calvo", "{yo}, has bailado por tu vida más de una vez y sigues de pie. Eso también es ser una estrella."]],
  ganadora: [["host", "{yo}, has ganado cuando había que ganar y no te has escondido nunca. Qué camino."], ["ambrossi", "Me acuerdo de la que entró por esa puerta, {yo}. La que tengo delante es otra, y es enorme."]],
  limpia: [["judge", "Ni una sola vez en el bottom, {yo}. ¿Tú sabes lo difícil que es eso?"], ["host", "{yo}, llegas a la final sin haber pisado el bottom. Eso lo pueden decir muy pocas."]],
  alta: [["calvo", "{yo}, {h} semanas entre las mejores. Has sido un gusto cada noche."], ["judge", "Semana tras semana has estado arriba, {yo}. Eso es oficio."]],
  constante: [["host", "Has crecido poco a poco, {yo}, sin hacer ruido. Y el ruido lo haces ahora."], ["ambrossi", "{yo}, llegaste callada y te vas a ir de aquí con la gente gritando tu nombre."]],
};
export const APERTURA_FINAL: [Habla, string][] = [
  ["host", "Reinas, hoy no hay malas críticas. Quien llega a esta final ya lo ha hecho bien."],
  ["host", "Así que escuchad, porque esto os lo habéis ganado."],
];
export function tipoTrayectoria(labels: string[]): { k: keyof typeof TRAYECTORIA; w: number; b: number; h: number } {
  const n = (re: RegExp) => labels.filter((l) => re.test(l)).length;
  const w = n(/^B?WIN$/), b = n(/^BTM/), h = w + n(/^(HIGH|TOP2|BTOP)$/);
  return { k: w >= 3 ? "dominio" : b >= 2 ? "remontada" : w ? (b ? "ganadora" : "limpia") : !b ? "limpia" : h >= 3 ? "alta" : "constante", w, b, h };
}
/** Valoraciones de una finalista. `usadas` evita repetir frase entre las de la misma noche. */
export function criticaFinal(o: { nombre: string; tipo: string; labels: string[]; pasarela: boolean; primera: boolean; usadas: Set<string>; rnd?: () => number }): [Habla, string][] {
  const rnd = o.rnd || Math.random;
  const elige = <T,>(L: readonly T[], txt: (x: T) => string): T => {
    const libres = L.filter((x) => !o.usadas.has(txt(x))), D = libres.length ? libres : L, x = D[Math.floor(rnd() * D.length)];
    o.usadas.add(txt(x));
    return x;
  };
  // Si ya se han dicho todas las buenas de este reto, valen las generales
  const propias = bancoReto(o.tipo).top, reto = propias.every((x) => o.usadas.has(x)) ? bancoReto("general").top : propias;
  const T = tipoTrayectoria(o.labels);
  const pon = (t: string) => t.replace(/\{yo\}/g, o.nombre).replace(/\{w\}/g, String(T.w)).replace(/\{b\}/g, String(T.b)).replace(/\{h\}/g, String(T.h)).replace(/^./, (c) => c.toUpperCase());
  const out: [Habla, string][] = [["host", `${o.primera ? "Hablamos" : "Ahora hablamos"} con ${o.nombre}.`], ["host", pon(elige(reto, (x) => x))]];
  if (o.pasarela) out.push(["judge", pon(elige(JURADO.pasarela.top as string[], (x) => x).replace(/^(y |por cierto, )/i, ""))]);
  const [k, t] = elige(TRAYECTORIA[T.k], (x) => x[1]);
  out.push([k, pon(t)]);
  return out;
}
/** La decisión: quién gana el último reto, quién pasa al lip sync por la corona y quién se queda aquí. */
export function decisionFinal(o: { ganadora: string; pasan: string[]; pase: string | null; fuera: string[] }): [Habla, string][] {
  const otra = o.pasan.find((x) => x !== o.ganadora);
  const lista = (L: string[]) => L.join(", ").replace(/, ([^,]*)$/, " y $1");
  return [
    ["host", "Reinas, el jurado ha tomado una decisión."],
    ["host", `La ganadora del último reto de la temporada es... ¡${o.ganadora}!`],
    ...(otra ? [["host", o.pase === otra ? `${otra} ya tenía su sitio en el último lip sync: se ganó el pase directo.` : o.pase === o.ganadora ? `${o.ganadora} ya tenía el pase directo. Así que la otra plaza es para... ¡${otra}!` : `Y la otra reina que se jugará la corona es... ¡${otra}!`] as [Habla, string]] : []),
    ...(o.fuera.length ? [["host", o.fuera.length > 1 ? `${lista(o.fuera)}: habéis hecho una temporada enorme, pero vuestro camino acaba aquí. Sashay away.` : `${o.fuera[0]}: has hecho una temporada enorme, pero tu camino acaba aquí. Sashay away.`] as [Habla, string]] : []),
    ["host", `${lista(o.pasan)}: preparaos. Os jugáis la corona en un lip sync.`],
  ];
}
