// Track record: valor de cada etiqueta y PPE (puntos por episodio)
export const PPE_VALOR: Record<string, number> = { WIN: 5, BWIN: 5, WINNER: 5, TOP2: 4.5, BTOP: 4.5, HIGH: 4, SAFE: 3, LOW: 2, BTM2: 1, BTM3: 1, ELIM: 0 };

export function ppe(labels: string[]): number {
  const v = labels.map((l) => PPE_VALOR[l]).filter((x): x is number => x !== undefined);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 100) / 100 : 0;
}

/**
 * El PPE se enseña sobre 10 (WIN 10, HIGH 8, SAFE 6, LOW 4, BTM 2). Por dentro, y en todo lo guardado (partidas, perfiles
 * y ranking mundial), sigue sobre 5: así las partidas antiguas salen también sobre 10 sin tocar nada.
 */
export const ppeTxt = (v: number | string | null | undefined): string => {
  if (typeof v === "string" && !/^\d/.test(v)) return v; // («–» si aún no hay resultados)
  return ((Number(v) || 0) * 2).toFixed(2);
};
/** ¿Es la final por reto? (el capítulo se llama «Final · Makeover», y en la sala «Gran final · Makeover») */
export const esRetoFinal = (epName?: string): boolean => /^(Gran final|Final) · /.test(epName || "");
/** Lo que pone una casilla: en la final por reto, las que no pasan al lip sync salen como ELIM (no como 3ª/4ª). */
export const casilla = <C extends { t: string; c: string }>(cel: C, epName?: string): C =>
  esRetoFinal(epName) && /^3ª(\/4ª)?$/.test(cel.t) ? { ...cel, t: "ELIM", c: "t-elim" } : cel;
/** Las tablas guardadas ya pintadas (HTML), como las de ahora: el PPE sobre 10 y la final por reto con sus ELIM. */
export const trackSobre10 = (html: string): string => {
  const h = html.replace(/(<td class="ppe">)(\d[\d.]*)(<\/td>)/g, (_, a, v, b) => a + ppeTxt(v) + b);
  return /<small>Final · /.test(h) ? h.replace(/<td class="t-third">3ª(\/4ª)?<\/td>/g, '<td class="t-elim">ELIM</td>') : h;
};

export interface BoardEntry { ppe?: number | null; winsT?: number | null; wins?: number; won?: boolean; score: number; track?: string }

/** Métricas de una entrada del Hall of Fame (las partidas antiguas se leen de la tabla guardada). */
export function storyMetrics(e: BoardEntry): { ppe: number; wins: number } {
  if (e.ppe != null) return { ppe: e.ppe, wins: e.winsT != null ? e.winsT : e.wins || 0 };
  const m = /<tr class="me[^"]*"[\s\S]*?<\/tr>/.exec(e.track || "");
  const row = m ? m[0] : "";
  const p = parseFloat((/<td class="ppe">([\d.]+)<\/td>/.exec(row) || [])[1]) || 0;
  const wins = (row.match(/>WIN</g) || []).length || e.wins || 0;
  return { ppe: p, wins };
}
/** Orden del Hall of Fame: PPE, luego wins, luego corona, luego puntos. */
export function storyRank(a: BoardEntry, b: BoardEntry): number {
  const A = storyMetrics(a), B = storyMetrics(b);
  return B.ppe - A.ppe || B.wins - A.wins || (b.won ? 1 : 0) - (a.won ? 1 : 0) || b.score - a.score;
}
