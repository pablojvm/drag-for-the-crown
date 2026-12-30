import { describe, it, expect } from "vitest";
import { GEMELOS, gemeloDe, separaGemelos } from "../src/core/gemelos";

describe("maxirretos que se juegan igual", () => {
  it("el segundo de cada par se va al final, sin perder ninguno", () => {
    const o = ["diseno", "branding", "ball", "rusical", "roast", "publicidad", "equipos", "impro"];
    const s = separaGemelos(o);
    expect(s).toEqual(["diseno", "branding", "rusical", "roast", "impro", "ball", "publicidad", "equipos"]);
    expect(s.slice().sort()).toEqual(o.slice().sort());
  });
  it("sabe si ya ha salido su gemelo", () => {
    GEMELOS.forEach(([a, b]) => { expect(gemeloDe(a, [b])).toBe(true); expect(gemeloDe(b, [a])).toBe(true); expect(gemeloDe(a, [a])).toBe(false); });
  });
});
