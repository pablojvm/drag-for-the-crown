// La llamada de Supremme antes de las críticas: nombra a un grupo, reina a reina, y cada una da un paso al frente.
// Unas semanas nombra a las salvadas y otras a las mejores y las peores. Lo usan la historia y el multijugador.
/** Lo que se nombra de una vez: una reina, o una pareja en el All Stars en parejas. */
export interface Llamada { nombre: string; keys: string[] }
/** Frase de Supremme; con `keys`, las reinas que dan el paso al frente. */
export interface FraseLlamada { t: string; keys?: string[] }

export function llamadaJurado(o: {
  salvadas: Llamada[]; juzgadas: Llamada[];
  /** Nombrar a las salvadas (si no, a las mejores y las peores). */
  llamaSalvadas: boolean;
  /** Primera semana sin salvadas: cuántas quedan. */
  quedan?: number;
  /** All Winners: nunca se habla de «las peores». */
  winners?: boolean; parejas?: boolean; torneo?: boolean;
}): FraseLlamada[] {
  const out: FraseLlamada[] = o.torneo ? [{ t: "Reinas, el torneo ha terminado." }] : [];
  const arriba = o.winners ? "esta semana recibís las críticas del jurado." : `sois las mejores y las peores${o.parejas ? " parejas" : ""} del programa de hoy.`;
  // Sin salvadas no se llama a nadie: hablan de todas
  if (!o.salvadas.length || !o.juzgadas.length) {
    if (o.quedan) out.push({ t: `Quedáis ${o.quedan}: a partir de ahora ya no hay salvadas.` });
    return [...out, { t: "Reinas, esta semana todas recibís la valoración del jurado." }];
  }
  const L = o.llamaSalvadas ? o.salvadas : o.juzgadas, una = L.length === 1 && L[0].keys.length === 1;
  out.push({ t: "Reinas, cuando diga vuestro nombre, dais un paso al frente." });
  L.forEach((x) => out.push({ t: `${x.nombre}.`, keys: x.keys }));
  if (o.llamaSalvadas) out.push({ t: una ? "Estás salvada, puedes abandonar el escenario." : "Estáis salvadas, podéis abandonar el escenario." }, { t: `Las demás, ${arriba}` });
  else out.push({ t: arriba.replace(/^./, (c) => c.toUpperCase()) }, { t: "Las demás, estáis salvadas, podéis abandonar el escenario." });
  return out;
}
