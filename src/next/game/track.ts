// Track record que guardan las temporadas ya jugadas en el Hall of Fame (orden, puestos, etiquetas y colores).

export interface TrackCell { t: string; c: string }
export interface TrackRow { key: string; img: string; name: string; me: boolean; out: boolean; place: string; cells: TrackCell[]; extra?: string; ppe: string; /** Color de su grupo (bracket o pareja), para la casilla del nombre. */ grp?: string }
export interface TrackSnap { eps: number; epNames: string[]; extra?: "⭐" | "❤️"; rows: TrackRow[] }
