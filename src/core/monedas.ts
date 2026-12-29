// Monedas del juego y mejoras de las reinas.
// Rudollars: la moneda del modo normal (historia): armario, tienda, taller, logros y mejoras de reina.
//   Se guardan en "dftc-closet" (campo money), como antes los euros.
// Lipsticks: la moneda del multijugador (su armario aparte). Se guardan en "dftc-sequins", donde iban las lentejuelas.

export const MONEDA = {
  normal: { n: "rudollars", uno: "rudollar", ic: "💵" },
  mp: { n: "lipsticks", uno: "lipstick", ic: "💄" },
} as const;
export type Modo = keyof typeof MONEDA;

/** «1.200 rudollars» / «1 lipstick». */
export function cantidad(n: number, modo: Modo = "normal") {
  const v = Math.round(n);
  const m = MONEDA[modo];
  return `${v.toLocaleString("es-ES")} ${Math.abs(v) === 1 ? m.uno : m.n}`;
}

