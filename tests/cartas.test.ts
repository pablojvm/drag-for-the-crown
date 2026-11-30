import { describe, it, expect } from "vitest";
import { versionesDe, rarezaVersion, rarezaAS, puestoAS, rarezaDe, siguiente, mejorable, conNivel, factor, deAntes, NIVEL_MAX, ORO, abrirSobre, bolsa, allStarsDe, premio, sobreDeAntes, SOBRES, COPIAS, PIEDAD, type Rareza, type Sobre } from "../src/core/cartas";
import { REGULARES, ALLSTARS } from "../src/core/temporada";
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
  it("la versión All Stars es otra carta, con la rareza de su puesto en el All Stars (la ganadora, legendaria)", () => {
    for (const t of ALLSTARS()) {
      const n = t.cast.length;
      if (!t.enEmision) { const w = t.cast[n - 1]; expect(puestoAS(w)!.puesto).toBe(1); expect(rarezaAS(w)).toBe("legendaria"); }
      expect(t.cast.slice(n - 4, n - 1).every((q) => ["epica", "legendaria"].includes(rarezaAS(q)))).toBe(true);
    }
    const rnd = makeRng(4);
    let as = 0;
    for (let i = 0; i < 60; i++) abrirSobre("diamante", { abiertas: ["es1", "es2", "es3", "esas1"], sinEpica: 0, rnd }).cartas.forEach((c) => { if (c.as) { as++; expect(c.rareza).toBe(rarezaAS(c.id)); } });
    expect(as).toBeGreaterThan(0);
  });
  it("si repite temporada normal (The Macarena, T1 y T3), la de la otra temporada es otra carta con su rareza", () => {
    expect(versionesDe("the-macarena")).toEqual(["es3"]);
    expect(versionesDe("inti")).toEqual([]);
    const rnd = makeRng(8);
    let v = 0;
    for (let i = 0; i < 80; i++) abrirSobre("gigante", { abiertas: ["es1", "es2", "es3"], sinEpica: 0, rnd }).cartas.forEach((c) => { if (c.v) { v++; expect(c.v).toBe("es3"); expect(c.rareza).toBe(rarezaVersion(c.id, "es3")); } });
    expect(v).toBeGreaterThan(0);
  });
  it("las de un All Stars tienen además su versión All Stars", () => {
    expect(REGULARES().flatMap((t) => t.cast).filter((q) => allStarsDe(q).length).length).toBeGreaterThan(10);
  });
  it("niveles como Clash Royale: se mejora la reina entera gastando copias y rudollars, y suben todas sus estadísticas", () => {
    for (const r of ["comun", "rara", "epica", "legendaria"] as Rareza[]) {
      expect(siguiente(r, 0)).toBeNull();
      expect(siguiente(r, NIVEL_MAX)).toBeNull();
      expect(siguiente(r, 1)).toEqual({ copias: COPIAS[r][0], oro: ORO[0] });
      expect(mejorable(r, 1, COPIAS[r][0], ORO[0])).toBe(true);
      expect(mejorable(r, 1, COPIAS[r][0] - 1, 99999)).toBe(false);
      expect(mejorable(r, 1, 999, ORO[0] - 1)).toBe(false);
    }
    // Las raras piden menos copias
    expect(COPIAS.legendaria.reduce((a, b) => a + b, 0)).toBeLessThan(COPIAS.comun.reduce((a, b) => a + b, 0));
    expect(factor(1)).toBe(1);
    const a = conNivel({ baile: 8, canto: 4 }, 5);
    expect(a.baile).toBeGreaterThan(8);
    expect(a.canto).toBeGreaterThan(4);
    expect(conNivel({ baile: 8 }, 1).baile).toBe(8);
    // Del sistema de antes: se conserva el nivel y las copias sueltas
    expect(deAntes("comun", 0)).toEqual({ nivel: 0, copias: 0 });
    expect(deAntes("comun", 1)).toEqual({ nivel: 1, copias: 0 });
    expect(deAntes("comun", 4)).toEqual({ nivel: 2, copias: 1 });
  });
  it("solo salen reinas de temporadas abiertas, y la versión All Stars solo con ese All Stars abierto", () => {
    const rnd = makeRng(3);
    const t1 = REGULARES()[0].cast;
    for (let i = 0; i < 50; i++) {
      const { cartas } = abrirSobre("plata", { abiertas: ["es1"], sinEpica: 0, rnd });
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
      const t = abrirSobre("diamante", { abiertas: ab, sinEpica: 0, rnd });
      expect(t.cartas.some((c) => c.rareza === "epica" || c.rareza === "legendaria")).toBe(true);
      const p = abrirSobre("plata", { abiertas: ab, sinEpica: PIEDAD - 1, rnd });
      expect(p.cartas.some((c) => c.rareza === "epica" || c.rareza === "legendaria")).toBe(true);
      expect(p.sinEpica).toBe(0);
    }
  });
  it("tipos de sobre: cuántas cartas y su mínimo asegurado; el pelucón gigante, todo de una temporada", () => {
    const rnd = makeRng(11);
    const ab = ["es1", "es2", "es3", "es4", "es5"];
    const rank = ["comun", "rara", "epica", "legendaria"];
    for (const t of ["plata", "oro", "diamante", "corona", "gigante"] as Sobre[]) for (let i = 0; i < 20; i++) {
      const r = abrirSobre(t, { abiertas: ab, sinEpica: 0, rnd });
      expect(r.cartas).toHaveLength(SOBRES[t].cartas);
      const min = SOBRES[t].minimo;
      if (min) expect(r.cartas.some((c) => rank.indexOf(c.rareza) >= rank.indexOf(min))).toBe(true);
      if (t === "gigante") { const T = REGULARES().find((x) => x.id === r.temporada)!; r.cartas.forEach((c) => expect(T.cast).toContain(c.id)); }
    }
    const seen = new Set(Array.from({ length: 200 }, () => premio("reto", rnd)));
    expect([...seen].sort()).toEqual(["diamante", "oro", "plata"]);
    expect(premio("minirreto", rnd)).toBe("plata");
    expect(sobreDeAntes("diario")).toBe("plata");
    expect(sobreDeAntes("temporada")).toBe("diamante");
  });
  it("al abrirse una temporada, una de sus reinas va asegurada", () => {
    const rnd = makeRng(5);
    const t2 = REGULARES()[1].cast;
    for (let i = 0; i < 20; i++) {
      const { cartas } = abrirSobre("diamante", { abiertas: ["es1", "es2"], sinEpica: 0, asegura: t2, rnd });
      expect(cartas.some((c) => t2.includes(c.id))).toBe(true);
    }
  });
});
