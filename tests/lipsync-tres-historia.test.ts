import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// js/historia no es un módulo importable (se concatena al compilar), así que se comprueba el código fuente.
describe("historia: lip sync a cuatro con pase directo", () => {
  const src = readFileSync("js/historia/036-finales.js", "utf8");
  const ini = src.indexOf("cuatro(four, pase, edge)");
  const fin = src.indexOf("reto(four, pase, edge)");
  const bloque = src.slice(ini, fin);
  it("título y eyebrow dicen «a tres» cuando Q.length === 3", () => {
    expect(bloque).toContain('Q.length === 3 ? "a tres" : "a cuatro"');
  });
  it("ninguna tarjeta fija «Lip sync a cuatro» a mano", () => {
    expect(bloque).not.toMatch(/finalCard\("💃 Lip sync a cuatro"/);
    expect(bloque).not.toMatch(/eyebrow: "💃 Lip sync a cuatro"/);
  });
});
