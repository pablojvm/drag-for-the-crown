import { describe, it, expect } from "vitest";
import { llamadaJurado } from "../src/core/llamada";

const g = (...n: string[]) => n.map((nombre) => ({ nombre, keys: [nombre.toLowerCase()] }));
describe("la llamada del jurado", () => {
  it("nombra a las salvadas de una en una y las manda fuera", () => {
    const L = llamadaJurado({ salvadas: g("Inti", "Pupi"), juzgadas: g("Carmen", "Sharonne"), llamaSalvadas: true });
    expect(L.map((x) => x.t)).toEqual(["Reinas, cuando diga vuestro nombre, dais un paso al frente.", "Inti.", "Pupi.", "Estáis salvadas, podéis abandonar el escenario.", "Las demás, sois las mejores y las peores del programa de hoy."]);
    expect(L.filter((x) => x.keys).map((x) => x.keys)).toEqual([["inti"], ["pupi"]]);
  });
  it("o nombra a las mejores y las peores, y las demás se van", () => {
    const L = llamadaJurado({ salvadas: g("Inti"), juzgadas: g("Carmen", "Sharonne"), llamaSalvadas: false }).map((x) => x.t);
    expect(L.slice(1)).toEqual(["Carmen.", "Sharonne.", "Sois las mejores y las peores del programa de hoy.", "Las demás, estáis salvadas, podéis abandonar el escenario."]);
  });
  it("sin salvadas no nombra a nadie, y en All Winners no hay peores", () => {
    const L = llamadaJurado({ salvadas: [], juzgadas: g("Inti", "Pupi"), llamaSalvadas: true, quedan: 6 });
    expect(L.some((x) => x.keys)).toBe(false);
    expect(L.map((x) => x.t).join(" ")).toContain("todas recibís la valoración");
    expect(llamadaJurado({ salvadas: g("Inti"), juzgadas: g("Pupi"), llamaSalvadas: false, winners: true }).map((x) => x.t).join(" ")).not.toContain("peores");
  });
});
