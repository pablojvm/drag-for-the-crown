import { describe, it, expect } from "vitest";
import * as T from "../src/core/temporada";
import { MAXI, check } from "../src/core/maxi";
import { newSteps, applyPick, stepsScore } from "./pasos";
import { lalaStart, lalaPending, lalaResolve } from "../src/core/lala";
import { makeRng } from "../src/core/rng";
import { queenStats, baseAttrs, TEMPORADAS_ES, REINAS_ES } from "../src/core/reinas";

/** Juega un reto eligiendo siempre la opción k (o al azar). */
function playMaxi(tipo: string, rnd: () => number, k?: number) {
  const m = MAXI[tipo].make({ attrs: baseAttrs("the-macarena", queenStats("the-macarena")), rnd, mates: [{ key: "inti", name: "Inti" }, { key: "pupi-poisson", name: "Pupi" }] });
  const st = newSteps();
  let shown = 0;
  for (const f of m.steps) {
    const s = f(st);
    if (!s) continue;
    shown++;
    if (s.game) { applyPick(st, s.game.go(Math.round(rnd() * 100), st)); continue; }
    expect(s.opts.length).toBeGreaterThanOrEqual(2);
    applyPick(st, s.opts[k ?? Math.floor(rnd() * s.opts.length)].go(st));
  }
  return { score: stepsScore(st), shown };
}

describe("retos por decisiones", () => {
  it("todos los retos se pueden jugar de principio a fin y dan una nota de 0 a 100", () => {
    const rnd = makeRng(7);
    for (const tipo of Object.keys(MAXI).filter((k) => !MAXI[k].special)) {
      const { score, shown } = playMaxi(tipo, rnd);
      expect(shown).toBeGreaterThanOrEqual(3);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
  it("el chequeo sigue la fórmula del modo historia", () => {
    const a = { maquillaje: 5, baile: 5, canto: 5, costura: 5, comedia: 10, interpretacion: 5, improvisacion: 5, lipsync: 5, carisma: 5, moda: 5 };
    expect(check(a, ["comedia"], 50, 0.94).ok).toBe(true); // p = 0,5 + 50/70, con tope 0,95
    expect(check(a, ["comedia"], 50, 0.96).ok).toBe(false);
  });
});

describe("temporadas y repartos", () => {
  it("los datos de las reinas: mismos puntos para todas y atributos de 2 a 10", () => {
    for (const id of Object.keys(REINAS_ES)) {
      const st = queenStats(id);
      expect(st.speed + st.rate + st.power + st.lives).toBe(14);
      Object.values(baseAttrs(id, st)).forEach((v) => expect(v).toBeGreaterThanOrEqual(2));
    }
    expect(TEMPORADAS_ES.length).toBeGreaterThan(5);
  });
  it("el All Stars a tu gusto tiene reinas de sobra para elegir", () => {
    const pool = T.customPool();
    expect(pool.length).toBeGreaterThan(T.CUSTOM.max);
    expect(new Set(pool).size).toBe(pool.length);
  });
});

describe("Lalaparuza", () => {
  it("la que gana se salva, las que pierden siguen y las dos últimas son el bottom", () => {
    for (const n of [5, 6, 7, 8, 9, 12]) {
      const keys = Array.from({ length: n }, (_, i) => "q" + i);
      let L = lalaStart(keys);
      for (let p = lalaPending(L)[0]; p; p = lalaPending(L)[0]) L = lalaResolve(L, p.a!, p.b!, p.b!);
      expect(L.done).toBe(true);
      expect(L.bottom).toHaveLength(2);
      expect(Object.keys(L.saved)).toHaveLength(n - 2);
      L.bottom!.forEach((k) => expect(L.saved[k]).toBeUndefined());
    }
  });
});
