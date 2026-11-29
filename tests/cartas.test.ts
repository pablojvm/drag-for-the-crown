import { describe, it, expect } from "vitest";
import { rarezaDe, nivel, cartasPara, puntos, abrirSobre, bolsa, allStarsDe, COPIAS, PIEDAD, type Rareza } from "../src/core/cartas";
import { REGULARES } from "../src/core/temporada";
import { makeRng } from "../src/core";

describe("cartas coleccionables", () => {
  it("rareza según el puesto en su temporada original", () => {
    for (const t of REGULARES()) {
      const r = t.cast.map(rarezaDe);
      const n = t.cast.length;
      if (!t.enEmision) expect(r[n - 1]).toBe("legendaria");
      else expect(r[n - 1]).toBe("epica"); // en emisión, aún sin ganadora
      expect(r.slice(n - 4, n - 1).every((x) => x === "epica")).toBe(true);
      expect(r.filter((x) => x === "rara").length).toBe(Math.ceil((n - 4) / 2));
      expect(r[0]).toBe("comun");
    }
  });
  it("las de un All Stars tienen además su versión All Stars", () => {
    expect(REGULARES().flatMap((t) => t.cast).filter((q) => allStarsDe(q).length).length).toBeGreaterThan(10);
  });
  it("niveles: la primera carta desbloquea y las copias suben de nivel hasta el 5", () => {
    for (const r of ["comun", "rara", "epica", "legendaria"] as Rareza[]) {
      expect(nivel(r, 0).nivel).toBe(0);
      expect(nivel(r, 1).nivel).toBe(1);
      for (let lv = 1; lv <= 5; lv++) expect(nivel(r, cartasPara(r, lv)).nivel).toBe(lv);
      expect(nivel(r, cartasPara(r, 5) + 30).max).toBe(true);
      expect(nivel(r, cartasPara(r, 2) - 1).nivel).toBe(1);
    }
    expect(cartasPara("comun", 5)).toBe(1 + COPIAS.comun.reduce((a, b) => a + b, 0));
    expect(puntos(5, false)).toBe(4);
    expect(puntos(5, true)).toBe(5);
    expect(puntos(0, true)).toBe(0);
  });
  it("solo salen reinas de temporadas abiertas, y la versión All Stars solo con ese All Stars abierto", () => {
    const rnd = makeRng(3);
    const t1 = REGULARES()[0].cast;
    for (let i = 0; i < 50; i++) {
      const { cartas } = abrirSobre("diario", { abiertas: ["es1"], sinEpica: 0, rnd });
      cartas.forEach((c) => { expect(t1).toContain(c.id); expect(c.as).toBeFalsy(); });
    }
    expect(bolsa(["es1", "es2", "es3", "esas1"]).as.size).toBeGreaterThan(0);
  });
  it("los mínimos: bienvenida con rara o mejor, temporada con épica o mejor, y piedad tras muchos sobres", () => {
    const rnd = makeRng(9);
    const ab = ["es1", "es2", "es3", "es4", "es5"];
    for (let i = 0; i < 40; i++) {
      const b = abrirSobre("bienvenida", { abiertas: ["es1"], sinEpica: 0, solo: REGULARES()[0].cast, rnd });
      expect(b.cartas).toHaveLength(6);
      expect(b.cartas.some((c) => c.rareza !== "comun")).toBe(true);
      const t = abrirSobre("temporada", { abiertas: ab, sinEpica: 0, rnd });
      expect(t.cartas.some((c) => c.rareza === "epica" || c.rareza === "legendaria")).toBe(true);
      const p = abrirSobre("diario", { abiertas: ab, sinEpica: PIEDAD - 1, rnd });
      expect(p.cartas.some((c) => c.rareza === "epica" || c.rareza === "legendaria")).toBe(true);
      expect(p.sinEpica).toBe(0);
    }
  });
  it("al abrirse una temporada, una de sus reinas va asegurada", () => {
    const rnd = makeRng(5);
    const t2 = REGULARES()[1].cast;
    for (let i = 0; i < 20; i++) {
      const { cartas } = abrirSobre("temporada", { abiertas: ["es1", "es2"], sinEpica: 0, asegura: t2, rnd });
      expect(cartas.some((c) => t2.includes(c.id))).toBe(true);
    }
  });
});
