import { describe, it, expect } from "vitest";
import { LOGROS, CATS_LOGRO, logrosDePartida, progresoLogros, revisaLogros } from "../src/core/logros";

const kv = (d: Record<string, unknown> = {}) => ({ d, get: <T,>(k: string, x: T) => (k in d ? (JSON.parse(JSON.stringify(d[k])) as T) : x), set: (k: string, v: unknown) => { d[k] = v; } });
const fila = (...t: string[]) => ({ rows: [{ key: "me", me: true, cells: t.map((x) => ({ t: x })) }] });

describe("logros", () => {
  it("no hay repetidos y todos tienen tema y premio", () => {
    expect(new Set(LOGROS.map((l) => l.id)).size).toBe(LOGROS.length);
    LOGROS.forEach((l) => { expect(CATS_LOGRO[l.cat], l.id).toBeTruthy(); expect(l.reward).toBeGreaterThan(0); });
    Object.keys(progresoLogros(kv())).forEach((id) => expect(LOGROS.some((l) => l.id === id), id).toBe(true));
  });
  it("con la partida vacía no se consigue nada", () => expect(revisaLogros(kv())).toEqual([]));
  it("los de una temporada salen de su track record", () => {
    expect(logrosDePartida({ won: true, winsT: 0, ppe: 2.4, place: 1, trackData: fila("BTM2", "SAFE", "BTM2", "BTM3", "LOW", "GANADORA") }).sort()).toEqual(["discreta", "fenix"]);
    expect(logrosDePartida({ won: false, winsT: 0, ppe: 0, place: 12, trackData: fila("ELIM", "", "") })).toEqual(["primera-fuera"]);
    expect(logrosDePartida({ won: false, winsT: 0, ppe: 3, place: "2º", trackData: fila("SAFE", "SAFE", "SAFE", "SAFE", "RUNNER-UP") }).sort()).toEqual(["casi", "safe"]);
    expect(logrosDePartida({ queen: "perfil-paca", won: true, winsT: 5, ppe: 4.8, trackData: fila("WIN", "WIN", "WIN", "WIN", "WIN", "GANADORA") }).sort()).toEqual(["dominio", "drag-corona", "redonda"]);
  });
  it("los de juntar se dan una vez, con su dinero", () => {
    const k = kv({ "dftc-story-stats": { games: 12, crowns: 5, challengeWins: 9 }, "dftc-closet": { money: 10, owned: {} } });
    expect(progresoLogros(k)["retos-10"]).toEqual([9, 10]);
    const ls = revisaLogros(k).map((l) => l.id);
    expect(ls).toEqual(expect.arrayContaining(["temporadas-10", "coronas-5"]));
    expect(ls).not.toContain("retos-10");
    expect((k.d["dftc-closet"] as { money: number }).money).toBeGreaterThan(600);
    expect(revisaLogros(k).filter((l) => ls.includes(l.id))).toEqual([]);
  });
});
