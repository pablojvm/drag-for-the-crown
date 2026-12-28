import { describe, it, expect } from "vitest";
import { TEMPORADAS_ES } from "../src/core/reinas";
import { puestoDe } from "../src/core/cartas";

// #11: el reparto va en orden de expulsión
describe("reparto de la Temporada 3", () => {
  it("Pink Chadora y Pakita se van antes que Bestiah, y Bestiah antes que Clover Bish", () => {
    const c = TEMPORADAS_ES.find((t) => t.id === "es3")!.cast;
    const i = (id: string) => c.indexOf(id);
    expect(i("pink-chadora")).toBeLessThan(i("pakita"));
    expect(i("pakita")).toBeLessThan(i("bestiah"));
    expect(i("bestiah")).toBeLessThan(i("clover-bish"));
    expect(new Set(c).size).toBe(13);
  });
});

// #27: cayeron en la misma gala y comparten puesto
describe("reparto de la Temporada 6", () => {
  it("Kim Miller y Buba Anorex comparten el 3º/4º; las demás tienen el suyo", () => {
    expect(puestoDe("kim-miller")!.texto).toBe("3º/4º");
    expect(puestoDe("buba-anorex")!.texto).toBe("3º/4º");
    expect(puestoDe("alma-desoul")!.texto).toBe("2º");
    expect(puestoDe("sorny")!.texto).toBe("1º");
  });
});
