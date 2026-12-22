import { describe, it, expect } from "vitest";
import { nivel as N } from "../src/core";

const kv = (d: Record<string, unknown> = {}) => ({ d, get: <T,>(k: string, x: T) => (k in d ? (JSON.parse(JSON.stringify(d[k])) as T) : x), set: (k: string, v: unknown) => { d[k] = v; } });

describe("nivel de jugadora", () => {
  it("empieza en el 1 y cada nivel pide un poco más, con tope", () => {
    expect(N.nivelDe(0)).toEqual({ nivel: 1, lleva: 0, pide: 200 });
    expect(N.nivelDe(199).nivel).toBe(1);
    expect(N.nivelDe(200)).toEqual({ nivel: 2, lleva: 0, pide: 250 });
    expect(N.xpPara(500)).toBe(1000);
  });
  it("quien ya jugaba empieza con su nivel y sin premios atrasados", () => {
    const e = N.estado(kv({ "dftc-story-stats": { games: 5, challengeWins: 10, crowns: 2 } }));
    expect(e.nivel).toBeGreaterThan(3);
    expect(e.pendientes).toEqual([]);
  });
  it("al subir hay premio, y se recoge una sola vez", () => {
    const k = kv({ "dftc-closet": { money: 100, owned: { x: 1 } }, "dftc-sequins": 5, "dftc-cartas": { v: 2, sobres: [{ tipo: "oro" }], niveles: { a: 1 } } });
    expect(N.ganar(k, 100).sube).toBe(0);
    expect(N.ganar(k, 400).sube).toBe(3);
    expect(N.estado(k).pendientes).toEqual([2, 3]);
    const r = N.recoger(k, () => 0);
    expect(r).toEqual({ rudollars: 520 + 580, lipsticks: 80 + 90, sobres: ["plata"] });
    expect(k.d["dftc-closet"]).toEqual({ money: 1200, owned: { x: 1 } });
    expect(k.d["dftc-sequins"]).toBe(175);
    expect(k.d["dftc-cartas"]).toEqual({ v: 2, sobres: [{ tipo: "oro" }, { tipo: "plata" }], niveles: { a: 1 } });
    expect(N.recoger(k).rudollars).toBe(0);
    expect(N.estado(k).nivel).toBe(3);
  });
});
