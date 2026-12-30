// Maxirretos que se juegan igual (la misma mecánica con otro nombre): mejor no hacer los dos en la misma temporada.
export const GEMELOS: [string, string][] = [["publicidad", "branding"], ["diseno", "ball"], ["rusical", "equipos"]];
/** ¿Ya ha salido uno que se juega igual que este? */
export const gemeloDe = (tipo: string, hechos: Iterable<string>): boolean => {
  const H = new Set(hechos);
  return GEMELOS.some(([a, b]) => (tipo === a && H.has(b)) || (tipo === b && H.has(a)));
};
/** Orden de la temporada con el segundo de cada par al final, donde solo se llega si hacen falta más semanas. */
export function separaGemelos(orden: string[]): string[] {
  const ya: string[] = [], luego: string[] = [];
  orden.forEach((t) => (gemeloDe(t, ya) ? luego : ya).push(t));
  return [...ya, ...luego];
}
